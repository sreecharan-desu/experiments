"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { httpsPhotoURL, initialsForName } from "@/lib/displayName";

type Size = "xs" | "sm" | "md" | "lg";

const SIZE: Record<Size, string> = {
  xs: "h-7 w-7 text-[10px]",
  sm: "h-8 w-8 text-[11px]",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-lg",
};

export function UserAvatar({
  name,
  photoURL,
  size = "md",
  className,
}: {
  name: string;
  photoURL?: string;
  size?: Size;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  const photo = httpsPhotoURL(photoURL);
  useEffect(() => {
    setBroken(false);
  }, [photo]);
  const initial = initialsForName(name ?? "");
  const box = cn(
    "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-ink font-medium text-brand",
    SIZE[size],
    className,
  );

  if (photo && !broken) {
    return (
      // Remote academy / OAuth avatars; next/image is unnecessary at this size.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        key={photo}
        src={photo}
        alt=""
        className={cn(box, "object-cover")}
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
      />
    );
  }

  return (
    <span className={box} aria-hidden>
      {initial}
    </span>
  );
}
