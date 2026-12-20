import type { ResolvedSkyPhase, WorldSkyMood } from "@/lib/world/types";

export interface SkyPalette {
  phase: ResolvedSkyPhase;
  label: string;
  skyTop: string;
  skyHorizon: string;
  isNight: boolean;
  // Luminous Animal Crossing 3D lighting rig (Night stays crisp, warm, and fully readable!)
  sceneBg: string;
  fogColor: string;
  ambientColor: string;
  ambientIntensity: number;
  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;
  sunColor: string;
  sunIntensity: number;
  sunPos: readonly [number, number, number];
  pendantIntensity: number;
  lanternIntensity: number;
  litWindowAlpha: number;
  exposure: number;
}

const PALETTES: Record<ResolvedSkyPhase, SkyPalette> = {
  dawn: {
    phase: "dawn",
    label: "Manila Dawn",
    skyTop: "#3360D8",
    skyHorizon: "#FFD0A6",
    isNight: false,
    sceneBg: "#92B0E4",
    fogColor: "#F6C8A4",
    ambientColor: "#FFE4C4",
    ambientIntensity: 0.15,
    hemiSkyColor: "#CEDBFF",
    hemiGroundColor: "#B8846A",
    hemiIntensity: 0.64,
    sunColor: "#FFCC92",
    sunIntensity: 2.35,
    sunPos: [-15, 7, -12],
    pendantIntensity: 0.85,
    lanternIntensity: 1.05,
    litWindowAlpha: 0.52,
    exposure: 0.92,
  },
  day: {
    phase: "day",
    label: "Sunny Island",
    skyTop: "#1582EE",
    skyHorizon: "#D8F4FF",
    isNight: false,
    sceneBg: "#86D8FF",
    fogColor: "#D0F1FF",
    ambientColor: "#FFF9E8",
    ambientIntensity: 0.16,
    hemiSkyColor: "#9AD8FF",
    hemiGroundColor: "#6AB450",
    hemiIntensity: 0.76,
    sunColor: "#FFF5D6",
    sunIntensity: 2.55,
    sunPos: [12, 17, -10],
    pendantIntensity: 0.28,
    lanternIntensity: 0.18,
    litWindowAlpha: 0.2,
    exposure: 0.89,
  },
  uwian: {
    phase: "uwian",
    label: "Uwian Sunset",
    skyTop: "#2E2580",
    skyHorizon: "#FF9B54",
    isNight: false,
    sceneBg: "#AC6388",
    fogColor: "#F3996A",
    ambientColor: "#FFC89B",
    ambientIntensity: 0.14,
    hemiSkyColor: "#BAA4F2",
    hemiGroundColor: "#925562",
    hemiIntensity: 0.58,
    sunColor: "#FFB262",
    sunIntensity: 2.65,
    sunPos: [16, 5, -10],
    pendantIntensity: 1.25,
    lanternIntensity: 1.55,
    litWindowAlpha: 0.84,
    exposure: 0.94,
  },
  night: {
    phase: "night",
    label: "Starry Night",
    skyTop: "#050B24",
    skyHorizon: "#1A3470",
    isNight: true,
    // Deep rich sapphire-cobalt night so warm golden streetlamps, neon signs & windows pop!
    sceneBg: "#0D1A3D",
    fogColor: "#172C5E",
    ambientColor: "#6F96EA",
    ambientIntensity: 0.22,
    hemiSkyColor: "#6096F5",
    hemiGroundColor: "#1C2F58",
    hemiIntensity: 0.47,
    sunColor: "#AED4FF",
    sunIntensity: 0.98,
    sunPos: [10, 15, -13],
    // Warm golden indoor pendants & outdoor garden lanterns glow vividly at night!
    pendantIntensity: 2.05,
    lanternIntensity: 2.25,
    litWindowAlpha: 0.98,
    exposure: 0.99,
  },
};

const MANILA_TIME_FMT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Manila",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function readManilaHourMinute(date: Date): { hour24: number; minute: number } {
  const parts = MANILA_TIME_FMT.formatToParts(date);
  return {
    hour24: Number(parts.find((p) => p.type === "hour")?.value ?? 12),
    minute: Number(parts.find((p) => p.type === "minute")?.value ?? 0),
  };
}

export function getManilaDecimalHour(date = new Date()): number {
  const { hour24, minute } = readManilaHourMinute(date);
  return hour24 + minute / 60;
}

