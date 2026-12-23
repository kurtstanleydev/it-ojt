/**
 * Complete 6-circuit Grand Prix catalog (1.5–1.85 km enlarged circuits, 12.4m wide asphalt,
 * moving sweepers, aerial boost rings, pulsing biome hazards, and 15 item boxes per track).
 */
import { getKartCourseProfile } from "@/lib/world/vehicles/kart-gp-course-profiles";
import {
  buildAirRingAfterRamp,
  type GpAirRingSpec,
  type GpCoinSlot,
  type GpCrusherSpec,
  type GpPulseHazardSpec,
  type GpSpringPadSpec,
  type GpSweeperSpec,
} from "@/lib/world/vehicles/kart-gp-hazards";
import {
  buildGpSplineFromWaypoints,
  buildPrecomputedGpLoopFromSpline,
  buildTrackCoinSlots,
  computeRadarViewBox,
  GP_AIR_RINGS,
  GP_BOOST_PADS,
  GP_CHICANE_CONES,
  GP_COIN_SLOTS,
  GP_CRUSHERS,
  GP_CURB_OUTER_M,
  GP_GRAVEL_TRAPS,
  GP_ITEM_BOX_SLOTS,
  GP_ITEM_BOX_SPACING_M,
  GP_JUMP_RAMPS,
  GP_OIL_SLICKS,
  GP_PRECOMPUTED_LOOP,
  GP_PULSE_HAZARDS,
  GP_RADAR_VIEWBOX,
  GP_SPLINE_POINTS,
  GP_SPRING_PADS,
  GP_START_FINISH_POS,
  GP_SWEEPERS,
  GP_TRACK_HALF_WIDTH_M,
  GP_WALL_HALF_WIDTH_M,
  placeSpotOnSpline,
  placeSweeperOnSpline,
  projectOntoGpLoopInto,
  type GpConeObstacleSpec,
  type GpItemBoxSlot,
  type GpOilSlickSpec,
  type GpOrientedSpot,
  type GpPoint2D,
  type GpProjectionOut,
  type GpRunoffTrapSpec,
  type PrecomputedGpLoop,
} from "@/lib/world/vehicles/kart-gp-layout";
import {
  buildTrackNonLinearFeatures,
  type GpNonLinearFeatures,
} from "@/lib/world/vehicles/kart-gp-nonlinear";
import {
  BIOME_TRACK_BLUEPRINTS,
  type KartTrackBiome,
  type KartTrackId,
  type RawTrackBlueprint,
} from "@/lib/world/vehicles/kart-gp-track-blueprints";
import type { WorldSkyMood } from "@/lib/world/types";

export type { KartTrackBiome, KartTrackId };

export interface KartTrackSpec {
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
  readonly gantrySubtitle: string;
  readonly skybridgeTitle: string;
  readonly skybridgeSub: string;
  readonly pitGraffiti: readonly [string, string, string];
  readonly runoffLabel: string;
  readonly pulseHazardBanner: string;
  readonly trackHalfWidth: number;
  readonly curbOuter: number;
  readonly wallHalfWidth: number;
  readonly startFinishPos: GpPoint2D;
  readonly splinePoints: readonly GpPoint2D[];
  readonly loop: PrecomputedGpLoop;
  readonly boostPads: readonly GpOrientedSpot[];
  readonly jumpRamps: readonly GpOrientedSpot[];
  readonly airRings: readonly GpAirRingSpec[];
  readonly oilSlicks: readonly GpOilSlickSpec[];
  readonly chicaneCones: readonly GpConeObstacleSpec[];
  readonly sweepers: readonly GpSweeperSpec[];
  readonly pulseHazards: readonly GpPulseHazardSpec[];
  readonly crushers: readonly GpCrusherSpec[];
  readonly springPads: readonly GpSpringPadSpec[];
  readonly coinSlots: readonly GpCoinSlot[];
  readonly itemBoxSlots: readonly GpItemBoxSlot[];
  readonly nonLinear: GpNonLinearFeatures;
  readonly tunnelIndices: readonly number[];
  readonly lap3EventBanner: string;
  readonly gravelTraps: readonly GpRunoffTrapSpec[];
  readonly skybridgeSpot: GpOrientedSpot;
  readonly chevronSpots: readonly GpOrientedSpot[];
  readonly floodlightSpots: readonly GpPoint2D[];
  readonly radarViewBox: string;
  readonly lengthKmLabel: string;
}

