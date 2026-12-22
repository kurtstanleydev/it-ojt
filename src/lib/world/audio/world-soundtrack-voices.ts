import type { SoundtrackLeadVoice } from "@/lib/world/audio/world-soundtrack-themes";

export function connectPanned(ctx: AudioContext, node: AudioNode, dest: AudioNode, pan: number): void {
  if (Math.abs(pan) > 0.02 && typeof ctx.createStereoPanner === "function") {
    const p = ctx.createStereoPanner();
    p.pan.setValueAtTime(Math.max(-0.9, Math.min(0.9, pan)), ctx.currentTime);
    node.connect(p);
    p.connect(dest);
    return;
  }
  node.connect(dest);
}

/** Warm Fender Rhodes electric piano pad with bell tine overtone. */
export function playRhodesChord(
  ctx: AudioContext,
  dest: AudioNode,
  notes: readonly number[],
  at: number,
  dur: number,
  amp: number,
): void {
  for (let i = 0; i < notes.length; i += 1) {
    const freq = notes[i]!;
    const t = at + i * 0.024;
    const body = ctx.createOscillator();
    const tine = ctx.createOscillator();
    const g = ctx.createGain();
    const tineGain = ctx.createGain();
    body.type = "sine";
    tine.type = "triangle";
    body.frequency.setValueAtTime(freq, t);
    tine.frequency.setValueAtTime(freq * 2.002, t);
    tineGain.gain.setValueAtTime(0.16, t);
    tineGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.34);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.09);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    body.connect(g);
    tine.connect(tineGain);
    tineGain.connect(g);
    g.connect(dest);
    body.start(t);
    tine.start(t);
    body.stop(t + dur + 0.05);
    tine.stop(t + 0.4);
  }
}

/** Cozy Animal Crossing nylon-string guitar / ukulele pluck with warm lowpass envelope. */
export function playAcousticPluck(
  ctx: AudioContext,
  dest: AudioNode,
  freq: number,
  at: number,
  dur: number,
  amp: number,
  pan = -0.18,
): void {
  const osc = ctx.createOscillator();
  const body = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const g = ctx.createGain();
  const bodyGain = ctx.createGain();
  osc.type = "triangle";
  body.type = "sine";
  osc.frequency.setValueAtTime(freq, at);
  body.frequency.setValueAtTime(freq * 0.5, at);
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(Math.min(2800, freq * 4.8), at);
  filter.frequency.exponentialRampToValueAtTime(Math.max(460, freq * 1.35), at + dur * 0.85);
  filter.Q.value = 0.7;
  bodyGain.gain.value = 0.32;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(amp, at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(filter);
  body.connect(bodyGain);
  bodyGain.connect(filter);
  filter.connect(g);
  connectPanned(ctx, g, dest, pan);
  osc.start(at);
  body.start(at);
  osc.stop(at + dur + 0.04);
  body.stop(at + dur + 0.04);
}

/** Lead voice: wooden marimba, glassy celesta bell, or mellow sunset wooden flute. */
export function playLeadVoice(
  ctx: AudioContext,
  dest: AudioNode,
  voice: SoundtrackLeadVoice,
  freq: number,
  at: number,
  dur: number,
  amp: number,
  pan = 0.16,
): void {
  const fund = ctx.createOscillator();
  const g = ctx.createGain();
  fund.type = voice === "flute" ? "triangle" : "sine";
  fund.frequency.setValueAtTime(freq, at);

  if (voice === "flute") {
    const flt = ctx.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(1950, at);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(amp, at + 0.07);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    fund.connect(flt);
    flt.connect(g);
  } else {
    const over = ctx.createOscillator();
    const overG = ctx.createGain();
    over.type = "sine";
    over.frequency.setValueAtTime(freq * (voice === "celesta" ? 3.0 : 3.98), at);
    overG.gain.setValueAtTime(voice === "celesta" ? 0.28 : 0.24, at);
    overG.gain.exponentialRampToValueAtTime(0.0008, at + (voice === "celesta" ? 0.22 : 0.048));
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(amp, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    fund.connect(g);
    over.connect(overG);
    overG.connect(g);
    over.start(at);
    over.stop(at + 0.26);
  }
  connectPanned(ctx, g, dest, pan);
  fund.start(at);
  fund.stop(at + dur + 0.04);
}

export function playBassPluck(ctx: AudioContext, dest: AudioNode, freq: number, at: number, dur: number, amp: number): void {
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const g = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, at);
  filter.type = "lowpass";
  filter.frequency.value = 360;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(amp, at + 0.022);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(filter);
  filter.connect(g);
  g.connect(dest);
  osc.start(at);
  osc.stop(at + dur + 0.04);
}

export function playSoftBrush(
  ctx: AudioContext,
  dest: AudioNode,
  noise: AudioBuffer,
  at: number,
  bandHz: number,
  amp: number,
  dur: number,
  pan = 0,
): void {
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.setValueAtTime(bandHz, at);
  f.Q.setValueAtTime(1.3, at);
  const g = ctx.createGain();
  g.gain.setValueAtTime(amp, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(f);
  f.connect(g);
  connectPanned(ctx, g, dest, pan);
  src.start(at);
  src.stop(at + dur + 0.02);
}

/** Lively stereo-panned tropical songbird chirp (2- or 3-note Animal Crossing style warble). */
export function playIslandBirdChirp(ctx: AudioContext, dest: AudioNode, at: number): void {
  const base = 1920 + Math.random() * 680;
  const pan = (Math.random() - 0.5) * 1.4;
  const offsets = Math.random() < 0.45 ? [0, 0.13, 0.27] : [0, 0.14];
  for (let i = 0; i < offsets.length; i += 1) {
    const t = at + offsets[i]!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    const pitch = base * (i === 1 ? 1.12 : 1);
    osc.frequency.setValueAtTime(pitch, t);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.26, t + 0.05);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.92, t + 0.11);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.022, t + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.125);
    osc.connect(g);
    connectPanned(ctx, g, dest, pan);
    osc.start(t);
    osc.stop(t + 0.135);
  }
}

/** Warm sunset bamboo wind-chime flutter. */
export function playWindChime(ctx: AudioContext, dest: AudioNode, at: number): void {
  const notes = [1046.5, 1174.66, 1318.51, 1567.98, 1760.0];
  const pan = (Math.random() - 0.5) * 1.1;
  for (let i = 0; i < 3; i += 1) {
    const freq = notes[(Math.floor(Math.random() * notes.length) + i) % notes.length]!;
    playLeadVoice(ctx, dest, "celesta", freq, at + i * 0.12, 0.9, 0.02, pan);
  }
}

/** Cozy evening/night cricket trill. */
export function playCricketChirp(ctx: AudioContext, dest: AudioNode, at: number, amp = 0.016): void {
  const pan = (Math.random() - 0.5) * 1.5;
  const base = 3980 + Math.random() * 240;
  for (const d of [0, 0.075, 0.15]) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(base, at + d);
    g.gain.setValueAtTime(amp, at + d);
    g.gain.exponentialRampToValueAtTime(0.0001, at + d + 0.048);
    osc.connect(g);
    connectPanned(ctx, g, dest, pan);
    osc.start(at + d);
    osc.stop(at + d + 0.056);
  }
}