export function resolveSkyPhaseFromHour(decimalHour: number): ResolvedSkyPhase {
  if (decimalHour >= 5.5 && decimalHour < 8.5) return "dawn";
  if (decimalHour >= 8.5 && decimalHour < 16.25) return "day";
  if (decimalHour >= 16.25 && decimalHour < 18.25) return "uwian";
  return "night";
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpHexColor(a: string, b: string, rawT: number): string {
  const t = Math.max(0, Math.min(1, rawT));
  const av = Number.parseInt(a.slice(1), 16);
  const bv = Number.parseInt(b.slice(1), 16);
  const r = Math.round(((av >> 16) & 255) + (((bv >> 16) & 255) - ((av >> 16) & 255)) * t);
  const g = Math.round(((av >> 8) & 255) + (((bv >> 8) & 255) - ((av >> 8) & 255)) * t);
  const bl = Math.round((av & 255) + ((bv & 255) - (av & 255)) * t);
  return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1).toUpperCase()}`;
}

export function lerpSkyPalette(
  a: SkyPalette,
  b: SkyPalette,
  rawT: number,
  phaseOverride?: ResolvedSkyPhase,
): SkyPalette {
  const t = Math.max(0, Math.min(1, rawT));
  const phase = phaseOverride ?? (t < 0.5 ? a.phase : b.phase);
  return {
    phase,
    label: t < 0.5 ? a.label : b.label,
    skyTop: lerpHexColor(a.skyTop, b.skyTop, t),
    skyHorizon: lerpHexColor(a.skyHorizon, b.skyHorizon, t),
    isNight: phase === "night",
    sceneBg: lerpHexColor(a.sceneBg, b.sceneBg, t),
    fogColor: lerpHexColor(a.fogColor, b.fogColor, t),
    ambientColor: lerpHexColor(a.ambientColor, b.ambientColor, t),
    ambientIntensity: lerpNum(a.ambientIntensity, b.ambientIntensity, t),
    hemiSkyColor: lerpHexColor(a.hemiSkyColor, b.hemiSkyColor, t),
    hemiGroundColor: lerpHexColor(a.hemiGroundColor, b.hemiGroundColor, t),
    hemiIntensity: lerpNum(a.hemiIntensity, b.hemiIntensity, t),
    sunColor: lerpHexColor(a.sunColor, b.sunColor, t),
    sunIntensity: lerpNum(a.sunIntensity, b.sunIntensity, t),
    sunPos: [
      lerpNum(a.sunPos[0], b.sunPos[0], t),
      lerpNum(a.sunPos[1], b.sunPos[1], t),
      lerpNum(a.sunPos[2], b.sunPos[2], t),
    ],
    pendantIntensity: lerpNum(a.pendantIntensity, b.pendantIntensity, t),
    lanternIntensity: lerpNum(a.lanternIntensity, b.lanternIntensity, t),
    litWindowAlpha: lerpNum(a.litWindowAlpha, b.litWindowAlpha, t),
    exposure: lerpNum(a.exposure, b.exposure, t),
  };
}

const LIVE_SOLAR_STOPS: ReadonlyArray<{ readonly hour: number; readonly phase: ResolvedSkyPhase }> = [
  { hour: 0, phase: "night" },
  { hour: 4.75, phase: "night" },
  { hour: 6.5, phase: "dawn" },
  { hour: 9.0, phase: "day" },
  { hour: 15.25, phase: "day" },
  { hour: 17.25, phase: "uwian" },
  { hour: 19.0, phase: "night" },
  { hour: 24, phase: "night" },
];

/** Continuously interpolates Manila solar lighting & sun arc across 24 hours with zero snaps. */
export function resolveContinuousLiveSkyPalette(decimalHour: number): SkyPalette {
  const h = ((decimalHour % 24) + 24) % 24;
  const resolvedPhase = resolveSkyPhaseFromHour(h);
  for (let i = 0; i < LIVE_SOLAR_STOPS.length - 1; i += 1) {
    const lo = LIVE_SOLAR_STOPS[i]!;
    const hi = LIVE_SOLAR_STOPS[i + 1]!;
    if (h >= lo.hour && h <= hi.hour) {
      const span = Math.max(0.001, hi.hour - lo.hour);
      const t = (h - lo.hour) / span;
      if (lo.phase === hi.phase) return PALETTES[lo.phase];
      // Smoothstep easing so midday & midnight hold stable while sunrise/sunset transition gracefully
      const smooth = t * t * (3 - 2 * t);
      return lerpSkyPalette(PALETTES[lo.phase], PALETTES[hi.phase], smooth, resolvedPhase);
    }
  }
  return PALETTES[resolvedPhase];
}

/** Subtle monsoon overcast modulation applied when 3D rain wetness > 0 (preserves full readability). */
export function applyRainSkyModulation(sky: SkyPalette, wetness: number): SkyPalette {
  const w = Math.max(0, Math.min(1, wetness));
  if (w < 0.01) return sky;
  const overcastTop = sky.isNight ? "#0A1024" : "#5B6F8A";
  const overcastHorizon = sky.isNight ? "#22304D" : "#9BB0C4";
  const overcastFog = sky.isNight ? "#1E2B46" : "#97ACC0";
  return {
    ...sky,
    skyTop: lerpHexColor(sky.skyTop, overcastTop, w * 0.58),
    skyHorizon: lerpHexColor(sky.skyHorizon, overcastHorizon, w * 0.52),
    sceneBg: lerpHexColor(sky.sceneBg, overcastFog, w * 0.52),
    fogColor: lerpHexColor(sky.fogColor, overcastFog, w * 0.55),
    sunIntensity: sky.sunIntensity * (1 - w * 0.32),
    hemiIntensity: sky.hemiIntensity * (1 + w * 0.08),
    exposure: sky.exposure * (1 - w * 0.03),
  };
}

export function getSkyPalette(mood: WorldSkyMood, date = new Date()): SkyPalette {
  if (mood === "live") {
    return resolveContinuousLiveSkyPalette(getManilaDecimalHour(date));
  }
  return PALETTES[mood];
}

export function getManilaClockParts(date = new Date()): {
  hour24: number;
  minute: number;
  formatted: string;
  uwianCountdown: string;
} {
  const { hour24, minute } = readManilaHourMinute(date);
  const period = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const formatted = `${hour12}:${String(minute).padStart(2, "0")} ${period} PHT`;

  const totalMins = hour24 * 60 + minute;
  const uwianMins = 17 * 60;
  if (totalMins >= uwianMins) {
    return { hour24, minute, formatted, uwianCountdown: "Past 5:00 PM · Uwian!" };
  }
  const diff = uwianMins - totalMins;
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return {
    hour24,
    minute,
    formatted,
    uwianCountdown: h > 0 ? `${h}h ${m}m to 5 PM` : `${m}m to 5 PM`,
  };
}
