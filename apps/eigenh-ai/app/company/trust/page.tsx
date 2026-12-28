import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";
import { Faq, GhostPill, PageHero, PrimaryPill } from "@/components/ui";

export const metadata: Metadata = {
  title: "Security, Privacy and HIPAA Compliance",
  description:
    "EigenH AI is HIPAA compliant as a business associate — a BAA is signed before production PHI moves — and every security claim on this page points at the published Privacy Policy or Terms of Use it comes from.",
};

const posture = [
  {
    title: "Business Associate Agreement",
    badge: "Published today",
    body: "A Business Associate Agreement is signed before production PHI is submitted. EigenH AI approves the use case and environment in writing first, so the BAA is in effect before PHI moves — not after.",
    href: "/terms-of-use",
    source: "Terms of Use, HIPAA and BAAs",
  },
  {
    title: "Encryption in transit and at rest",
    badge: "Published today",
    body: "Customer data is encrypted in transit using TLS and encrypted at rest in production environments hosted on AWS. The specific standards that apply to an approved deployment are confirmed during the security review.",
    href: "/privacy-policy",
    source: "Privacy Policy, Security",
  },
  {
    title: "Access controls",
    badge: "Published today",
    body: "Accounts carry roles and permissions, and authentication and security events are recorded. Customers give each authorized user an individual account, assign appropriate roles, and remove access that is no longer needed.",
    href: "/terms-of-use",
    source: "Terms of Use, Accounts and Access",
  },
  {
    title: "Data residency",
    badge: "Published today",
    body: "The public website is hosted and delivered through AWS. Processing locations and any data-residency commitments for a customer deployment are defined in the applicable Customer Agreement or deployment documentation.",
    href: "/privacy-policy",
    source: "Privacy Policy, Processing Locations",
  },
  {
    title: "Data retention",
    badge: "Published today",
    body: "Information is retained as long as reasonably necessary to provide the services and meet legal, contractual, security, and accounting requirements. Retention periods for customer service data depend on the customer's configuration, the applicable agreement, and the type of data. We do not publish fixed periods.",
    href: "/privacy-policy",
    source: "Privacy Policy, Data Retention",
  },
  {
    title: "Subprocessors and vendors",
    badge: "Published today",
    body: "The production website stack is named in the Privacy Policy: Google Tag Manager, Google Analytics 4, PostHog, Apollo.io, RB2B, Calendly, Sentry, and AWS. Appearing on that list does not approve a vendor for PHI. A provider that would handle PHI or ePHI requires a Business Associate Agreement or equivalent flow-down terms.",
    href: "/privacy-policy",
    source: "Privacy Policy, Cookies and Analytics",
  },
  {
    title: "AI model training",
    badge: "Published today",
    body: "EigenH AI does not use customer PHI to train general-purpose or foundation AI models, does not sell patient data, and does not use PHI for advertising. AI vendor configurations are confirmed as part of vendor review.",
    href: "/privacy-policy",
    source: "Privacy Policy, AI-Enabled Processing",
  },
  {
    title: "Audit logging",
    badge: "Program commitment",
    body: "Authentication and security logs are among the technical information collected today, and logging and monitoring are stated design areas of the security program. The logging scope for a specific deployment is confirmed during the security review.",
    href: "/privacy-policy",
    source: "Privacy Policy, Security",
  },
  {
    title: "Incident response",
    badge: "Program commitment",
    body: "Incident response is a stated design area of the security program, and customers must notify EigenH AI of suspected unauthorized access. Notification duties and response commitments for a deployment are set in the applicable Customer Agreement or BAA. We do not publish a generic response-time guarantee.",
    href: "/privacy-policy",
    source: "Privacy Policy, Security",
  },
];

const phiChecks = [
  {
    title: "EigenH AI has approved the use case and production environment in writing.",
    body: "Approval is specific to a workflow and an environment, not a blanket account-level permission.",
  },
  {
    title: "A Business Associate Agreement is in effect.",
    body: "This is the “BAA Signed” status above — the agreement is executed before PHI moves, not after.",
  },
  {
    title:
      "The customer has completed the required security, access, consent, integration, and configuration steps.",
    body: "These are settled during the security review described below.",
  },
];

const boundaries = [
  "Diagnose a medical or dental condition",
  "Recommend treatment or medication",
  "Provide emergency medical triage",
  "Replace licensed clinical staff",
  "Make an unreviewed clinical decision",
];

