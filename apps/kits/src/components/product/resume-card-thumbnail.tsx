import {
  Briefcase,
  FileText,
  GraduationCap,
  Printer,
  Sparkles,
  UserRound,
  Wrench,
} from "lucide-react";

const SIDEBAR_ITEMS = [
  { icon: UserRound, active: true },
  { icon: Wrench, active: false },
  { icon: Briefcase, active: false },
  { icon: GraduationCap, active: false },
] as const;

const EXPERIENCE = [
  { title: 64, meta: 26, lines: ["full", "medium"] },
  { title: 52, meta: 22, lines: ["full"] },
] as const;

const SKILLS = [42, 34, 50, 30, 40] as const;

export function ResumeCardThumbnail() {
  return (
    <div className="resume-card-thumb" aria-hidden>
      <div className="resume-card-thumb-chrome">
        <div className="resume-card-thumb-toolbar">
          <span className="resume-card-thumb-brand">
            <span className="resume-card-thumb-logo">
              <FileText className="h-2.5 w-2.5" strokeWidth={2.25} />
            </span>
            ResumeKit
          </span>
          <span className="resume-card-thumb-pill">A4</span>
          <span className="resume-card-thumb-pill">
            <Sparkles className="h-2 w-2" strokeWidth={2} />
            Live
          </span>
          <span className="resume-card-thumb-pill resume-card-thumb-pill--accent">
            <Printer className="h-2 w-2" strokeWidth={2} />
            Print
          </span>
        </div>

        <div className="resume-card-thumb-body">
          <div className="resume-card-thumb-sidebar">
            {SIDEBAR_ITEMS.map(({ icon: Icon, active }, i) => (
              <span
                key={i}
                className={`resume-card-thumb-nav ${active ? "resume-card-thumb-nav--active" : ""}`}
              >
                <Icon className="h-2.5 w-2.5" strokeWidth={2} />
              </span>
            ))}
          </div>

          <div className="resume-card-thumb-stage">
            <div className="resume-card-thumb-page">
              <div className="resume-card-thumb-head">
                <p className="resume-card-thumb-name">Maya Chen</p>
                <p className="resume-card-thumb-role">Software Engineer</p>
                <div className="resume-card-thumb-contact">
                  <span />
                  <span />
                  <span />
                </div>
              </div>

              <div className="resume-card-thumb-rule" />

              <p className="resume-card-thumb-heading">Experience</p>
              {EXPERIENCE.map((entry, i) => (
                <div key={i} className="resume-card-thumb-entry">
                  <div className="resume-card-thumb-entry-row">
                    <span
                      className="resume-card-thumb-entry-title"
                      style={{ width: `${entry.title}%` }}
                    />
                    <span
                      className="resume-card-thumb-entry-meta"
                      style={{ width: `${entry.meta}%` }}
                    />
                  </div>
                  {entry.lines.map((line, j) => (
                    <div
                      key={j}
                      className={`resume-card-thumb-line resume-card-thumb-line--${line}`}
                    />
                  ))}
                </div>
              ))}

              <p className="resume-card-thumb-heading">Skills</p>
              <div className="resume-card-thumb-chips">
                {SKILLS.map((width, i) => (
                  <span
                    key={i}
                    className="resume-card-thumb-chip"
                    style={{ width: `${width}%` }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
