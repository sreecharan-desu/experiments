export type PartyAudio = {
  start: () => Promise<void>;
  stop: () => void;
  setMuted: (muted: boolean) => void;
  getEnergy: () => number;
};

export function createPartyAudio(): PartyAudio {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let analyser: AnalyserNode | null = null;
  let timer: number | null = null;
  let nextNote = 0;
  let step = 0;
  const bins = new Uint8Array(32);

  const scheduleAhead = 0.12;
  const lookMs = 25;
  const bpm = 122;
  const sixteenth = 60 / bpm / 4;

  function noiseBuffer(audio: AudioContext) {
    const buffer = audio.createBuffer(1, audio.sampleRate * 0.2, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  function kick(time: number) {
    if (!ctx || !master) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(148, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
    gain.gain.setValueAtTime(0.95, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
    osc.connect(gain);
    gain.connect(master);
    osc.start(time);
    osc.stop(time + 0.24);
  }

  function hat(time: number, open = false) {
    if (!ctx || !master) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = open ? 6000 : 8000;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(open ? 0.12 : 0.07, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + (open ? 0.14 : 0.04));
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(time);
    src.stop(time + 0.16);
  }

  function clap(time: number) {
    if (!ctx || !master) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1800;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(time);
    src.stop(time + 0.18);
  }

  function bass(time: number, freq: number) {
    if (!ctx || !master) return;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = freq;
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(420, time);
    filter.frequency.exponentialRampToValueAtTime(140, time + 0.18);
    gain.gain.setValueAtTime(0.18, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    osc.start(time);
    osc.stop(time + 0.3);
  }

  function pluck(time: number, freq: number) {
    if (!ctx || !master) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.07, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.35);
    osc.connect(gain);
    gain.connect(master);
    osc.start(time);
    osc.stop(time + 0.36);
  }

  const bassLine = [55, 55, 65.41, 55, 73.42, 65.41, 55, 49];
  const melody = [220, 261.63, 329.63, 392, 349.23, 293.66, 261.63, 220];

  function scheduler() {
    if (!ctx) return;
    while (nextNote < ctx.currentTime + scheduleAhead) {
      const s = step % 16;
      const bar = Math.floor(step / 16) % 8;

      if (s % 4 === 0) kick(nextNote);
      if (s === 4 || s === 12) clap(nextNote);
      if (s % 2 === 1) hat(nextNote, s === 15);
      if (s % 4 === 0) bass(nextNote, bassLine[bar] ?? 55);
      if (s === 0 || s === 6 || s === 10) {
        pluck(nextNote, melody[(bar + s) % melody.length] ?? 220);
      }

      nextNote += sixteenth;
      step += 1;
    }
    timer = window.setTimeout(scheduler, lookMs);
  }

  return {
    async start() {
      if (ctx && ctx.state !== "closed") {
        await ctx.resume();
        if (timer == null) {
          nextNote = ctx.currentTime + 0.05;
          scheduler();
        }
        return;
      }
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.32;
      analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      master.connect(analyser);
      analyser.connect(ctx.destination);
      nextNote = ctx.currentTime + 0.05;
      step = 0;
      scheduler();
    },
    stop() {
      if (timer != null) window.clearTimeout(timer);
      timer = null;
      void ctx?.close();
      ctx = null;
      master = null;
      analyser = null;
    },
    setMuted(muted: boolean) {
      if (master && ctx) {
        master.gain.setTargetAtTime(muted ? 0 : 0.32, ctx.currentTime, 0.05);
      }
    },
    getEnergy() {
      if (!analyser) return 0.2;
      analyser.getByteFrequencyData(bins);
      let sum = 0;
      for (let i = 0; i < 8; i += 1) sum += bins[i] ?? 0;
      return Math.min(1, sum / (8 * 180));
    },
  };
}