const reviewTopics = [
  "The data the workflow needs and data it should not collect",
  "User roles, permissions, and staff review",
  "Customer and tenant separation",
  "Recordings, transcripts, exports, and integration access",
  "Data transmission, storage, retention, and deletion",
  "Administrative logging and incident escalation",
  "Vendors and subprocessors involved in the approved environment",
  "Customer notification and contractual requirements",
];

const customerDuties = [
  "Determining whether they are a HIPAA Covered Entity or Business Associate",
  "Providing required patient notices",
  "Obtaining required consent for calls, SMS, recordings, and automated communications",
  "Configuring user permissions and approved workflows",
  "Reviewing agent summaries, actions, and handoffs",
  "Validating appointment and practice-management system updates",
  "Following applicable healthcare, privacy, telephony, and professional rules",
];

const dataFlow = [
  {
    title: "The patient calls the practice number.",
    body: "EigenH AI answers on the practice’s behalf, inside the scripts and rules the office approved.",
  },
  {
    title: "The agent works the request within approved rules.",
    body: "Appointment types, provider availability, and escalation triggers all come from the practice — uncertain or out-of-policy requests go to staff.",
  },
  {
    title: "Approved actions are written to practice systems.",
    body: "Scheduling changes reach the practice-management system through NexHealth.",
  },
  {
    title: "Staff review the outcome.",
    body: "Every call ends with intent, outcome, transcript, and next step, and urgent conversations reach the team with context attached.",
  },
];

const faqs = [
  {
    q: "Will EigenH AI sign a BAA?",
    a: "Yes. A Business Associate Agreement is signed before production PHI is submitted — the agreement is in effect before PHI moves, not after. Tell us which workflow you are evaluating and we will put the BAA in place during scoping.",
  },
  {
    q: "Is EigenH AI HIPAA certified?",
    a: "No, and neither is anyone else. There is no certifying body for HIPAA and no product can be certified under it, so any vendor claiming a HIPAA certification is describing something that does not exist. EigenH AI is HIPAA compliant as a business associate: a signed BAA, defined administrative AI limits, and a security review before production.",
  },
  {
    q: "Where is data processed?",
    a: "The public website is hosted and delivered through AWS. Processing locations and any data-residency commitments for a customer deployment are defined in the applicable Customer Agreement or deployment documentation, and confirmed during the security review.",
  },
  {
    q: "Is patient data used to train AI models?",
    a: "No. EigenH AI does not use customer PHI to train general-purpose or foundation AI models. Where third-party AI providers support authorized workflows, EigenH AI uses configurations and terms intended to prevent customer content from training their general-purpose models, confirmed as part of vendor review.",
  },
  {
    q: "Are patient calls recorded?",
    a: "Recordings, transcripts, exports, and integration access are part of what a security review covers before production. The practice remains responsible for obtaining the consent that applicable law requires for calls, SMS, recordings, and automated communications.",
  },
  {
    q: "What does a security review involve?",
    a: "Scope depends on the approved workflow and deployment, and typically covers the data the workflow needs, user roles and permissions, tenant separation, recordings and integration access, retention and deletion, logging and incident escalation, and the vendors involved. We confirm current evidence during the review rather than publishing a blanket claim.",
  },
];

function CompanyNav() {
  return (
    <nav className="mb-10 flex flex-wrap gap-4 text-sm">
      <Link href="/company" className="text-primary/50 hover:text-primary">
        Company
      </Link>
      <Link href="/company/values" className="text-primary/50 hover:text-primary">
        Values
      </Link>
      <Link href="/company/careers" className="text-primary/50 hover:text-primary">
        Careers
      </Link>
      <Link href="/company/trust" className="text-primary">
        Security
      </Link>
    </nav>
  );
}