function deriveLandmarks(
  pts: readonly GpPoint2D[],
  loop: PrecomputedGpLoop,
  skybridgeIdx: number,
  runoffIndices: readonly number[],
) {
  const n = pts.length;
  const turn: number[] = [];
  const outSign: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const prev = pts[(i - 1 + n) % n]!;
    const cur = pts[i]!;
    const nxt = pts[(i + 1) % n]!;
    const dx1 = cur.x - prev.x; const dz1 = cur.z - prev.z;
    const dx2 = nxt.x - cur.x; const dz2 = nxt.z - cur.z;
    const cross = dx1 * dz2 - dz1 * dx2;
    turn.push(Math.abs(cross) / ((Math.hypot(dx1, dz1) || 1) * (Math.hypot(dx2, dz2) || 1)));
    outSign.push(cross >= 0 ? -1 : 1);
  }

  const sbSpotBase = placeSpotOnSpline(pts, skybridgeIdx, 0);
  const skybridgeSpot: GpOrientedSpot = { ...sbSpotBase, y: loop.pointsY[((skybridgeIdx % n) + n) % n] ?? 0 };

  // 4 sharpest well-separated corners outside track -> chevron boards seated on local elevation
  const ranked = turn
    .map((t, idx) => ({ t, idx }))
    .filter((e) => e.idx > 16 && e.idx < n - 12)
    .sort((a, b) => b.t - a.t);
  const pickedChev: number[] = [];
  for (const cand of ranked) {
    if (pickedChev.length >= 4) break;
    if (pickedChev.some((p) => Math.min(Math.abs(p - cand.idx), n - Math.abs(p - cand.idx)) < 22)) continue;
    pickedChev.push(cand.idx);
  }
  const chevronSpots: GpOrientedSpot[] = pickedChev.map((idx) => {
    const elev = loop.pointsY[idx] ?? 0;
    const hw = elev > 0.35 ? (loop.halfWidths[idx] ?? GP_TRACK_HALF_WIDTH_M) + 1.6 : GP_WALL_HALF_WIDTH_M + 1.1;
    const spot = placeSpotOnSpline(pts, idx, outSign[idx]! * hw);
    return { x: spot.x, y: elev, z: spot.z, yaw: spot.yaw + Math.PI };
  });

  // Runoff gravel/sand/lava traps ONLY on flat ground sections (never floating under elevated viaducts!)
  const gravelTraps: GpRunoffTrapSpec[] = [];
  for (const idx of runoffIndices) {
    if ((loop.pointsY[((idx % n) + n) % n] ?? 0) > 0.35) continue;
    const s = outSign[idx]!;
    const spot = placeSpotOnSpline(pts, idx, s * (GP_CURB_OUTER_M + 5.8));
    gravelTraps.push({ x: spot.x, z: spot.z, w: 12.0, d: 28, rotY: spot.yaw });
  }

  // 12 safely spaced stadium floodlights around outer perimeter (never clipping asphalt or walls!)
  const floodlightSpots: GpPoint2D[] = [];
  const minClearSq = (GP_WALL_HALF_WIDTH_M + 2.2) ** 2;
  for (let k = 0; k < 12; k += 1) {
    const idx = Math.floor((k / 12) * n);
    const s = outSign[idx]!;
    const cand = placeSpotOnSpline(pts, idx, s * (GP_WALL_HALF_WIDTH_M + 4.2));
    const tooClose = pts.some((p) => (p.x - cand.x) ** 2 + (p.z - cand.z) ** 2 < minClearSq);
    if (!tooClose) floodlightSpots.push({ x: cand.x, z: cand.z });
  }

  return { skybridgeSpot, chevronSpots, gravelTraps, floodlightSpots };
}

