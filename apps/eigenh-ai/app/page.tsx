import Link from "next/link";
import { pmsSystems } from "@/lib/site";
import { ArrowIcon, ClosingCta, Faq, StatusPill } from "@/components/ui";
import { VisibilityMock } from "@/components/mocks";
import { HomeHero } from "@/components/home-hero";
import { AverySection } from "@/components/avery-section";
import { Section, SectionHead } from "@/components/section-head";
import { InView } from "@/components/in-view";
import { AgentsSection } from "@/components/agents-section";
import { PlatformSection } from "@/components/platform-section";
import { SpecialtiesSection } from "@/components/specialties-section";

const faqs = [
  {
    q: "How does EigenH AI handle patient calls?",
    a: "EigenH AI answers inbound patient calls, identifies who is calling and what they need, and completes the request on the call itself, whether that is scheduling, rescheduling, recall, or a common question, within the rules your office approves. Every call is captured with its intent, outcome, transcript, and next step, so if something needs a person, your front-desk team already has the full picture.",
  },
  {
    q: "Will EigenH AI replace my front-desk staff?",
    a: "No. EigenH AI takes the routine, repetitive call volume, such as scheduling, rescheduling, recall, and common questions, so your staff can focus on patients standing at the desk and on calls that genuinely need a person. Urgent or complex conversations are escalated to your team with the context already gathered.",
  },
  {
    q: "Does EigenH AI integrate with our practice-management system?",
    a: (
      <>
        Scheduling access to ten major dental practice-management systems, including Open Dental,
        Dentrix, Eaglesoft, Curve Dental, and Denticon, is live today through NexHealth. If your PMS
        is on that list, scheduling and rescheduling work from the start. The Insurance Agent is live
        and prepares eligibility work for staff review; direct eligibility and claims connections into
        each system carry their own status. The{" "}
        <Link href="/specialties/dental" className="text-primary underline decoration-primary/20 hover:decoration-primary">
          dental page
        </Link>{" "}
        lists every system with a status label showing exactly where it stands.
      </>
    ),
  },
  {
    q: "How long does it take to launch EigenH AI?",
    a: "The timeline depends on how deep the integration goes, so the EigenH AI team scopes it for your setup during the first conversation. Every launch follows the same path: a discovery call, configuration against your office's scheduling rules and call scripts, and testing of routine requests and exceptions before the workflow handles real patient calls.",
  },
  {
    q: "Is EigenH AI HIPAA compliant?",
    a: (
      <>
        Yes. EigenH AI is HIPAA compliant as a business associate. Where a practice is subject to
        HIPAA and EigenH AI processes protected health information on its behalf, EigenH AI acts as a
        business associate under a written Business Associate Agreement, as described in the{" "}
        <Link href="/privacy-policy" className="text-primary underline decoration-primary/20 hover:decoration-primary">
          EigenH AI privacy policy
        </Link>
        . The BAA is signed before production PHI is submitted — EigenH AI approves the production
        use case in writing and the agreement is in effect before PHI moves. Data-handling and
        compliance questions are covered in detail during the sales process;{" "}
        <Link href="/contact" className="text-primary underline decoration-primary/20 hover:decoration-primary">
          contact the EigenH AI team
        </Link>{" "}
        for specifics.
      </>
    ),
  },
  {
    q: "Does EigenH AI provide medical advice or dispense prescriptions?",
    a: "No. EigenH AI handles administrative front-desk work, such as call answering, scheduling, reminders, and follow-up. It does not diagnose, treat, or give medical advice, and it does not prescribe, approve, or dispense medications. Any medication-related request a patient raises is logged and routed to your clinical team for review.",
  },
];

