"use client";

import { useEffect, useRef } from "react";

const DRINKS = [
  { name: "Midnight Negroni", note: "bitter, like a good decision" },
  { name: "Gold Rush", note: "honey, whiskey, a little too honest" },
  { name: "House pour", note: "I wrote your name on the napkin" },
  { name: "Something sparkling", note: "always a good idea" },
] as const;

const HOUSE_GUESTS = [
  { name: "Arjun", note: "brought the aux" },
  { name: "Meera", note: "already dancing" },
  { name: "Kabir", note: "mixing something dangerous" },
  { name: "Ananya", note: "on the balcony, maybe" },
  { name: "Dev", note: "five more minutes" },
  { name: "Priya", note: "took over the kitchen" },
] as const;

const POLAROIDS = [
  { caption: "the kitchen is the dance floor", hue: "28deg" },
  { caption: "don't check the time", hue: "300deg" },
  { caption: "one more song", hue: "200deg" },
  { caption: "you, walking in", hue: "50deg" },
] as const;

const DANCERS = [
  { left: "8%", delay: "0s", anim: "dance-1", h: 120 },
  { left: "18%", delay: "0.2s", anim: "dance-2", h: 100 },
  { left: "28%", delay: "0.4s", anim: "dance-3", h: 130 },
  { left: "40%", delay: "0.1s", anim: "dance-1", h: 108 },
  { left: "52%", delay: "0.35s", anim: "dance-2", h: 118 },
  { left: "63%", delay: "0.15s", anim: "dance-3", h: 96 },
  { left: "74%", delay: "0.45s", anim: "dance-1", h: 124 },
  { left: "85%", delay: "0.05s", anim: "dance-2", h: 110 },
] as const;

type PartyRoomProps = {
  guestName: string;
  muted: boolean;
  dancing: boolean;
  poured: string | null;
  getEnergy: () => number;
  onMute: () => void;
  onDance: () => void;
  onPour: (name: string) => void;
};

export function PartyRoom({
  guestName,
  muted,
  dancing,
  poured,
  getEnergy,
  onMute,
  onDance,
  onPour,
}: PartyRoomProps) {
  const roomRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      roomRef.current?.style.setProperty("--energy", String(getEnergy()));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [getEnergy]);

  return (
    <section ref={roomRef} className="room enter-flash">
      <div className="haze" />
      <div className="beam beam-a" />
      <div className="beam beam-b" />
      <div className="beam beam-c" />
      <div className="disco" aria-hidden />

      <svg className="fairy" viewBox="0 0 1200 90" preserveAspectRatio="none">
        <path
          d="M0 28 Q 150 70 300 24 T 600 32 T 900 20 T 1200 40"
          fill="none"
          stroke="rgba(244,232,212,0.28)"
          strokeWidth="1.2"
        />
      </svg>
      {Array.from({ length: 14 }, (_, i) => (
        <span
          key={i}
          className="fairy-bulb"
          style={{
            left: `${6 + i * 6.8}%`,
            animationDelay: `${i * 0.18}s`,
          }}
        />
      ))}

      <div className="floor" />

      <div className="crowd" aria-hidden>
        {DANCERS.map((dancer) => (
          <span
            key={dancer.left}
            className={`dancer ${dancer.anim}`}
            style={{
              left: dancer.left,
              height: dancer.h,
              animationDelay: dancer.delay,
            }}
          />
        ))}
        {dancing ? (
          <span
            className="dancer dance-1 you-dancer"
            style={{ left: "46%", height: 126 }}
            title="that's you"
          />
        ) : null}
      </div>

      <div className="stage">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="pill">
            <span className="eq" aria-hidden>
              <span />
              <span />
              <span />
              <span />
              <span />
            </span>
            {muted ? "the room went quiet" : "floor still sticky"}
          </div>
          <p className="font-serif text-sm text-[#f4e8d4]/70">
            {guestName}, you made it. I told them you would.
          </p>
          <div className="flex gap-2">
            <button className="icon-btn" type="button" onClick={onMute}>
              {muted ? "sound on" : "mute"}
            </button>
            <button className="icon-btn" type="button" onClick={onDance}>
              {dancing ? "catch your breath" : "get on the floor"}
            </button>
          </div>
        </header>

        <div className="mt-10 text-center">
          <p className="kicker">sreecharan&apos;s house · you&apos;re inside</p>
          <h1 className="font-display mt-3 text-4xl font-bold tracking-tight sm:text-6xl">
            the night already
            <br />
            started without you.
            <span className="text-[#d4b36a]"> good.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-[46ch] text-[#f4e8d4]/65">
            Shoes optional. Kitchen is the dance floor. If you need air, the
            balcony is a rumor — stay.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <div className="glass p-5">
            <p className="kicker">the bar</p>
            <h2 className="font-serif mt-2 text-2xl">What are you having?</h2>
            <div className="mt-4 grid gap-2">
              {DRINKS.map((drink) => (
                <button
                  key={drink.name}
                  className={`drink ${poured === drink.name ? "is-poured" : ""}`}
                  type="button"
                  onClick={() => onPour(drink.name)}
                >
                  <span className="font-display block text-sm font-semibold tracking-wide">
                    {drink.name}
                  </span>
                  <span className="text-xs text-[#f4e8d4]/55">{drink.note}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="glass p-5">
            <p className="kicker">who&apos;s here</p>
            <h2 className="font-serif mt-2 text-2xl">The room knows you now</h2>
            <div className="mt-4">
              <div className="guest-chip">
                <span className="font-medium text-[#d4b36a]">{guestName}</span>
                <span className="text-[#f4e8d4]/45">just walked in</span>
              </div>
              {HOUSE_GUESTS.map((guest) => (
                <div className="guest-chip" key={guest.name}>
                  <span>{guest.name}</span>
                  <span className="text-[#f4e8d4]/45">{guest.note}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10">
          <p className="kicker mb-4">from the fridge door</p>
          <div className="flex gap-4 overflow-x-auto pb-4">
            {POLAROIDS.map((shot, i) => (
              <figure
                key={shot.caption}
                className="polaroid"
                style={{ "--tilt": `${i % 2 === 0 ? -4 : 5}deg` } as React.CSSProperties}
              >
                <div
                  className="polaroid-shot"
                  style={{
                    background: `linear-gradient(${140 + i * 20}deg, hsl(${shot.hue} 40% 18%), hsl(${shot.hue} 50% 8%))`,
                  }}
                />
                <figcaption className="font-serif mt-2 text-center text-[13px]">
                  {shot.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>

        <p className="mt-8 text-center text-sm text-[#f4e8d4]/40">
          don&apos;t go home yet. the good hour just started.
        </p>
      </div>
    </section>
  );
}
