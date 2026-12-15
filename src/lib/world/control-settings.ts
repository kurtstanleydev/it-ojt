import type {
  SavedWorldControlSlotLayout,
  SavedWorldControlSettings,
  SavedWorldMotoSteerMode,
} from "@/lib/preferences/constants";

export type WorldControlSettings = SavedWorldControlSettings;
export type WorldControlSlotLayout = SavedWorldControlSlotLayout;
export type WorldMotoSteerMode = SavedWorldMotoSteerMode;

export type WorldControlSlotId =
  | "stick"
  | "jump"
  | "motoSteer"
  | "motoGear"
  | "motoBrake"
  | "motoDrift"
  | "motoGas";

export const WORLD_CONTROLS_STORAGE_KEY = "it-ojt:world-controls-v1";

export const DEFAULT_WORLD_CONTROL_SETTINGS: WorldControlSettings = {
  analogLocked: true,
  buttonScale: 1,
  controlOpacity: 0.92,
  leftHanded: false,
  motoSteerMode: "buttons",
  customLayout: {},
};

export interface ControlSlotDefaultRect {
  readonly id: WorldControlSlotId;
  readonly label: string;
  readonly group: "foot" | "moto";
  /** Default viewport anchor percentage (0..100). */
  readonly xPct: number;
  readonly yPct: number;
}

export const DEFAULT_CONTROL_SLOT_POSITIONS: Record<
  WorldControlSlotId,
  ControlSlotDefaultRect
> = {
  stick: { id: "stick", label: "Analog Stick", group: "foot", xPct: 12, yPct: 84 },
  jump: { id: "jump", label: "Jump", group: "foot", xPct: 89, yPct: 85 },
  motoSteer: { id: "motoSteer", label: "Steer", group: "moto", xPct: 16, yPct: 85 },
  motoGear: { id: "motoGear", label: "D / N / R & Gear", group: "moto", xPct: 16, yPct: 68 },
  motoBrake: { id: "motoBrake", label: "Brake", group: "moto", xPct: 64, yPct: 85 },
  motoDrift: { id: "motoDrift", label: "Drift", group: "moto", xPct: 77, yPct: 85 },
  motoGas: { id: "motoGas", label: "Gas", group: "moto", xPct: 90, yPct: 85 },
};

export function clampSlotOffset(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(-40, Math.min(40, Math.round(val * 10) / 10));
}

export function normalizeWorldControlSettings(
  raw: Partial<WorldControlSettings> | null | undefined,
): WorldControlSettings {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_WORLD_CONTROL_SETTINGS, customLayout: {} };
  }
  const scale =
    typeof raw.buttonScale === "number" && Number.isFinite(raw.buttonScale)
      ? Math.max(0.8, Math.min(1.3, Math.round(raw.buttonScale * 100) / 100))
      : DEFAULT_WORLD_CONTROL_SETTINGS.buttonScale;
  const opacity =
    typeof raw.controlOpacity === "number" && Number.isFinite(raw.controlOpacity)
      ? Math.max(0.45, Math.min(1, Math.round(raw.controlOpacity * 100) / 100))
      : DEFAULT_WORLD_CONTROL_SETTINGS.controlOpacity;
  const motoSteerMode: WorldMotoSteerMode =
    raw.motoSteerMode === "analog" ? "analog" : "buttons";

  const customLayout: Partial<Record<WorldControlSlotId, WorldControlSlotLayout>> = {};
  if (raw.customLayout && typeof raw.customLayout === "object") {
    for (const key of Object.keys(DEFAULT_CONTROL_SLOT_POSITIONS) as WorldControlSlotId[]) {
      const slot = raw.customLayout[key];
      if (
        slot &&
        typeof slot === "object" &&
        typeof slot.dxPct === "number" &&
        typeof slot.dyPct === "number"
      ) {
        const dxPct = clampSlotOffset(slot.dxPct);
        const dyPct = clampSlotOffset(slot.dyPct);
        if (dxPct !== 0 || dyPct !== 0) {
          customLayout[key] = { dxPct, dyPct };
        }
      }
    }
  }

  return {
    analogLocked:
      typeof raw.analogLocked === "boolean"
        ? raw.analogLocked
        : DEFAULT_WORLD_CONTROL_SETTINGS.analogLocked,
    buttonScale: scale,
    controlOpacity: opacity,
    leftHanded: Boolean(raw.leftHanded),
    motoSteerMode,
    customLayout,
  };
}

export function resolveControlSlotCoords(
  slotId: WorldControlSlotId,
  settings: WorldControlSettings,
): { xPct: number; yPct: number } {
  const base = DEFAULT_CONTROL_SLOT_POSITIONS[slotId];
  const baseX = settings.leftHanded ? 100 - base.xPct : base.xPct;
  const offset = settings.customLayout?.[slotId];
  const xPct = Math.max(6, Math.min(94, baseX + (offset?.dxPct ?? 0)));
  const yPct = Math.max(18, Math.min(93, base.yPct + (offset?.dyPct ?? 0)));
  return { xPct, yPct };
}

export function hasCustomControlOffsets(settings: WorldControlSettings): boolean {
  const layout = settings.customLayout;
  if (!layout) return false;
  return Object.values(layout).some(
    (slot) => slot && (slot.dxPct !== 0 || slot.dyPct !== 0),
  );
}

export function resolveStoredWorldControlSettings(
  serverPrefs: Partial<WorldControlSettings> | null | undefined,
): WorldControlSettings {
  if (serverPrefs) return normalizeWorldControlSettings(serverPrefs);
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(WORLD_CONTROLS_STORAGE_KEY);
      if (raw) {
        return normalizeWorldControlSettings(
          JSON.parse(raw) as Partial<WorldControlSettings>,
        );
      }
    } catch {
      // Ignore storage errors.
    }
  }
  return normalizeWorldControlSettings(null);
}
