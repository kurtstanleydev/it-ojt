/**
 * Pure static track blueprints for the 7 distinct biome Grand Prix circuits (complementing OJT GP).
 * Every circuit has a unique iconic silhouette (zero self-intersections), 3D elevation hills (0–14.5m),
 * narrow technical choke-points (8.0–9.4m bridges/hairpins), Spring Launch Pads, Crushers, Sweepers,
 * Pulsing Hazards, Aerial Rings, and 15 Item Boxes.
 */
import type {
  GpElevationWave,
  GpNarrowZone,
  GpPoint2D,
} from "@/lib/world/vehicles/kart-gp-layout";
import type { WorldSkyMood } from "@/lib/world/types";

export type KartTrackId =
  | "ojt-international"
  | "manila-bay-sunset"
  | "baguio-pine-touge"
  | "bgc-neon-midnight"
  | "mayon-volcano-caldera"
  | "intramuros-cobble-gp"
  | "siargao-sky-bridge"
  | "taal-obsidian-gauntlet";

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
  readonly difficultyStars: 1 | 2 | 3 | 4;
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
  readonly elevationWaves: readonly GpElevationWave[];
  readonly narrowZones: readonly GpNarrowZone[];
  readonly boostPads: ReadonlyArray<readonly [number, number]>;
  readonly jumpRamps: ReadonlyArray<readonly [number, number]>;
  readonly oilSlicks: ReadonlyArray<readonly [number, number, number]>;
  readonly chicaneCones: ReadonlyArray<readonly [number, number]>;
  readonly sweepers: ReadonlyArray<readonly [number, number, number, number]>;
  readonly pulseHazards: ReadonlyArray<readonly [number, number, number, number, number, number, number]>;
  readonly crushers: ReadonlyArray<readonly [number, number, number, number, number, number, number]>;
  readonly springPads: ReadonlyArray<readonly [number, number, -1 | 1]>;
  readonly itemRows: readonly number[];
  readonly skybridgeIdx: number;
  readonly runoffIndices: readonly number[];
}

