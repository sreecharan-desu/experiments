import Link from "next/link";
import { auth } from "@/auth";
import { COURSES, isCourseId } from "@/lib/courses";
import { canAccessCourse } from "@/lib/entitlements";
import { pageMetadata } from "@/lib/seo";
import { getWhatsAppInvite } from "@/lib/whatsapp";
import { WhatsAppCta } from "@/components/whatsapp-cta";

export const metadata = pageMetadata({
  title: "you're in",
  description: "After a successful payment, course access is on the email you signed in with.",
  path: "/success",
  noIndex: true,
});

export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ course?: string; payment?: string }>;
}) {
  const params = await searchParams;
  const course = isCourseId(params.course) ? COURSES[params.course] : null;
  const verified = Boolean(params.payment);
  const session = await auth();
  const email = session?.user?.email?.trim() ?? "";
  const owned = course ? await canAccessCourse(email, course.id) : false;
  const whatsapp = course && owned ? await getWhatsAppInvite(email, course.id) : null;

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-24 sm:px-6">
      <p className="text-sm font-medium text-secondary">{verified ? "Payment received" : "Checkout"}</p>
      <h1 className="font-display mt-3 text-4xl leading-[1.05] tracking-tight text-primary sm:text-5xl">
        {verified ? (owned || !course ? "You’re in." : "Payment received.") : "If you paid, you’re in."}
      </h1>
      <p className="mt-5 text-pretty text-lg leading-relaxed text-secondary">
        {course
          ? owned
            ? `${course.name} is in your library on this email.`
            : verified
              ? `If ${course.name} is not in the library yet, wait a few seconds and refresh, or sign in with the email you paid with.`
              : "Sign in with the email you paid with, then open the library."
          : "Your course is in the library on this email."}{" "}
        {verified ? "Keep the payment id below if something’s missing." : "Open the library to check access."}
      </p>
      {params.payment ? (
        <p className="mt-6 font-mono text-sm text-primary">{params.payment}</p>
      ) : null}
      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href={owned && course ? `/learn/${course.id}` : "/learn"}
          className="inline-flex h-11 items-center rounded-full bg-accent px-5 text-sm font-medium text-white hover:bg-accent-hover"
        >
          Open library
        </Link>
        {whatsapp ? <WhatsAppCta href={whatsapp} /> : null}
        <Link
          href="/"
          className="inline-flex h-11 items-center rounded-full px-5 text-sm font-medium text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.16)]"
        >
          Back to hackx
        </Link>
      </div>
    </div>
  );
}
