/**
 * Pure static track blueprints for the 5 biome Grand Prix circuits (complementing OJT GP).
 * Every track shares a clean East Pit Straight (`x = 104`, `z = +80 .. -110`), 22 waypoints ->
 * 176 spline points, 12.4m road width, 1.5–1.85 km length, 15 item boxes, moving sweepers,
 * aerial boost rings, and biome pulsing hazards.
 */
import type { GpPoint2D } from "@/lib/world/vehicles/kart-gp-layout";
import type { WorldSkyMood } from "@/lib/world/types";

export type KartTrackId =
  | "ojt-international"
  | "manila-bay-sunset"
  | "baguio-pine-touge"
  | "bgc-neon-midnight"
  | "mayon-volcano-caldera"
  | "intramuros-cobble-gp";

export type KartTrackBiome =
  | "meadow"
  | "coastal"
  | "touge"
  | "neon"
  | "volcano"
  | "heritage";

export interface RawTrackBlueprint {
  readonly id: KartTrackId;
  readonly name: string;
  readonly shortName: string;
  readonly tagline: string;
  readonly biome: KartTrackBiome;
  readonly difficultyStars: 1 | 2 | 3;
  readonly accentHex: string;
  readonly skyMoodOverride: WorldSkyMood | null;
  readonly curbColorA: readonly [number, number, number];
  readonly curbColorB: readonly [number, number, number];
  readonly gantryTitle: string;
  readonly skybridgeTitle: string;
  readonly skybridgeSub: string;
  readonly pitGraffiti: readonly [string, string, string];
  readonly runoffLabel: string;
  readonly pulseHazardBanner: string;
  readonly waypoints: readonly GpPoint2D[];
  readonly boostPads: ReadonlyArray<readonly [number, number]>;
  readonly jumpRamps: ReadonlyArray<readonly [number, number]>;
  readonly oilSlicks: ReadonlyArray<readonly [number, number, number]>;
  readonly chicaneCones: ReadonlyArray<readonly [number, number]>;
  readonly sweepers: ReadonlyArray<readonly [number, number, number, number]>; // [idx, amp, speedRad, phase]
  readonly pulseHazards: ReadonlyArray<readonly [number, number, number, number, number, number, number]>;
  readonly itemRows: readonly number[];
  readonly skybridgeIdx: number;
  readonly runoffIndices: readonly number[];
}

