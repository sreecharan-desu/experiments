import { STATUS } from '../constants/status'

export function getStatusText({
  isEmpty,
  touched,
  looksComplete,
  status,
  studentData,
  errorDetail,
  alreadySubmitted,
}) {
  if (isEmpty && !touched) {
    return { text: 'Enter your admission number to begin.', cls: '' }
  }
  if (!isEmpty && !looksComplete) {
    return { text: 'Format: letter + 6 digits — e.g. O230045', cls: '' }
  }
  if (status === STATUS.LOADING) {
    return { text: 'Looking up your record…', cls: '' }
  }
  if (status === STATUS.FOUND && studentData) {
    const base = [studentData.name, studentData.department, studentData.section, studentData.year]
      .filter(Boolean)
      .join(' · ')
    if (alreadySubmitted || studentData.alreadySubmitted) {
      return {
        text: `${base} · Photo already on file (ask exam cell to unlock to replace).`,
        cls: 'success',
      }
    }
    return { text: base, cls: 'success' }
  }
  if (status === STATUS.NOT_FOUND) {
    return { text: 'No match for that ID.', cls: 'error' }
  }
  if (status === STATUS.RATE_LIMITED) {
    return { text: errorDetail || 'Rate limited. Please wait.', cls: 'error' }
  }
  if (status === STATUS.ERROR) {
    return { text: errorDetail || 'Could not reach the server.', cls: 'error' }
  }
  if (status === STATUS.DOWNLOADING) {
    return { text: 'Submitting your photo…', cls: '' }
  }
  if (status === STATUS.SUCCESS) {
    return {
      text: 'Photo submitted and locked on your hall ticket.',
      cls: 'success',
    }
  }
  if (errorDetail && status === STATUS.FOUND) {
    return { text: errorDetail, cls: 'error' }
  }
  return { text: 'Ready.', cls: '' }
}
