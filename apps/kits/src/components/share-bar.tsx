"use client";

import { useCallback, useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";

type ShareBarProps = {
  url: string;
  title: string;
  tweetText: string;
  linkedInText?: string;
  className?: string;
  compact?: boolean;
};

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function ShareBar({
  url,
  title,
  tweetText,
  linkedInText,
  className,
  compact = false,
}: ShareBarProps) {
  const [copied, setCopied] = useState(false);

  const copyLink = useCallback(async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [url]);

  const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}&url=${encodeURIComponent(url)}`;
  const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;

  return (
    <div
      className={cn(
        "rounded-[14px] border border-line bg-surface p-4",
        className
      )}
    >
      {!compact && (
        <div className="mb-3 flex items-center gap-2">
          <Share2 className="h-4 w-4 text-muted" strokeWidth={1.75} />
          <p className="text-[13px] font-semibold text-ink">Share {title}</p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <a
          href={tweetUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary btn-sm inline-flex rounded-lg"
        >
          <XIcon className="h-3.5 w-3.5" />
          Post on X
        </a>
        <a
          href={linkedInUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary btn-sm inline-flex rounded-lg"
        >
          <LinkedInIcon className="h-3.5 w-3.5" />
          LinkedIn
        </a>
        <button
          type="button"
          onClick={copyLink}
          className="btn-secondary btn-sm inline-flex rounded-lg"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-positive" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy link
            </>
          )}
        </button>
      </div>
      {linkedInText && !compact && (
        <p className="mt-3 text-[11px] leading-relaxed text-muted-2">
          {linkedInText}
        </p>
      )}
    </div>
  );
}
