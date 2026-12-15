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
    skyTop: "#557AC8",
    skyHorizon: "#FFD7AE",
    isNight: false,
    sceneBg: "#9CB4DF",
    fogColor: "#F6CDAF",
    ambientColor: "#FFE4C4",
    ambientIntensity: 0.14,
    hemiSkyColor: "#E8DBFC",
    hemiGroundColor: "#B38676",
    hemiIntensity: 0.64,
    sunColor: "#FFD8A8",
    sunIntensity: 1.68,
    sunPos: [-15, 7, -12],
    pendantIntensity: 0.72,
    lanternIntensity: 0.9,
    litWindowAlpha: 0.45,
    exposure: 0.88,
  },
  day: {
    phase: "day",
    label: "Sunny Island",
    skyTop: "#2479CC",
    skyHorizon: "#CBEAF7",
    isNight: false,
    sceneBg: "#9CD9FC",
    fogColor: "#CBEAF7",
    ambientColor: "#FFFDF7",
    ambientIntensity: 0.11,
    hemiSkyColor: "#DFF4FF",
    hemiGroundColor: "#8BA67D",
    hemiIntensity: 0.62,
    sunColor: "#FFF9E6",
    sunIntensity: 1.72,
    sunPos: [12, 17, -10],
    pendantIntensity: 0.25,
    lanternIntensity: 0.15,
    litWindowAlpha: 0.12,
    exposure: 0.84,
  },
  uwian: {
    phase: "uwian",
    label: "Uwian Sunset",
    skyTop: "#443E91",
    skyHorizon: "#FFAD78",
    isNight: false,
    sceneBg: "#B67D9A",
    fogColor: "#F6A47F",
    ambientColor: "#FFD4B2",
    ambientIntensity: 0.14,
    hemiSkyColor: "#CFC1F7",
    hemiGroundColor: "#8A6268",
    hemiIntensity: 0.58,
    sunColor: "#FFC085",
    sunIntensity: 1.88,
    sunPos: [16, 5, -10],
    pendantIntensity: 1.05,
    lanternIntensity: 1.25,
    litWindowAlpha: 0.65,
    exposure: 0.9,
  },
  night: {
    phase: "night",
    label: "Starry Night",
    skyTop: "#0B132E",
    skyHorizon: "#2F4370",
    isNight: true,
    // Authentic starry cobalt night so warm streetlamps, shop windows & headlights pop cleanly!
    sceneBg: "#172242",
    fogColor: "#26365D",
    ambientColor: "#88A8E6",
    ambientIntensity: 0.24,
    hemiSkyColor: "#78A4F5",
    hemiGroundColor: "#2C3B5C",
    hemiIntensity: 0.48,
    sunColor: "#B8D4FF",
    sunIntensity: 0.72,
    sunPos: [10, 15, -13],
    // Warm golden indoor pendants & outdoor garden lanterns glow warmly at night!
    pendantIntensity: 1.75,
    lanternIntensity: 1.85,
    litWindowAlpha: 0.95,
    exposure: 0.96,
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
