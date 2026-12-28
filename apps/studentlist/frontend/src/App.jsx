import './App.css'
import StudentForm from './components/StudentForm'
import TicketPreview from './components/TicketPreview'
import { useStudentLookup } from './hooks/useStudentLookup'
import { STATUS, ACADEMIC_YEAR_LABEL } from './constants/status'

export default function App() {
  const lookup = useStudentLookup()
  const showPreview = Boolean(lookup.studentData?.exam?.subjects?.length)
  const submitting = lookup.status === STATUS.DOWNLOADING
  const done = lookup.status === STATUS.SUCCESS
  const btnDisabled =
    lookup.isEmpty ||
    lookup.alreadySubmitted ||
    submitting ||
    done ||
    lookup.status === STATUS.NOT_FOUND ||
    lookup.status === STATUS.ERROR ||
    lookup.status === STATUS.RATE_LIMITED ||
    (lookup.status !== STATUS.FOUND && lookup.status !== STATUS.SUCCESS) ||
    !lookup.idsMatch ||
    !lookup.declaration ||
    !lookup.photoFile
  const btnLabel = submitting
    ? 'Submitting…'
    : done || lookup.alreadySubmitted
      ? 'Submitted'
      : 'Submit'

  return (
    <div className={`page ${showPreview ? 'has-preview' : ''}`}>
      <div className="atmosphere" aria-hidden="true" />

      <header className="brand">
        <h1 className="brand-title">RGUKT Ongole</h1>
        <p className="brand-line">Hall ticket</p>
        <p className="brand-sub">
          Enter and confirm your admission number, add your photo, accept the declaration, then
          submit. Check twice — false details may be treated as malpractice. After submit, the
          photo is locked (exam cell can unlock a replacement).
        </p>
      </header>

      <div className={`workspace ${showPreview ? 'with-preview' : ''}`}>
        <div className="form-stack">
          <main className="panel" role="main">
            <StudentForm
              studentId={lookup.studentId}
              setStudentId={lookup.setStudentId}
              confirmId={lookup.confirmId}
              setConfirmId={lookup.setConfirmId}
              declaration={lookup.declaration}
              setDeclaration={lookup.setDeclaration}
              idsMatch={lookup.idsMatch}
              alreadySubmitted={lookup.alreadySubmitted}
              setTouched={lookup.setTouched}
              status={lookup.status}
              touched={lookup.touched}
              studentData={lookup.studentData}
              errorDetail={lookup.errorDetail}
              isEmpty={lookup.isEmpty}
              looksComplete={lookup.looksComplete}
              onSubmit={lookup.submitPhoto}
              photoPreview={lookup.photoPreview}
              photoError={lookup.photoError}
              hasPhoto={Boolean(lookup.photoFile)}
              onPhoto={lookup.setPhoto}
              showButton={!showPreview}
            />
          </main>
          {showPreview ? (
            <button
              id="downloadBtn"
              type="submit"
              form="student-form"
              className={`download-btn preview-download ${done ? 'done' : ''}`}
              disabled={btnDisabled}
            >
              <span className="btn-label">{btnLabel}</span>
            </button>
          ) : null}
        </div>

        {showPreview ? (
          <TicketPreview student={lookup.studentData} photoPreview={lookup.photoPreview} />
        ) : null}
      </div>

      <footer className="site-foot">
        <span className="foot">{ACADEMIC_YEAR_LABEL}</span>
        <p className="credit">
          Made with <span className="heart" aria-hidden="true">♥</span> by{' '}
          <a
            href="https://sreecharandesu.in"
            target="_blank"
            rel="noopener noreferrer"
          >
            sreecharan
          </a>
        </p>
      </footer>
    </div>
  )
}
