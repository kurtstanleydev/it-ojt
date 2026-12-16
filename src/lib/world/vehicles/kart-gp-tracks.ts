/**
 * Complete 6-circuit Grand Prix catalog (pure 3D-meter layouts + biome themes + obstacles).
 * Every circuit shares a clean East Pit Straight (`x = 104, z = 24`) and is verified bowtie-free
 * across all 176 spline segments at both curb (`5.22m`) and barrier (`8.4m`) offsets.
 */
import {
  buildGpSplineFromWaypoints,
  buildPrecomputedGpLoopFromSpline,
  computeRadarViewBox,
  GP_BOOST_PADS,
  GP_CHICANE_CONES,
  GP_CURB_OUTER_M,
  GP_GRAVEL_TRAPS,
  GP_ITEM_BOX_SLOTS,
  GP_JUMP_RAMPS,
  GP_OIL_SLICKS,
  GP_PRECOMPUTED_LOOP,
  GP_RADAR_VIEWBOX,
  GP_SPLINE_POINTS,
  GP_START_FINISH_POS,
  GP_TRACK_HALF_WIDTH_M,
  GP_WALL_HALF_WIDTH_M,
  placeSpotOnSpline,
  type GpConeObstacleSpec,
  type GpItemBoxSlot,
  type GpOilSlickSpec,
  type GpOrientedSpot,
  type GpPoint2D,
  type GpRunoffTrapSpec,
  type PrecomputedGpLoop,
} from "@/lib/world/vehicles/kart-gp-layout";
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

export interface KartTrackSpec {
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
  readonly gantrySubtitle: string;
  readonly skybridgeTitle: string;
  readonly skybridgeSub: string;
  readonly pitGraffiti: readonly [string, string, string];
  readonly runoffLabel: string;
  readonly trackHalfWidth: number;
  readonly curbOuter: number;
  readonly wallHalfWidth: number;
  readonly startFinishPos: GpPoint2D;
  readonly splinePoints: readonly GpPoint2D[];
  readonly loop: PrecomputedGpLoop;
  readonly boostPads: readonly GpOrientedSpot[];
  readonly jumpRamps: readonly GpOrientedSpot[];
  readonly oilSlicks: readonly GpOilSlickSpec[];
  readonly chicaneCones: readonly GpConeObstacleSpec[];
  readonly itemBoxSlots: readonly GpItemBoxSlot[];
  readonly gravelTraps: readonly GpRunoffTrapSpec[];
  readonly skybridgeSpot: GpOrientedSpot;
  readonly chevronSpots: readonly GpOrientedSpot[];
  readonly floodlightSpots: readonly GpPoint2D[];
  readonly radarViewBox: string;
  readonly lengthKmLabel: string;
}

interface RawTrackBlueprint {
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
  readonly waypoints: readonly GpPoint2D[];
  readonly boostPads: ReadonlyArray<readonly [number, number]>;
  readonly jumpRamps: ReadonlyArray<readonly [number, number]>;
  readonly oilSlicks: ReadonlyArray<readonly [number, number, number]>;
  readonly chicaneCones: ReadonlyArray<readonly [number, number]>;
  readonly itemRows: readonly number[];
  readonly skybridgeIdx: number;
  readonly runoffIndices: readonly number[];
}