export const BIOME_TRACK_BLUEPRINTS: readonly RawTrackBlueprint[] = [
  // 2. Manila Bay Boulevard — Sweeping horseshoe baywalk + elevated 9.5m sea-wall skybridge + quad ramps
  {
    id: "manila-bay-sunset",
    name: "Manila Bay Boulevard",
    shortName: "Manila Bay",
    tagline: "1.8 km sunset coastal skybridge with 9.5m sea-wall climb, quad ramps & spring traps.",
    biome: "coastal",
    difficultyStars: 1,
    accentHex: "#F97316",
    skyMoodOverride: "uwian",
    curbColorA: [0.06, 0.72, 0.78],
    curbColorB: [0.99, 0.96, 0.9],
    gantryTitle: "MANILA BAY BOULEVARD GP",
    skybridgeTitle: "ROXAS BAYWALK CORNICHE",
    skybridgeSub: "1.8KM ELEVATED SEASIDE SKYWAY",
    pitGraffiti: ["BAWAL MALIGO · MALALIM", "TITE DRIFT CLUB PH", "MANILA BAY FULL SEND"],
    runoffLabel: "SAND",
    pulseHazardBanner: "SURF SPLASH!",
    waypoints: [
      { x: 104, z: 24 },    { x: 104, z: -44 },   { x: 104, z: -110 },  { x: 64, z: -188 },
      { x: -16, z: -242 },  { x: -120, z: -248 }, { x: -230, z: -242 }, { x: -324, z: -200 },
      { x: -366, z: -120 }, { x: -346, z: -36 },  { x: -268, z: -2 },   { x: -196, z: 48 },
      { x: -266, z: 106 },  { x: -342, z: 146 },  { x: -326, z: 218 },  { x: -234, z: 248 },
      { x: -130, z: 242 },  { x: -30, z: 236 },   { x: 56, z: 222 },    { x: 100, z: 180 },
      { x: 104, z: 130 },   { x: 104, z: 80 },
    ],
    elevationWaves: [[62, 26, 9.5], [122, 22, 6.4]],
    narrowZones: [[62, 14, 6.8], [118, 12, 7.0]],
    boostPads: [[10, 0], [36, -2.0], [54, 1.8], [76, -1.8], [94, 0], [116, 2.0], [134, -2.0], [154, 0]],
    jumpRamps: [[42, 0], [82, 1.6], [130, 1.6], [148, -1.6]],
    oilSlicks: [[26, 2.2, 2.0], [60, -1.9, 1.9], [78, 2.2, 2.0], [102, -2.1, 2.0], [122, 2.0, 2.0], [154, -2.2, 2.0]],
    chicaneCones: [[86, -3.9], [87, -3.9], [95, 3.9], [96, 3.9], [105, -3.9], [106, -3.9], [126, 3.9], [127, 3.9]],
    sweepers: [[52, 4.1, 1.65, 0.0], [98, 4.2, 1.85, 1.9], [138, 4.3, 1.75, 3.8]],
    pulseHazards: [[66, 0.0, 2.4, 5.0, 1.65, 1.1, 0.4], [118, 0.0, 2.4, 4.8, 1.6, 1.05, 2.7]],
    crushers: [[74, 0.0, 2.9, 4.8, 1.35, 1.05, 0.6], [126, 0.0, 2.9, 4.6, 1.35, 1.0, 2.5]],
    springPads: [[46, -2.2, 1], [108, 2.2, -1], [142, -2.0, 1]],
    itemRows: [14, 48, 84, 118, 152],
    skybridgeIdx: 138,
    runoffIndices: [24, 66, 114, 156],
  },

  // 3. Cordillera Pine Touge — Aggressive mountain switchback snake climbing +13.5m Kennon Pass ridge!
  {
    id: "baguio-pine-touge",
    name: "Cordillera Pine Touge",
    shortName: "Pine Touge",
    tagline: "1.9 km mountain switchback snake with +13.5m ridge climb, 8.2m cliff ledges & hairpins.",
    biome: "touge",
    difficultyStars: 3,
    accentHex: "#10B981",
    skyMoodOverride: "day",
    curbColorA: [0.95, 0.78, 0.08],
    curbColorB: [0.12, 0.16, 0.22],
    gantryTitle: "CORDILLERA PINE TOUGE",
    skybridgeTitle: "KENNON PASS OVERLOOK",
    skybridgeSub: "1.9KM +13.5M MOUNTAIN SWITCHBACK",
    pitGraffiti: ["MAG-INGAT SA KURBA", "BAWAL UMIHI · MALAMIG", "TITE TOUGE · NO BRAKES"],
    runoffLabel: "GRAVEL",
    pulseHazardBanner: "ROCKSLIDE!",
    waypoints: [
      { x: 104, z: 24 },    { x: 104, z: -44 },   { x: 104, z: -110 },  { x: 58, z: -190 },
      { x: -10, z: -152 },  { x: -72, z: -224 },  { x: -148, z: -236 }, { x: -196, z: -162 },
      { x: -272, z: -220 }, { x: -346, z: -162 }, { x: -332, z: -64 },  { x: -224, z: -26 },
      { x: -182, z: 46 },   { x: -286, z: 86 },   { x: -340, z: 168 },  { x: -252, z: 238 },
      { x: -168, z: 176 },  { x: -92, z: 236 },   { x: -4, z: 234 },    { x: 76, z: 204 },
      { x: 104, z: 134 },   { x: 104, z: 80 },
    ],
    elevationWaves: [[46, 22, 10.5], [96, 28, 13.5], [140, 18, 7.2]],
    narrowZones: [[46, 14, 6.6], [96, 18, 6.5], [138, 12, 6.8]],
    boostPads: [[10, 0], [44, -1.8], [66, 1.8], [84, 0], [108, -1.8], [124, 1.8], [148, 0]],
    jumpRamps: [[40, 1.5], [90, -1.5], [142, -1.5]],
    oilSlicks: [[26, 2.0, 2.0], [52, -2.0, 2.0], [74, 2.0, 2.0], [100, -1.9, 2.0], [116, 2.0, 2.0], [132, -2.0, 2.0], [154, 2.0, 2.0]],
    chicaneCones: [[30, -3.7], [31, -3.7], [35, 3.7], [36, 3.7], [56, 3.7], [57, 3.7], [94, -3.7], [95, -3.7], [104, 3.7], [105, 3.7]],
    sweepers: [[48, 3.6, 1.95, 0.5], [82, 3.8, 2.05, 2.2], [114, 3.7, 2.0, 3.9], [146, 4.0, 1.9, 5.1]],
    pulseHazards: [[62, 0.0, 2.4, 4.6, 1.65, 1.0, 0.3], [108, 0.0, 2.4, 4.5, 1.65, 1.0, 2.2], [136, 0.0, 2.4, 4.8, 1.6, 1.05, 3.8]],
    crushers: [[56, 0.0, 2.8, 4.3, 1.4, 0.95, 0.2], [98, 0.0, 2.8, 4.2, 1.4, 0.95, 1.9], [140, 0.0, 2.8, 4.4, 1.4, 1.0, 3.4]],
    springPads: [[38, 2.0, -1], [78, -2.0, 1], [120, 2.0, -1]],
    itemRows: [14, 48, 82, 116, 150],
    skybridgeIdx: 144,
    runoffIndices: [24, 68, 114, 156, 36],
  },

  // 4. BGC Neon Circuit — Sharp cyberpunk 90° urban canyon grid with double elevated skyways (+11m)!
  {
    id: "bgc-neon-midnight",
    name: "BGC Neon Circuit",
    shortName: "BGC Neon",
    tagline: "1.8 km cyberpunk 90-deg city grid with +11m neon overpasses, laser alleys & 5 patrol drones.",
    biome: "neon",
    difficultyStars: 3,
    accentHex: "#38BDF8",
    skyMoodOverride: "night",
    curbColorA: [0.06, 0.85, 0.96],
    curbColorB: [0.92, 0.22, 0.72],
    gantryTitle: "BGC NEON STREET GP",
    skybridgeTitle: "HIGH STREET SKYBRIDGE",
    skybridgeSub: "1.8KM ELEVATED CYBERPUNK GRID",
    pitGraffiti: ["BGC UNDERGROUND GP", "BAWAL KARERA (CHAROT)", "TITE TURBO #99"],
    runoffLabel: "CURB",
    pulseHazardBanner: "LASER SHOCK!",
    waypoints: [
      { x: 104, z: 24 },    { x: 104, z: -44 },   { x: 104, z: -110 },  { x: 102, z: -196 },
      { x: 12, z: -206 },   { x: -84, z: -204 },  { x: -96, z: -112 },  { x: -196, z: -112 },
      { x: -214, z: -212 }, { x: -326, z: -204 }, { x: -332, z: -90 },  { x: -330, z: 36 },
      { x: -222, z: 54 },   { x: -216, z: 152 },  { x: -316, z: 176 },  { x: -286, z: 242 },
      { x: -158, z: 240 },  { x: -46, z: 228 },   { x: 56, z: 224 },    { x: 102, z: 184 },
      { x: 104, z: 130 },   { x: 104, z: 80 },
    ],
    elevationWaves: [[58, 24, 11.0], [116, 24, 9.5]],
    narrowZones: [[58, 16, 6.6], [116, 16, 6.6]],
    boostPads: [[10, 0], [34, 0], [58, -1.8], [82, -1.8], [116, 1.8], [134, 0], [148, 1.8], [156, -1.8]],
    jumpRamps: [[36, 1.6], [84, -1.6], [140, -1.6]],
    oilSlicks: [[24, 2.0, 2.0], [52, -2.0, 2.0], [72, 2.0, 2.0], [96, -2.0, 2.0], [122, 2.0, 2.0], [152, -2.0, 2.0]],
    chicaneCones: [[46, -3.7], [47, -3.7], [51, 3.7], [52, 3.7], [62, 3.7], [63, 3.7], [102, -3.7], [103, -3.7], [110, 3.7], [111, 3.7]],
    sweepers: [[44, 3.9, 2.1, 0.4], [78, 3.9, 2.2, 1.7], [108, 3.8, 2.15, 3.2], [132, 4.0, 2.05, 4.8], [150, 4.0, 2.2, 0.9]],
    pulseHazards: [[66, 0.0, 2.4, 4.5, 1.6, 1.0, 0.2], [92, 0.0, 2.4, 4.6, 1.65, 1.0, 2.1], [128, 0.0, 2.4, 4.5, 1.6, 1.0, 3.6]],
    crushers: [[54, 0.0, 2.8, 4.2, 1.35, 0.95, 0.4], [100, 0.0, 2.8, 4.1, 1.4, 0.9, 2.0], [142, 0.0, 2.8, 4.3, 1.35, 0.95, 3.3]],
    springPads: [[40, -2.0, 1], [88, 2.0, -1], [136, -2.0, 1]],
    itemRows: [12, 46, 80, 114, 146],
    skybridgeIdx: 138,
    runoffIndices: [24, 72, 118, 152],
  },

  // 5. Mayon Lava Ring — Dramatic volcanic caldera climb (+14m summit!) + narrow obsidian lava bridge!
  {
    id: "mayon-volcano-caldera",
    name: "Mayon Lava Ring",
    shortName: "Mayon Lava",
    tagline: "1.9 km volcanic rim with +14m caldera summit, narrow lava bridge & boulder chutes.",
    biome: "volcano",
    difficultyStars: 3,
    accentHex: "#F59E0B",
    skyMoodOverride: "uwian",
    curbColorA: [0.98, 0.42, 0.06],
    curbColorB: [0.14, 0.12, 0.16],
    gantryTitle: "MAYON CALDERA GRAND PRIX",
    skybridgeTitle: "OBSIDIAN CRATER BRIDGE",
    skybridgeSub: "1.9KM +14M ACTIVE MAGMA SUMMIT",
    pitGraffiti: ["MAINIT PRE! FULL SEND", "BAWAL TUMALON SA LAVA", "TITE VOLCANO GP"],
    runoffLabel: "MAGMA",
    pulseHazardBanner: "MAGMA VENT!",
    waypoints: [
      { x: 104, z: 24 },    { x: 104, z: -44 },   { x: 104, z: -110 },  { x: 60, z: -206 },
      { x: -32, z: -264 },  { x: -118, z: -214 }, { x: -208, z: -264 }, { x: -308, z: -222 },
      { x: -368, z: -136 }, { x: -346, z: -34 },  { x: -268, z: 18 },   { x: -348, z: 98 },
      { x: -346, z: 194 },  { x: -262, z: 254 },  { x: -162, z: 248 },  { x: -78, z: 204 },
      { x: 12, z: 252 },    { x: 80, z: 228 },    { x: 104, z: 184 },   { x: 104, z: 148 },
      { x: 104, z: 114 },   { x: 104, z: 72 },
    ],
    elevationWaves: [[50, 24, 11.5], [96, 26, 14.0], [136, 20, 8.5]],
    narrowZones: [[50, 14, 6.6], [96, 16, 6.5], [136, 12, 6.8]],
    boostPads: [[10, 0], [32, -1.9], [54, 1.8], [72, -1.8], [96, 0], [116, -1.9], [134, 1.9], [150, 0]],
    jumpRamps: [[36, 1.6], [76, -1.6], [108, 1.6], [138, 0]],
    oilSlicks: [[26, 2.0, 2.0], [50, -2.0, 2.0], [68, 2.0, 2.0], [88, -2.0, 2.0], [114, 2.0, 2.0], [130, -2.0, 2.0], [152, 2.0, 2.0]],
    chicaneCones: [[42, -3.7], [43, -3.7], [82, 3.7], [83, 3.7], [118, -3.7], [119, -3.7], [124, 3.7], [125, 3.7], [146, -3.7], [147, -3.7]],
    sweepers: [[46, 3.9, 2.0, 0.3], [86, 3.9, 2.1, 2.0], [122, 4.0, 2.05, 3.7], [148, 4.0, 2.15, 5.2]],
    pulseHazards: [[60, 0.0, 2.5, 4.5, 1.7, 1.0, 0.1], [98, 0.0, 2.5, 4.4, 1.7, 1.0, 1.9], [132, 0.0, 2.5, 4.6, 1.7, 1.0, 3.4]],
    crushers: [[52, 0.0, 2.9, 4.1, 1.45, 0.9, 0.3], [90, 0.0, 2.9, 4.0, 1.45, 0.9, 1.8], [136, 0.0, 2.9, 4.2, 1.45, 0.95, 3.1]],
    springPads: [[44, 2.0, -1], [84, -2.0, 1], [126, 2.0, -1]],
    itemRows: [12, 44, 78, 112, 144],
    skybridgeIdx: 120,
    runoffIndices: [24, 64, 98, 138, 152],
  },

  // 6. Intramuros Heritage GP — Star-fortress bastion polygon + raised rampart wall run (+8.5m)!
  {
    id: "intramuros-cobble-gp",
    name: "Intramuros Heritage GP",
    shortName: "Intramuros",
    tagline: "1.7 km star-fortress bastion polygon with +8.5m rampart wall run & cobblestone chicanes.",
    biome: "heritage",
    difficultyStars: 2,
    accentHex: "#E11D48",
    skyMoodOverride: "day",
    curbColorA: [0.82, 0.12, 0.24],
    curbColorB: [0.96, 0.8, 0.22],
    gantryTitle: "INTRAMUROS HERITAGE GP",
    skybridgeTitle: "PUERTA REAL ARCHWAY",
    skybridgeSub: "1.7KM WALLED CITY RAMPART GP",
    pitGraffiti: ["BAWAL UMIHI SA PADER", "TITE 1571 · KALYE GP", "INTRAMUROS FIESTA DRIFT"],
    runoffLabel: "SAND",
    pulseHazardBanner: "COBBLE JOLT!",
    waypoints: [
      { x: 104, z: 24 },    { x: 104, z: -44 },   { x: 104, z: -110 },  { x: 64, z: -186 },
      { x: -16, z: -222 },  { x: -72, z: -178 },  { x: -154, z: -214 }, { x: -242, z: -206 },
      { x: -318, z: -146 }, { x: -282, z: -68 },  { x: -324, z: 18 },   { x: -236, z: 54 },
      { x: -218, z: 122 },  { x: -294, z: 172 },  { x: -238, z: 234 },  { x: -146, z: 230 },
      { x: -72, z: 186 },   { x: 6, z: 226 },     { x: 76, z: 204 },    { x: 102, z: 158 },
      { x: 104, z: 118 },   { x: 104, z: 74 },
    ],
    elevationWaves: [[56, 22, 8.5], [116, 20, 7.0]],
    narrowZones: [[56, 14, 6.8], [114, 14, 6.8]],
    boostPads: [[10, 0], [36, -1.9], [64, 1.9], [82, 0], [108, 1.9], [134, -1.9], [150, 1.8]],
    jumpRamps: [[46, 1.6], [94, -1.6], [138, -1.6]],
    oilSlicks: [[26, 2.0, 2.0], [56, -2.0, 2.0], [86, 2.0, 2.0], [104, -2.0, 2.0], [126, 2.0, 2.0], [154, -2.0, 2.0]],
    chicaneCones: [[48, -3.8], [49, -3.8], [88, 3.8], [89, 3.8], [98, -3.8], [99, -3.8], [122, 3.8], [123, 3.8]],
    sweepers: [[58, 3.8, 1.75, 0.7], [102, 4.0, 1.85, 2.5], [130, 3.9, 1.8, 4.2]],
    pulseHazards: [[72, 0.0, 2.4, 5.0, 1.6, 1.1, 0.5], [118, 0.0, 2.4, 4.8, 1.6, 1.05, 2.9]],
    crushers: [[64, 0.0, 2.8, 4.6, 1.35, 1.0, 0.5], [124, 0.0, 2.8, 4.5, 1.35, 1.0, 2.4]],
    springPads: [[52, -2.0, 1], [112, 2.0, -1]],
    itemRows: [14, 48, 82, 114, 146],
    skybridgeIdx: 132,
    runoffIndices: [24, 68, 110, 148],
  },

  // 7. Siargao Cloud9 Skyway — Rollercoaster wave lagoon causeway (+12m & +10.5m arches) + narrow 8.2m bridges!
  {
    id: "siargao-sky-bridge",
    name: "Siargao Cloud9 Skyway",
    shortName: "Siargao Sky",
    tagline: "1.95 km rollercoaster lagoon skyway with twin +12m wave arches, 8.2m bridges & quad ramps.",
    biome: "coastal",
    difficultyStars: 3,
    accentHex: "#06B6D4",
    skyMoodOverride: "day",
    curbColorA: [0.02, 0.72, 0.84],
    curbColorB: [0.99, 0.85, 0.2],
    gantryTitle: "SIARGAO CLOUD9 SKYWAY",
    skybridgeTitle: "CLOUD9 SURF OVERPASS",
    skybridgeSub: "1.95KM ROLLERCOASTER CAUSEWAY",
    pitGraffiti: ["SURFERS ONLY · FULL SEND", "SIARGAO DRIFT KINGS", "BAWAL MAG-BRAKE SA RAMP"],
    runoffLabel: "SAND",
    pulseHazardBanner: "TIDAL GEYSER!",
    waypoints: [
      { x: 104, z: 24 },    { x: 104, z: -44 },   { x: 104, z: -110 },  { x: 70, z: -194 },
      { x: -24, z: -254 },  { x: -102, z: -198 }, { x: -182, z: -256 }, { x: -278, z: -244 },
      { x: -362, z: -176 }, { x: -366, z: -76 },  { x: -292, z: -12 },  { x: -358, z: 74 },
      { x: -356, z: 170 },  { x: -278, z: 248 },  { x: -180, z: 258 },  { x: -104, z: 204 },
      { x: -16, z: 254 },   { x: 68, z: 234 },    { x: 102, z: 184 },   { x: 104, z: 146 },
      { x: 104, z: 112 },   { x: 104, z: 74 },
    ],
    elevationWaves: [[44, 22, 12.0], [92, 24, 10.5], [138, 18, 9.0]],
    narrowZones: [[44, 14, 6.5], [92, 16, 6.5], [138, 12, 6.6]],
    boostPads: [[10, 0], [32, -1.8], [56, 1.8], [74, -1.8], [96, 0], [118, 1.8], [138, -1.8], [154, 0]],
    jumpRamps: [[38, 1.6], [76, -1.6], [112, 1.6], [142, -1.6]],
    oilSlicks: [[26, 2.0, 2.0], [50, -2.0, 2.0], [68, 2.0, 2.0], [90, -2.0, 2.0], [116, 2.0, 2.0], [134, -2.0, 2.0], [152, 2.0, 2.0]],
    chicaneCones: [[30, -3.7], [31, -3.7], [34, 3.7], [35, 3.7], [62, -3.7], [63, -3.7], [66, 3.7], [67, 3.7], [102, 3.7], [103, 3.7]],
    sweepers: [[46, 3.8, 2.1, 0.3], [84, 3.9, 2.2, 1.8], [120, 4.0, 2.15, 3.4], [148, 4.0, 2.1, 4.9]],
    pulseHazards: [[60, 0.0, 2.5, 4.3, 1.65, 0.95, 0.2], [96, 0.0, 2.5, 4.2, 1.65, 0.95, 1.9], [130, 0.0, 2.5, 4.4, 1.65, 0.95, 3.5]],
    crushers: [[48, 0.0, 2.8, 4.1, 1.4, 0.9, 0.5], [88, 0.0, 2.8, 4.0, 1.45, 0.9, 2.1], [124, 0.0, 2.8, 4.2, 1.4, 0.9, 3.6]],
    springPads: [[36, -1.9, 1], [78, 1.9, -1], [116, -1.9, 1], [146, 1.9, -1]],
    itemRows: [12, 44, 80, 114, 148],
    skybridgeIdx: 122,
    runoffIndices: [24, 68, 108, 146],
  },

  // 8. Taal Crater Gauntlet — 4-Star EXTREME Boss Circuit: serrated hairpins, +14.5m drop, 8.0m bridge of doom!
  {
    id: "taal-obsidian-gauntlet",
    name: "Taal Crater Gauntlet",
    shortName: "Taal Gauntlet",
    tagline: "2.0 km EXTREME volcanic gauntlet: +14.5m summit drop, 8.0m bridges, 5 crushers & 6 sweepers.",
    biome: "volcano",
    difficultyStars: 4,
    accentHex: "#DC2626",
    skyMoodOverride: "night",
    curbColorA: [0.99, 0.16, 0.16],
    curbColorB: [0.98, 0.82, 0.08],
    gantryTitle: "TAAL CRATER GAUNTLET",
    skybridgeTitle: "CALDERA DEATH-DROP",
    skybridgeSub: "2.0KM EXTREME BOSS CIRCUIT",
    pitGraffiti: ["EXPERTS ONLY · NO MERCY", "TAAL BOSS CIRCUIT", "BAWAL UMIYAK SA HAIRPIN"],
    runoffLabel: "MAGMA",
    pulseHazardBanner: "CRATER ERUPTION!",
    waypoints: [
      { x: 104, z: 24 },    { x: 104, z: -44 },   { x: 104, z: -110 },  { x: 64, z: -198 },
      { x: -16, z: -168 },  { x: -72, z: -252 },  { x: -162, z: -264 }, { x: -214, z: -186 },
      { x: -298, z: -244 }, { x: -372, z: -172 }, { x: -352, z: -70 },  { x: -268, z: -18 },
      { x: -348, z: 62 },   { x: -362, z: 168 },  { x: -272, z: 254 },  { x: -176, z: 196 },
      { x: -102, z: 258 },  { x: -8, z: 248 },    { x: 72, z: 228 },    { x: 104, z: 178 },
      { x: 104, z: 132 },   { x: 104, z: 78 },
    ],
    elevationWaves: [[40, 20, 12.5], [88, 24, 14.5], [134, 20, 11.0]],
    narrowZones: [[40, 14, 6.4], [88, 16, 6.4], [134, 14, 6.4]],
    boostPads: [[10, 0], [30, -1.8], [52, 1.8], [72, -1.8], [94, 0], [114, 1.8], [134, -1.8], [150, 0]],
    jumpRamps: [[34, 1.5], [66, -1.5], [98, 1.5], [128, -1.5], [148, 0]],
    oilSlicks: [[24, 1.9, 2.1], [46, -1.9, 2.1], [62, 2.0, 2.05], [82, -1.9, 2.1], [104, 2.0, 2.1], [120, -1.9, 2.05], [138, 1.9, 2.1], [154, -1.9, 2.05]],
    chicaneCones: [[28, -3.6], [29, -3.6], [31, 3.6], [32, 3.6], [56, -3.6], [57, -3.6], [60, 3.6], [61, 3.6], [88, -3.6], [89, -3.6], [92, 3.6], [93, 3.6]],
    sweepers: [[42, 3.6, 2.25, 0.2], [74, 3.8, 2.35, 1.4], [102, 3.7, 2.3, 2.7], [124, 3.8, 2.4, 4.0], [144, 3.8, 2.35, 5.1], [158, 4.0, 2.25, 0.9]],
    pulseHazards: [[50, 0.0, 2.5, 3.9, 1.75, 0.9, 0.1], [84, 0.0, 2.5, 3.8, 1.75, 0.9, 1.5], [112, 0.0, 2.5, 4.0, 1.75, 0.9, 2.8], [136, 0.0, 2.5, 3.9, 1.75, 0.9, 3.7]],
    crushers: [[38, 0.0, 2.8, 3.7, 1.45, 0.85, 0.2], [70, 0.0, 2.8, 3.6, 1.45, 0.85, 1.4], [106, 0.0, 2.8, 3.8, 1.45, 0.85, 2.6], [132, 0.0, 2.8, 3.7, 1.45, 0.85, 0.9], [152, 0.0, 2.8, 3.8, 1.45, 0.85, 2.1]],
    springPads: [[32, 1.9, -1], [68, -1.9, 1], [104, 1.9, -1], [140, -1.9, 1]],
    itemRows: [12, 44, 78, 110, 144],
    skybridgeIdx: 120,
    runoffIndices: [24, 58, 94, 126, 154],
  },
];
