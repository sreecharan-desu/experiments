import { useRef } from 'react'
import { STATUS, ADMISSION_HINT_RE } from '../constants/status'
import { getStatusText } from '../lib/statusText'

function sanitizeAdmission(value) {
  const next = value.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (next === '' || ADMISSION_HINT_RE.test(next)) return next.slice(0, 7)
  return null
}

export default function StudentForm({
  studentId,
  setStudentId,
  confirmId,
  setConfirmId,
  declaration,
  setDeclaration,
  idsMatch,
  alreadySubmitted,
  setTouched,
  status,
  touched,
  studentData,
  errorDetail,
  isEmpty,
  looksComplete,
  onSubmit,
  photoPreview,
  photoError,
  hasPhoto,
  onPhoto,
  showButton = true,
}) {
  const inputRef = useRef(null)
  const { text: statusText, cls: statusCls } = getStatusText({
    isEmpty,
    touched,
    looksComplete,
    status,
    studentData,
    errorDetail,
    alreadySubmitted,
  })

  const confirmLooksComplete = looksComplete && confirmId.trim().length === 7
  const confirmMismatch =
    confirmLooksComplete && studentId.trim() !== confirmId.trim()

  const btnDisabled =
    isEmpty ||
    alreadySubmitted ||
    status === STATUS.LOADING ||
    status === STATUS.DOWNLOADING ||
    status === STATUS.NOT_FOUND ||
    status === STATUS.ERROR ||
    status === STATUS.RATE_LIMITED ||
    status === STATUS.SUCCESS ||
    (status !== STATUS.FOUND && status !== STATUS.SUCCESS) ||
    !idsMatch ||
    !declaration ||
    !hasPhoto

  const btnLabel =
    status === STATUS.DOWNLOADING
      ? 'Submitting…'
      : status === STATUS.SUCCESS || alreadySubmitted
        ? 'Submitted'
        : 'Submit'

  return (
    <form
      id="student-form"
      onSubmit={(e) => {
        e.preventDefault()
        setTouched(true)
        onSubmit()
      }}
      noValidate
    >
      <div className="form-group">
        <label htmlFor="studentId">Admission number</label>
        <div className={`input-shell ${status === STATUS.FOUND ? 'matched' : ''}`}>
          <input
            ref={inputRef}
            id="studentId"
            type="text"
            inputMode="text"
            placeholder="O230045"
            value={studentId}
            onChange={(e) => {
              const next = sanitizeAdmission(e.target.value)
              if (next !== null) {
                setStudentId(next)
                setTouched(true)
              }
            }}
            autoComplete="off"
            spellCheck="false"
            maxLength={7}
            aria-describedby="status-msg"
            aria-invalid={status === STATUS.NOT_FOUND}
          />
          <span className={`pulse ${status === STATUS.LOADING ? 'on' : ''}`} aria-hidden="true" />
        </div>
        <div id="status-msg" className={`status-msg ${statusCls}`} aria-live="polite">
          {statusText}
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="confirmId">Confirm admission number</label>
        <div
          className={`input-shell ${idsMatch ? 'matched' : ''} ${confirmMismatch ? 'mismatch' : ''}`}
        >
          <input
            id="confirmId"
            type="text"
            inputMode="text"
            placeholder="Re-enter ID"
            value={confirmId}
            onChange={(e) => {
              const next = sanitizeAdmission(e.target.value)
              if (next !== null) setConfirmId(next)
            }}
            autoComplete="off"
            spellCheck="false"
            maxLength={7}
            aria-invalid={confirmMismatch}
          />
        </div>
        {confirmMismatch ? (
          <p className="field-hint error">IDs do not match. Check carefully.</p>
        ) : idsMatch ? (
          <p className="field-hint success">IDs match.</p>
        ) : (
          <p className="field-hint">Type the same admission number again.</p>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="photo">Passport photo</label>
        <div className="photo-row">
          <label className={`photo-pick ${hasPhoto ? 'has-file' : ''}`}>
            <input
              id="photo"
              type="file"
              accept="image/jpeg,image/png,.jpg,.jpeg,.png"
              onChange={(e) => {
                onPhoto(e.target.files?.[0] || null)
                e.target.value = ''
              }}
              disabled={!idsMatch || alreadySubmitted || status === STATUS.SUCCESS}
            />
            <span>{hasPhoto ? 'Photo added' : 'Choose JPG or PNG'}</span>
          </label>
          {photoPreview ? (
            <img className="photo-preview" src={photoPreview} alt="Selected passport photo" />
          ) : null}
        </div>
        <p className={`photo-hint ${photoError ? 'error' : ''}`}>
          {photoError ||
            (alreadySubmitted || status === STATUS.SUCCESS
              ? 'Photo on file is locked. Ask the exam cell to unlock if you need a replacement.'
              : 'Preview only — stored photos are never shown publicly.')}
        </p>
      </div>

      <div className="form-group declaration">
        <label className="declaration-label" htmlFor="declaration">
          <input
            id="declaration"
            type="checkbox"
            checked={declaration}
            onChange={(e) => setDeclaration(e.target.checked)}
            disabled={alreadySubmitted || status === STATUS.SUCCESS}
          />
          <span>
            Declaration: the details furnished above are confirmed to my knowledge.
          </span>
        </label>
      </div>

      {showButton ? (
        <button
          id="downloadBtn"
          type="submit"
          className={`download-btn ${status === STATUS.SUCCESS ? 'done' : ''}`}
          disabled={btnDisabled}
        >
          <span className="btn-label">{btnLabel}</span>
        </button>
      ) : null}
    </form>
  )
}