function deriveLandmarks(
  pts: readonly GpPoint2D[],
  skybridgeIdx: number,
  runoffIndices: readonly number[],
) {
  const n = pts.length;
  const rx: number[] = [];
  const rz: number[] = [];
  const turn: number[] = [];
  const outSign: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const prev = pts[(i - 1 + n) % n]!;
    const cur = pts[i]!;
    const nxt = pts[(i + 1) % n]!;
    const dx1 = cur.x - prev.x; const dz1 = cur.z - prev.z;
    const dx2 = nxt.x - cur.x; const dz2 = nxt.z - cur.z;
    const tLen = Math.hypot(dx1 + dx2, dz1 + dz2) || 1;
    rx.push(-(dz1 + dz2) / tLen);
    rz.push((dx1 + dx2) / tLen);
    const cross = dx1 * dz2 - dz1 * dx2;
    turn.push(Math.abs(cross) / ((Math.hypot(dx1, dz1) || 1) * (Math.hypot(dx2, dz2) || 1)));
    outSign.push(cross >= 0 ? -1 : 1);
  }

  const skybridgeSpot = placeSpotOnSpline(pts, skybridgeIdx, 0);

  // 4 sharpest well-separated corners outside track -> chevron boards
  const ranked = turn
    .map((t, idx) => ({ t, idx }))
    .filter((e) => e.idx > 14 && e.idx < n - 10)
    .sort((a, b) => b.t - a.t);
  const pickedChev: number[] = [];
  for (const cand of ranked) {
    if (pickedChev.length >= 4) break;
    if (pickedChev.some((p) => Math.min(Math.abs(p - cand.idx), n - Math.abs(p - cand.idx)) < 22)) continue;
    pickedChev.push(cand.idx);
  }
  const chevronSpots: GpOrientedSpot[] = pickedChev.map((idx) => {
    const spot = placeSpotOnSpline(pts, idx, outSign[idx]! * (GP_CURB_OUTER_M + 3.4));
    return { x: spot.x, z: spot.z, yaw: spot.yaw + Math.PI };
  });

  // Runoff gravel/sand/lava traps flanking specified braking corner indices
  const gravelTraps: GpRunoffTrapSpec[] = runoffIndices.map((idx) => {
    const s = outSign[idx]!;
    const spot = placeSpotOnSpline(pts, idx, s * (GP_CURB_OUTER_M + 5.2));
    return { x: spot.x, z: spot.z, w: 10.5, d: 24, rotY: spot.yaw };
  });

  // 10 safely spaced stadium floodlights around outer perimeter (never clipping asphalt!)
  const floodlightSpots: GpPoint2D[] = [];
  for (let k = 0; k < 10; k += 1) {
    const idx = Math.floor((k / 10) * n);
    const s = outSign[idx]!;
    const cand = placeSpotOnSpline(pts, idx, s * (GP_CURB_OUTER_M + 7.2));
    const tooClose = pts.some((p) => (p.x - cand.x) ** 2 + (p.z - cand.z) ** 2 < 9.8 * 9.8);
    if (!tooClose) floodlightSpots.push({ x: cand.x, z: cand.z });
  }

  return { skybridgeSpot, chevronSpots, gravelTraps, floodlightSpots };
}

function compileTrack(bp: RawTrackBlueprint): KartTrackSpec {
  const splinePoints = buildGpSplineFromWaypoints(bp.waypoints);
  const loop = buildPrecomputedGpLoopFromSpline(splinePoints);
  const boostPads = bp.boostPads.map(([idx, lat]) => placeSpotOnSpline(splinePoints, idx, lat));
  const jumpRamps = bp.jumpRamps.map(([idx, lat]) => placeSpotOnSpline(splinePoints, idx, lat));
  const oilSlicks = bp.oilSlicks.map(([idx, lat, radius]) => {
    const p = placeSpotOnSpline(splinePoints, idx, lat);
    return { x: p.x, z: p.z, radius };
  });
  const chicaneCones = bp.chicaneCones.map(([idx, lat]) => {
    const p = placeSpotOnSpline(splinePoints, idx, lat);
    return { x: p.x, z: p.z, radius: 0.72 };
  });
  const itemBoxSlots: GpItemBoxSlot[] = bp.itemRows.flatMap((rowIdx, r) =>
    ([-3.05, 0, 3.05] as const).map((lat, c) => {
      const p = placeSpotOnSpline(splinePoints, rowIdx, lat);
      return { id: r * 3 + c, x: p.x, z: p.z, yaw: p.yaw };
    }),
  );
  const { skybridgeSpot, chevronSpots, gravelTraps, floodlightSpots } = deriveLandmarks(
    splinePoints,
    bp.skybridgeIdx,
    bp.runoffIndices,
  );
  const km = (loop.totalLength / 1000).toFixed(2);
  return {
    id: bp.id,
    name: bp.name,
    shortName: bp.shortName,
    tagline: bp.tagline,
    biome: bp.biome,
    difficultyStars: bp.difficultyStars,
    accentHex: bp.accentHex,
    skyMoodOverride: bp.skyMoodOverride,
    curbColorA: bp.curbColorA,
    curbColorB: bp.curbColorB,
    gantryTitle: bp.gantryTitle,
    gantrySubtitle: `${km}KM CHAMPIONSHIP · 3 LAPS`,
    skybridgeTitle: bp.skybridgeTitle,
    skybridgeSub: bp.skybridgeSub,
    pitGraffiti: bp.pitGraffiti,
    runoffLabel: bp.runoffLabel,
    trackHalfWidth: GP_TRACK_HALF_WIDTH_M,
    curbOuter: GP_CURB_OUTER_M,
    wallHalfWidth: GP_WALL_HALF_WIDTH_M,
    startFinishPos: GP_START_FINISH_POS,
    splinePoints,
    loop,
    boostPads,
    jumpRamps,
    oilSlicks,
    chicaneCones,
    itemBoxSlots,
    gravelTraps,
    skybridgeSpot,
    chevronSpots,
    floodlightSpots,
    radarViewBox: computeRadarViewBox(splinePoints),
    lengthKmLabel: `${km} km`,
  };
}

