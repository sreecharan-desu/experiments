"use client";

import { AVATAR_PACK } from "@/lib/avatarPack";
import { cn } from "@/lib/cn";

export function AvatarPicker({
  value,
  onChange,
  className,
}: {
  value?: string | null;
  onChange: (src: string) => void;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <p className="text-eyebrow text-muted">Choose an avatar</p>
      <ul className="grid grid-cols-6 gap-2 sm:grid-cols-8 md:grid-cols-9">
        {AVATAR_PACK.map((avatar) => {
          const selected = value === avatar.src;
          return (
            <li key={avatar.id}>
              <button
                type="button"
                onClick={() => onChange(avatar.src)}
                aria-label={`Avatar ${avatar.id}`}
                aria-pressed={selected}
                className={cn(
                  "block overflow-hidden rounded-control border-2 transition-transform duration-150",
                  selected
                    ? "border-ink scale-[1.04] shadow-hard-sm"
                    : "border-transparent hover:border-ink/25 hover:scale-[1.03]",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={avatar.src} alt="" className="aspect-square h-full w-full object-cover" />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
