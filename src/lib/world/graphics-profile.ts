import type { WorldFpsCap, WorldGraphicsQuality, WorldRenderSettings } from "@/lib/world/types";

export interface DeviceGraphicsSignals {
  renderer: string;
  vendor: string;
  isWebGL2: boolean;
  maxTextureSize: number;
  hardwareConcurrency: number;
  deviceMemoryGb: number | null;
  devicePixelRatio: number;
  isCompactTouch: boolean;
  prefersReducedMotion: boolean;
  saveData: boolean;
}

export interface DetectedGraphicsProfile {
  quality: WorldGraphicsQuality;
  fpsCap: WorldFpsCap;
  score: number;
  gpuLabel: string;
  reason: string;
  isSoftwareRenderer: boolean;
}

export interface WorldQualityTierMeta {
  id: WorldGraphicsQuality;
  label: string;
  shortTag: string;
  summary: string;
  defaultFps: WorldFpsCap;
}

export const WORLD_QUALITY_TIERS: readonly WorldQualityTierMeta[] = [
  {
    id: "potato",
    label: "Potato",
    shortTag: "Ultra-Light",
    summary: "No shadows, minimal effects, 0.6x res for oldest hardware",
    defaultFps: 30,
  },
  {
    id: "eco",
    label: "Eco",
    shortTag: "Low Power",
    summary: "No shadows, reduced particles, smooth battery saving",
    defaultFps: 60,
  },
  {
    id: "balanced",
    label: "Balanced",
    shortTag: "Standard",
    summary: "Crisp shadows, reflections & full island life",
    defaultFps: 60,
  },
  {
    id: "high",
    label: "High",
    shortTag: "Max Detail",
    summary: "2K shadows, retina scale, butterflies & extra props",
    defaultFps: 60,
  },
];

const QUALITY_ORDER: readonly WorldGraphicsQuality[] = [
  "potato",
  "eco",
  "balanced",
  "high",
];

export function isLowQuality(quality: WorldGraphicsQuality): boolean {
  return quality === "potato" || quality === "eco";
}

export function isPotatoQuality(quality: WorldGraphicsQuality): boolean {
  return quality === "potato";
}

export function stepDownGraphicsQuality(
  quality: WorldGraphicsQuality,
): WorldGraphicsQuality | null {
  const idx = QUALITY_ORDER.indexOf(quality);
  if (idx <= 0) return null;
  return QUALITY_ORDER[idx - 1] ?? null;
}

export interface WorldUiFxProfile {
  quality: WorldGraphicsQuality;
  backdropBlur: boolean;
  ambientGlow: boolean;
  cardShadows: boolean;
  cardFlightAnim: boolean;
  flightDurationMs: number;
  dealStagger: boolean;
  ringSpinAnim: boolean;
  microMotion: boolean;
  celebrationParticles: boolean;
  fxScale: number;
  scrimClass: string;
  panelSurfaceClass: string;
  hudPillClass: string;
  cardShadowClass: string;
}

const WORLD_UI_FX_PROFILES: Record<WorldGraphicsQuality, WorldUiFxProfile> = {
  potato: {
    quality: "potato",
    backdropBlur: false,
    ambientGlow: false,
    cardShadows: false,
    cardFlightAnim: false,
    flightDurationMs: 0,
    dealStagger: false,
    ringSpinAnim: false,
    microMotion: false,
    celebrationParticles: false,
    fxScale: 0,
    scrimClass: "bg-black/82",
    panelSurfaceClass: "bg-zinc-950/96",
    hudPillClass: "bg-slate-950/95",
    cardShadowClass: "",
  },
  eco: {
    quality: "eco",
    backdropBlur: false,
    ambientGlow: false,
    cardShadows: true,
    cardFlightAnim: true,
    flightDurationMs: 230,
    dealStagger: false,
    ringSpinAnim: false,
    microMotion: true,
    celebrationParticles: false,
    fxScale: 0.45,
    scrimClass: "bg-black/72",
    panelSurfaceClass: "bg-zinc-950/92 shadow-lg",
    hudPillClass: "bg-slate-950/92 shadow-md",
    cardShadowClass: "shadow-md",
  },
  balanced: {
    quality: "balanced",
    backdropBlur: true,
    ambientGlow: true,
    cardShadows: true,
    cardFlightAnim: true,
    flightDurationMs: 360,
    dealStagger: true,
    ringSpinAnim: true,
    microMotion: true,
    celebrationParticles: false,
    fxScale: 0.8,
    scrimClass: "bg-black/68 backdrop-blur-xs",
    panelSurfaceClass: "bg-zinc-950/88 shadow-2xl backdrop-blur-sm",
    hudPillClass: "bg-slate-950/86 shadow-xl backdrop-blur-sm",
    cardShadowClass: "shadow-[0_6px_16px_rgba(0,0,0,0.42)]",
  },
  high: {
    quality: "high",
    backdropBlur: true,
    ambientGlow: true,
    cardShadows: true,
    cardFlightAnim: true,
    flightDurationMs: 420,
    dealStagger: true,
    ringSpinAnim: true,
    microMotion: true,
    celebrationParticles: true,
    fxScale: 1,
    scrimClass: "bg-black/70 backdrop-blur-sm",
    panelSurfaceClass: "bg-zinc-950/82 shadow-2xl backdrop-blur-md",
    hudPillClass: "bg-slate-950/84 shadow-2xl backdrop-blur-md",
    cardShadowClass: "shadow-[0_8px_20px_rgba(0,0,0,0.48)]",
  },
};