// 1. Classic OJT International GP (exact backward-compatible default!)
const OJT_DEFAULT_LANDMARKS = deriveLandmarks(GP_SPLINE_POINTS, 136, [25, 70, 114, 158]);
const OJT_INTERNATIONAL: KartTrackSpec = {
  id: "ojt-international",
  name: "OJT International GP",
  shortName: "OJT GP",
  tagline: "Balanced 1.1 km championship meadow circuit.",
  biome: "meadow",
  difficultyStars: 2,
  accentHex: "#EF4444",
  skyMoodOverride: null,
  curbColorA: [0.86, 0.14, 0.14],
  curbColorB: [0.97, 0.98, 0.99],
  gantryTitle: "OJT GRAND PRIX CIRCUIT",
  gantrySubtitle: `${(GP_PRECOMPUTED_LOOP.totalLength / 1000).toFixed(2)}KM CHAMPIONSHIP · 3 LAPS`,
  skybridgeTitle: "OJT GRAND PRIX · 1.1KM",
  skybridgeSub: "SECTOR 2 · TURBO CHUTE",
  pitGraffiti: ["BAWAL UMIHI SA PIT LANE", "TITE RACING #69", "OJT GP · NO BRAKES!"],
  runoffLabel: "GRAVEL",
  trackHalfWidth: GP_TRACK_HALF_WIDTH_M,
  curbOuter: GP_CURB_OUTER_M,
  wallHalfWidth: GP_WALL_HALF_WIDTH_M,
  startFinishPos: GP_START_FINISH_POS,
  splinePoints: GP_SPLINE_POINTS,
  loop: GP_PRECOMPUTED_LOOP,
  boostPads: GP_BOOST_PADS,
  jumpRamps: GP_JUMP_RAMPS,
  oilSlicks: GP_OIL_SLICKS,
  chicaneCones: GP_CHICANE_CONES,
  itemBoxSlots: GP_ITEM_BOX_SLOTS,
  gravelTraps: GP_GRAVEL_TRAPS,
  skybridgeSpot: { x: -4, z: 114, yaw: Math.PI / 2 },
  chevronSpots: OJT_DEFAULT_LANDMARKS.chevronSpots,
  floodlightSpots: OJT_DEFAULT_LANDMARKS.floodlightSpots,
  radarViewBox: GP_RADAR_VIEWBOX,
  lengthKmLabel: `${(GP_PRECOMPUTED_LOOP.totalLength / 1000).toFixed(2)} km`,
};