function compileTrack(bp: RawTrackBlueprint): KartTrackSpec {
  const splinePoints = buildGpSplineFromWaypoints(bp.waypoints);
  const loop = buildPrecomputedGpLoopFromSpline(splinePoints, bp.elevationWaves, bp.narrowZones);
  const boostPads = bp.boostPads.map(([idx, lat]) => ({
    ...placeSpotOnSpline(splinePoints, idx, lat),
    y: loop.pointsY[idx] ?? 0,
  }));
  const jumpRamps = bp.jumpRamps.map(([idx, lat]) => ({
    ...placeSpotOnSpline(splinePoints, idx, lat),
    y: loop.pointsY[idx] ?? 0,
  }));
  const ringProj: GpProjectionOut = { dist: 0, lateral: 0, segYaw: 0, cx: 0, cy: 0, cz: 0 };
  const airRings = jumpRamps.map((r) => {
    const rx = r.x + Math.sin(r.yaw) * 10.6;
    const rz = r.z + Math.cos(r.yaw) * 10.6;
    projectOntoGpLoopInto(loop, rx, rz, ringProj);
    return buildAirRingAfterRamp(r.x, r.z, r.yaw, 10.6, ringProj.cy ?? r.y ?? 0);
  });
  const oilSlicks = bp.oilSlicks.map(([idx, lat, radius]) => {
    const p = placeSpotOnSpline(splinePoints, idx, lat);
    return { x: p.x, z: p.z, radius };
  });
  const chicaneCones = bp.chicaneCones.map(([idx, lat]) => {
    const p = placeSpotOnSpline(splinePoints, idx, lat);
    return { x: p.x, z: p.z, radius: 0.72 };
  });
  const sweepers = bp.sweepers.map(([idx, amp, speedRad, phase]) => {
    const localHw = loop.halfWidths[((idx % loop.halfWidths.length) + loop.halfWidths.length) % loop.halfWidths.length] ?? GP_TRACK_HALF_WIDTH_M;
    const safeAmp = Math.min(amp * 1.32, Math.max(3.2, localHw - 1.55));
    return placeSweeperOnSpline(splinePoints, idx, safeAmp, speedRad, phase);
  });
  const pulseHazards = bp.pulseHazards.map(
    ([idx, lat, radius, periodSec, activeDurSec, warnDurSec, phaseOffsetSec]) => {
      const p = placeSpotOnSpline(splinePoints, idx, lat);
      return { x: p.x, z: p.z, yaw: p.yaw, radius, periodSec, activeDurSec, warnDurSec, phaseOffsetSec };
    },
  );
  const crushers = bp.crushers.map(
    ([idx, lat, halfWidth, periodSec, downDurSec, warnDurSec, phaseOffsetSec]) => {
      const p = placeSpotOnSpline(splinePoints, idx, lat);
      return { x: p.x, z: p.z, yaw: p.yaw, halfWidth, periodSec, downDurSec, warnDurSec, phaseOffsetSec };
    },
  );
  const springPads: GpSpringPadSpec[] = bp.springPads.map(([idx, lat, dir]) => {
    const p = placeSpotOnSpline(splinePoints, idx, lat);
    return { x: p.x, z: p.z, y: loop.pointsY[idx] ?? 0, yaw: p.yaw, radius: 1.45, bounceDir: dir };
  });
  const coinSlots = buildTrackCoinSlots(splinePoints);
  const itemBoxSlots: GpItemBoxSlot[] = bp.itemRows.flatMap((rowIdx, r) =>
    ([-GP_ITEM_BOX_SPACING_M, 0, GP_ITEM_BOX_SPACING_M] as const).map((lat, c) => {
      const p = placeSpotOnSpline(splinePoints, rowIdx, lat);
      return { id: r * 3 + c, x: p.x, z: p.z, yaw: p.yaw };
    }),
  );
  const { skybridgeSpot, chevronSpots, gravelTraps, floodlightSpots } = deriveLandmarks(
    splinePoints,
    loop,
    bp.skybridgeIdx,
    bp.runoffIndices,
  );
  const profile = getKartCourseProfile(bp.id);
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
    gantrySubtitle: `${km}KM · 21.2M WIDE GP · 3 LAPS`,
    skybridgeTitle: bp.skybridgeTitle,
    skybridgeSub: bp.skybridgeSub,
    pitGraffiti: bp.pitGraffiti,
    runoffLabel: bp.runoffLabel,
    pulseHazardBanner: bp.pulseHazardBanner,
    trackHalfWidth: GP_TRACK_HALF_WIDTH_M,
    curbOuter: GP_CURB_OUTER_M,
    wallHalfWidth: GP_WALL_HALF_WIDTH_M,
    startFinishPos: GP_START_FINISH_POS,
    splinePoints,
    loop,
    boostPads,
    jumpRamps,
    airRings,
    oilSlicks,
    chicaneCones,
    sweepers,
    pulseHazards,
    crushers,
    springPads,
    coinSlots,
    itemBoxSlots,
    nonLinear: buildTrackNonLinearFeatures(splinePoints, loop, bp.biome, bp.id),
    tunnelIndices: profile.tunnelIndices,
    lap3EventBanner: profile.lap3EventBanner,
    gravelTraps,
    skybridgeSpot,
    chevronSpots,
    floodlightSpots,
    radarViewBox: computeRadarViewBox(splinePoints),
    lengthKmLabel: `${km} km`,
  };
}