export const BIOME_TRACK_BLUEPRINTS: readonly RawTrackBlueprint[] = [
  // 2. Manila Bay Boulevard — Blazing sunset coastal highway + sweeping twin baywalk straights + 4 Jump Ramps!
  {
    id: "manila-bay-sunset",
    name: "Manila Bay Boulevard",
    shortName: "Manila Bay",
    tagline: "Wide 1.7 km sunset highway with quad ramps, air rings & rolling buoys.",
    biome: "coastal",
    difficultyStars: 1,
    accentHex: "#F97316",
    skyMoodOverride: "uwian",
    curbColorA: [0.06, 0.72, 0.78],
    curbColorB: [0.99, 0.96, 0.9],
    gantryTitle: "MANILA BAY BOULEVARD GP",
    skybridgeTitle: "ROXAS BAYWALK CORNICHE",
    skybridgeSub: "1.7KM SUNSET SEASIDE STRAIGHT",
    pitGraffiti: ["BAWAL MALIGO · MALALIM", "TITE DRIFT CLUB PH", "MANILA BAY FULL SEND"],
    runoffLabel: "SAND",
    pulseHazardBanner: "SURF SPLASH!",
    waypoints: [
      { x: 104, z: 24 },    { x: 104, z: -44 },   { x: 104, z: -110 },  { x: 74, z: -182 },
      { x: 4, z: -226 },    { x: -82, z: -232 },  { x: -172, z: -232 }, { x: -260, z: -216 },
      { x: -326, z: -164 }, { x: -334, z: -82 },  { x: -292, z: -12 },  { x: -218, z: 32 },
      { x: -272, z: 94 },   { x: -326, z: 154 },  { x: -292, z: 218 },  { x: -212, z: 238 },
      { x: -122, z: 238 },  { x: -30, z: 236 },   { x: 56, z: 222 },    { x: 100, z: 180 },
      { x: 104, z: 130 },   { x: 104, z: 80 },
    ],
    boostPads: [
      [10, 0], [36, -2.2], [50, 2.1], [68, -2.0], [90, 0], [116, 2.1], [130, -2.2], [144, 2.0], [156, 0],
    ],
    jumpRamps: [[42, 0], [82, 1.8], [132, 1.8], [148, -1.8]],
    oilSlicks: [
      [26, 2.5, 2.0], [60, -2.3, 2.0], [78, 2.4, 2.0], [102, -2.3, 2.05], [122, 2.3, 2.0], [154, -2.3, 2.0],
    ],
    chicaneCones: [
      [86, -4.4], [87, -4.4], [95, 4.4], [96, 4.4], [105, -4.4], [106, -4.4], [126, 4.4], [127, 4.4],
    ],
    sweepers: [
      [54, 4.6, 1.5, 0.0],
      [98, 4.4, 1.75, 1.9],
      [138, 4.6, 1.6, 3.8],
    ],
    pulseHazards: [
      [66, 0.0, 2.6, 5.4, 1.65, 1.15, 0.4],
      [118, 0.0, 2.6, 5.0, 1.6, 1.1, 2.7],
    ],
    itemRows: [14, 48, 84, 118, 152],
    skybridgeIdx: 138,
    runoffIndices: [24, 66, 114, 156],
  },

  // 3. Cordillera Pine Touge — Technical misty mountain switchbacks & hairpin chains!
  {
    id: "baguio-pine-touge",
    name: "Cordillera Pine Touge",
    shortName: "Pine Touge",
    tagline: "1.7 km misty mountain switchbacks, slalom gates & rolling pine logs.",
    biome: "touge",
    difficultyStars: 3,
    accentHex: "#10B981",
    skyMoodOverride: "day",
    curbColorA: [0.95, 0.78, 0.08],
    curbColorB: [0.12, 0.16, 0.22],
    gantryTitle: "CORDILLERA PINE TOUGE",
    skybridgeTitle: "KENNON PASS OVERLOOK",
    skybridgeSub: "1.7KM HIGHLAND SWITCHBACK",
    pitGraffiti: ["MAG-INGAT SA KURBA", "BAWAL UMIHI · MALAMIG", "TITE TOUGE · NO BRAKES"],
    runoffLabel: "GRAVEL",
    pulseHazardBanner: "ROCKSLIDE!",
    waypoints: [
      { x: 104, z: 24 },    { x: 104, z: -44 },   { x: 104, z: -110 },  { x: 72, z: -176 },
      { x: 8, z: -146 },    { x: -46, z: -204 },  { x: -120, z: -222 }, { x: -176, z: -168 },
      { x: -244, z: -202 }, { x: -304, z: -152 }, { x: -298, z: -72 },  { x: -226, z: -30 },
      { x: -186, z: 36 },   { x: -250, z: 88 },   { x: -294, z: 156 },  { x: -238, z: 218 },
      { x: -160, z: 176 },  { x: -84, z: 220 },   { x: 2, z: 222 },     { x: 78, z: 194 },
      { x: 104, z: 134 },   { x: 104, z: 80 },
    ],
    boostPads: [[10, 0], [44, -2.0], [66, 2.0], [84, 0], [108, -2.1], [122, 2.1], [148, 0]],
    jumpRamps: [[40, 1.7], [90, -1.7], [142, -1.7]],
    oilSlicks: [
      [26, 2.3, 2.0], [52, -2.3, 2.0], [74, 2.3, 2.0], [100, -2.2, 2.05], [116, 2.3, 2.0],
      [132, -2.2, 2.0], [154, 2.2, 2.0],
    ],
    chicaneCones: [
      [30, -4.4], [31, -4.4], [35, 4.4], [36, 4.4],
      [56, 4.4], [57, 4.4], [94, -4.4], [95, -4.4],
      [104, 4.4], [105, 4.4], [128, -4.4], [129, -4.4],
    ],
    sweepers: [
      [48, 4.3, 1.85, 0.5],
      [82, 4.4, 1.95, 2.2],
      [114, 4.3, 1.9, 3.9],
      [146, 4.4, 1.8, 5.1],
    ],
    pulseHazards: [
      [62, 0.0, 2.55, 4.9, 1.65, 1.1, 0.3],
      [108, 0.0, 2.55, 4.8, 1.65, 1.05, 2.2],
      [136, 0.0, 2.55, 5.2, 1.6, 1.15, 3.8],
    ],
    itemRows: [14, 48, 82, 116, 150],
    skybridgeIdx: 144,
    runoffIndices: [24, 68, 114, 156, 36],
  },

  // 4. BGC Neon Circuit — Cyberpunk Midnight Street Circuit w/ 90-degree urban corners & patrol drones!
  {
    id: "bgc-neon-midnight",
    name: "BGC Neon Circuit",
    shortName: "BGC Neon",
    tagline: "1.6 km midnight street grid with patrol drones, laser strips & sky chutes.",
    biome: "neon",
    difficultyStars: 3,
    accentHex: "#38BDF8",
    skyMoodOverride: "night",
    curbColorA: [0.06, 0.85, 0.96],
    curbColorB: [0.92, 0.22, 0.72],
    gantryTitle: "BGC NEON STREET GP",
    skybridgeTitle: "HIGH STREET SKYBRIDGE",
    skybridgeSub: "1.6KM MIDNIGHT UNDERGROUND GP",
    pitGraffiti: ["BGC UNDERGROUND GP", "BAWAL KARERA (CHAROT)", "TITE TURBO #99"],
    runoffLabel: "CURB",
    pulseHazardBanner: "LASER SHOCK!",
    waypoints: [
      { x: 104, z: 24 },    { x: 104, z: -44 },   { x: 104, z: -110 },  { x: 72, z: -180 },
      { x: -2, z: -202 },   { x: -78, z: -198 },  { x: -120, z: -136 }, { x: -190, z: -126 },
      { x: -256, z: -168 }, { x: -310, z: -116 }, { x: -312, z: -34 },  { x: -302, z: 50 },
      { x: -242, z: 98 },   { x: -238, z: 156 },  { x: -252, z: 214 },  { x: -186, z: 238 },
      { x: -106, z: 228 },  { x: -22, z: 218 },   { x: 56, z: 210 },    { x: 102, z: 178 },
      { x: 104, z: 130 },   { x: 104, z: 80 },
    ],
    boostPads: [[10, 0], [34, 0], [58, -2.1], [82, -2.0], [116, 2.0], [134, 0], [148, 2.0], [156, -1.9]],
    jumpRamps: [[36, 1.8], [84, -1.8], [140, -1.8]],
    oilSlicks: [
      [24, 2.3, 2.0], [52, -2.2, 2.0], [72, 2.3, 2.0], [96, -2.2, 2.05], [122, 2.2, 2.0], [152, -2.1, 2.0],
    ],
    chicaneCones: [
      [46, -4.4], [47, -4.4], [51, 4.4], [52, 4.4],
      [62, 4.4], [63, 4.4], [102, -4.4], [103, -4.4],
      [110, 4.4], [111, 4.4], [126, -4.4], [127, -4.4],
    ],
    sweepers: [
      [44, 4.5, 2.0, 0.4],
      [78, 4.5, 2.1, 1.7],
      [108, 4.4, 2.05, 3.2],
      [132, 4.5, 1.95, 4.8],
      [150, 4.3, 2.1, 0.9],
    ],
    pulseHazards: [
      [66, 0.0, 2.6, 4.7, 1.6, 1.05, 0.2],
      [92, 0.0, 2.6, 4.9, 1.65, 1.1, 2.1],
      [128, 0.0, 2.6, 4.8, 1.6, 1.05, 3.6],
    ],
    itemRows: [12, 46, 80, 114, 146],
    skybridgeIdx: 138,
    runoffIndices: [24, 72, 118, 152],
  },

  // 5. Mayon Lava Ring — Volcanic Obsidian & Molten Magma Caldera w/ 4 Jump Ramps & pulsing magma vents!
  {
    id: "mayon-volcano-caldera",
    name: "Mayon Lava Ring",
    shortName: "Mayon Lava",
    tagline: "1.8 km obsidian caldera with pulsing magma vents, rolling boulders & 4 ramps.",
    biome: "volcano",
    difficultyStars: 3,
    accentHex: "#F59E0B",
    skyMoodOverride: "uwian",
    curbColorA: [0.98, 0.42, 0.06],
    curbColorB: [0.14, 0.12, 0.16],
    gantryTitle: "MAYON CALDERA GRAND PRIX",
    skybridgeTitle: "OBSIDIAN CRATER BRIDGE",
    skybridgeSub: "1.8KM ACTIVE MAGMA ZONE",
    pitGraffiti: ["MAINIT PRE! FULL SEND", "BAWAL TUMALON SA LAVA", "TITE VOLCANO GP"],
    runoffLabel: "MAGMA",
    pulseHazardBanner: "MAGMA VENT!",
    waypoints: [
      { x: 104, z: 24 },    { x: 104, z: -44 },   { x: 104, z: -110 },  { x: 64, z: -196 },
      { x: -16, z: -252 },  { x: -106, z: -232 }, { x: -194, z: -254 }, { x: -282, z: -222 },
      { x: -348, z: -152 }, { x: -350, z: -58 },  { x: -286, z: 16 },   { x: -332, z: 96 },
      { x: -338, z: 182 },  { x: -262, z: 244 },  { x: -168, z: 250 },  { x: -76, z: 204 },
      { x: 10, z: 244 },    { x: 76, z: 228 },    { x: 104, z: 184 },   { x: 104, z: 148 },
      { x: 104, z: 114 },   { x: 104, z: 72 },
    ],
    boostPads: [[10, 0], [32, -2.1], [54, 2.0], [72, -2.0], [96, 0], [116, -2.1], [134, 2.1], [150, 0]],
    jumpRamps: [[36, 1.8], [76, -1.8], [108, 1.8], [138, 0]],
    oilSlicks: [
      [26, 2.3, 2.05], [50, -2.3, 2.05], [68, 2.3, 2.0], [88, -2.2, 2.05], [114, 2.3, 2.05],
      [130, -2.2, 2.0], [152, 2.2, 2.0],
    ],
    chicaneCones: [
      [42, -4.4], [43, -4.4], [82, 4.4], [83, 4.4],
      [118, -4.4], [119, -4.4], [124, 4.4], [125, 4.4],
      [146, -4.4], [147, -4.4],
    ],
    sweepers: [
      [46, 4.6, 1.9, 0.3],
      [86, 4.5, 2.0, 2.0],
      [122, 4.6, 1.95, 3.7],
      [148, 4.5, 2.05, 5.2],
    ],
    pulseHazards: [
      [60, 0.0, 2.7, 4.8, 1.7, 1.1, 0.1],
      [98, 0.0, 2.7, 4.6, 1.7, 1.05, 1.9],
      [132, 0.0, 2.7, 5.0, 1.7, 1.1, 3.4],
    ],
    itemRows: [12, 44, 78, 112, 144],
    skybridgeIdx: 120,
    runoffIndices: [24, 64, 98, 138, 152],
  },

  // 6. Intramuros Heritage GP — Historic Walled City cobblestone plaza sweeps & fiesta barricade carts!
  {
    id: "intramuros-cobble-gp",
    name: "Intramuros Heritage GP",
    shortName: "Intramuros",
    tagline: "1.6 km walled city plazas, bastion sweeps & fiesta barricade carts.",
    biome: "heritage",
    difficultyStars: 2,
    accentHex: "#E11D48",
    skyMoodOverride: "day",
    curbColorA: [0.82, 0.12, 0.24],
    curbColorB: [0.96, 0.8, 0.22],
    gantryTitle: "INTRAMUROS HERITAGE GP",
    skybridgeTitle: "PUERTA REAL ARCHWAY",
    skybridgeSub: "1.6KM WALLED CITY CIRCUIT",
    pitGraffiti: ["BAWAL UMIHI SA PADER", "TITE 1571 · KALYE GP", "INTRAMUROS FIESTA DRIFT"],
    runoffLabel: "SAND",
    pulseHazardBanner: "COBBLE JOLT!",
    waypoints: [
      { x: 104, z: 24 },    { x: 104, z: -44 },   { x: 104, z: -110 },  { x: 74, z: -178 },
      { x: 6, z: -208 },    { x: -72, z: -198 },  { x: -136, z: -146 }, { x: -212, z: -182 },
      { x: -282, z: -144 }, { x: -304, z: -68 },  { x: -264, z: 6 },    { x: -190, z: 32 },
      { x: -202, z: 100 },  { x: -266, z: 150 },  { x: -240, z: 214 },  { x: -158, z: 228 },
      { x: -76, z: 208 },   { x: 4, z: 212 },     { x: 72, z: 194 },    { x: 102, z: 158 },
      { x: 104, z: 118 },   { x: 104, z: 74 },
    ],
    boostPads: [[10, 0], [36, -2.0], [64, 2.0], [82, 0], [108, 2.1], [134, -2.0], [150, 1.9]],
    jumpRamps: [[46, 1.8], [94, -1.7], [138, -1.7]],
    oilSlicks: [
      [26, 2.2, 2.0], [56, -2.2, 2.0], [86, 2.2, 2.0], [104, -2.2, 2.0], [126, 2.2, 2.0], [154, -2.1, 2.0],
    ],
    chicaneCones: [
      [48, -4.4], [49, -4.4], [88, 4.4], [89, 4.4],
      [98, -4.4], [99, -4.4], [122, 4.4], [123, 4.4],
      [142, 4.4], [143, 4.4],
    ],
    sweepers: [
      [58, 4.4, 1.65, 0.7],
      [102, 4.5, 1.75, 2.5],
      [130, 4.4, 1.7, 4.2],
    ],
    pulseHazards: [
      [72, 0.0, 2.55, 5.2, 1.6, 1.15, 0.5],
      [118, 0.0, 2.55, 5.0, 1.6, 1.1, 2.9],
    ],
    itemRows: [14, 48, 82, 114, 146],
    skybridgeIdx: 132,
    runoffIndices: [24, 68, 110, 148],
  },
];
