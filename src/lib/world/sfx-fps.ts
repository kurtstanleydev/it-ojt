import { getAudioBus, releaseAudioBus } from "@/lib/world/audio/audio-mixer";
import type { FpsSoundCue, FpsWeaponId } from "@/lib/world/fps/fps-types";

let fpsAudioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

function ensureFpsAudioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!fpsAudioCtx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      fpsAudioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (fpsAudioCtx.state === "suspended") {
    void fpsAudioCtx.resume().catch(() => undefined);
  }
  return fpsAudioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const len = Math.floor(ctx.sampleRate * 0.35);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buf;
  return buf;
}

function connectWithPan(ctx: AudioContext, node: AudioNode, pan?: number): void {
  const dest = getAudioBus(ctx, "sfx");
  if (pan && Math.abs(pan) > 0.02 && typeof ctx.createStereoPanner === "function") {
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), ctx.currentTime);
    node.connect(panner);
    panner.connect(dest);
    return;
  }
  node.connect(dest);
}

function playGunshot(ctx: AudioContext, weapon: FpsWeaponId, vol: number, pan?: number): void {
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(Math.max(0.02, Math.min(0.45, vol * 0.28)), now);
  connectWithPan(ctx, master, pan);

  if (weapon === "knife") {
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const flt = ctx.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.setValueAtTime(1400, now);
    flt.frequency.exponentialRampToValueAtTime(520, now + 0.11);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.6, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    src.connect(flt); flt.connect(g); g.connect(master);
    src.start(now); src.stop(now + 0.12);
    return;
  }

  // Noise transient crack (USP/M4 silenced crisp; AWP/Scout booming; P90/MP5 snappy)
  const isSilenced = weapon === "usp" || weapon === "m4a1";
  const dur = weapon === "awp" ? 0.3 : weapon === "scout" ? 0.22 : weapon === "shotgun" ? 0.23 : weapon === "deagle" ? 0.18 : isSilenced ? 0.085 : 0.125;
  const cutoff = weapon === "awp" ? 980 : weapon === "scout" ? 1320 : isSilenced ? 1850 : weapon === "mp5" || weapon === "p90" ? 2250 : 1420;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const flt = ctx.createBiquadFilter();
  flt.type = "lowpass";
  flt.frequency.setValueAtTime(cutoff * 1.95, now);
  flt.frequency.exponentialRampToValueAtTime(220, now + dur);
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(weapon === "awp" ? 1.15 : isSilenced ? 0.56 : 0.85, now);
  ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(flt); flt.connect(ng); ng.connect(master);
  src.start(now); src.stop(now + dur + 0.01);

  // Low-end punch thump
  const osc = ctx.createOscillator();
  osc.type = "triangle";
  const baseHz = weapon === "awp" ? 112 : weapon === "shotgun" ? 128 : weapon === "scout" ? 142 : weapon === "ak47" ? 158 : isSilenced ? 260 : 195;
  osc.frequency.setValueAtTime(baseHz, now);
  osc.frequency.exponentialRampToValueAtTime(38, now + dur * 0.72);
  const og = ctx.createGain();
  og.gain.setValueAtTime(0.74, now);
  og.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.75);
  osc.connect(og); og.connect(master);
  osc.start(now); osc.stop(now + dur * 0.78);
}

function playFootstep(ctx: AudioContext, vol: number, pan?: number, isLand = false): void {
  const now = ctx.currentTime;
  const dur = isLand ? 0.11 : 0.062;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const flt = ctx.createBiquadFilter();
  flt.type = "bandpass";
  const pitchJitter = 0.88 + Math.random() * 0.24;
  flt.frequency.setValueAtTime((isLand ? 290 : 520) * pitchJitter, now);
  flt.Q.setValueAtTime(1.1, now);
  const g = ctx.createGain();
  const peak = Math.max(0.015, Math.min(0.28, vol * (isLand ? 0.24 : 0.16)));
  g.gain.setValueAtTime(peak, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(flt); flt.connect(g);
  connectWithPan(ctx, g, pan);
  src.start(now); src.stop(now + dur + 0.01);
}

function playTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  dur: number,
  gainPeak: number,
  type: OscillatorType = "sine",
  delay = 0,
): void {
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gainPeak, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g); g.connect(getAudioBus(ctx, "sfx"));
  osc.start(t); osc.stop(t + dur + 0.01);
}

