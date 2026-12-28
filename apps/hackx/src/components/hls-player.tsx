"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type Hls from "hls.js";
import {
  Check,
  Forward10,
  Maximize,
  Minimize,
  Pause,
  Play,
  Replay10,
  Theater,
  VolumeHigh,
  VolumeMute,
} from "@/components/icons";
import { useLessonPlayer } from "@/components/lesson-player-context";
import { toggleTheater, usePlayerSize } from "@/components/player-size";

type Level = { index: number; label: string };

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4];
const SKIP_SEC = 10;
const RATE_KEY = "hx-player-rate";
const IDLE_MS = 2600;

function clock(value: number) {
  if (!Number.isFinite(value) || value <= 0) return "0:00";
  const total = Math.floor(value);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, "0");
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, "0")}:${seconds}`;
  return `${minutes}:${seconds}`;
}

function railStyle(playedPct: number, bufferedPct: number) {
  return {
    backgroundImage: `linear-gradient(to right, hsl(var(--accent)) 0 ${playedPct}%, rgba(255,255,255,0.42) ${playedPct}% ${bufferedPct}%, rgba(255,255,255,0.18) ${bufferedPct}% 100%)`,
  };
}

export function HlsPlayer({
  src,
  title,
  poster,
  videoId,
  startAt = 0,
  flush = false,
}: {
  src: string;
  title: string;
  poster?: string;
  videoId?: string;
  startAt?: number;
  /** Theater mode runs edge to edge, so drop the rounding and side borders. */
  flush?: boolean;
}) {
  const shellRef = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const lastSent = useRef(0);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bridge = useLessonPlayer();
  const [playerSize] = usePlayerSize();
  const theater = playerSize === "theater";

  const [error, setError] = useState("");
  const [levels, setLevels] = useState<Level[]>([]);
  const [quality, setQuality] = useState(-1);
  const [playingLabel, setPlayingLabel] = useState("");

  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [menu, setMenu] = useState<"speed" | "quality" | null>(null);
  const [idle, setIdle] = useState(false);

  const wake = useCallback(() => {
    setIdle(false);
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => setIdle(true), IDLE_MS);
  }, []);

  useEffect(() => {
    return () => {
      if (idleTimer.current) clearTimeout(idleTimer.current);
    };
  }, []);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    let cancelled = false;
    let hls: Hls | null = null;
    let resumed = false;

    async function attach() {
      setError("");
      setLevels([]);
      setQuality(-1);
      setPlayingLabel("");
      const { default: HlsJs } = await import("hls.js");
      if (cancelled || !video) return;

      function tryResume() {
        if (resumed || startAt <= 0 || !video) return;
        const total = video.duration;
        if (!Number.isFinite(total) || total <= 1) return;
        video.currentTime = Math.min(startAt, Math.max(0, total - 2));
        resumed = true;
      }

      video.addEventListener("loadedmetadata", tryResume);

      if (HlsJs.isSupported()) {
        const instance = new HlsJs({
          startLevel: 0,
          capLevelToPlayerSize: false,
          maxBufferLength: 8,
          maxMaxBufferLength: 24,
          maxBufferSize: 12 * 1000 * 1000,
          backBufferLength: 20,
          progressive: false,
        });
        hls = instance;
        hlsRef.current = instance;
        instance.loadSource(src);
        instance.attachMedia(video);
        instance.on(HlsJs.Events.MANIFEST_PARSED, () => {
          setLevels(
            instance.levels.map((level, index) => ({
              index,
              label: level.name || (level.height ? `${level.height}p` : `Track ${index + 1}`),
            })),
          );
          tryResume();
        });
        instance.on(HlsJs.Events.LEVEL_SWITCHED, (_evt, data) => {
          const level = instance.levels[data.level];
          setPlayingLabel(level?.name || (level?.height ? `${level.height}p` : ""));
        });
        instance.on(HlsJs.Events.ERROR, (_evt, data) => {
          if (!data.fatal) return;
          if (data.type === HlsJs.ErrorTypes.NETWORK_ERROR) {
            instance.startLoad();
            return;
          }
          if (data.type === HlsJs.ErrorTypes.MEDIA_ERROR) {
            instance.recoverMediaError();
            return;
          }
          setError("This recording could not start. Try again in a moment.");
        });
        return;
      }

      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = src;
        return;
      }

      setError("This browser cannot play HLS. Try Chrome, Firefox, or Safari.");
    }

    void attach();
    return () => {
      cancelled = true;
      hlsRef.current = null;
      hls?.destroy();
    };
  }, [src, startAt]);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;

    const syncBuffered = () => {
      const ranges = video.buffered;
      if (!ranges.length) return;
      setBufferedEnd(ranges.end(ranges.length - 1));
    };
    const onTime = () => {
      setCurrent(video.currentTime);
      syncBuffered();
    };
    const onMeta = () => {
      setDuration(Number.isFinite(video.duration) ? video.duration : 0);
      video.playbackRate = rate;
    };
    const onPlay = () => {
      setPlaying(true);
      setStarted(true);
    };
    const onPause = () => setPlaying(false);
    const onWaiting = () => setWaiting(true);
    const onPlaying = () => {
      setWaiting(false);
      setPlaying(true);
    };
    const onVolume = () => {
      setVolume(video.volume);
      setMuted(video.muted);
    };
    const onRate = () => setRate(video.playbackRate);

    video.addEventListener("timeupdate", onTime);
    video.addEventListener("progress", syncBuffered);
    video.addEventListener("loadedmetadata", onMeta);
    video.addEventListener("durationchange", onMeta);
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    video.addEventListener("waiting", onWaiting);
    video.addEventListener("playing", onPlaying);
    video.addEventListener("volumechange", onVolume);
    video.addEventListener("ratechange", onRate);
    return () => {
      video.removeEventListener("timeupdate", onTime);
      video.removeEventListener("progress", syncBuffered);
      video.removeEventListener("loadedmetadata", onMeta);
      video.removeEventListener("durationchange", onMeta);
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("waiting", onWaiting);
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("volumechange", onVolume);
      video.removeEventListener("ratechange", onRate);
    };
  }, [rate]);

  // Applying the rate fires `ratechange`, which is what moves it into state.
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const stored = Number(window.localStorage.getItem(RATE_KEY));
    if (SPEEDS.includes(stored)) video.playbackRate = stored;
  }, []);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === shellRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    if (!bridge) return;
    bridge.register({
      seek: (seconds) => {
        const video = ref.current;
        if (!video) return;
        video.currentTime = Math.max(0, seconds);
        setCurrent(Math.max(0, seconds));
        void video.play().catch(() => undefined);
        shellRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      },
      getTime: () => ref.current?.currentTime ?? 0,
    });
    return () => bridge.register(null);
  }, [bridge]);

  useEffect(() => {
    const video = ref.current;
    if (!video || !videoId) return;

    function send(completed = false) {
      const node = ref.current;
      if (!node || !videoId) return;
      const positionSec = Math.floor(node.currentTime || 0);
      const durationSec = Number.isFinite(node.duration) ? Math.floor(node.duration) : undefined;
      const now = Date.now();
      if (!completed && now - lastSent.current < 15000) return;
      lastSent.current = now;
      void fetch("/api/learn/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoId, positionSec, completed, durationSec }),
        keepalive: true,
      });
    }

    const onTime = () => send(false);
    const onPause = () => {
      lastSent.current = 0;
      send(false);
    };
    const onEnded = () => {
      lastSent.current = 0;
      send(true);
    };
    video.addEventListener("timeupdate", onTime);
    video.addEventListener("pause", onPause);
    video.addEventListener("ended", onEnded);
    return () => {
      video.removeEventListener("timeupdate", onTime);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("ended", onEnded);
      lastSent.current = 0;
      send(false);
    };
  }, [videoId]);

  const togglePlay = useCallback(() => {
    const video = ref.current;
    if (!video) return;
    wake();
    if (video.paused || video.ended) void video.play().catch(() => undefined);
    else video.pause();
  }, [wake]);

  const seekBy = useCallback(
    (delta: number) => {
      const video = ref.current;
      if (!video) return;
      wake();
      const total = Number.isFinite(video.duration) ? video.duration : 0;
      const next = Math.min(Math.max(video.currentTime + delta, 0), total || video.currentTime + delta);
      video.currentTime = next;
      setCurrent(next);
    },
    [wake],
  );

  const seekTo = useCallback(
    (value: number) => {
      const video = ref.current;
      if (!video) return;
      wake();
      video.currentTime = value;
      setCurrent(value);
    },
    [wake],
  );

  const pickRate = useCallback((next: number) => {
    const video = ref.current;
    if (!video) return;
    video.playbackRate = next;
    setRate(next);
    window.localStorage.setItem(RATE_KEY, String(next));
  }, []);

  const pickQuality = useCallback((next: number) => {
    const video = ref.current;
    const hls = hlsRef.current;
    const at = video?.currentTime ?? 0;
    setQuality(next);
    if (!hls) return;
    hls.nextLevel = next;
    if (video && Math.abs(video.currentTime - at) > 0.4) {
      video.currentTime = at;
    }
  }, []);

  const toggleMute = useCallback(() => {
    const video = ref.current;
    if (!video) return;
    wake();
    video.muted = !video.muted;
  }, [wake]);

  const changeVolume = useCallback(
    (value: number) => {
      const video = ref.current;
      if (!video) return;
      wake();
      video.volume = value;
      video.muted = value === 0;
    },
    [wake],
  );

  const toggleFullscreen = useCallback(() => {
    const shell = shellRef.current;
    if (!shell) return;
    wake();
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    else void shell.requestFullscreen().catch(() => undefined);
  }, [wake]);

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement;
    if (target instanceof HTMLInputElement && target.dataset.player === "volume") return;
    switch (event.key) {
      case "Escape":
        setMenu(null);
        break;
      case " ":
      case "k":
        event.preventDefault();
        togglePlay();
        break;
      case "ArrowLeft":
      case "j":
        event.preventDefault();
        seekBy(-SKIP_SEC);
        break;
      case "ArrowRight":
      case "l":
        event.preventDefault();
        seekBy(SKIP_SEC);
        break;
      case "f":
        event.preventDefault();
        toggleFullscreen();
        break;
      case "t":
        event.preventDefault();
        toggleTheater();
        break;
      case "m":
        event.preventDefault();
        toggleMute();
        break;
      case "ArrowUp":
        event.preventDefault();
        changeVolume(Math.min(1, volume + 0.1));
        break;
      case "ArrowDown":
        event.preventDefault();
        changeVolume(Math.max(0, volume - 0.1));
        break;
      case ">":
        event.preventDefault();
        pickRate(SPEEDS[Math.min(SPEEDS.indexOf(rate) + 1, SPEEDS.length - 1)] ?? rate);
        break;
      case "<":
        event.preventDefault();
        pickRate(SPEEDS[Math.max(SPEEDS.indexOf(rate) - 1, 0)] ?? rate);
        break;
      default:
        break;
    }
  }

  const playedPct = duration > 0 ? Math.min(100, (current / duration) * 100) : 0;
  const bufferedPct = duration > 0 ? Math.min(100, Math.max(playedPct, (bufferedEnd / duration) * 100)) : 0;
  const hideControls = idle && playing && !menu;
  const qualityLabel = quality === -1 ? "Auto" : (levels[quality]?.label ?? "Auto");
  const iconBtn =
    "inline-flex size-10 items-center justify-center rounded-full text-white/85 transition-colors duration-150 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40";
  const pillBtn =
    "inline-flex h-10 items-center justify-center rounded-full px-2.5 text-[12px] font-medium text-white/85 transition-colors duration-150 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40";
  const menuPanel =
    "absolute bottom-[calc(100%+10px)] end-0 z-20 max-h-72 w-40 overflow-y-auto rounded-xl border border-white/10 bg-black/95 p-1.5 shadow-xl backdrop-blur";
  const menuItem =
    "flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-[14px] text-white/75 transition-colors duration-150 hover:bg-white/10 hover:text-white";

  return (
    <div
      ref={shellRef}
      className={`player group/player relative overflow-hidden border-primary/[0.08] bg-black focus-visible:outline-none ${
        flush ? "border-y" : "rounded-2xl border"
      }`}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerMove={wake}
      onPointerLeave={() => setIdle(true)}
    >
      <video
        ref={ref}
        className="aspect-video w-full bg-black"
        playsInline
        preload="metadata"
        poster={poster || undefined}
        title={title}
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
      />

      {waiting && started ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="size-11 animate-spin rounded-full border-2 border-white/25 border-t-white" />
        </div>
      ) : null}

      {!started ? (
        <button
          type="button"
          onClick={togglePlay}
          aria-label={`Play ${title}`}
          className="absolute inset-0 flex items-center justify-center bg-black/25 transition-colors duration-150 hover:bg-black/35 focus-visible:outline-none"
        >
          <span className="flex size-[4.5rem] items-center justify-center rounded-full bg-white/95 text-black shadow-lg">
            <Play className="ms-1 size-7" />
          </span>
        </button>
      ) : null}

      <div
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-2 pb-1.5 pt-8 transition-opacity duration-200 sm:px-3 ${
          hideControls ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={Math.min(current, duration || 0)}
          onChange={(event) => seekTo(Number(event.target.value))}
          aria-label="Seek"
          className="player-range w-full"
          style={railStyle(playedPct, bufferedPct)}
        />

        <div className="mt-0.5 flex items-center gap-0.5 sm:gap-1">
          <button type="button" onClick={togglePlay} className={iconBtn} aria-label={playing ? "Pause" : "Play"}>
            {playing ? <Pause className="size-5" /> : <Play className="size-5" />}
          </button>
          <button
            type="button"
            onClick={() => seekBy(-SKIP_SEC)}
            className={iconBtn}
            aria-label="Back 10 seconds"
            title="Back 10s"
          >
            <Replay10 className="size-[22px]" />
          </button>
          <button
            type="button"
            onClick={() => seekBy(SKIP_SEC)}
            className={iconBtn}
            aria-label="Forward 10 seconds"
            title="Forward 10s"
          >
            <Forward10 className="size-[22px]" />
          </button>

          <div className="group/vol flex items-center">
            <button
              type="button"
              onClick={toggleMute}
              className={iconBtn}
              aria-label={muted || volume === 0 ? "Unmute" : "Mute"}
            >
              {muted || volume === 0 ? <VolumeMute className="size-5" /> : <VolumeHigh className="size-5" />}
            </button>
            <input
              type="range"
              data-player="volume"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(event) => changeVolume(Number(event.target.value))}
              aria-label="Volume"
              className="player-range hidden w-0 opacity-0 transition-[width,opacity] duration-150 focus-within:w-20 focus-within:opacity-100 group-hover/vol:w-20 group-hover/vol:opacity-100 focus:w-20 focus:opacity-100 sm:block"
              style={railStyle((muted ? 0 : volume) * 100, 100)}
            />
          </div>

          <span className="ms-2 font-mono text-[12px] tabular-nums text-white/70">
            {clock(current)} <span className="text-white/35">/ {clock(duration)}</span>
          </span>

          <div className="ms-auto flex items-center gap-0.5 sm:gap-1">
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setMenu((open) => (open === "speed" ? null : "speed"));
                  wake();
                }}
                aria-expanded={menu === "speed"}
                aria-label="Playback speed"
                title="Playback speed"
                className={`${pillBtn} min-w-12 font-mono tabular-nums`}
              >
                {rate}x
              </button>
              {menu === "speed" ? (
                <div className={menuPanel} onPointerLeave={() => setMenu(null)}>
                  <p className="px-2.5 pb-1 pt-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-white/35">
                    Speed
                  </p>
                  {SPEEDS.map((speed) => (
                    <button key={speed} type="button" onClick={() => pickRate(speed)} className={menuItem}>
                      <span className="font-mono tabular-nums">{speed}x</span>
                      {rate === speed ? <Check className="size-4 shrink-0 text-accent" /> : null}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            {levels.length > 0 ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setMenu((open) => (open === "quality" ? null : "quality"));
                    wake();
                  }}
                  aria-expanded={menu === "quality"}
                  aria-label="Video quality"
                  title="Video quality"
                  className={pillBtn}
                >
                  {qualityLabel}
                </button>
                {menu === "quality" ? (
                  <div className={menuPanel} onPointerLeave={() => setMenu(null)}>
                    <p className="px-2.5 pb-1 pt-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-white/35">
                      Quality
                    </p>
                    <button type="button" onClick={() => pickQuality(-1)} className={menuItem}>
                      <span>Auto{playingLabel ? ` · ${playingLabel}` : ""}</span>
                      {quality === -1 ? <Check className="size-4 shrink-0 text-accent" /> : null}
                    </button>
                    {levels.map((level) => (
                      <button
                        key={level.index}
                        type="button"
                        onClick={() => pickQuality(level.index)}
                        className={menuItem}
                      >
                        <span>{level.label}</span>
                        {quality === level.index ? <Check className="size-4 shrink-0 text-accent" /> : null}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => {
                wake();
                toggleTheater();
              }}
              className={`${iconBtn} ${theater ? "bg-white/15 text-white" : ""}`}
              aria-pressed={theater}
              aria-label={theater ? "Exit theater mode" : "Theater mode"}
              title={theater ? "Exit theater mode" : "Theater mode"}
            >
              <Theater className="size-5" />
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className={iconBtn}
              aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
            >
              {fullscreen ? <Minimize className="size-5" /> : <Maximize className="size-5" />}
            </button>
          </div>
        </div>
      </div>

      {error ? <p className="bg-black px-4 py-3 text-sm text-error">{error}</p> : null}
    </div>
  );
}
