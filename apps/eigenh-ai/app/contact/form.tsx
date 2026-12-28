"use client";

import Link from "next/link";
import { site } from "@/lib/site";

const field =
  "mt-1 h-11 w-full rounded-lg border border-primary/15 bg-background px-3 text-sm text-primary placeholder:text-secondary";

export function ContactForm() {
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const lines = [
      `First Name: ${data.get("first_name") || ""}`,
      `Last Name: ${data.get("last_name") || ""}`,
      `Work Email: ${data.get("email") || ""}`,
      `Mobile Phone: ${data.get("phone") || ""}`,
      `Practice/Organization: ${data.get("organization") || ""}`,
      `Role: ${data.get("role") || ""}`,
      `Practice Size: ${data.get("team_size") || ""}`,
      `What would you like to evaluate?: ${data.get("message") || ""}`,
      `SMS consent: ${data.get("sms_opt_in") === "on" ? "yes" : "no"}`,
    ];
    window.location.href = `mailto:${site.email}?subject=${encodeURIComponent("Sales inquiry")}&body=${encodeURIComponent(lines.join("\n"))}`;
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-primary">
          First Name <span className="font-normal text-secondary">(Optional)</span>
          <input name="first_name" className={field} />
        </label>
        <label className="block text-sm font-medium text-primary">
          Last Name <span className="font-normal text-secondary">(Optional)</span>
          <input name="last_name" className={field} />
        </label>
      </div>
      <label className="block text-sm font-medium text-primary">
        Work Email *
        <input required type="email" name="email" className={field} />
      </label>
      <label className="block text-sm font-medium text-primary">
        Mobile Phone <span className="font-normal text-secondary">(Optional)</span>
        <input name="phone" type="tel" className={field} />
      </label>
      <p className="text-xs leading-relaxed text-secondary">
        US numbers only. Needed only if you opt in to text messages below — a number on its own is
        never treated as SMS consent.
      </p>
      <label className="block text-sm font-medium text-primary">
        Practice / Organization <span className="font-normal text-secondary">(Optional)</span>
        <input name="organization" className={field} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-primary">
          Role <span className="font-normal text-secondary">(Optional)</span>
          <input name="role" className={field} />
        </label>
        <label className="block text-sm font-medium text-primary">
          Practice Size <span className="font-normal text-secondary">(Optional)</span>
          <input name="team_size" className={field} />
        </label>
      </div>
      <label className="block text-sm font-medium text-primary">
        What would you like to evaluate?{" "}
        <span className="font-normal text-secondary">(Optional)</span>
        <textarea
          name="message"
          rows={5}
          className="mt-1 w-full rounded-lg border border-primary/15 bg-background px-3 py-3 text-sm text-primary placeholder:text-secondary"
        />
      </label>
      <div className="border-t border-primary/10 pt-6">
        <p className="text-[11px] font-medium uppercase tracking-wider text-secondary">
          Text messages (optional)
        </p>
        <label className="mt-3 flex items-start gap-3 text-sm leading-relaxed text-secondary">
          <input
            name="sms_opt_in"
            type="checkbox"
            className="mt-1 size-4 shrink-0 rounded border-primary/20"
          />
          <span>
            I agree to receive account notifications, onboarding and service updates, and
            support-related text messages from EigenH AI, Inc. at the mobile number I provide.
            Message frequency may vary. Message and data rates may apply. Reply STOP to opt out or
            HELP for help. Consent is not a condition of purchase. See our{" "}
            <Link href="/privacy-policy" className="text-primary hover:underline">
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link href="/terms-of-use" className="text-primary hover:underline">
              Terms of Use
            </Link>
            . We will not share your mobile information with third parties or affiliates for
            marketing or promotional purposes.
          </span>
        </label>
      </div>
      <button
        type="submit"
        className="inline-flex h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-medium text-background transition-colors duration-150 hover:opacity-90 active:scale-[0.98]"
      >
        Send inquiry
      </button>
    </form>
  );
}
