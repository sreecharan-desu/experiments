import Link from "next/link";
import { SignInButtons } from "@/components/sign-in-buttons";

export function LearnGate({
  title,
  description,
  redirectTo,
  checkoutHref,
}: {
  title: string;
  description: string;
  redirectTo: string;
  checkoutHref?: string;
}) {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-24 sm:px-6">
      <p className="text-sm font-medium text-secondary">Course</p>
      <h1 className="mt-3 text-2xl tracking-tight text-primary">{title}</h1>
      <p className="mt-3 text-sm leading-relaxed text-secondary">{description}</p>
      <div className="mt-8 flex flex-col gap-3">
        <SignInButtons redirectTo={redirectTo} />
        {checkoutHref ? (
          <Link
            href={checkoutHref}
            className="inline-flex h-10 items-center justify-center rounded-full px-4 text-sm font-medium text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.16)]"
          >
            Enroll
          </Link>
        ) : null}
      </div>
    </div>
  );
}
