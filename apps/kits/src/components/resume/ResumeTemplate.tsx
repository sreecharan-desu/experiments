import type { ReactNode, Ref } from "react";
import {
  FaGithub,
  FaLinkedin,
  FaEnvelope,
  FaPhone,
  FaGlobe,
} from "react-icons/fa";
import type { ResumeData } from "@/lib/resume/types";
import { MAX_RESUME_PROJECTS } from "@/lib/resume/storage";

const MAX_EXPERIENCE_BULLETS = 3;
const MAX_PROJECT_BULLETS = 2;
const MAX_CERTIFICATIONS = 4;

interface ResumeTemplateProps {
  data: ResumeData;
  scale?: number;
  isPaid?: boolean;
  forwardedRef?: Ref<HTMLDivElement>;
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2
      className="mb-1 border-b border-black text-[12px] font-semibold uppercase tracking-[0.02em] text-black"
      style={{ fontFamily: "'EB Garamond', serif" }}
    >
      {children}
    </h2>
  );
}

function formatLink(value: string) {
  return value.replace(/^https?:\/\/(www\.)?/, "");
}

function formatHref(value: string, type: "web" | "mailto" | "tel" = "web") {
  if (!value) return "#";
  if (type === "mailto") return `mailto:${value}`;
  if (type === "tel") return `tel:${value}`;
  return value.startsWith("http") ? value : `https://${value}`;
}

