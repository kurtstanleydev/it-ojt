/**
 * Lightweight procedural Web Audio chimes for interactive 3D desk customization
 * (Animal Crossing-inspired tactile pops, marimba wood knocks, lamp clicks & sparkle arpeggios).
 */
import { getAudioBus } from "@/lib/world/audio/audio-mixer";

export type DeskCustomizeSfxKind =
  | "wood"
  | "chair"
  | "pet"
  | "lamp"
  | "wallpaper"
  | "color"
  | "preset"
  | "boop"
  | "camera";

let deskAudioCtx: AudioContext | null = null;

function getDeskAudioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!deskAudioCtx || deskAudioCtx.state === "closed") {
    deskAudioCtx = new Ctor();
  }
  if (deskAudioCtx.state === "suspended") {
    void deskAudioCtx.resume().catch(() => {});
  }
  return deskAudioCtx;
}

function playNote(
  ctx: AudioContext,
  type: OscillatorType,
  f0: number,
  f1: number | null,
  startAt: number,
  dur: number,
  amp: number,
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, startAt);
  if (f1 !== null) osc.frequency.exponentialRampToValueAtTime(f1, startAt + dur * 0.78);
  gain.gain.setValueAtTime(amp, startAt);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
  osc.connect(gain);
  gain.connect(getAudioBus(ctx, "sfx"));
  osc.start(startAt);
  osc.stop(startAt + dur + 0.015);
}

export function playDeskCustomizeSfx(kind: DeskCustomizeSfxKind): void {
  const ctx = getDeskAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  if (kind === "pet") {
    // Adorable bouncy pop-squeak!
    playNote(ctx, "sine", 420, 880, now, 0.09, 0.055);
    playNote(ctx, "triangle", 784, 1175, now + 0.055, 0.13, 0.048);
  } else if (kind === "chair") {
    // Playful swivel whoosh + bright bell
    playNote(ctx, "triangle", 340, 620, now, 0.14, 0.05);
    playNote(ctx, "sine", 660, 880, now + 0.06, 0.12, 0.042);
  } else if (kind === "wood") {
    // Warm resonant wooden marimba knock
    playNote(ctx, "triangle", 290, 220, now, 0.085, 0.065);
    playNote(ctx, "sine", 587, null, now + 0.02, 0.09, 0.032);
  } else if (kind === "lamp") {
    // Crisp pull-chain switch click + warm golden shimmer
    playNote(ctx, "square", 1250, 700, now, 0.025, 0.022);
    playNote(ctx, "sine", 880, 1318, now + 0.03, 0.15, 0.042);
  } else if (kind === "wallpaper") {
    // Smooth monitor screen-refresh chime
    playNote(ctx, "sine", 523, 784, now, 0.1, 0.045);
    playNote(ctx, "triangle", 1046, null, now + 0.05, 0.11, 0.03);
  } else if (kind === "preset") {
    // Happy ascending ACNH makeover chord
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      playNote(ctx, "triangle", freq, null, now + i * 0.048, 0.18, 0.048);
    });
  } else if (kind === "boop") {
    // Extra joyful double-boop sparkle!
    playNote(ctx, "sine", 587, 988, now, 0.085, 0.058);
    playNote(ctx, "triangle", 880, 1318, now + 0.075, 0.14, 0.052);
  } else if (kind === "camera") {
    // Subtle soft lens-glide tap
    playNote(ctx, "sine", 480, 560, now, 0.07, 0.032);
  } else {
    // Crisp swatch pop
    playNote(ctx, "sine", 620, 740, now, 0.075, 0.042);
  }
}

export function releaseDeskAudio(): void {
  if (!deskAudioCtx) return;
  const c = deskAudioCtx;
  deskAudioCtx = null;
  if (c.state !== "closed") void c.close().catch(() => {});
}
