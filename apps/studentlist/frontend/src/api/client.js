const API_BASE = import.meta.env.VITE_API_BASE || '/api'

async function parseErrorMessage(res, fallback) {
  try {
    const json = await res.json()
    return json.message || fallback
  } catch {
    return fallback
  }
}

export async function lookupStudent(studentId) {
  const res = await fetch(
    `${API_BASE}/students/${encodeURIComponent(studentId)}`
  )
  return res
}

export async function downloadStudentPdf(studentId) {
  const res = await fetch(
    `${API_BASE}/students/${encodeURIComponent(studentId)}/download`
  )
  return res
}

export async function submitHallTicket(
  studentId,
  photoFile,
  { confirmId, declaration, uploadToken }
) {
  const body = new FormData()
  body.append('photo', photoFile)
  body.append('confirmId', confirmId)
  body.append('declaration', declaration ? 'true' : 'false')
  if (uploadToken) body.append('uploadToken', uploadToken)
  const res = await fetch(
    `${API_BASE}/students/${encodeURIComponent(studentId)}/hall-ticket`,
    { method: 'POST', body }
  )
  return res
}

export function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export { parseErrorMessage }