export function getWorldUiFxProfile(
  quality: WorldGraphicsQuality = "balanced",
): WorldUiFxProfile {
  return WORLD_UI_FX_PROFILES[quality] ?? WORLD_UI_FX_PROFILES.balanced;
}

export function isValidGraphicsQuality(value: unknown): value is WorldGraphicsQuality {
  return (
    value === "potato" ||
    value === "eco" ||
    value === "balanced" ||
    value === "high"
  );
}

const SOFTWARE_GPU_RE =
  /swiftshader|llvmpipe|softpipe|software|microsoft basic render|warp|lavapipe|virgl|mesa offscreen/i;

const VERY_LOW_GPU_RE =
  /mali-4\d\d|mali-t[678]\d\d|mali-g31|mali-g51|mali-g52|adreno\s*\(tm\)\s*[234]\d\d|adreno\s*\(tm\)\s*5[0123]\d|powervr\s*(rogue\s*)?ge8|intel.*hd graphics\s*(2\d\d\d|3\d\d\d|4\d\d\d|5\d\d|5[012345]\d\d|600|605|610)?\b(?!.*iris)|intel.*uhd graphics\s*(600|605|610)\b|intel.*celeron|intel.*pentium|radeon.*r[2345]\b|radeon\s+vega\s+[23]\b|vivante|videocore/i;

const HIGH_GPU_RE =
  /rtx\s*[2345]\d\d\d|gtx\s*(16|10[678]\d)|radeon\s*rx\s*[56789]\d\d\d|apple\s*m[1-9]|adreno\s*\(tm\)\s*[78]\d\d|immortalis|intel.*arc|quadro\s*rtx|radeon\s*pro/i;

const MID_GPU_RE =
  /iris|uhd graphics\s*(620|630|730|750|770)|apple gpu|adreno\s*\(tm\)\s*6\d\d|mali-g(57|68|7[1-9]|8\d)|radeon\s*(vega\s*[678]|graphics)|mx[2345]\d\d|gtx\s*(9|105)/i;

export function cleanGpuLabel(rawRenderer: string): string {
  if (!rawRenderer.trim()) return "Standard GPU";
  // Strip ANGLE wrapper: "ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)"
  let cleaned = rawRenderer
    .replace(/^ANGLE\s*\(/i, "")
    .replace(/\)\s*$/, "")
    .replace(/Direct3D\d+.*$/i, "")
    .replace(/OpenGL.*$/i, "")
    .replace(/Vulkan.*$/i, "")
    .replace(/vs_\d+_\d+.*$/i, "")
    .replace(/\(R\)|\(TM\)/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  const parts = cleaned
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    cleaned = parts[1] ?? parts[0] ?? cleaned;
  }
  cleaned = cleaned.replace(/,\s*$/, "").trim();
  if (cleaned.length > 34) {
    return `${cleaned.slice(0, 31).trim()}...`;
  }
  return cleaned || "Standard GPU";
}

/**
 * Pure, deterministic device capability classifier.
 * Scores GPU tier, WebGL2 support, CPU cores, RAM, reduced-motion, and data-saver
 * so weak laptops and budget phones boot straight into Potato or Eco mode cleanly.
 */
