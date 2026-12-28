"use client";

type InviteDoorProps = {
  name: string;
  onName: (value: string) => void;
  onEnter: () => void;
};

export function InviteDoor({ name, onName, onEnter }: InviteDoorProps) {
  return (
    <section className="street flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="streetlamp" aria-hidden />
      <div className="door-frame" aria-hidden>
        <div className="door-glow" />
        <div className="door-handle" />
      </div>

      <form
        className="invite"
        onSubmit={(event) => {
          event.preventDefault();
          if (name.trim()) onEnter();
        }}
      >
        <div className="wax" aria-hidden>
          S
        </div>
        <p className="kicker">tonight · private list</p>
        <h1 className="font-serif mt-4 text-center text-[42px] leading-[0.95] tracking-tight sm:text-5xl">
          you&apos;re
          <br />
          invited.
        </h1>
        <p className="mx-auto mt-4 max-w-[34ch] text-center text-[15px] leading-relaxed text-[#f4e8d4]/70">
          Sreecharan left the door unlocked. The ice is already melting.
          Write your name — you&apos;re on the list.
        </p>

        <label className="mt-8 block text-center text-[10px] tracking-[0.28em] text-[#d4b36a] uppercase">
          guest
        </label>
        <input
          className="name-field"
          autoComplete="name"
          autoFocus
          placeholder="your name"
          value={name}
          onChange={(event) => onName(event.target.value)}
        />

        <button className="enter-btn" type="submit" disabled={!name.trim()}>
          come in
        </button>
        <p className="mt-3 text-center text-[11px] tracking-wide text-[#f4e8d4]/40">
          the bass is leaking through the door
        </p>
      </form>
    </section>
  );
}
