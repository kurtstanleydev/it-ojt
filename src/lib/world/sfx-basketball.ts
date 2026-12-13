export type BasketballSfxKind =
  | "dribble"
  | "charge"
  | "crossover"
  | "ankle-break"
  | "swish"
  | "phantom"
  | "dunk"
  | "clank"
  | "zone-enter"
  | "buzzer";

let bballAudioCtx: AudioContext | null = null;
let bballNoiseBuf: AudioBuffer | null = null;

function getBasketballAudioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!bballAudioCtx || bballAudioCtx.state === "closed") {
    bballAudioCtx = new Ctor();
    bballNoiseBuf = null;
  }
  if (bballAudioCtx.state === "suspended") {
    void bballAudioCtx.resume().catch(() => {});
  }
  return bballAudioCtx;
}

function getBasketballNoise(ctx: AudioContext): AudioBuffer {
  if (bballNoiseBuf && bballNoiseBuf.sampleRate === ctx.sampleRate) {
    return bballNoiseBuf;
  }
  const len = Math.floor(ctx.sampleRate * 0.6);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  bballNoiseBuf = buf;
  return buf;
}

export function playBasketballSfx(kind: BasketballSfxKind): void {
  const ctx = getBasketballAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  if (kind === "dribble") {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.08);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
    return;
  }

  if (kind === "charge") {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.09);
    g.gain.setValueAtTime(0.035, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
    return;
  }

  if (kind === "crossover") {
    // Crisp sneaker squeak on concrete court
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1850, now);
    osc.frequency.exponentialRampToValueAtTime(1120, now + 0.075);
    g.gain.setValueAtTime(0.045, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
    return;
  }

  if (kind === "ankle-break") {
    // Sharp anime whip crack + Emperor Eye chime!
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.14);
    g.gain.setValueAtTime(0.065, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);

    const ping = ctx.createOscillator();
    const pg = ctx.createGain();
    ping.type = "sine";
    ping.frequency.setValueAtTime(1318.5, now + 0.04);
    ping.frequency.exponentialRampToValueAtTime(1760, now + 0.22);
    pg.gain.setValueAtTime(0.055, now + 0.04);
    pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    ping.connect(pg);
    pg.connect(ctx.destination);
    ping.start(now + 0.04);
    ping.stop(now + 0.28);
    return;
  }

  if (kind === "swish" || kind === "phantom") {
    // Crisp net snap + sparkling anime confirmation chime
    const src = ctx.createBufferSource();
    src.buffer = getBasketballNoise(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(kind === "phantom" ? 2800 : 2100, now);
    filter.Q.setValueAtTime(1.6, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.09, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    src.connect(filter);
    filter.connect(ng);
    ng.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.2);

    const notes = kind === "phantom" ? [880, 1318.5, 1760] : [783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.05, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
    return;
  }

  if (kind === "dunk") {
    // Meteor Jam rim thunder slam!
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.24);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);

    const ring = ctx.createOscillator();
    const rg = ctx.createGain();
    ring.type = "square";
    ring.frequency.setValueAtTime(460, now + 0.03);
    ring.frequency.exponentialRampToValueAtTime(340, now + 0.19);
    rg.gain.setValueAtTime(0.038, now + 0.03);
    rg.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    ring.connect(rg);
    rg.connect(ctx.destination);
    ring.start(now + 0.03);
    ring.stop(now + 0.24);
    return;
  }

  if (kind === "zone-enter") {
    // Iconic Kuroko Zone deep sub-bass drop + electric ascending surge!
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.45);
    sg.gain.setValueAtTime(0.15, now);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
    sub.connect(sg);
    sg.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.52);

    [523.25, 659.25, 783.99, 1046.5, 1567.98].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 2400;
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.042, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
    return;
  }

  if (kind === "buzzer") {
    // Authentic gym shot-clock horn
    for (const freq of [185, 233]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 920;
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.055, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);
      osc.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.65);
    }
    return;
  }

  // Rim clank on miss
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(240, now);
  osc.frequency.exponentialRampToValueAtTime(110, now + 0.13);
  g.gain.setValueAtTime(0.075, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.16);
}

export function releaseBasketballAudio(): void {
  bballNoiseBuf = null;
  if (bballAudioCtx && bballAudioCtx.state !== "closed") {
    void bballAudioCtx.close().catch(() => {});
  }
  bballAudioCtx = null;
}
