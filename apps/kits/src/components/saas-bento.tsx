import { Briefcase, Bot, LineChart, Rocket } from "lucide-react";
import { cn } from "@/lib/utils";

const MODULES = [
  {
    title: "Freelance OS",
    description: "Outreach, proposals, contracts, and invoices — land clients and get paid.",
    stat: "10 templates",
    icon: Briefcase,
    className: "md:col-span-2",
  },
  {
    title: "AI OS",
    description: "725+ Cursor, Claude & GPT prompts for daily shipping.",
    stat: "725+ prompts",
    icon: Bot,
    className: "md:col-span-2",
  },
  {
    title: "Product OS",
    description: "PRD, MVP checklist, launch playbook, pricing frameworks.",
    stat: "8 templates",
    icon: Rocket,
    className: "",
  },
  {
    title: "X Growth OS",
    description: "Threads, hooks, content calendar, and audience growth.",
    stat: "7 templates",
    icon: LineChart,
    className: "",
  },
] as const;

export function SaasBento() {
  return (
    <div className="bento-grid">
      {MODULES.map((mod) => {
        const Icon = mod.icon;
        return (
          <article
            key={mod.title}
            className={cn("bento-card gp-lift", mod.className)}
          >
            <div className="bento-card-icon">
              <Icon className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <h3 className="mt-4 text-[16px] font-bold tracking-tight text-ink">
              {mod.title}
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              {mod.description}
            </p>
            <p className="bento-card-stat">{mod.stat}</p>
          </article>
        );
      })}
    </div>
  );
}

export function SaasStats() {
  const stats = [
    { value: "725+", label: "AI prompts" },
    { value: "40+", label: "Templates" },
    { value: "4", label: "Operating systems" },
    { value: "∞", label: "Lifetime access" },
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
