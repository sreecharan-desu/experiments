function TicketCopy({ exam, student, photoPreview, copyKind }) {
  const rows = [
    ['ID Number', student.admission_number],
    ['Name of the Student', String(student.name || '').toUpperCase()],
    ['Branch', exam.branch],
    ['Year & Sem', exam.yearSem],
    ['Academic Year', exam.academicYear],
  ]

  return (
    <article className="ticket-copy">
      <div className="ticket-copy-kind">
        <p className="ticket-kind-label">{copyKind}</p>
        <p className="ticket-branch">
          Branch: <strong>{exam.branch}</strong>
        </p>
      </div>

      <header className="ticket-head">
        <img className="ticket-logo" src="/rgukt-letterhead-logo.png" alt="" width="30" height="38" />
        <div className="ticket-letter">
          <p className="ticket-university">{exam.university}</p>
          <p className="ticket-established">{exam.established}</p>
          <p className="ticket-campus">{exam.campus}</p>
          <p className="ticket-contact">
            <span>web: {exam.web}</span>
            <span>Email: {exam.email}</span>
          </p>
        </div>
      </header>

      <p className="ticket-exam">{exam.examTitle}</p>
      <h2 className="ticket-title">HALL TICKET</h2>

      <div className="ticket-id">
        <dl>
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {photoPreview ? (
          <img className="ticket-photo" src={photoPreview} alt="Photo on the hall ticket" />
        ) : (
          <div className="ticket-photo ticket-photo-empty">Photo</div>
        )}
      </div>

      {exam.timings ? <p className="ticket-timings">Examination Timings: {exam.timings}</p> : null}

      <div className="ticket-table-wrap">
        <table className="ticket-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Subject Code</th>
              <th>Subject Name</th>
              <th>Invigilator Signature</th>
            </tr>
          </thead>
          <tbody>
            {exam.subjects.map((subject) => (
              <tr key={subject.code}>
                <td>{subject.date || ''}</td>
                <td>{subject.code}</td>
                <td>{subject.name}</td>
                <td />
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="ticket-controller">Controller of Examinations (i/c)</p>
    </article>
  )
}

export default function TicketPreview({ student, photoPreview }) {
  const exam = student?.exam
  if (!exam?.subjects?.length) return null

  return (
    <section className="preview" aria-label="Hall ticket preview">
      <p className="preview-kicker">Preview</p>
      <div className="preview-sheet">
        <TicketCopy
          exam={exam}
          student={student}
          photoPreview={photoPreview}
          copyKind="Original"
        />
        <hr className="ticket-cut" />
        <TicketCopy
          exam={exam}
          student={student}
          photoPreview={photoPreview}
          copyKind="Duplicate"
        />
      </div>
    </section>
  )
}
