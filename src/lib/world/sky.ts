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
    skyTop: "#5C78B8",
    skyHorizon: "#FFBE88",
    isNight: false,
    sceneBg: "#9CB4DF",
    fogColor: "#D9B9A5",
    ambientColor: "#FFE4C4",
    ambientIntensity: 0.42,
    hemiSkyColor: "#FFD7A8",
    hemiGroundColor: "#89A87E",
    hemiIntensity: 1.05,
    sunColor: "#FFD8A8",
    sunIntensity: 1.55,
    sunPos: [-15, 11, -12],
    pendantIntensity: 0.75,
    lanternIntensity: 0.9,
    litWindowAlpha: 0.45,
    exposure: 1.08,
  },
  day: {
    phase: "day",
    label: "Sunny Island",
    skyTop: "#4EA8F7",
    skyHorizon: "#C7EEFF",
    isNight: false,
    sceneBg: "#9CD9FC",
    fogColor: "#BCE6FD",
    ambientColor: "#FFFDF7",
    ambientIntensity: 0.4,
    hemiSkyColor: "#DFF4FF",
    hemiGroundColor: "#8DB87C",
    hemiIntensity: 1.2,
    sunColor: "#FFF9E6",
    sunIntensity: 1.75,
    sunPos: [8, 19, -9],
    pendantIntensity: 0.25,
    lanternIntensity: 0.15,
    litWindowAlpha: 0.12,
    exposure: 1.06,
  },
  uwian: {
    phase: "uwian",
    label: "Uwian Sunset",
    skyTop: "#584EA3",
    skyHorizon: "#FF9278",
    isNight: false,
    sceneBg: "#B67D9A",
    fogColor: "#E59D8A",
    ambientColor: "#FFD4B2",
    ambientIntensity: 0.45,
    hemiSkyColor: "#FFB58A",
    hemiGroundColor: "#6B7C6A",
    hemiIntensity: 1.0,
    sunColor: "#FFC085",
    sunIntensity: 1.75,
    sunPos: [16, 9, -10],
    pendantIntensity: 1.1,
    lanternIntensity: 1.25,
    litWindowAlpha: 0.65,
    exposure: 1.1,
  },
  night: {
    phase: "night",
    label: "Starry Night",
    skyTop: "#1C2954",
    skyHorizon: "#384E86",
    isNight: true,
    // Luminous periwinkle-indigo night (ACNH style: cozy, vivid, zero pitch-black crush!)
    sceneBg: "#263663",
    fogColor: "#2C3E6E",
    ambientColor: "#9BB8F0",
    ambientIntensity: 0.58,
    hemiSkyColor: "#8EB8FF",
    hemiGroundColor: "#48597E",
    hemiIntensity: 1.08,
    sunColor: "#C8DEFF",
    sunIntensity: 1.12,
    sunPos: [10, 15, -13],
    // Warm golden indoor pendants & outdoor garden lanterns glow warmly at night!
    pendantIntensity: 1.75,
    lanternIntensity: 1.85,
    litWindowAlpha: 0.95,
    exposure: 1.18,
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

export function getSkyPalette(mood: WorldSkyMood, date = new Date()): SkyPalette {
  const phase =
    mood === "live" ? resolveSkyPhaseFromHour(getManilaDecimalHour(date)) : mood;
  return PALETTES[phase];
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