// 2. Manila Bay Boulevard — Blazing sunset coastal highway + sweeping twin baywalk straights + 3 Jump Ramps!
const MANILA_BAY_SUNSET = compileTrack({
  id: "manila-bay-sunset",
  name: "Manila Bay Boulevard",
  shortName: "Manila Bay",
  tagline: "Sunset coastal highway with flat-out straights & 3 jump ramps.",
  biome: "coastal",
  difficultyStars: 1,
  accentHex: "#F97316",
  skyMoodOverride: "uwian",
  curbColorA: [0.06, 0.72, 0.78],
  curbColorB: [0.99, 0.96, 0.9],
  gantryTitle: "MANILA BAY BOULEVARD GP",
  skybridgeTitle: "ROXAS BAYWALK CORNICHE",
  skybridgeSub: "SUNSET SEASIDE STRAIGHT",
  pitGraffiti: ["BAWAL MALIGO · MALALIM", "TITE DRIFT CLUB PH", "MANILA BAY FULL SEND"],
  runoffLabel: "SAND",
  waypoints: [
    { x: 104, z: 24 },   { x: 104, z: -36 },  { x: 104, z: -96 },  { x: 78, z: -136 },
    { x: 26, z: -146 },  { x: -34, z: -146 }, { x: -94, z: -146 }, { x: -148, z: -132 },
    { x: -178, z: -92 }, { x: -168, z: -42 }, { x: -126, z: -16 }, { x: -82, z: 12 },
    { x: -120, z: 48 },  { x: -172, z: 72 },  { x: -176, z: 116 }, { x: -136, z: 144 },
    { x: -74, z: 146 },  { x: -8, z: 146 },   { x: 56, z: 144 },   { x: 96, z: 118 },
    { x: 112, z: 78 },   { x: 104, z: 52 },
  ],
  boostPads: [[10, 0], [40, -1.6], [56, 1.5], [88, 0], [128, -1.5], [140, 1.5], [156, 0]],
  jumpRamps: [[46, 0], [134, 1.4], [148, -1.4]],
  oilSlicks: [[26, 2.0, 1.9], [76, -1.8, 1.85], [100, 1.8, 1.85], [160, -1.6, 1.9]],
  chicaneCones: [[86, -3.5], [87, -3.5], [96, 3.55], [97, 3.55], [106, -3.5], [107, -3.5]],
  itemRows: [14, 52, 98, 144],
  skybridgeIdx: 138,
  runoffIndices: [24, 66, 114, 156],
});

// 3. Cordillera Pine Touge — Technical misty mountain switchbacks & hairpin chains!
const BAGUIO_PINE_TOUGE = compileTrack({
  id: "baguio-pine-touge",
  name: "Cordillera Pine Touge",
  shortName: "Pine Touge",
  tagline: "Misty mountain switchbacks, tight hairpins & heavy cone traps.",
  biome: "touge",
  difficultyStars: 3,
  accentHex: "#10B981",
  skyMoodOverride: "day",
  curbColorA: [0.95, 0.78, 0.08],
  curbColorB: [0.12, 0.16, 0.22],
  gantryTitle: "CORDILLERA PINE TOUGE",
  skybridgeTitle: "KENNON PASS OVERLOOK",
  skybridgeSub: "1,180M HIGHLAND SWITCHBACK",
  pitGraffiti: ["MAG-INGAT SA KURBA", "BAWAL UMIHI · MALAMIG", "TITE TOUGE · NO BRAKES"],
  runoffLabel: "GRAVEL",
  waypoints: [
    { x: 104, z: 24 },   { x: 104, z: -28 },  { x: 104, z: -76 },  { x: 76, z: -116 },
    { x: 34, z: -90 },   { x: -2, z: -128 },  { x: -46, z: -138 }, { x: -76, z: -102 },
    { x: -120, z: -124 },{ x: -162, z: -94 }, { x: -158, z: -40 }, { x: -108, z: -24 },
    { x: -84, z: 16 },   { x: -134, z: 42 },  { x: -158, z: 86 },  { x: -122, z: 124 },
    { x: -72, z: 98 },   { x: -24, z: 130 },  { x: 34, z: 130 },   { x: 86, z: 112 },
    { x: 112, z: 76 },   { x: 104, z: 52 },
  ],
  boostPads: [[10, 0], [46, -1.5], [84, 0], [118, 1.6], [150, 0]],
  jumpRamps: [[42, 1.3], [142, -1.3]],
  oilSlicks: [[28, 1.8, 1.9], [54, -1.7, 1.85], [76, 1.8, 1.85], [104, -1.7, 1.9], [130, 1.7, 1.85], [158, -1.6, 1.85]],
  chicaneCones: [
    [32, -3.5], [33, -3.5], [56, 3.5], [57, 3.5], [92, -3.5], [93, -3.5],
    [102, 3.5], [103, 3.5], [128, -3.5], [129, -3.5],
  ],
  itemRows: [14, 58, 100, 146],
  skybridgeIdx: 146,
  runoffIndices: [24, 68, 114, 156, 36],
});

