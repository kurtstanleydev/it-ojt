import { OFFICE_FLOOR_Y } from "@/lib/world/layout";

export type DeskShowcasePreset = "hero" | "item" | "chair" | "top";

export interface DeskShowcaseCameraOut {
  camX: number;
  camY: number;
  camZ: number;
  lookX: number;
  lookY: number;
  lookZ: number;
  fov: number;
}

export function createDeskShowcaseCameraOut(): DeskShowcaseCameraOut {
  return { camX: 0, camY: 2.5, camZ: 4, lookX: 0, lookY: 1, lookZ: 0, fov: 38 };
}

interface PresetSpec {
  dist: number;
  baseYaw: number;
  basePitch: number;
  focusDx: number;
  focusDy: number;
  focusDz: number;
  fov: number;
}

const PRESET_SPECS: Record<DeskShowcasePreset, PresetSpec> = {
  // Cozy 3/4 front-right showcase capturing monitor, wood surface, desk item, lamp, chair & nameplate
  hero: { dist: 4.15, baseYaw: 0.34, basePitch: 0.36, focusDx: -0.08, focusDy: 1.04, focusDz: 0.08, fov: 39 },
  // Intimate close-up on the left personal corner (Lucky Cat / Duck / Matcha / Globe + Lamp)
  item: { dist: 2.05, baseYaw: 0.42, basePitch: 0.3, focusDx: -1.04, focusDy: 1.02, focusDz: 0.08, fov: 36 },
  // Low stylish angle framing the ergonomic chair, nameplate & under-desk accent glow
  chair: { dist: 3.35, baseYaw: -0.44, basePitch: 0.25, focusDx: 0.18, focusDy: 0.82, focusDz: 0.56, fov: 39 },
  // Crisp aesthetic flat-lay top-down desk setup inspection
  top: { dist: 4.35, baseYaw: 0.04, basePitch: 1.12, focusDx: 0, focusDy: 0.86, focusDz: 0.06, fov: 41 },
};

/**
 * Pure zero-GC close-up desk customization camera solver.
 * Automatically frames the desk into the open left half on desktop (beside the right-docked
 * customizer panel) or the open upper half on mobile portrait (above the bottom sheet),
 * while supporting smooth interactive pointer orbit offsets.
 */
export function computeDeskShowcaseCameraInto(
  out: DeskShowcaseCameraOut,
  deskCx: number,
  deskCz: number,
  preset: DeskShowcasePreset,
  yawOffset: number,
  pitchOffset: number,
  aspect: number,
): DeskShowcaseCameraOut {
  const spec = PRESET_SPECS[preset];
  const isPortrait = aspect < 0.92;
  const isDesktopSplit = aspect >= 1.12;

  const yaw = spec.baseYaw + Math.max(-1.45, Math.min(1.45, yawOffset));
  const pitch = Math.max(0.14, Math.min(1.28, spec.basePitch + pitchOffset));
  const dist = spec.dist * (isPortrait ? 1.28 : 1.0);

  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);

  // Camera right vector in XZ plane: (cosY, 0, -sinY).
  // Shifting look target slightly +right places the desk cleanly in the OPEN LEFT viewport area!
  const rightShift = isDesktopSplit ? dist * 0.21 : 0;
  // On mobile portrait, shifting look target downward puts the desk cleanly in the UPPER open half!
  const downShift = isPortrait ? -dist * 0.16 : 0;

  const targetX = deskCx + spec.focusDx + cosY * rightShift;
  const targetY = OFFICE_FLOOR_Y + spec.focusDy + downShift;
  const targetZ = deskCz + spec.focusDz - sinY * rightShift;

  out.lookX = targetX;
  out.lookY = targetY;
  out.lookZ = targetZ;
  out.camX = targetX + sinY * cosP * dist;
  out.camY = Math.max(OFFICE_FLOOR_Y + 0.82, targetY + sinP * dist);
  out.camZ = targetZ + cosY * cosP * dist;
  out.fov = isPortrait ? spec.fov + 5 : spec.fov;
  return out;
}