export function scoreDeviceGraphicsCapabilities(
  signals: DeviceGraphicsSignals,
): DetectedGraphicsProfile {
  const combined = `${signals.vendor} ${signals.renderer}`;
  const isSoftwareRenderer = SOFTWARE_GPU_RE.test(combined);
  const gpuLabel = isSoftwareRenderer
    ? "Software Renderer"
    : cleanGpuLabel(signals.renderer);

  if (isSoftwareRenderer || !signals.isWebGL2 || signals.maxTextureSize < 4096) {
    return {
      quality: "potato",
      fpsCap: 30,
      score: 15,
      gpuLabel,
      reason: isSoftwareRenderer
        ? "Software WebGL detected — Potato Mode keeps it smooth"
        : "Limited WebGL capability — Potato Mode recommended",
      isSoftwareRenderer,
    };
  }

  let score = 58;

  if (HIGH_GPU_RE.test(combined)) {
    score += 32;
  } else if (VERY_LOW_GPU_RE.test(combined)) {
    score -= 32;
  } else if (MID_GPU_RE.test(combined)) {
    score += 4;
  }

  if (signals.hardwareConcurrency <= 2) score -= 22;
  else if (signals.hardwareConcurrency <= 4) score -= 6;
  else if (signals.hardwareConcurrency >= 8) score += 8;

  if (signals.deviceMemoryGb !== null) {
    if (signals.deviceMemoryGb <= 2) score -= 24;
    else if (signals.deviceMemoryGb <= 4) score -= 8;
    else if (signals.deviceMemoryGb >= 8) score += 6;
  }

  if (signals.isCompactTouch) score -= 8;
  if (signals.saveData) score -= 18;
  if (signals.prefersReducedMotion) score -= 8;

  score = Math.max(0, Math.min(100, Math.round(score)));

  if (score < 36) {
    return {
      quality: "potato",
      fpsCap: signals.isCompactTouch ? 30 : 60,
      score,
      gpuLabel,
      reason: signals.isCompactTouch
        ? "Low-spec mobile detected — Potato Mode for smooth play"
        : "Low-spec hardware detected — Potato Mode for smooth 60 FPS",
      isSoftwareRenderer: false,
    };
  }

  if (score < 54) {
    return {
      quality: "eco",
      fpsCap: 60,
      score,
      gpuLabel,
      reason: signals.isCompactTouch
        ? "Mobile hardware — Eco Mode for cool 60 FPS"
        : "Integrated graphics — Eco Mode for fast frames",
      isSoftwareRenderer: false,
    };
  }

  if (score >= 82 && !signals.isCompactTouch) {
    return {
      quality: "high",
      fpsCap: 60,
      score,
      gpuLabel,
      reason: "Dedicated GPU detected — High detail ready",
      isSoftwareRenderer: false,
    };
  }

  return {
    quality: "balanced",
    fpsCap: 60,
    score,
    gpuLabel,
    reason: "Balanced visuals & smooth 60 FPS",
    isSoftwareRenderer: false,
  };
}

let cachedProfile: DetectedGraphicsProfile | null = null;
const GPU_PROFILE_SESSION_KEY = "it-ojt:gpu-profile-v1";

/**
 * Probes WebGL hardware capabilities once on the client before Three.js starts,
 * immediately releasing the temporary probe context so zero VRAM leaks.
 * Results are cached in `sessionStorage` (keyed by compact/motion/saveData flags)
 * so repeat loads skip creating a throwaway WebGL2 context (~290ms saved).
 */
