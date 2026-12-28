"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPartyAudio } from "@/lib/audio";
import { InviteDoor } from "@/components/invite-door";
import { PartyRoom } from "@/components/party-room";

type Spark = { id: number; x: number; y: number };
type Confetti = { id: number; x: number; color: string; delay: number; dur: number };

const CONFETTI_COLORS = ["#d4b36a", "#e38a7a", "#8b5cf6", "#f4e8d4", "#7dd3fc"];

export function PartyNight() {
  const audio = useMemo(() => createPartyAudio(), []);
  const [name, setName] = useState("");
  const [inside, setInside] = useState(false);
  const [muted, setMuted] = useState(false);
  const [dancing, setDancing] = useState(false);
  const [poured, setPoured] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [sparks, setSparks] = useState<Spark[]>([]);
  const [confetti, setConfetti] = useState<Confetti[]>([]);
  const sparkId = useRef(0);
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const forGuest = params.get("for");
    if (forGuest) setName(forGuest);
  }, []);

  useEffect(() => {
    return () => audio.stop();
  }, [audio]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  function burst() {
    setConfetti(
      Array.from({ length: 48 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length] ?? "#d4b36a",
        delay: Math.random() * 0.4,
        dur: 2.4 + Math.random() * 1.6,
      })),
    );
    window.setTimeout(() => setConfetti([]), 4200);
  }

  async function enter() {
    const guest = name.trim();
    if (!guest) return;
    setInside(true);
    burst();
    try {
      await audio.start();
      setToast(`welcome in, ${guest}. I saved you a corner.`);
    } catch {
      setToast("unmute your browser if you want the room to breathe");
    }
  }

  function onMove(event: React.MouseEvent) {
    cursorRef.current?.style.setProperty(
      "transform",
      `translate3d(${event.clientX}px, ${event.clientY}px, 0)`,
    );
    sparkId.current += 1;
    const id = sparkId.current;
    setSparks((prev) => [...prev.slice(-18), { id, x: event.clientX, y: event.clientY }]);
    window.setTimeout(() => {
      setSparks((prev) => prev.filter((spark) => spark.id !== id));
    }, 420);
  }

  return (
    <div onMouseMove={onMove}>
      <div className="sparkle-cursor" ref={cursorRef} />
      {sparks.map((spark) => (
        <span
          key={spark.id}
          className="spark-dot"
          style={{ left: spark.x, top: spark.y }}
        />
      ))}
      <div className="grain" />
      <div className="vignette" />

      {inside ? (
        <PartyRoom
          guestName={name.trim()}
          muted={muted}
          dancing={dancing}
          poured={poured}
          getEnergy={audio.getEnergy}
          onMute={() => {
            const next = !muted;
            setMuted(next);
            audio.setMuted(next);
          }}
          onDance={() => {
            setDancing((value) => !value);
            setToast(
              dancing
                ? "the floor will wait."
                : "that's you — gold outline, can't miss it.",
            );
          }}
          onPour={(drink) => {
            setPoured(drink);
            setToast(`cheers, ${name.trim()}. ${drink}.`);
            burst();
          }}
        />
      ) : (
        <InviteDoor name={name} onName={setName} onEnter={() => void enter()} />
      )}

      {toast ? <div className="toast">{toast}</div> : null}

      <div className="confetti">
        {confetti.map((piece) => (
          <i
            key={piece.id}
            style={{
              left: `${piece.x}vw`,
              background: piece.color,
              animationDuration: `${piece.dur}s`,
              animationDelay: `${piece.delay}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
