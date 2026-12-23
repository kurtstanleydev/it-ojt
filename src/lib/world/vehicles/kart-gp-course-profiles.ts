/**
 * Unique per-course non-linear layouts, biome-true surface physics zones, tunnel placements,
 * and dynamic Lap 3 events for ALL 8 Grand Prix circuits (zero shared copy-paste templates).
 */
import type { KartTrackId } from "@/lib/world/vehicles/kart-gp-track-blueprints";

export type GpSurfaceZoneKind =
  | "wind"
  | "ice-wet"
  | "splash"
  | "crosswind"
  | "magma-vent"
  | "cobble-rumble"
  | "sand-drift"
  | "neon-hyper";

export interface KartCourseProfile {
  readonly splitIslandIndices: readonly number[];
  readonly megaCannons: ReadonlyArray<readonly [number, number, 1 | 2 | 3]>;
  readonly surfaceZones: ReadonlyArray<readonly [number, GpSurfaceZoneKind]>;
  readonly crates: ReadonlyArray<readonly [number, number]>;
  readonly laserGates: ReadonlyArray<readonly [number, number, number, number, number, boolean]>;
  readonly slalomGates: ReadonlyArray<readonly [number, number, boolean]>;
  readonly tunnelIndices: readonly number[];
  readonly lap3EventBanner: string;
}