export function detectDeviceGraphicsProfile(): DetectedGraphicsProfile {
  if (cachedProfile) return cachedProfile;
  if (typeof window === "undefined" || typeof document === "undefined") {
    return {
      quality: "balanced",
      fpsCap: 60,
      score: 60,
      gpuLabel: "Standard GPU",
      reason: "Balanced visuals & smooth 60 FPS",
      isSoftwareRenderer: false,
    };
  }

  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const isCompactTouch =
    window.innerWidth < 768 ||
    window.matchMedia("(pointer: coarse)").matches;
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const saveData = Boolean(nav.connection?.saveData);
  const envKey = `${isCompactTouch ? 1 : 0}:${prefersReducedMotion ? 1 : 0}:${saveData ? 1 : 0}`;

  try {
    const raw = window.sessionStorage.getItem(GPU_PROFILE_SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { envKey?: string; profile?: DetectedGraphicsProfile };
      if (parsed.envKey === envKey && parsed.profile && isValidGraphicsQuality(parsed.profile.quality)) {
        cachedProfile = parsed.profile;
        return cachedProfile;
      }
    }
  } catch {
    // Ignore sessionStorage restrictions.
  }

  let renderer = "";
  let vendor = "";
  let isWebGL2 = false;
  let maxTextureSize = 4096;

  try {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const gl2 = canvas.getContext("webgl2", {
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
      failIfMajorPerformanceCaveat: false,
    });
    const gl =
      gl2 ??
      canvas.getContext("webgl", {
        antialias: false,
        depth: false,
        stencil: false,
        failIfMajorPerformanceCaveat: false,
      });
    if (gl) {
      isWebGL2 = Boolean(gl2);
      const texParam = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      if (typeof texParam === "number" && Number.isFinite(texParam)) {
        maxTextureSize = texParam;
      }
      const debugExt = gl.getExtension("WEBGL_debug_renderer_info");
      if (debugExt) {
        const unmaskedRenderer = gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL);
        const unmaskedVendor = gl.getParameter(debugExt.UNMASKED_VENDOR_WEBGL);
        if (typeof unmaskedRenderer === "string") renderer = unmaskedRenderer;
        if (typeof unmaskedVendor === "string") vendor = unmaskedVendor;
      }
      if (!renderer) {
        const fallback = gl.getParameter(gl.RENDERER);
        if (typeof fallback === "string") renderer = fallback;
      }
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
    canvas.width = 0;
    canvas.height = 0;
  } catch {
    // Graceful fallback if WebGL probe is blocked.
  }

  cachedProfile = scoreDeviceGraphicsCapabilities({
    renderer,
    vendor,
    isWebGL2,
    maxTextureSize,
    hardwareConcurrency:
      typeof navigator.hardwareConcurrency === "number"
        ? navigator.hardwareConcurrency
        : 4,
    deviceMemoryGb:
      typeof nav.deviceMemory === "number" ? nav.deviceMemory : null,
    devicePixelRatio: window.devicePixelRatio || 1,
    isCompactTouch,
    prefersReducedMotion,
    saveData,
  });
  try {
    window.sessionStorage.setItem(
      GPU_PROFILE_SESSION_KEY,
      JSON.stringify({ envKey, profile: cachedProfile }),
    );
  } catch {
    // Ignore storage quota errors.
  }
  return cachedProfile;
}

export function buildAutoRenderSettings(
  profile: DetectedGraphicsProfile,
  showFps = false,
): WorldRenderSettings {
  return { quality: profile.quality, fpsCap: profile.fpsCap, showFps, autoQuality: true };
}

export const WORLD_RENDER_STORAGE_KEY = "it-ojt:world-render-v2";
const LEGACY_WORLD_RENDER_STORAGE_KEY = "it-ojt:world-render-v1";

export function normalizeRenderSettings(
  raw: Partial<WorldRenderSettings> | null | undefined,
  profile: DetectedGraphicsProfile,
): WorldRenderSettings {
  if (!raw) return buildAutoRenderSettings(profile, false);
  const showFps = Boolean(raw.showFps);
  const hasCap = raw.fpsCap === 30 || raw.fpsCap === 60 || raw.fpsCap === 120;
  const fpsCap: WorldFpsCap = raw.fpsCap === 30 || raw.fpsCap === 120 ? raw.fpsCap : 60;
  if (raw.autoQuality === false && isValidGraphicsQuality(raw.quality)) {
    return { fpsCap, quality: raw.quality, showFps, autoQuality: false };
  }
  if (raw.autoQuality === true) {
    return { quality: profile.quality, fpsCap: hasCap ? (raw.fpsCap as WorldFpsCap) : profile.fpsCap, showFps, autoQuality: true };
  }
  return buildAutoRenderSettings(profile, showFps);
}

export function areRenderSettingsEqual(a: WorldRenderSettings, b: WorldRenderSettings): boolean {
  return a.quality === b.quality && a.fpsCap === b.fpsCap && a.showFps === b.showFps && Boolean(a.autoQuality) === Boolean(b.autoQuality);
}

export function resolveStoredRenderSettings(
  profile: DetectedGraphicsProfile,
  dbSaved?: WorldRenderSettings | null,
): WorldRenderSettings {
  try {
    const raw =
      window.localStorage.getItem(WORLD_RENDER_STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_WORLD_RENDER_STORAGE_KEY);
    if (raw) return normalizeRenderSettings(JSON.parse(raw) as Partial<WorldRenderSettings>, profile);
  } catch {
    // Fall through to account-synced DB preference or auto-detect.
  }
  return dbSaved ? normalizeRenderSettings(dbSaved, profile) : buildAutoRenderSettings(profile, false);
}
