import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";
import { PageHero } from "@/components/ui";
import { ContactForm } from "./form";

export const metadata: Metadata = {
  title: "Contact EigenH AI | Healthcare Practice AI",
  description:
    "Contact EigenH AI about healthcare front-desk workflows, product fit, pricing, implementation, integrations, or security review.",
};

const topics = [
  {
    title: "Product fit",
    body: "Start with the calls, appointment requests, or follow-up queue that creates the most work for your team.",
  },
  {
    title: "Implementation and integrations",
    body: "Review scheduling rules, staff handoffs, and the current availability of the connection your practice needs.",
  },
  {
    title: "Pricing and security review",
    body: "Ask about commercial fit, privacy, HIPAA compliance, or the material needed for an internal evaluation.",
  },
];

export default function ContactPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-24 pt-14 sm:px-6">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.05fr]">
        <div>
          <PageHero
            title="Tell us what your practice needs to move forward"
            dek="Ask about product fit, pricing, implementation, integrations, or a security review. We will route the conversation to the right person."
          />
          <ul className="mt-10 space-y-4">
            {topics.map((item) => (
              <li key={item.title} className="rounded-2xl border border-primary/[0.06] bg-card p-5">
                <h2 className="font-display text-xl tracking-tight text-primary">{item.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-secondary">{item.body}</p>
              </li>
            ))}
          </ul>
          <div className="mt-10 space-y-6">
            <div>
              <p className="text-[13px] font-medium text-secondary">Direct Inquiry</p>
              <p className="mt-2 text-sm text-primary">Support</p>
              <a href={site.phoneHref} className="mt-1 block text-sm text-primary/50 hover:text-primary">
                {site.phone}
              </a>
            </div>
            <div>
              <p className="text-[13px] font-medium text-secondary">Contact</p>
              <h2 className="font-display mt-2 text-xl tracking-tight text-primary">Sales inquiries</h2>
              <p className="mt-2 text-sm text-secondary">
                Ask about fit, pricing, implementation, integrations, or a security review.
              </p>
              <h2 className="font-display mt-6 text-xl tracking-tight text-primary">
                Product walkthrough
              </h2>
              <p className="mt-2 text-sm text-secondary">
                See how EigenH AI answers calls, schedules appointments, and runs recall.
              </p>
            </div>
            <div>
              <p className="text-[13px] font-medium text-secondary">Registered corporate office</p>
              <p className="mt-2 text-sm font-medium text-primary">{site.legalName}</p>
              <p className="mt-1 text-sm leading-relaxed text-secondary">{site.address}</p>
              <p className="mt-2 text-sm text-secondary">{site.addressNote}</p>
            </div>
          </div>
        </div>
        <div>
          <h2 className="font-display text-3xl tracking-tight text-primary">
            Contact the EigenH AI team
          </h2>
          <div className="mt-8">
            <ContactForm />
          </div>
          <p className="mt-6 text-sm leading-relaxed text-secondary">
            Please do not submit medical information, patient records, insurance information, or other
            PHI through this form.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-secondary">
            By submitting this form, you acknowledge our{" "}
            <Link href="/privacy-policy" className="text-primary hover:underline">
              Privacy Policy
            </Link>{" "}
            and agree to be contacted by the EigenH AI team.
          </p>
        </div>
      </div>
    </section>
  );
}
