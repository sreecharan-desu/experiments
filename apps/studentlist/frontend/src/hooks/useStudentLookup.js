import { useState, useEffect, useRef } from 'react'
import { lookupStudent, submitHallTicket, parseErrorMessage } from '../api/client'
import { STATUS, ADMISSION_COMPLETE_RE } from '../constants/status'

export function useStudentLookup() {
  const [studentId, setStudentId] = useState('')
  const [confirmId, setConfirmId] = useState('')
  const [declaration, setDeclaration] = useState(false)
  const [status, setStatus] = useState(STATUS.IDLE)
  const [touched, setTouched] = useState(false)
  const [studentData, setStudentData] = useState(null)
  const [errorDetail, setErrorDetail] = useState('')
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState('')
  const [photoError, setPhotoError] = useState('')
  const debounceRef = useRef(null)

  const trimmed = studentId.trim()
  const confirmTrimmed = confirmId.trim()
  const isEmpty = trimmed === ''
  const looksComplete = ADMISSION_COMPLETE_RE.test(trimmed)
  const idsMatch =
    looksComplete &&
    ADMISSION_COMPLETE_RE.test(confirmTrimmed) &&
    trimmed === confirmTrimmed
  const alreadySubmitted = Boolean(studentData?.alreadySubmitted)

  useEffect(() => {
    if (isEmpty || !looksComplete) {
      setStatus(STATUS.IDLE)
      setStudentData(null)
      setErrorDetail('')
      return
    }

    setStatus(STATUS.LOADING)
    setStudentData(null)
    setErrorDetail('')

    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await lookupStudent(trimmed)

        if (res.status === 429) {
          setStudentData(null)
          setStatus(STATUS.RATE_LIMITED)
          setErrorDetail('Too many lookups — wait a moment.')
          return
        }

        if (res.status === 503) {
          setStudentData(null)
          setStatus(STATUS.ERROR)
          setErrorDetail('Service warming up. Try again shortly.')
          return
        }

        if (res.ok) {
          const json = await res.json()
          setStudentData(json.data)
          setStatus(STATUS.FOUND)
          return
        }

        if (res.status === 404 || res.status === 400) {
          setStudentData(null)
          setStatus(STATUS.NOT_FOUND)
          return
        }

        setStudentData(null)
        setStatus(STATUS.ERROR)
        setErrorDetail('Could not reach the server.')
      } catch {
        setStudentData(null)
        setStatus(STATUS.ERROR)
        setErrorDetail('Could not reach the server.')
      }
    }, 450)

    return () => clearTimeout(debounceRef.current)
  }, [trimmed, isEmpty, looksComplete])

  function setPhoto(file) {
    setPhotoError('')
    if (photoPreview) URL.revokeObjectURL(photoPreview)

    if (!file) {
      setPhotoFile(null)
      setPhotoPreview('')
      return
    }

    const okType = file.type === 'image/jpeg' || file.type === 'image/png'
    if (!okType) {
      setPhotoFile(null)
      setPhotoPreview('')
      setPhotoError('Use a JPG or PNG photo.')
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      setPhotoFile(null)
      setPhotoPreview('')
      setPhotoError('Photo must be under 2 MB.')
      return
    }

    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
    setStatus((current) => (current === STATUS.SUCCESS ? STATUS.FOUND : current))
  }

  async function submitPhoto() {
    if (isEmpty || (status !== STATUS.FOUND && status !== STATUS.SUCCESS)) return
    if (alreadySubmitted) {
      setErrorDetail(
        'A photo is already on file. Ask the exam cell to unlock if you need to replace it.'
      )
      return
    }
    if (!idsMatch) {
      setErrorDetail('Confirm admission number must match exactly.')
      return
    }
    if (!declaration) {
      setErrorDetail('Tick the declaration before submitting.')
      return
    }
    if (!photoFile) {
      setPhotoError('Add your photo before submitting.')
      return
    }
    if (!studentData?.uploadToken) {
      setErrorDetail('Look up your admission number again, then submit.')
      return
    }

    setStatus(STATUS.DOWNLOADING)

    try {
      const res = await submitHallTicket(trimmed, photoFile, {
        confirmId: confirmTrimmed,
        declaration: true,
        uploadToken: studentData.uploadToken,
      })

      if (res.status === 429) {
        setErrorDetail('Too many attempts — wait a minute.')
        setStatus(STATUS.RATE_LIMITED)
        return
      }

      if (res.status === 409) {
        setErrorDetail(await parseErrorMessage(res, 'Photo already on file.'))
        setStudentData((prev) =>
          prev ? { ...prev, alreadySubmitted: true, uploadToken: null } : prev
        )
        setStatus(STATUS.FOUND)
        return
      }

      if (!res.ok) {
        setErrorDetail(await parseErrorMessage(res, 'Could not submit the photo.'))
        setStatus(STATUS.FOUND)
        return
      }

      setStatus(STATUS.SUCCESS)
      setErrorDetail('')
      setStudentData((prev) =>
        prev
          ? {
              ...prev,
              alreadySubmitted: true,
              submittedAt: new Date().toISOString(),
              uploadToken: null,
            }
          : prev
      )
    } catch {
      setErrorDetail('Could not reach the server.')
      setStatus(STATUS.FOUND)
    }
  }

  return {
    studentId,
    setStudentId,
    confirmId,
    setConfirmId,
    declaration,
    setDeclaration,
    idsMatch,
    alreadySubmitted,
    status,
    setTouched,
    touched,
    studentData,
    errorDetail,
    trimmed,
    isEmpty,
    looksComplete,
    submitPhoto,
    photoFile,
    photoPreview,
    photoError,
    setPhoto,
  }
}
