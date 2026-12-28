"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useSyncExternalStore } from "react";
import { isMuted, playSound, subscribeSoundState, toggleMuted, unlockAudio } from "@/lib/moveSound";
import { cn } from "@/lib/cn";

export function SoundToggle({ className }: { className?: string }) {
  const muted = useSyncExternalStore(subscribeSoundState, isMuted, () => false);

  return (
    <button
      type="button"
      className={cn(
        "inline-flex h-11 items-center justify-center gap-1.5 rounded-pill px-2 text-ink hover:bg-brand/40",
        muted ? "w-auto min-w-11" : "w-11",
        className,
      )}
      onClick={() => {
        unlockAudio();
        const nowMuted = toggleMuted();
        if (!nowMuted) playSound("move");
      }}
      title={muted ? "Sound is off — click to hear moves" : "Mute move sounds"}
      aria-label={muted ? "Unmute move sounds" : "Mute move sounds"}
      aria-pressed={muted}
    >
      {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      {muted ? <span className="pr-1 text-[11px] font-semibold">Sound off</span> : null}
    </button>
  );
}
