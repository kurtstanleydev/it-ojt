import type { MotorcycleModelId } from "@/lib/world/outdoors/motorcycle-specs";

interface LiveMotoSynth {
  ctx: AudioContext;
  model: MotorcycleModelId;
  mainOsc: OscillatorNode;
  subOsc: OscillatorNode;
  vvaOsc: OscillatorNode;
  filter: BiquadFilterNode;
  masterGain: GainNode;
  vvaGain: GainNode;
}

let synth: LiveMotoSynth | null = null;
let sharedAudioCtx: AudioContext | null = null;

function ensureAudioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
    sharedAudioCtx = new Ctor();
  }
  if (sharedAudioCtx.state === "suspended") {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/** Starts or smoothly updates continuous real-time procedural motorcycle engine sound. */
export function updateMotoAudio(params: {
  model: MotorcycleModelId;
  rpm: number;
  redlineRpm: number;
  throttle: number;
  vvaActive: boolean;
  issStandby: boolean;
  muted?: boolean;
}): void {
  if (params.muted) {
    stopMotoAudio();
    return;
  }
  const ctx = ensureAudioCtx();
  if (!ctx) return;

  if (!synth || synth.ctx !== ctx || synth.model !== params.model) {
    stopMotoAudio();
    const isSport = params.model === "sportsbike";
    const isYamaha = params.model === "aerox" || params.model === "nmax";

    const mainOsc = ctx.createOscillator();
    const subOsc = ctx.createOscillator();
    const vvaOsc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const masterGain = ctx.createGain();
    const vvaGain = ctx.createGain();

    mainOsc.type = isSport ? "sawtooth" : isYamaha ? "sawtooth" : "triangle";
    subOsc.type = "triangle";
    vvaOsc.type = "sawtooth";

    filter.type = "lowpass";
    filter.Q.value = isSport ? 2.4 : 1.5;
    masterGain.gain.value = 0.0001;
    vvaGain.gain.value = 0.0001;

    mainOsc.connect(filter);
    subOsc.connect(filter);
    vvaOsc.connect(vvaGain);
    vvaGain.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    mainOsc.start();
    subOsc.start();
    vvaOsc.start();

    synth = { ctx, model: params.model, mainOsc, subOsc, vvaOsc, filter, masterGain, vvaGain };
  }

  const now = ctx.currentTime;
  const isSport = params.model === "sportsbike";
  const rpmNorm = Math.max(0, Math.min(1, params.rpm / Math.max(1000, params.redlineRpm)));

  if (params.issStandby || params.rpm < 350) {
    synth.masterGain.gain.setTargetAtTime(0.0001, now, 0.06);
    synth.vvaGain.gain.setTargetAtTime(0.0001, now, 0.05);
    return;
  }

  // Single-cylinder 4-stroke firing frequency (RPM / 120) scaled into warm audible range
  const baseHz = isSport
    ? 44 + rpmNorm * 172
    : params.model === "aerox"
      ? 40 + rpmNorm * 124
      : 36 + rpmNorm * 108;

  synth.mainOsc.frequency.setTargetAtTime(baseHz, now, 0.035);
  synth.subOsc.frequency.setTargetAtTime(baseHz * 0.5, now, 0.035);
  synth.vvaOsc.frequency.setTargetAtTime(baseHz * (isSport ? 2.0 : 1.5), now, 0.035);

  const cutoff =
    (isSport ? 240 : 170) +
    rpmNorm * (isSport ? 1150 : 620) +
    params.throttle * (isSport ? 520 : 280) +
    (params.vvaActive ? 260 : 0);
  synth.filter.frequency.setTargetAtTime(cutoff, now, 0.04);

  const vol = (isSport ? 0.022 : 0.017) + params.throttle * 0.018 + rpmNorm * 0.014;
  synth.masterGain.gain.setTargetAtTime(vol, now, 0.045);
  synth.vvaGain.gain.setTargetAtTime(params.vvaActive ? 0.34 : 0.04, now, 0.06);
}

/** Crisp exhaust quick-shifter pop / rev-match burble when shifting gears or kicking Y-Shift! */
export function playMotoShiftPopSfx(isUpshift: boolean): void {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(isUpshift ? 135 : 210, now);
  osc.frequency.exponentialRampToValueAtTime(isUpshift ? 52 : 95, now + 0.09);
  gain.gain.setValueAtTime(0.065, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

/** Realistic ACG silent starter or quick electric ignition crank when mounting / waking ISS. */
export function playMotoStarterSfx(isSilentAcg: boolean): void {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  if (isSilentAcg) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.14);
    g.gain.setValueAtTime(0.032, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
    return;
  }
  for (const offset of [0, 0.085]) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(145, now + offset);
    osc.frequency.exponentialRampToValueAtTime(220, now + offset + 0.07);
    g.gain.setValueAtTime(0.036, now + offset);
    g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.08);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.085);
  }
}

/** Crisp mechanical turn signal flasher relay click-tock. */
export function playSignalTickSfx(isTick: boolean): void {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "square";
  osc.frequency.setValueAtTime(isTick ? 1180 : 880, now);
  g.gain.setValueAtTime(0.014, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.028);
}

/** Brief tire chirp when hard-braking from high speed. */
export function playTireSkidSfx(): void {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(1450, now);
  osc.frequency.exponentialRampToValueAtTime(980, now + 0.14);
  g.gain.setValueAtTime(0.018, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.16);
}

export function stopMotoAudio(): void {
  if (!synth) return;
  try {
    synth.mainOsc.stop();
    synth.subOsc.stop();
    synth.vvaOsc.stop();
    synth.mainOsc.disconnect();
    synth.subOsc.disconnect();
    synth.vvaOsc.disconnect();
    synth.filter.disconnect();
    synth.vvaGain.disconnect();
    synth.masterGain.disconnect();
  } catch {
    // Ignore already-stopped oscillators.
  }
  synth = null;
}

export function releaseMotoAudioContext(): void {
  stopMotoAudio();
  if (sharedAudioCtx && sharedAudioCtx.state !== "closed") {
    void sharedAudioCtx.close().catch(() => {});
  }
  sharedAudioCtx = null;
}
