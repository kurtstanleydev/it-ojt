export type WorldAudioChannel = "music" | "ambience" | "sfx";

export interface WorldAudioVolumeSettings {
  readonly master: number;
  readonly music: number;
  readonly ambience: number;
  readonly sfx: number;
  readonly muted: boolean;
}

export const WORLD_AUDIO_STORAGE_KEY = "ojt-world-audio-v1";

export const DEFAULT_WORLD_AUDIO_SETTINGS: WorldAudioVolumeSettings = {
  master: 0.85,
  music: 0.82,
  ambience: 0.92,
  sfx: 0.85,
  muted: false,
};

interface ContextBusGraph {
  readonly ctx: AudioContext;
  readonly masterGain: GainNode;
  readonly musicGain: GainNode;
  readonly ambienceGain: GainNode;
  readonly sfxGain: GainNode;
  readonly compressor: DynamicsCompressorNode | null;
}

const busByCtx = new WeakMap<AudioContext, ContextBusGraph>();
const liveBuses = new Set<ContextBusGraph>();
const listeners = new Set<(next: WorldAudioVolumeSettings) => void>();

let cachedSettings: WorldAudioVolumeSettings | null = null;

function clamp01(value: unknown, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return value < 0 ? 0 : value > 1 ? 1 : Math.round(value * 100) / 100;
}

/** Smooth perceptual volume curve (gentle power law so 50% sounds like half loudness). */
export function volumeToGain(level: number): number {
  const clamped = Math.max(0, Math.min(1, level));
  if (clamped <= 0.001) return 0;
  return clamped * clamped * 0.6 + clamped * 0.4;
}

function loadSettings(): WorldAudioVolumeSettings {
  if (cachedSettings) return cachedSettings;
  if (typeof window === "undefined") {
    cachedSettings = DEFAULT_WORLD_AUDIO_SETTINGS;
    return cachedSettings;
  }
  try {
    const raw = window.localStorage.getItem(WORLD_AUDIO_STORAGE_KEY);
    if (!raw) {
      cachedSettings = DEFAULT_WORLD_AUDIO_SETTINGS;
      return cachedSettings;
    }
    const parsed = JSON.parse(raw) as Partial<WorldAudioVolumeSettings>;
    cachedSettings = {
      master: clamp01(parsed.master, DEFAULT_WORLD_AUDIO_SETTINGS.master),
      music: clamp01(parsed.music, DEFAULT_WORLD_AUDIO_SETTINGS.music),
      ambience: clamp01(parsed.ambience, DEFAULT_WORLD_AUDIO_SETTINGS.ambience),
      sfx: clamp01(parsed.sfx, DEFAULT_WORLD_AUDIO_SETTINGS.sfx),
      muted: Boolean(parsed.muted),
    };
  } catch {
    cachedSettings = DEFAULT_WORLD_AUDIO_SETTINGS;
  }
  return cachedSettings;
}

function applySettingsToBus(bus: ContextBusGraph, s: WorldAudioVolumeSettings, immediate = false): void {
  if (bus.ctx.state === "closed") {
    liveBuses.delete(bus);
    return;
  }
  const masterVal = s.muted ? 0 : volumeToGain(s.master);
  const musicVal = volumeToGain(s.music);
  const ambVal = volumeToGain(s.ambience);
  const sfxVal = volumeToGain(s.sfx);

  if (immediate || bus.ctx.state !== "running") {
    bus.masterGain.gain.value = masterVal;
    bus.musicGain.gain.value = musicVal;
    bus.ambienceGain.gain.value = ambVal;
    bus.sfxGain.gain.value = sfxVal;
    return;
  }
  const now = bus.ctx.currentTime;
  bus.masterGain.gain.setTargetAtTime(masterVal, now, 0.04);
  bus.musicGain.gain.setTargetAtTime(musicVal, now, 0.04);
  bus.ambienceGain.gain.setTargetAtTime(ambVal, now, 0.04);
  bus.sfxGain.gain.setTargetAtTime(sfxVal, now, 0.04);
}

export function getWorldAudioSettings(): WorldAudioVolumeSettings {
  return loadSettings();
}

export function setWorldAudioSettings(
  patch: Partial<WorldAudioVolumeSettings>,
): WorldAudioVolumeSettings {
  const prev = loadSettings();
  const next: WorldAudioVolumeSettings = {
    master: patch.master !== undefined ? clamp01(patch.master, prev.master) : prev.master,
    music: patch.music !== undefined ? clamp01(patch.music, prev.music) : prev.music,
    ambience: patch.ambience !== undefined ? clamp01(patch.ambience, prev.ambience) : prev.ambience,
    sfx: patch.sfx !== undefined ? clamp01(patch.sfx, prev.sfx) : prev.sfx,
    muted: patch.muted !== undefined ? Boolean(patch.muted) : prev.muted,
  };
  cachedSettings = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(WORLD_AUDIO_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors in private browsing.
    }
  }
  for (const bus of liveBuses) {
    applySettingsToBus(bus, next, false);
  }
  for (const fn of listeners) {
    fn(next);
  }
  return next;
}

export function subscribeWorldAudioSettings(
  listener: (next: WorldAudioVolumeSettings) => void,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Returns the routed category GainNode (`music` | `ambience` | `sfx`) for any AudioContext.
 * All buses merge into a master GainNode + gentle DynamicsCompressorNode so lush ambience,
 * Animal Crossing-style music, and crisp SFX stay loud and warm with zero digital clipping.
 */
export function getAudioBus(ctx: AudioContext, channel: WorldAudioChannel): AudioNode {
  let bus = busByCtx.get(ctx);
  if (!bus) {
    const masterGain = ctx.createGain();
    const musicGain = ctx.createGain();
    const ambienceGain = ctx.createGain();
    const sfxGain = ctx.createGain();

    let compressor: DynamicsCompressorNode | null = null;
    if (typeof ctx.createDynamicsCompressor === "function") {
      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -10;
      compressor.knee.value = 18;
      compressor.ratio.value = 3.5;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.16;
      masterGain.connect(compressor);
      compressor.connect(ctx.destination);
    } else {
      masterGain.connect(ctx.destination);
    }

    musicGain.connect(masterGain);
    ambienceGain.connect(masterGain);
    sfxGain.connect(masterGain);

    bus = { ctx, masterGain, musicGain, ambienceGain, sfxGain, compressor };
    busByCtx.set(ctx, bus);
    liveBuses.add(bus);
    applySettingsToBus(bus, loadSettings(), true);
  }

  return channel === "music"
    ? bus.musicGain
    : channel === "ambience"
      ? bus.ambienceGain
      : bus.sfxGain;
}

export function releaseAudioBus(ctx: AudioContext | null): void {
  if (!ctx) return;
  const bus = busByCtx.get(ctx);
  if (!bus) return;
  liveBuses.delete(bus);
  busByCtx.delete(ctx);
  try {
    bus.musicGain.disconnect();
    bus.ambienceGain.disconnect();
    bus.sfxGain.disconnect();
    bus.masterGain.disconnect();
    bus.compressor?.disconnect();
  } catch {
    // Ignore already-disconnected nodes.
  }
}
