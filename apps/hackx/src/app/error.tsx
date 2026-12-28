"use client";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-24 sm:px-6">
      <p className="text-sm font-medium text-secondary">Something broke</p>
      <h1 className="font-display mt-3 text-4xl tracking-tight text-primary">Couldn’t load that page.</h1>
      <p className="mt-4 text-base leading-relaxed text-secondary">Try again, or go back to the home page.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex h-11 items-center rounded-full bg-accent px-5 text-sm font-medium text-white"
        >
          Try again
        </button>
        <a
          href="/"
          className="inline-flex h-11 items-center rounded-full px-5 text-sm font-medium text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.16)]"
        >
          Home
        </a>
      </div>
    </div>
  );
}