// 1. Classic OJT International GP (enlarged 1.6+ km wide-road championship meadow circuit!)
const OJT_PROFILE = getKartCourseProfile("ojt-international");
const OJT_DEFAULT_LANDMARKS = deriveLandmarks(GP_SPLINE_POINTS, GP_PRECOMPUTED_LOOP, 136, [25, 70, 114, 158]);
const OJT_KM = (GP_PRECOMPUTED_LOOP.totalLength / 1000).toFixed(2);
const OJT_INTERNATIONAL: KartTrackSpec = {
  id: "ojt-international",
  name: "OJT International GP",
  shortName: "OJT GP",
  tagline: "Wide 1.6 km championship circuit with aerial rings, sweepers & turbo chutes.",
  biome: "meadow",
  difficultyStars: 2,
  accentHex: "#EF4444",
  skyMoodOverride: null,
  curbColorA: [0.86, 0.14, 0.14],
  curbColorB: [0.97, 0.98, 0.99],
  gantryTitle: "OJT GRAND PRIX CIRCUIT",
  gantrySubtitle: `${OJT_KM}KM · 21.2M WIDE GP · 3 LAPS`,
  skybridgeTitle: `OJT GRAND PRIX · ${OJT_KM}KM`,
  skybridgeSub: "SECTOR 2 · 21.2M TURBO CHUTE",
  pitGraffiti: ["BAWAL UMIHI SA PIT LANE", "TITE RACING #69", "OJT GP · NO BRAKES!"],
  runoffLabel: "GRAVEL",
  pulseHazardBanner: "OIL GEYSER!",
  trackHalfWidth: GP_TRACK_HALF_WIDTH_M,
  curbOuter: GP_CURB_OUTER_M,
  wallHalfWidth: GP_WALL_HALF_WIDTH_M,
  startFinishPos: GP_START_FINISH_POS,
  splinePoints: GP_SPLINE_POINTS,
  loop: GP_PRECOMPUTED_LOOP,
  boostPads: GP_BOOST_PADS,
  jumpRamps: GP_JUMP_RAMPS,
  airRings: GP_AIR_RINGS,
  oilSlicks: GP_OIL_SLICKS,
  chicaneCones: GP_CHICANE_CONES,
  sweepers: GP_SWEEPERS,
  pulseHazards: GP_PULSE_HAZARDS,
  crushers: GP_CRUSHERS,
  springPads: GP_SPRING_PADS,
  coinSlots: GP_COIN_SLOTS,
  itemBoxSlots: GP_ITEM_BOX_SLOTS,
  nonLinear: buildTrackNonLinearFeatures(GP_SPLINE_POINTS, GP_PRECOMPUTED_LOOP, "meadow", "ojt-international"),
  tunnelIndices: OJT_PROFILE.tunnelIndices,
  lap3EventBanner: OJT_PROFILE.lap3EventBanner,
  gravelTraps: GP_GRAVEL_TRAPS,
  skybridgeSpot: OJT_DEFAULT_LANDMARKS.skybridgeSpot,
  chevronSpots: OJT_DEFAULT_LANDMARKS.chevronSpots,
  floodlightSpots: OJT_DEFAULT_LANDMARKS.floodlightSpots,
  radarViewBox: GP_RADAR_VIEWBOX,
  lengthKmLabel: `${OJT_KM} km`,
};

const COMPILED_BIOMES = Object.fromEntries(
  BIOME_TRACK_BLUEPRINTS.map((bp) => [bp.id, compileTrack(bp)]),
) as Record<Exclude<KartTrackId, "ojt-international">, KartTrackSpec>;

export const KART_TRACK_IDS: readonly KartTrackId[] = [
  "ojt-international",
  "manila-bay-sunset",
  "baguio-pine-touge",
  "bgc-neon-midnight",
  "mayon-volcano-caldera",
  "intramuros-cobble-gp",
  "siargao-sky-bridge",
  "taal-obsidian-gauntlet",
] as const;

export const KART_TRACK_CATALOG: Readonly<Record<KartTrackId, KartTrackSpec>> = {
  "ojt-international": OJT_INTERNATIONAL,
  "manila-bay-sunset": COMPILED_BIOMES["manila-bay-sunset"],
  "baguio-pine-touge": COMPILED_BIOMES["baguio-pine-touge"],
  "bgc-neon-midnight": COMPILED_BIOMES["bgc-neon-midnight"],
  "mayon-volcano-caldera": COMPILED_BIOMES["mayon-volcano-caldera"],
  "intramuros-cobble-gp": COMPILED_BIOMES["intramuros-cobble-gp"],
  "siargao-sky-bridge": COMPILED_BIOMES["siargao-sky-bridge"],
  "taal-obsidian-gauntlet": COMPILED_BIOMES["taal-obsidian-gauntlet"],
};

export function getKartTrackSpec(trackId?: KartTrackId): KartTrackSpec {
  return KART_TRACK_CATALOG[trackId ?? "ojt-international"] ?? OJT_INTERNATIONAL;
}
