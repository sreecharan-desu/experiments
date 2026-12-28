"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { GhostPill, PrimaryPill } from "@/components/pills";
import { cn } from "@/lib/cn";

type Card = { id: string; title: string; lines: string[]; updated?: boolean };

type Beat = {
  speaker: "Avery" | "Caller";
  text: string;
  cards?: Card[];
  actions?: string[];
};

const beats: Beat[] = [
  {
    speaker: "Avery",
    text: "Thanks for calling EigenH Dental Office, this is Avery. How can I help you today?",
  },
  {
    speaker: "Caller",
    text: "Hi Avery. Um, I've had a really bad toothache for the past couple of days — it's this back tooth and it's been throbbing. I was hoping to come in and get it looked at.",
    cards: [{ id: "request", title: "Request Type", lines: ["Appointment", "Toothache"] }],
  },
  {
    speaker: "Avery",
    text: "Oh no, I'm sorry. Let's get you in to have it checked. Have you been to EigenH Dental before, or is this your first visit?",
  },
  {
    speaker: "Caller",
    text: "No, this'd be my first time.",
    cards: [{ id: "patient", title: "Patient", lines: ["New patient"] }],
  },
  {
    speaker: "Avery",
    text: "Okay, we'll set you up as a new patient. The soonest I can see you is today at 5:15 this evening — does that work?",
    cards: [{ id: "time", title: "Appointment Time", lines: ["Today / 5:15 PM EST"] }],
  },
  {
    speaker: "Caller",
    text: "Yeah, 5:15 works for me.",
  },
  {
    speaker: "Avery",
    text: "Great. Can I get your first and last name?",
  },
  {
    speaker: "Caller",
    text: "Sure, it's Marcus Bennett. And do you take Cigna? I've got a Cigna PPO.",
    cards: [
      { id: "patient", title: "Patient", lines: ["Marcus Bennett", "New patient"], updated: true },
      { id: "insurance", title: "Insurance", lines: ["Cigna PPO"] },
    ],
  },
  {
    speaker: "Avery",
    text: "Good news, Marcus — we're in-network with Cigna PPO. Your exam and X-rays are fully covered, and if you end up needing a filling, that's usually around a forty-five dollar copay.",
    cards: [
      { id: "insurance", title: "Insurance", lines: ["Cigna PPO", "In-network"], updated: true },
      { id: "estimate", title: "Estimate", lines: ["Possible filling", "~$45 copay"] },
    ],
  },
  {
    speaker: "Caller",
    text: "Oh, okay, that's not bad at all.",
  },
  {
    speaker: "Avery",
    text: "Glad to hear it. Could I also grab your date of birth to start your chart?",
  },
  {
    speaker: "Caller",
    text: "It's — oh wait, actually, could we do tomorrow morning instead? Something just came up for tonight.",
  },
  {
    speaker: "Avery",
    text: "Absolutely, no problem. I've got a 9:30 opening tomorrow morning, so I'll switch you over to that. You're all set.",
    cards: [
      {
        id: "time",
        title: "Appointment Time",
        lines: ["Tomorrow / 9:30 AM EST"],
        updated: true,
      },
    ],
  },
  {
    speaker: "Caller",
    text: "Perfect. Anything I should do before I come in?",
  },
  {
    speaker: "Avery",
    text: "I'll text you a link to our new-patient form so you can fill it out ahead of time, and you'll get a confirmation with the address and parking info shortly.",
    actions: [
      "New-patient form link texted to patient",
      "Appointment added to schedule",
      "Front desk notified by email",
    ],
  },
  {
    speaker: "Caller",
    text: "Sounds good, thanks so much.",
  },
  {
    speaker: "Avery",
    text: "You're very welcome, Marcus. We'll see you tomorrow at 9:30 — and try to take it easy on that tooth until then. Take care!",
  },
];

const chips = [
  "Appointment scheduled",
  "Coverage confirmed",
  "Rescheduled on request",
  "Form + schedule updated",
];