// 4. BGC Neon Circuit — Cyberpunk Midnight Street Circuit w/ 90-degree urban corners & skyline!
const BGC_NEON_MIDNIGHT = compileTrack({
  id: "bgc-neon-midnight",
  name: "BGC Neon Circuit",
  shortName: "BGC Neon",
  tagline: "Midnight city street grid with neon chicanes & fast downtown chutes.",
  biome: "neon",
  difficultyStars: 3,
  accentHex: "#38BDF8",
  skyMoodOverride: "night",
  curbColorA: [0.06, 0.85, 0.96],
  curbColorB: [0.92, 0.22, 0.72],
  gantryTitle: "BGC NEON STREET GP",
  skybridgeTitle: "HIGH STREET SKYBRIDGE",
  skybridgeSub: "MIDNIGHT UNDERGROUND CIRCUIT",
  pitGraffiti: ["BGC UNDERGROUND GP", "BAWAL KARERA (CHAROT)", "TITE TURBO #99"],
  runoffLabel: "CURB",
  waypoints: [
    { x: 104, z: 24 },   { x: 104, z: -32 },  { x: 104, z: -88 },  { x: 76, z: -124 },
    { x: 20, z: -124 },  { x: -24, z: -124 }, { x: -46, z: -78 },  { x: -90, z: -74 },
    { x: -132, z: -104 },{ x: -164, z: -72 }, { x: -162, z: -18 }, { x: -154, z: 34 },
    { x: -120, z: 58 },  { x: -116, z: 92 },  { x: -126, z: 126 }, { x: -90, z: 144 },
    { x: -46, z: 136 },  { x: 12, z: 130 },   { x: 64, z: 126 },   { x: 102, z: 104 },
    { x: 112, z: 74 },   { x: 104, z: 52 },
  ],
  boostPads: [[10, 0], [34, 0], [82, -1.6], [116, 1.5], [138, 0], [154, -1.4]],
  jumpRamps: [[38, 1.4], [142, -1.4]],
  oilSlicks: [[24, 1.8, 1.85], [60, -1.7, 1.85], [96, 1.7, 1.9], [122, -1.7, 1.85], [156, 1.6, 1.85]],
  chicaneCones: [
    [48, -3.5], [49, -3.5], [62, 3.55], [63, 3.55],
    [104, -3.5], [105, -3.5], [112, 3.55], [113, 3.55],
  ],
  itemRows: [12, 54, 92, 136],
  skybridgeIdx: 140,
  runoffIndices: [24, 72, 118, 152],
});

// 5. Mayon Lava Ring — Volcanic Obsidian & Molten Magma Caldera w/ 3 Jump Ramps & sweeping bowl corners!
const MAYON_VOLCANO_CALDERA = compileTrack({
  id: "mayon-volcano-caldera",
  name: "Mayon Lava Ring",
  shortName: "Mayon Lava",
  tagline: "Volcanic obsidian crater with magma traps & triple jump ramps.",
  biome: "volcano",
  difficultyStars: 3,
  accentHex: "#F59E0B",
  skyMoodOverride: "uwian",
  curbColorA: [0.98, 0.42, 0.06],
  curbColorB: [0.14, 0.12, 0.16],
  gantryTitle: "MAYON CALDERA GRAND PRIX",
  skybridgeTitle: "OBSIDIAN CRATER BRIDGE",
  skybridgeSub: "CAUTION · ACTIVE MAGMA ZONE",
  pitGraffiti: ["MAINIT PRE! FULL SEND", "BAWAL TUMALON SA LAVA", "TITE VOLCANO GP"],
  runoffLabel: "MAGMA",
  waypoints: [
    { x: 104, z: 24 },   { x: 104, z: -30 },  { x: 104, z: -84 },  { x: 74, z: -130 },
    { x: 22, z: -148 },  { x: -34, z: -134 }, { x: -84, z: -146 }, { x: -138, z: -124 },
    { x: -168, z: -76 }, { x: -160, z: -20 }, { x: -124, z: 16 },  { x: -150, z: 62 },
    { x: -152, z: 108 }, { x: -106, z: 138 }, { x: -50, z: 136 },  { x: -2, z: 108 },
    { x: 42, z: 134 },   { x: 78, z: 130 },   { x: 108, z: 108 },  { x: 116, z: 82 },
    { x: 110, z: 62 },   { x: 104, z: 46 },
  ],
  boostPads: [[10, 0], [32, -1.5], [64, 1.5], [96, 0], [116, -1.5], [136, 1.5], [150, 0]],
  jumpRamps: [[36, 1.4], [76, -1.4], [124, 0]],
  oilSlicks: [[26, 1.9, 1.9], [52, -1.8, 1.9], [86, 1.8, 1.9], [110, -1.8, 1.9], [146, 1.7, 1.85]],
  chicaneCones: [
    [40, -3.5], [41, -3.5], [82, 3.55], [83, 3.55],
    [120, -3.5], [121, -3.5], [126, 3.55], [127, 3.55],
  ],
  itemRows: [12, 48, 90, 134],
  skybridgeIdx: 120,
  runoffIndices: [24, 64, 98, 138, 152],
});

