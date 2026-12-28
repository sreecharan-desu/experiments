"use client";

/**
 * Chess move sounds — CC0 wooden piece-on-board recordings.
 * Playback uses one AudioContext so a click/tap unlocks every later move,
 * including opponent moves, spectator boards, and report replay.
 * @see public/sounds/chess/SOURCES.md
 */

export type ChessSound =
  | "move"
  | "capture"
  | "check"
  | "castle"
  | "promote"
  | "end"
  | "illegal"
  | "start"
  | "nudge"
  | "pair";

const MUTE_STORAGE_KEY = "vinirji-chess-sounds-muted";
const LEGACY_STORAGE_KEY = "vinirji:sound";
const HALL_URL = "/sounds/tournament/hall.mp3?v=cue1";

const SOUND_URLS: Record<ChessSound, string> = {
  move: "/sounds/chess/move.mp3?v=wood2",
  capture: "/sounds/chess/capture.mp3?v=wood2",
  check: "/sounds/chess/check.mp3?v=wood2",
  castle: "/sounds/chess/castle.mp3?v=wood2",
  promote: "/sounds/chess/promotion.mp3?v=wood2",
  end: "/sounds/chess/game-end.mp3?v=amb1",
  illegal: "/sounds/chess/illegal.mp3?v=wood2",
  start: "/sounds/tournament/board.mp3?v=cue2",
  nudge: "/sounds/tournament/round.mp3?v=cue1",
  pair: "/sounds/tournament/pair.mp3?v=cue1",
};

const SOUND_VOLUMES: Record<ChessSound, number> = {
  move: 0.74,
  capture: 0.82,
  check: 0.76,
  castle: 0.74,
  promote: 0.76,
  end: 0.78,
  illegal: 0.6,
  start: 0.92,
  nudge: 0.5,
  pair: 0.5,
};

type WindowAudio = Window & {
  webkitAudioContext?: typeof AudioContext;
};

let ctx: AudioContext | null = null;
const buffers = new Map<string, AudioBuffer>();
const loading = new Map<string, Promise<AudioBuffer | null>>();
let muted = false;
let hallWanted = false;
let hallSource: AudioBufferSourceNode | null = null;
const listeners = new Set<() => void>();

function readStoredMuted(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const stored = localStorage.getItem(MUTE_STORAGE_KEY);
    if (stored === "1") return true;
    if (stored === "0") return false;
    return localStorage.getItem(LEGACY_STORAGE_KEY) === "off";
  } catch {
    return false;
  }
}

if (typeof window !== "undefined") {
  muted = readStoredMuted();
}

function notifyListeners() {
  listeners.forEach((cb) => cb());
}

export function subscribeSoundState(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function isMuted(): boolean {
  return muted;
}

export function isSoundEnabled(): boolean {
  return !muted;
}

export function setMuted(value: boolean): void {
  muted = value;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, value ? "1" : "0");
    } catch {
      /* ignore quota / private mode */
    }
  }
  if (value) stopHall();
  else void syncHall();
  notifyListeners();
}

export function setSoundEnabled(enabled: boolean): void {
  setMuted(!enabled);
}

export function toggleMuted(): boolean {
  setMuted(!muted);
  return muted;
}

function createContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (ctx) return ctx;
  const AC = window.AudioContext || (window as WindowAudio).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  ctx.addEventListener("statechange", () => {
    if (ctx?.state === "running") void syncHall();
  });
  return ctx;
}

function getContext(): AudioContext | null {
  return ctx;
}

async function loadBuffer(url: string): Promise<AudioBuffer | null> {
  const hit = buffers.get(url);
  if (hit) return hit;
  const pending = loading.get(url);
  if (pending) return pending;

  const task = (async () => {
    const audio = getContext();
    if (!audio) return null;
    const res = await fetch(url);
    if (!res.ok) return null;
    const bytes = await res.arrayBuffer();
    const buffer = await audio.decodeAudioData(bytes.slice(0));
    buffers.set(url, buffer);
    return buffer;
  })()
    .catch(() => null)
    .finally(() => {
      loading.delete(url);
    });

  loading.set(url, task);
  return task;
}