export function DemoSimulator() {
  const [phase, setPhase] = useState<"start" | "preload" | "play" | "end">("start");
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const [cards, setCards] = useState<Card[]>([]);
  const [actions, setActions] = useState<string[]>([]);
  const [lines, setLines] = useState<Beat[]>([]);

  useEffect(() => {
    if (phase !== "preload") return;
    const id = window.setTimeout(() => setPhase("play"), 1400);
    return () => window.clearTimeout(id);
  }, [phase]);

  useEffect(() => {
    if (phase !== "play" || paused) return;
    if (step >= beats.length) {
      const id = window.setTimeout(() => setPhase("end"), 900);
      return () => window.clearTimeout(id);
    }
    const beat = beats[step];
    const id = window.setTimeout(() => {
      setLines((prev) => [...prev, beat]);
      if (beat.cards) {
        setCards((prev) => {
          const next = [...prev];
          for (const card of beat.cards ?? []) {
            const i = next.findIndex((c) => c.id === card.id);
            if (i >= 0) next[i] = card;
            else next.push(card);
          }
          return next;
        });
      }
      if (beat.actions) setActions(beat.actions);
      setStep((s) => s + 1);
    }, step === 0 ? 400 : 2200);
    return () => window.clearTimeout(id);
  }, [phase, paused, step]);

  const reset = () => {
    setPhase("start");
    setStep(0);
    setPaused(false);
    setCards([]);
    setActions([]);
    setLines([]);
  };

  if (phase === "start") {
    return (
      <section className="mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-4 py-24 text-center sm:px-6">
        <p className="text-sm font-medium text-primary">
          Eigen<span className="text-accent">H</span> · Reach
        </p>
        <h1 className="sr-only">Interactive Live Voice Demo: EigenH AI Front Desk</h1>
        <h2 className="font-display mt-4 text-4xl tracking-tight text-primary sm:text-5xl">
          EigenH Reach live call
        </h2>
        <p className="mt-4 max-w-xl text-pretty text-lg text-secondary">
          See how an AI-powered front desk handles a real dental office call — end to end.
        </p>
        <button
          type="button"
          aria-label="Start live demo"
          onClick={() => setPhase("preload")}
          className="mt-10 size-24 rounded-full bg-primary text-background transition-transform hover:scale-105 active:scale-95"
        >
          ▶
        </button>
        <p className="mt-4 text-sm text-secondary">Tap to play · audio demo, about 90 seconds</p>
      </section>
    );
  }

  if (phase === "preload") {
    return (
      <section className="mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-4 py-24 text-center sm:px-6">
        <h1 className="sr-only">Interactive Live Voice Demo: EigenH AI Front Desk</h1>
        <p className="text-sm text-secondary">Incoming patient call detected...</p>
        <p className="mt-3 text-sm text-secondary">Reach picked up by EigenH receptionist...</p>
      </section>
    );
  }

  if (phase === "end") {
    return (
      <section className="mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-4 py-24 text-center sm:px-6">
        <p className="text-sm font-medium text-primary">EigenH Reach</p>
        <h2 className="font-display mt-4 text-4xl tracking-tight text-primary sm:text-5xl">
          Call handled end-to-end
        </h2>
        <p className="mt-4 max-w-xl text-pretty text-lg text-secondary">
          Avery scheduled the appointment, confirmed in-network coverage, estimated the copay,
          rescheduled on request, and triggered follow-up actions — no human needed.
        </p>
        <ul className="mt-6 flex flex-wrap justify-center gap-2">
          {chips.map((chip) => (
            <li
              key={chip}
              className="rounded-full border border-primary/10 px-3 py-1 text-sm text-secondary"
            >
              {chip}
            </li>
          ))}
        </ul>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <PrimaryPill href="/book-demo">Book a pilot</PrimaryPill>
          <button
            type="button"
            onClick={reset}
            className="relative isolate inline-flex h-11 shrink-0 items-center justify-center rounded-full px-5 text-sm font-medium text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.22)]"
          >
            Watch again
          </button>
          <GhostPill href="/">Back to EigenH AI</GhostPill>
        </div>
      </section>
    );
  }

  const current = lines[lines.length - 1];

  return (
    <section className="mx-auto max-w-7xl px-4 pb-24 pt-10 sm:px-6">
      <h1 className="sr-only">Interactive Live Voice Demo: EigenH AI Front Desk</h1>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-primary">EigenH Dental Office · Front Desk</p>
          <p className="mt-1 flex items-center gap-2 text-xs uppercase tracking-wider text-secondary">
            <span className="size-1.5 animate-pulse rounded-full bg-live" />
            LIVE
          </p>
        </div>
        <div className="flex items-center gap-3">
          <p className="text-xs text-secondary">Powered by EigenH Reach</p>
          <Link href="/" aria-label="Back to EigenH AI site" className="text-sm text-primary/50 hover:text-primary">
            Back to site
          </Link>
          <button
            type="button"
            aria-label={`${paused ? "Resume" : "Pause"} demo at step ${step}`}
            onClick={() => setPaused((v) => !v)}
            className="h-9 rounded-full px-4 text-sm font-medium text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.22)]"
          >
            {paused ? "Resume" : "Pause"}
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-2xl border border-primary/[0.06] bg-card p-5">
          <p className="text-sm text-secondary">
            {current ? `${current.speaker} speaking` : null}
          </p>
          <ol className="mt-6 space-y-4">
            {lines.map((line, i) => (
              <li key={`${line.speaker}-${i}`}>
                <p className="text-xs font-medium uppercase tracking-wider text-secondary">
                  {line.speaker}
                </p>
                <p
                  className={cn(
                    "mt-1 text-sm leading-relaxed",
                    line.speaker === "Avery" ? "text-primary" : "text-secondary",
                  )}
                >
                  {line.text}
                </p>
              </li>
            ))}
          </ol>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-primary/[0.06] bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-primary">Captured live</p>
              <span className="rounded-full border border-primary/10 px-2 py-0.5 text-[11px] text-secondary">
                {cards.length === 1 ? "1 detail" : `${cards.length} details`}
              </span>
            </div>
            {cards.length === 0 ? (
              <p className="mt-4 text-sm text-secondary">
                Listening — Avery will extract details as the call unfolds…
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {cards.map((card) => (
                  <li key={card.id} className="rounded-xl bg-background px-3 py-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs uppercase tracking-wider text-secondary">{card.title}</p>
                      {card.updated ? (
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] text-primary">
                          Updated
                        </span>
                      ) : null}
                    </div>
                    {card.lines.map((line) => (
                      <p key={line} className="mt-1 text-sm text-primary">
                        {line}
                      </p>
                    ))}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="rounded-2xl border border-primary/[0.06] bg-card p-5">
            <p className="text-sm font-medium text-primary">Actions triggered</p>
            {actions.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {actions.map((action) => (
                  <li key={action} className="text-sm text-primary">
                    {action}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