export function playFpsSoundCues(cues: readonly FpsSoundCue[]): void {
  if (cues.length === 0) return;
  const ctx = ensureFpsAudioCtx();
  if (!ctx) return;

  for (let i = 0; i < cues.length; i += 1) {
    const cue = cues[i]!;
    if (cue.kind === "fire") {
      playGunshot(ctx, cue.weapon ?? "ak47", cue.volume ?? 1, cue.pan);
    } else if (cue.kind === "footstep") {
      playFootstep(ctx, cue.volume ?? 0.35, cue.pan, false);
    } else if (cue.kind === "land") {
      playFootstep(ctx, cue.volume ?? 0.65, cue.pan, true);
    } else if (cue.kind === "hit_head") {
      playTone(ctx, 2150, 1480, 0.095, 0.22, "triangle");
      playTone(ctx, 3200, 2600, 0.06, 0.14, "sine", 0.015);
    } else if (cue.kind === "hit_body") {
      playTone(ctx, 780, 420, 0.05, 0.14, "square");
    } else if (cue.kind === "kill") {
      playTone(ctx, 740, 1110, 0.09, 0.17, "triangle");
      playTone(ctx, 1110, 1480, 0.13, 0.17, "triangle", 0.065);
    } else if (cue.kind === "reload") {
      playTone(ctx, 520, 320, 0.05, 0.1, "square");
      playTone(ctx, 680, 880, 0.06, 0.1, "square", 0.14);
    } else if (cue.kind === "reload_mag_out") {
      playTone(ctx, 480, 220, 0.055, 0.11, "square");
    } else if (cue.kind === "reload_mag_in") {
      playTone(ctx, 260, 420, 0.06, 0.13, "triangle");
      playTone(ctx, 640, 520, 0.04, 0.09, "square", 0.03);
    } else if (cue.kind === "reload_bolt") {
      playTone(ctx, 980, 640, 0.045, 0.11, "sawtooth");
      playTone(ctx, 720, 1280, 0.05, 0.11, "square", 0.055);
    } else if (cue.kind === "equip") {
      playTone(ctx, 340, 560, 0.045, 0.08, "triangle");
    } else if (cue.kind === "empty") {
      playTone(ctx, 900, 600, 0.035, 0.09, "square");
    } else if (cue.kind === "pickup") {
      playTone(ctx, 587, 880, 0.12, 0.14, "sine");
      playTone(ctx, 880, 1175, 0.14, 0.14, "sine", 0.09);
    } else if (cue.kind === "hurt") {
      playTone(ctx, 180, 75, 0.12, 0.2, "sawtooth");
    } else if (cue.kind === "grenade_bounce") {
      playTone(ctx, 1280, 760, 0.045, 0.09, "triangle");
    } else if (cue.kind === "explosion") {
      playGunshot(ctx, "awp", 1.25, cue.pan);
      playTone(ctx, 95, 28, 0.42, 0.34, "sawtooth");
    } else if (cue.kind === "flashbang") {
      playTone(ctx, 2600, 1400, 0.18, 0.24, "sine");
      playTone(ctx, 4200, 3800, 0.28, 0.12, "sine", 0.02);
    } else if (cue.kind === "buy") {
      playTone(ctx, 880, 1320, 0.06, 0.12, "triangle");
      playTone(ctx, 1320, 1760, 0.08, 0.11, "triangle", 0.05);
    } else if (cue.kind === "buy_fail") {
      playTone(ctx, 220, 140, 0.11, 0.12, "sawtooth");
    } else if (cue.kind === "round_start") {
      playTone(ctx, 440, 660, 0.15, 0.12, "triangle");
    } else if (cue.kind === "victory") {
      playTone(ctx, 523, 523, 0.12, 0.15, "triangle", 0);
      playTone(ctx, 659, 659, 0.12, 0.15, "triangle", 0.11);
      playTone(ctx, 784, 1046, 0.24, 0.17, "triangle", 0.22);
    }
  }
}

export function releaseFpsAudio(): void {
  if (fpsAudioCtx) {
    releaseAudioBus(fpsAudioCtx);
    void fpsAudioCtx.close().catch(() => undefined);
    fpsAudioCtx = null;
    noiseBuffer = null;
  }
}