function startSource(buffer: AudioBuffer, volume: number, loop = false): AudioBufferSourceNode | null {
  const audio = getContext();
  if (!audio || audio.state !== "running") return null;
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.loop = loop;
  const gain = audio.createGain();
  gain.gain.value = volume;
  source.connect(gain);
  gain.connect(audio.destination);
  source.start(0);
  return source;
}

function playHtmlFallback(url: string, volume: number) {
  const node = new Audio(url);
  node.volume = volume;
  void node.play().catch(() => {
    /* still blocked until a later gesture */
  });
}

function playUrl(url: string, volume: number) {
  if (typeof window === "undefined" || muted) return;
  const audio = getContext();
  if (!audio) {
    playHtmlFallback(url, volume);
    return;
  }

  void (async () => {
    if (audio.state === "suspended") {
      try {
        await audio.resume();
      } catch {
        playHtmlFallback(url, volume);
        return;
      }
    }
    if (audio.state !== "running" || muted) return;
    const buffer = await loadBuffer(url);
    if (!buffer || muted) return;
    if (!startSource(buffer, volume)) playHtmlFallback(url, volume);
  })();
}

export function preloadSounds(): void {
  if (typeof window === "undefined") return;
  const audio = getContext();
  if (!audio) return;
  void Promise.all([
    ...(Object.values(SOUND_URLS) as string[]).map((url) => loadBuffer(url)),
    loadBuffer(HALL_URL),
  ]);
}

export function unlockAudio(): void {
  if (typeof window === "undefined") return;
  const audio = createContext();
  if (!audio) return;
  if (audio.state === "suspended") {
    void audio.resume().then(() => {
      preloadSounds();
      void syncHall();
    });
  } else {
    preloadSounds();
    void syncHall();
  }
}

function stopHall() {
  try {
    hallSource?.stop();
  } catch {
    /* already stopped */
  }
  hallSource = null;
}

async function syncHall() {
  if (!hallWanted || muted) {
    stopHall();
    return;
  }
  const audio = getContext();
  if (!audio) return;
  if (audio.state === "suspended") {
    try {
      await audio.resume();
    } catch {
      return;
    }
  }
  if (audio.state !== "running") return;
  if (hallSource) return;
  const buffer = await loadBuffer(HALL_URL);
  if (!buffer || !hallWanted || muted) return;
  const source = startSource(buffer, 0.11, true);
  if (!source) return;
  hallSource = source;
  source.onended = () => {
    if (hallSource === source) hallSource = null;
  };
}

export function setHallAmbience(on: boolean): void {
  hallWanted = on;
  if (!on) stopHall();
  else {
    unlockAudio();
    void syncHall();
  }
}

if (typeof window !== "undefined") {
  const onGesture = () => unlockAudio();
  window.addEventListener("pointerdown", onGesture, { capture: true, passive: true });
  window.addEventListener("touchstart", onGesture, { capture: true, passive: true });
  window.addEventListener("keydown", onGesture, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && ctx?.state === "suspended") {
      void ctx.resume();
    }
  });
}

export function playSound(sound: ChessSound): void {
  playUrl(SOUND_URLS[sound], SOUND_VOLUMES[sound]);
}

/** Picks the right voice for a completed chess.js move. */
export function playMoveResultSound(
  move: {
    captured?: string;
    promotion?: string;
    san?: string;
    flags?: string;
  },
  opts: { check?: boolean; gameOver?: boolean } = {},
): void {
  if (move.promotion) return playSound("promote");
  if (opts.gameOver) return playSound("end");
  if (opts.check) return playSound("check");
  if (move.flags?.includes("c") || move.flags?.includes("e") || move.captured) {
    return playSound("capture");
  }
  if (move.flags?.includes("k") || move.flags?.includes("q") || move.san?.includes("O-O")) {
    return playSound("castle");
  }
  playSound("move");
}

export function playMoveSound(): void {
  playSound("move");
}

export function playCaptureSound(): void {
  playSound("capture");
}
