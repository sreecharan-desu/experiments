import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "page not found",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-24 sm:px-6">
      <p className="text-sm font-medium text-secondary">404</p>
      <h1 className="font-display mt-3 text-4xl leading-[1.05] tracking-tight text-primary sm:text-5xl">
        This page is not on the map.
      </h1>
      <Link
        href="/"
        className="mt-8 inline-flex h-11 items-center rounded-full bg-accent px-5 text-sm font-medium text-white"
      >
        Back to hackx
      </Link>
    </div>
  );
}