export default function TrustPage() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6">
        <CompanyNav />
        <PageHero
          eyebrow="Security & Compliance"
          title="Security built for healthcare workflows"
          dek="EigenH AI is HIPAA compliant as a business associate — a BAA is signed before production PHI moves — and every security claim on this page points at the published Privacy Policy or Terms of Use it comes from."
        />
        <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.18em] text-secondary">
          System status report · Updated August 2026
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary">Compliance status</h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-secondary">
          HIPAA is where the work is. We publish what is in place today, plainly.
        </p>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border-2 border-primary bg-card p-7">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
              HIPAA · BAA Signed
            </p>
            <h3 className="font-display mt-4 text-2xl tracking-tight text-primary">
              HIPAA Compliant
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-secondary">
              EigenH AI is HIPAA compliant and operates as a business associate to the practice. A
              Business Associate Agreement is signed before production PHI is submitted, and the
              service runs on AWS.
            </p>
            <p className="mt-6 border-t border-primary/10 pt-4 font-mono text-[12px] uppercase tracking-wider text-secondary">
              STATUS: HIPAA_COMPLIANT
            </p>
          </div>
          <div className="rounded-2xl border-2 border-primary bg-card p-7">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
              Available
            </p>
            <h3 className="font-display mt-4 text-2xl tracking-tight text-primary">
              Security review
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-secondary">
              Security documentation is available to customers during procurement. The review covers
              the data a workflow needs, roles and permissions, tenant separation, recordings and
              integration access, retention, logging, and the vendors in the approved environment.
            </p>
            <p className="mt-6 border-t border-primary/10 pt-4 font-mono text-[12px] uppercase tracking-wider text-secondary">
              STATUS: AVAILABLE
            </p>
          </div>
        </div>
        <p className="mt-6 max-w-3xl text-xs leading-5 text-secondary">
          There is no certifying body for HIPAA and no product can be &quot;HIPAA certified&quot; —
          any vendor claiming that certification is describing something that does not exist. EigenH
          AI is HIPAA compliant as a business associate, and the signed BAA makes those obligations
          contractual.
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight text-primary">
          Security posture at a glance
        </h2>
        <p className="mt-4 max-w-3xl text-pretty text-lg text-secondary">
          Each row states what our published Privacy Policy and Terms of Use support today. Program
          commitments are labeled as such, and nothing here claims a certification or third-party
          audit.
        </p>
        <div className="mt-10 overflow-x-auto rounded-2xl border border-primary/[0.08]">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="bg-card text-primary">
              <tr>
                <th className="px-4 py-3 font-medium">Control</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">What we publish</th>
                <th className="px-4 py-3 font-medium">Source</th>
              </tr>
            </thead>
            <tbody>
              {posture.map((row) => (
                <tr key={row.title} className="border-t border-primary/[0.06] align-top">
                  <td className="px-4 py-4 font-medium text-primary">{row.title}</td>
                  <td className="px-4 py-4 text-secondary">{row.badge}</td>
                  <td className="px-4 py-4 text-secondary">{row.body}</td>
                  <td className="px-4 py-4">
                    <Link href={row.href} className="text-primary hover:underline">
                      {row.source}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-5 text-xs leading-5 text-secondary">
          Rows labeled &quot;Program commitment&quot; describe stated design areas of the security
          program, not audited controls. We confirm current evidence, including logging scope, during
          a pre-production security review.
        </p>
        <p className="mt-6 text-sm italic text-secondary">Last updated: August 7, 2026</p>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-24 sm:px-6">
        <div className="space-y-5 text-[17px] leading-relaxed text-secondary">
          <h2 className="font-display text-3xl tracking-tight text-primary">HIPAA compliance</h2>
          <p>
            EigenH AI is HIPAA compliant and operates as a business associate to the practice.
            Approved workflows handle Protected Health Information and electronic Protected Health
            Information — PHI and ePHI — and a Business Associate Agreement is signed before
            production PHI moves.
          </p>
          <p>
            HIPAA has no product certification and no certifying body, so we state the posture
            plainly instead of borrowing a badge: EigenH AI meets the HIPAA obligations that apply to
            it as a business associate, and the signed BAA makes those obligations contractual.
          </p>
          <h3 className="font-display pt-4 text-2xl tracking-tight text-primary">
            What has to be true before production PHI
          </h3>
          <p>Three things, all of them checkable:</p>
          <ol className="list-decimal space-y-3 ps-5">
            {phiChecks.map((item) => (
              <li key={item.title}>
                <strong className="font-medium text-primary">{item.title}</strong> {item.body}
              </li>
            ))}
          </ol>
          <p>
            A customer’s use of EigenH AI does not make that customer compliant with HIPAA or any
            other law.
          </p>

          <h2 className="font-display pt-8 text-3xl tracking-tight text-primary">
            What EigenH AI is
          </h2>
          <p>
            EigenH AI, Inc. develops administrative workflow software for healthcare practices.
            EigenH AI is designed to help authorized teams manage patient calls, appointment
            requests, follow-up, staff tasks, and related front-desk work.
          </p>
          <p>
            EigenH AI is not a healthcare provider, emergency service, medical device, or substitute
            for licensed clinical judgment.
          </p>

          <h2 className="font-display pt-8 text-3xl tracking-tight text-primary">
            Administrative AI boundaries
          </h2>
          <p>EigenH AI workflows must not:</p>
          <ul className="list-disc space-y-2 ps-5">
            {boundaries.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p>
            The practice defines escalation paths for urgent, clinical, complex, or out-of-policy
            situations.
          </p>

          <h2 className="font-display pt-8 text-3xl tracking-tight text-primary">
            What we review before production
          </h2>
          <p>
            The scope of a security review depends on the approved workflow and deployment. Topics
            may include:
          </p>
          <ul className="list-disc space-y-2 ps-5">
            {reviewTopics.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p>
            This list describes review areas. It does not claim that a named certification, control,
            recovery target, or service level is available in every deployment. We confirm current
            evidence during the review.
          </p>

          <h2 className="font-display pt-8 text-3xl tracking-tight text-primary">
            Customer responsibilities
          </h2>
          <p>Organizations using EigenH AI remain responsible for:</p>
          <ul className="list-disc space-y-2 ps-5">
            {customerDuties.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <h2 className="font-display pt-8 text-3xl tracking-tight text-primary">
            Data minimization
          </h2>
          <p>
            An administrative workflow should collect only the information needed for the approved
            task. Patient information, health details, insurance identifiers, and free text do not
            belong in website analytics or public support channels.
          </p>
          <p>
            Do not send patient records, medical details, insurance information, or other PHI through
            the website contact or demo forms.
          </p>

          <h2 className="font-display pt-8 text-3xl tracking-tight text-primary">
            Where patient call data flows
          </h2>
          <p>A patient call follows one administrative path:</p>
          <ol className="list-decimal space-y-3 ps-5">
            {dataFlow.map((item) => (
              <li key={item.title}>
                <strong className="font-medium text-primary">{item.title}</strong> {item.body}
              </li>
            ))}
          </ol>
          <p>
            Data handled by the service is encrypted in transit and at rest, the production service
            runs on AWS, and the vendors in an approved environment are confirmed during the security
            review.
          </p>

          <h2 className="font-display pt-8 text-3xl tracking-tight text-primary">Data ownership</h2>
          <p>
            The practice owns its patient data. EigenH AI processes it to provide the contracted
            service, does not sell patient data, and does not use PHI for advertising. Export and
            deletion are handled under the applicable Customer Agreement and Business Associate
            Agreement.
          </p>

          <h2 className="font-display pt-8 text-3xl tracking-tight text-primary">
            Reporting a security vulnerability
          </h2>
          <p>
            Security researchers can report suspected vulnerabilities to{" "}
            <a href={`mailto:${site.email}`} className="text-primary underline decoration-primary/20 hover:decoration-primary">
              {site.email}
            </a>{" "}
            with “Security” in the subject line. We acknowledge good-faith reports, and we ask
            researchers to avoid accessing customer data while testing. A machine-readable contact
            record is published at{" "}
            <a href="/.well-known/security.txt" className="text-primary underline decoration-primary/20 hover:decoration-primary">
              /.well-known/security.txt
            </a>
            .
          </p>

          <h2 className="font-display pt-8 text-3xl tracking-tight text-primary">
            Request a security, privacy, or contract review
          </h2>
          <p>
            Tell us which workflow and systems you are evaluating. We will confirm the review path,
            share the materials currently available, and put the BAA in place during scoping.
          </p>
          <p>
            For privacy, security, contractual, or trust questions, contact{" "}
            <a href={`mailto:${site.email}`} className="text-primary underline decoration-primary/20 hover:decoration-primary">
              {site.email}
            </a>
            .
          </p>
          <p>
            EigenH AI is operated by <strong className="font-medium text-primary">{site.legalName}</strong>
            , a Delaware corporation. Its registered office at {site.address} is provided for
            corporate identification only and is not a support or operating office.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <p className="text-[13px] font-medium text-secondary">Security questions</p>
        <h2 className="font-display mt-3 text-4xl tracking-tight text-primary">
          What buyers ask before a security review
        </h2>
        <div className="mt-8">
          <Faq items={faqs} defaultOpen={0} />
        </div>
        <div className="mt-12 flex flex-wrap gap-3">
          <PrimaryPill href="/contact">Start a security review</PrimaryPill>
          <GhostPill href="/privacy-policy">Privacy Policy</GhostPill>
        </div>
      </section>
    </>
  );
}