export default function HomePage() {
  return (
    <>
      <HomeHero />

      <AgentsSection />

      <Section>
        <SectionHead
          label="Integrations"
          title="10 major practice-management systems,"
          mute="live via NexHealth."
        />
        <InView className="mt-6 sm:mt-12">
          <div className="rounded-2xl border border-primary/[0.06] bg-card px-4 py-5 sm:px-8 sm:py-8">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-secondary">
                via NexHealth
              </p>
              <StatusPill status="live" />
            </div>
            <ul className="mt-5 flex flex-wrap gap-1.5 sm:mt-8 sm:gap-2">
              {pmsSystems.map((name) => (
                <li
                  key={name}
                  className="inline-flex items-center gap-1.5 rounded-full border border-primary/[0.08] px-2.5 py-1 text-[13px] text-primary sm:gap-2 sm:px-3.5 sm:py-1.5 sm:text-sm"
                >
                  <span className="size-1.5 rounded-full bg-live" />
                  {name}
                </li>
              ))}
            </ul>
          </div>
        </InView>
      </Section>

      {/* Desktop only — mobile already saw these capabilities in the hero list */}
      <div className="hidden md:block">
        <PlatformSection />
      </div>

      <Section>
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
          <SectionHead
            label="Front-desk visibility"
            title="Your team sees everything the agents do."
            dek="Every call lands in one view — what was asked, what the agent did, and what needs a person next."
          />
          <div className="hidden md:block">
            <VisibilityMock />
          </div>
        </div>
      </Section>

      <Section>
        <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
          <div>
            <SectionHead
              label="Patient data"
              title="Built for HIPAA-regulated workflows."
              dek="EigenH AI is HIPAA compliant and operates as a business associate to the practice. A Business Associate Agreement is signed before production PHI is submitted, and the service runs on AWS."
            />
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-secondary sm:mt-6">
              There is no certifying body for HIPAA and no product can be &quot;HIPAA certified&quot; —
              any vendor claiming that certification is describing something that does not exist. EigenH
              AI is HIPAA compliant as a business associate, and the signed BAA makes those obligations
              contractual.
            </p>
            <Link
              href="/company/trust"
              className="mt-4 inline-flex items-center gap-1.5 text-sm text-primary/50 transition-colors hover:text-primary sm:mt-5"
            >
              Read our security posture
              <ArrowIcon />
            </Link>
          </div>
          <InView>
            <div className="overflow-hidden rounded-2xl border border-primary/[0.06] bg-card">
              <div className="border-b border-primary/[0.05] px-4 py-3 sm:px-5 sm:py-4">
                <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-secondary">
                  Patient data
                </p>
              </div>
              <ul>
                {["Compliant", "Runs on AWS", "Written approval before PHI"].map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-3 border-b border-primary/5 px-4 py-3.5 last:border-0 sm:px-5 sm:py-4"
                  >
                    <span className="size-1.5 rounded-full bg-accent" />
                    <span className="text-sm font-medium text-primary">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </InView>
        </div>
      </Section>

      <SpecialtiesSection />

      <Section>
        <SectionHead label="FAQ" title="Frequently asked" mute="questions" />
        <div className="mt-6 sm:mt-10">
          <Faq items={faqs} />
        </div>
        <p className="mt-6 text-sm text-secondary sm:mt-8">
          <Link href="/faq" className="text-primary hover:underline">
            Browse the full FAQ
          </Link>{" "}
          or{" "}
          <Link href="/contact" className="text-primary hover:underline">
            talk to our team.
          </Link>
        </p>
      </Section>

      {/* Desktop only — Avery band below owns the mobile close */}
      <div className="hidden md:block">
        <ClosingCta
          align="center"
          title="Bring 24/7 patient coverage"
          mute="to your practice."
          dek="Walk through how EigenH AI answers patient calls, schedules appointments, handles common questions, and escalates urgent cases to your front desk team."
          primary={{ href: "/book-demo", label: "Book a demo" }}
          secondary={{ href: "/agents", label: "See how it works" }}
        />
      </div>

      <AverySection />
    </>
  );
}