export const KART_COURSE_PROFILES: Readonly<Record<KartTrackId, KartCourseProfile>> = {
  "ojt-international": {
    splitIslandIndices: [22, 104],
    megaCannons: [[60, 0, 1], [130, 0, 2], [90, -2.5, 3]],
    surfaceZones: [[36, "wind"], [84, "crosswind"], [118, "splash"]],
    crates: [
      [16, -5.8], [17, 5.8], [24, 5.6], [42, -6.0], [70, 6.0],
      [88, -5.6], [105, 5.8], [124, -6.0], [142, 5.8], [156, -5.6],
    ],
    laserGates: [[72, 4.9, 1.5, 1.05, 0.3, false], [140, 4.7, 1.5, 1.0, 2.2, false]],
    slalomGates: [[30, -5.8, false], [94, 5.8, false], [150, -5.6, true]],
    tunnelIndices: [28, 31, 34, 82],
    lap3EventBanner: "LAP 3 · CHAMPIONSHIP OVERDRIVE & HYPER-CANNON!",
  },
  "manila-bay-sunset": {
    splitIslandIndices: [28, 112],
    megaCannons: [[52, 1.5, 1], [124, -1.5, 2], [74, 0, 3]],
    surfaceZones: [[34, "wind"], [78, "sand-drift"], [116, "splash"]],
    crates: [
      [18, 5.8], [20, -5.8], [32, -5.4], [58, 6.0], [82, -6.0],
      [96, 5.6], [114, -5.8], [132, 6.0], [146, -5.8], [158, 5.4],
    ],
    laserGates: [[68, 5.1, 1.45, 1.1, 0.6, false], [136, 4.8, 1.45, 1.0, 2.5, true]],
    slalomGates: [[24, 5.6, false], [88, -5.8, false], [144, 5.6, false], [104, -5.4, true]],
    tunnelIndices: [40, 43, 46, 100],
    lap3EventBanner: "LAP 3 · BAY TIDE SURGE & TURBO SLALOM OPEN!",
  },
  "baguio-pine-touge": {
    splitIslandIndices: [18, 86, 134],
    megaCannons: [[64, -1.5, 1], [126, 1.5, 2], [44, 0, 3]],
    surfaceZones: [[30, "ice-wet"], [76, "crosswind"], [112, "ice-wet"]],
    crates: [
      [15, -5.6], [26, 5.8], [48, -5.8], [62, 5.6], [80, -5.8],
      [92, 5.8], [110, -5.6], [128, 5.8], [144, -5.6], [154, 5.6],
    ],
    laserGates: [[54, 4.6, 1.5, 1.0, 0.2, false], [120, 4.5, 1.55, 0.95, 2.0, false]],
    slalomGates: [[34, 5.6, false], [90, -5.6, false], [148, 5.4, true]],
    tunnelIndices: [22, 25, 28, 104],
    lap3EventBanner: "LAP 3 · PINE MIST DOWNPOUR & RIDGE CANNON!",
  },
  "bgc-neon-midnight": {
    splitIslandIndices: [24, 96],
    megaCannons: [[56, 0, 1], [132, 0, 2], [86, 2.0, 3]],
    surfaceZones: [[20, "neon-hyper"], [74, "ice-wet"], [120, "neon-hyper"]],
    crates: [
      [14, 5.8], [30, -5.8], [44, 5.8], [66, -5.8], [84, 5.8],
      [100, -5.8], [118, 5.8], [136, -5.8], [148, 5.8], [156, -5.6],
    ],
    laserGates: [[62, 4.4, 1.55, 0.95, 0.4, false], [108, 4.3, 1.55, 0.95, 1.9, false], [144, 4.2, 1.5, 0.9, 0.8, true]],
    slalomGates: [[28, -5.6, false], [88, 5.8, false], [138, -5.6, true]],
    tunnelIndices: [32, 35, 38, 92],
    lap3EventBanner: "LAP 3 · BGC HYPER-LANES & LASER OVERCLOCK!",
  },
  "mayon-volcano-caldera": {
    splitIslandIndices: [26, 108],
    megaCannons: [[58, -1.5, 1], [128, 1.5, 2], [80, 0, 3]],
    surfaceZones: [[38, "magma-vent"], [82, "crosswind"], [122, "magma-vent"]],
    crates: [
      [16, -5.8], [34, 5.8], [46, -5.8], [68, 5.8], [86, -5.8],
      [104, 5.8], [120, -5.8], [138, 5.8], [150, -5.8], [158, 5.6],
    ],
    laserGates: [[70, 4.5, 1.55, 0.95, 0.5, false], [134, 4.4, 1.55, 0.95, 2.1, false]],
    slalomGates: [[22, 5.6, false], [92, -5.6, false], [146, 5.6, true]],
    tunnelIndices: [18, 21, 24, 78],
    lap3EventBanner: "LAP 3 · MAYON MAGMA VENTS ERUPTING!",
  },
  "intramuros-cobble-gp": {
    splitIslandIndices: [20, 98],
    megaCannons: [[54, 1.5, 1], [122, -1.5, 2], [88, 0, 3]],
    surfaceZones: [[32, "cobble-rumble"], [78, "wind"], [116, "cobble-rumble"]],
    crates: [
      [14, -5.6], [28, 5.6], [42, -5.6], [62, 5.6], [84, -5.6],
      [102, 5.6], [118, -5.6], [136, 5.6], [148, -5.6], [156, 5.6],
    ],
    laserGates: [[68, 5.0, 1.45, 1.05, 0.7, false], [132, 4.8, 1.45, 1.0, 2.4, false]],
    slalomGates: [[26, -5.6, false], [90, 5.6, false], [142, -5.6, true]],
    tunnelIndices: [36, 39, 42, 96],
    lap3EventBanner: "LAP 3 · PUERTA REAL FIESTA OVERDRIVE!",
  },
  "siargao-sky-bridge": {
    splitIslandIndices: [30, 102],
    megaCannons: [[50, 0, 1], [118, 0, 2], [84, 1.8, 3]],
    surfaceZones: [[26, "wind"], [72, "sand-drift"], [114, "splash"]],
    crates: [
      [18, 5.8], [24, -5.8], [40, 5.8], [64, -5.8], [80, 5.8],
      [98, -5.8], [116, 5.8], [134, -5.8], [146, 5.8], [156, -5.6],
    ],
    laserGates: [[66, 4.7, 1.5, 1.0, 0.3, false], [136, 4.6, 1.5, 0.95, 2.3, false]],
    slalomGates: [[32, 5.8, false], [88, -5.8, false], [140, 5.8, false], [108, -5.6, true]],
    tunnelIndices: [22, 25, 28, 110],
    lap3EventBanner: "LAP 3 · CLOUD9 SKY-CANNON & REEF BOOST!",
  },
  "taal-obsidian-gauntlet": {
    splitIslandIndices: [22, 78, 128],
    megaCannons: [[56, -1.5, 1], [116, 1.5, 2], [86, 0, 3]],
    surfaceZones: [[34, "magma-vent"], [72, "crosswind"], [118, "magma-vent"]],
    crates: [
      [15, -5.6], [26, 5.6], [44, -5.6], [64, 5.6], [82, -5.6],
      [98, 5.6], [114, -5.6], [132, 5.6], [146, -5.6], [156, 5.6],
    ],
    laserGates: [[60, 4.2, 1.6, 0.9, 0.2, false], [102, 4.1, 1.6, 0.9, 1.7, false], [142, 4.0, 1.6, 0.85, 0.9, true]],
    slalomGates: [[28, -5.6, false], [92, 5.6, false], [148, -5.6, true]],
    tunnelIndices: [16, 19, 22, 90],
    lap3EventBanner: "LAP 3 · TAAL BOSS CALDERA OVERDRIVE!",
  },
};

export function getKartCourseProfile(trackId: KartTrackId): KartCourseProfile {
  return KART_COURSE_PROFILES[trackId] ?? KART_COURSE_PROFILES["ojt-international"];
}
