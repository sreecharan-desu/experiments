import {
  Briefcase,
  Eye,
  FileText,
  GraduationCap,
  Printer,
  UserRound,
  Wrench,
} from "lucide-react";
import ResumeTemplate from "@/components/resume/ResumeTemplate";
import { defaultResumeData } from "@/lib/resume/defaults";
import { PRODUCTS } from "@/lib/constants";
import { cn } from "@/lib/utils";

const PREVIEW_SECTIONS = [
  { label: "Identity", icon: UserRound, active: false },
  { label: "Skills", icon: Wrench, active: false },
  { label: "Experience", icon: Briefcase, active: true },
  { label: "Education", icon: GraduationCap, active: false },
] as const;

type ResumeHeroPreviewProps = {
  mobilePeek?: boolean;
  className?: string;
};

export function ResumeHeroPreview({ mobilePeek, className }: ResumeHeroPreviewProps) {
  const product = PRODUCTS["resume-builder"];

  return (
    <div
      className={cn(
        "resume-preview",
        "resume-preview--animated",
        mobilePeek && "resume-preview--peek",
        className
      )}
      aria-hidden
    >
      <div className="resume-preview-shell">
        <header className="resume-preview-header">
          <div className="resume-preview-header-brand">
            <FileText className="h-4 w-4 text-razorpay" strokeWidth={1.75} />
            <p className="truncate">{product.name}</p>
          </div>
          <div className="resume-preview-header-actions">
            <span className="resume-preview-ghost">
              <Eye className="h-3 w-3" />
              <span className="hidden sm:inline">Live preview</span>
            </span>
            <span className="resume-preview-ghost resume-preview-ghost--accent">
              <Printer className="h-3 w-3" />
              <span className="hidden sm:inline">Print</span>
            </span>
          </div>
        </header>

        <div className="resume-preview-body">
          <aside className="resume-preview-sidebar">
            <p className="resume-preview-sidebar-label">Sections</p>
            <nav className="resume-preview-nav">
              {PREVIEW_SECTIONS.map((section) => {
                const Icon = section.icon;
                return (
                  <span
                    key={section.label}
                    className={cn(
                      "resume-preview-nav-item",
                      section.active && "resume-preview-nav-item--active"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    {section.label}
                  </span>
                );
              })}
            </nav>
            <div className="resume-preview-sidebar-hint">
              <span className="resume-preview-live-dot" />
              Updates as you type
            </div>
          </aside>

          <main className="resume-preview-main">
            <div className="resume-preview-page">
              <ResumeTemplate data={defaultResumeData} isPaid />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

export function ResumeLaunchStats() {
  const stats = [
    { value: "A4", label: "Exact print size" },
    { value: "ATS", label: "Friendly layout" },
    { value: "1 page", label: "Proven template" },
    { value: "∞", label: "Edits & prints" },
  ];

  return (
    <div className="saas-stats">
      {stats.map((stat) => (
        <div key={stat.label} className="saas-stat">
          <p className="saas-stat-value">{stat.value}</p>
          <p className="saas-stat-label">{stat.label}</p>
        </div>
      ))}
    </div>
  );
}