export default function ResumeTemplate({
  data,
  scale = 1,
  isPaid = false,
  forwardedRef,
}: ResumeTemplateProps) {
  return (
    <div
      ref={forwardedRef}
      className="resume-content relative z-10 mx-auto w-full max-w-[210mm] border border-zinc-100 bg-white px-[14mm] py-[12mm] text-justify text-black hyphens-auto [text-justify:inter-word] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] print:!m-0 print:w-[210mm] print:border-none print:p-[10mm] print:shadow-none"
      style={{
        lineHeight: "1.35",
        fontFamily: "'Inter', sans-serif",
        transform: scale !== 1 ? `scale(${scale})` : undefined,
        transformOrigin: "top center",
      }}
    >
      <style>{`
        @page { size: A4 portrait; margin: 0; }
        @media print {
          body { background: white !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .resume-content {
            box-shadow: none !important;
            margin: 0 !important;
            padding: 7mm 10mm 9mm !important;
            border: none !important;
            width: 210mm !important;
            min-height: 0 !important;
            height: auto !important;
            max-height: none !important;
            line-height: 1.28 !important;
            page-break-inside: avoid;
            break-inside: avoid;
          }
          .resume-content header { margin-bottom: 0.35rem !important; }
          .resume-content section { margin-bottom: 0.25rem !important; }
          .resume-content ul { margin-top: 0 !important; }
          .resume-content li { line-height: 1.25 !important; }
          .resume-content[data-page-fill="true"] {
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
            box-sizing: border-box !important;
            min-height: 297mm !important;
            height: 297mm !important;
          }
          .resume-content[data-page-fill="true"] > header,
          .resume-content[data-page-fill="true"] > section {
            flex-shrink: 0;
          }
          ${
            !isPaid
              ? `
          /* Unpaid users get NO usable resume from print/PDF. The resume itself
             is removed from the print layout entirely (display:none, so there is
             not even a hidden text layer left in the PDF), and the page is
             replaced with a purchase notice. */
          .resume-content,
          #resume-preview-container,
          #resume-preview-scale-wrap { display: none !important; }
          html, body { background: #ffffff !important; }
          body::before {
            content: "Purchase to print or download your resume";
            position: fixed;
            inset: 0;
            z-index: 2147483647;
            background: #ffffff !important;
            color: #111111 !important;
            display: flex !important;
            align-items: center;
            justify-content: center;
            padding: 0 26mm;
            text-align: center;
            font-family: 'Inter', sans-serif;
            font-size: 26px;
            font-weight: 800;
            letter-spacing: -0.01em;
            line-height: 1.4;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }`
              : ""
          }
        }
      `}</style>

      <header className="mb-2 text-center" data-resume-anchor="personal-header">
        <h1
          className="text-[28px] font-medium uppercase leading-[1.1] tracking-[0.03em] text-black"
          data-resume-anchor="personal-name"
          style={{ fontFamily: "'EB Garamond', serif" }}
        >
          {data.personalInfo.name}
        </h1>
        <p
          className="mx-auto mb-2 max-w-2xl text-[10.5px] leading-tight text-black"
          data-resume-anchor="personal-role"
        >
          {data.personalInfo.role}
        </p>
        <div
          className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-[10px] font-medium text-black"
          data-resume-anchor="personal-contact"
        >
          <span className="flex items-center gap-1" data-resume-anchor="personal-phone">
            <FaPhone size={9} />
            <a href={formatHref(data.personalInfo.phone, "tel")} className="hover:underline">
              {data.personalInfo.phone}
            </a>
          </span>
          <span className="flex items-center gap-1" data-resume-anchor="personal-email">
            <FaEnvelope size={9} />
            <a href={formatHref(data.personalInfo.email, "mailto")} className="hover:underline">
              {data.personalInfo.email}
            </a>
          </span>
          <span className="flex items-center gap-1" data-resume-anchor="personal-linkedin">
            <FaLinkedin size={9} />
            <a
              href={formatHref(data.personalInfo.linkedin)}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
            >
              {formatLink(data.personalInfo.linkedin)}
            </a>
          </span>
          <span className="flex items-center gap-1" data-resume-anchor="personal-github">
            <FaGithub size={9} />
            <a
              href={formatHref(data.personalInfo.github)}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
            >
              {formatLink(data.personalInfo.github)}
            </a>
          </span>
          <span className="flex items-center gap-1" data-resume-anchor="personal-website">
            <FaGlobe size={9} />
            <a
              href={formatHref(data.personalInfo.website)}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
            >
              {formatLink(data.personalInfo.website)}
            </a>
          </span>
        </div>
      </header>

      <section className="mb-1.5" data-resume-anchor="skills">
        <SectionTitle>Technical Skills</SectionTitle>
        <div className="text-[10.5px] text-black">
          <div>
            <strong className="font-semibold">Languages:</strong> {data.skills.languages}
          </div>
          <div>
            <strong className="font-semibold">Frameworks & Libraries:</strong>{" "}
            {data.skills.frameworks}
          </div>
          <div>
            <strong className="font-semibold">Tools & Infrastructure:</strong>{" "}
            {data.skills.tools}
          </div>
        </div>
      </section>

      <section className="mb-1.5" data-resume-anchor="experience">
        <SectionTitle>Work Experience</SectionTitle>
        {data.experiences.map((exp, idx) => (
          <div key={idx} className="mb-1" data-resume-anchor={`experience-${idx}`}>
            <div className="flex justify-between text-[10.5px] text-black">
              <strong className="font-semibold">{exp.role}</strong>
              <strong className="font-medium">{exp.period}</strong>
            </div>
            <div className="mb-0 flex justify-between text-[10.5px] italic text-black">
              {exp.website ? (
                <a
                  href={exp.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  {exp.company}
                </a>
              ) : (
                <span>{exp.company}</span>
              )}
              <span className="font-medium not-italic">{exp.location}</span>
            </div>
            {exp.achievements && exp.achievements.length > 0 && (
              <ul className="ml-5 mt-0 list-disc text-[10.5px] text-black">
                {exp.achievements.slice(0, MAX_EXPERIENCE_BULLETS).map((point, i) => (
                  <li key={i}>{point}</li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </section>

      <section className="mb-1.5" data-resume-anchor="projects">
        <SectionTitle>Selected Projects</SectionTitle>
        <div className="grid grid-cols-2 gap-x-8 gap-y-2">
          {data.projects.slice(0, MAX_RESUME_PROJECTS).map((proj, idx) => (
            <div
              key={idx}
              className="min-w-0 break-inside-avoid"
              data-resume-anchor={`project-${idx}`}
            >
              <div className="text-[10.5px] text-black">
                <strong className="font-semibold">
                  {proj.liveUrl || proj.githubUrl ? (
                    <a
                      href={proj.liveUrl || proj.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      {proj.title}
                    </a>
                  ) : (
                    proj.title
                  )}
                </strong>
                <span className="italic"> | {proj.tech.slice(0, 6).join(", ")}</span>
              </div>
              <ul className="ml-5 list-disc text-[10.5px] text-black">
                {(proj.achievements?.length ? proj.achievements : [proj.description])
                  .slice(0, MAX_PROJECT_BULLETS)
                  .map((point, pointIdx) => (
                    <li key={pointIdx}>{point}</li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-1.5" data-resume-anchor="certifications">
        <SectionTitle>Certifications</SectionTitle>
        <ul className="ml-5 list-disc text-[10.5px] text-black">
          {data.certifications.slice(0, MAX_CERTIFICATIONS).map((cert, idx) => (
            <li key={idx}>
              <strong className="font-semibold">
                {cert.link ? (
                  <a
                    href={cert.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
                  >
                    {cert.title}
                  </a>
                ) : (
                  cert.title
                )}
              </strong>{" "}
              — {cert.issuer} ({cert.date})
            </li>
          ))}
        </ul>
      </section>

      <section className="mb-1.5" data-resume-anchor="volunteering">
        <SectionTitle>Leadership & Volunteering</SectionTitle>
        {data.volunteering.map((vol, idx) => (
          <div key={idx} className="mb-1" data-resume-anchor={`volunteering-${idx}`}>
            <div className="flex justify-between text-[10.5px] text-black">
              <strong className="font-semibold">{vol.role}</strong>
              <strong className="font-medium">{vol.period}</strong>
            </div>
            <div className="text-[10.5px] italic text-black">
              {vol.url ? (
                <a
                  href={vol.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  {vol.organization}
                </a>
              ) : (
                vol.organization
              )}
            </div>
            <p className="ml-5 text-[10.5px] text-black">{vol.description}</p>
          </div>
        ))}
      </section>

      <section className="mb-1.5" data-resume-anchor="education">
        <SectionTitle>Education</SectionTitle>
        {data.education.map((edu, idx) => (
          <div
            key={idx}
            className="mb-1 text-[10.5px] text-black"
            data-resume-anchor={`education-${idx}`}
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="min-w-0">
                <strong className="font-semibold">{edu.title}</strong>
                {edu.subtitle ? <span> | {edu.subtitle}</span> : null}
              </span>
              <strong className="whitespace-nowrap font-medium">{edu.date}</strong>
            </div>
            {edu.achievements && edu.achievements.length > 0 && (
              <div className="text-black">
                {edu.achievements.slice(0, 1).map((ach, i) => (
                  <div key={i}>{ach}</div>
                ))}
              </div>
            )}
          </div>
        ))}
      </section>

      <section className="mt-2 text-[10.5px] text-black" data-resume-anchor="interests">
        <SectionTitle>Interests & Activities</SectionTitle>
        {data.interests.openSource && (
          <div className="flex gap-1.5">
            <span aria-hidden>•</span>
            <span>
              <span className="font-semibold">Open Source:</span>{" "}
              {data.interests.openSource}
            </span>
          </div>
        )}
        {(data.interests.contentCreation || data.interests.hobbies) && (
          <div className="flex flex-wrap gap-x-6 gap-y-0.5">
            {data.interests.contentCreation && (
              <div className="flex gap-1.5">
                <span aria-hidden>•</span>
                <span>
                  <span className="font-semibold">Content Creation:</span>{" "}
                  {data.interests.contentCreation}
                </span>
              </div>
            )}
            {data.interests.hobbies && (
              <div className="flex gap-1.5">
                <span aria-hidden>•</span>
                <span>
                  <span className="font-semibold">Hobbies:</span>{" "}
                  {data.interests.hobbies}
                </span>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