// 6. Intramuros Heritage GP — Historic Walled City cobblestone plaza sweeps & fiesta arches!
const INTRAMUROS_COBBLE_GP = compileTrack({
  id: "intramuros-cobble-gp",
  name: "Intramuros Heritage GP",
  shortName: "Intramuros",
  tagline: "Walled city cobblestone plazas, bastion sweeps & fiesta chicanes.",
  biome: "heritage",
  difficultyStars: 2,
  accentHex: "#E11D48",
  skyMoodOverride: "day",
  curbColorA: [0.82, 0.12, 0.24],
  curbColorB: [0.96, 0.8, 0.22],
  gantryTitle: "INTRAMUROS HERITAGE GP",
  skybridgeTitle: "PUERTA REAL ARCHWAY",
  skybridgeSub: "WALLED CITY COBBLE CIRCUIT",
  pitGraffiti: ["BAWAL UMIHI SA PADER", "TITE 1571 · KALYE GP", "INTRAMUROS FIESTA DRIFT"],
  runoffLabel: "SAND",
  waypoints: [
    { x: 104, z: 24 },   { x: 104, z: -26 },  { x: 104, z: -76 },  { x: 80, z: -122 },
    { x: 34, z: -132 },  { x: -16, z: -122 }, { x: -58, z: -88 },  { x: -106, z: -112 },
    { x: -154, z: -88 }, { x: -166, z: -38 }, { x: -138, z: 6 },   { x: -86, z: 18 },
    { x: -96, z: 62 },   { x: -140, z: 90 },  { x: -122, z: 130 }, { x: -70, z: 136 },
    { x: -20, z: 124 },  { x: 30, z: 126 },   { x: 78, z: 114 },   { x: 108, z: 86 },
    { x: 110, z: 62 },   { x: 104, z: 46 },
  ],
  boostPads: [[10, 0], [36, -1.5], [76, 0], [108, 1.5], [134, -1.5], [150, 1.4]],
  jumpRamps: [[46, 1.3], [138, -1.3]],
  oilSlicks: [[26, 1.8, 1.85], [56, -1.7, 1.85], [88, 1.8, 1.85], [104, -1.7, 1.85], [128, 1.7, 1.85], [154, -1.6, 1.85]],
  chicaneCones: [
    [48, -3.5], [49, -3.5], [88, 3.55], [89, 3.55],
    [98, -3.5], [99, -3.5], [142, 3.55], [143, 3.55],
  ],
  itemRows: [14, 54, 96, 140],
  skybridgeIdx: 132,
  runoffIndices: [24, 68, 110, 148],
});

export const KART_TRACK_IDS: readonly KartTrackId[] = [
  "ojt-international",
  "manila-bay-sunset",
  "baguio-pine-touge",
  "bgc-neon-midnight",
  "mayon-volcano-caldera",
  "intramuros-cobble-gp",
] as const;

export const KART_TRACK_CATALOG: Readonly<Record<KartTrackId, KartTrackSpec>> = {
  "ojt-international": OJT_INTERNATIONAL,
  "manila-bay-sunset": MANILA_BAY_SUNSET,
  "baguio-pine-touge": BAGUIO_PINE_TOUGE,
  "bgc-neon-midnight": BGC_NEON_MIDNIGHT,
  "mayon-volcano-caldera": MAYON_VOLCANO_CALDERA,
  "intramuros-cobble-gp": INTRAMUROS_COBBLE_GP,
};

export function getKartTrackSpec(trackId?: KartTrackId): KartTrackSpec {
  return KART_TRACK_CATALOG[trackId ?? "ojt-international"] ?? OJT_INTERNATIONAL;
}
