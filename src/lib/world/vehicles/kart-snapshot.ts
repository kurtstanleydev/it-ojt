/**
 * Zero-GC live snapshot builder converting mutable `KartRaceState` into a reused
 * `KartRaceLiveFrame` buffer for 3D GP Arena visuals & React HUD updates.
 */
import { from3dX, from3dZ } from "@/lib/world/studio/room-types";
import { computeDizzyIntensity, computeEasedSpinYaw } from "@/lib/world/vehicles/kart-collisions";
import type { KartTrackId } from "@/lib/world/vehicles/kart-gp-tracks";
import {
  getRoulettePreviewItem,
  KART_ROULETTE_DURATION_SEC,
  MAX_KART_BANANAS,
  MAX_KART_SHELLS,
  type KartDynamicItemsSnapshot,
} from "@/lib/world/vehicles/kart-items";
import type { KartRaceState, KartRaceMode, KartRaceStatus, KartTurboStage } from "@/lib/world/vehicles/kart-physics";
import type { KartRaceDifficulty } from "@/lib/world/vehicles/kart-rivals-hazards";

export interface KartPoseFrame {
  x: number; z: number; wx: number; wy: number;
  yaw: number; visualYaw: number; steerAngle: number; wheelSpin: number;
  hopY: number; bodyRoll: number; bodyPitch: number;
  speedKph: number; boostActive: boolean; shielded: boolean; spinning: boolean;
  dizzyIntensity: number;
}

export interface KartRaceLiveFrame {
  trackId: KartTrackId; mode: KartRaceMode; difficulty: KartRaceDifficulty; totalRacers: 1 | 4;
  status: KartRaceStatus; countdownSec: number; lap: number; totalLaps: 3;
  lapSec: number; totalRaceSec: number; bestLapSec: number | null;
  position: 1 | 2 | 3 | 4; wrongWay: boolean; speedKph: number;
  isDrifting: boolean; driftCharge: number; turboStage: KartTurboStage;
  boostActive: boolean; boostTimer: number; drafting: boolean;
  eventBanner: string | null; offTrack: boolean; inGravel: boolean;
  items: KartDynamicItemsSnapshot;
  player: KartPoseFrame;
  rivals: KartPoseFrame[];
}

interface SnapshotHazardEntryPool {
  bananas: Array<{ x: number; z: number }>;
  shells: Array<{ x: number; z: number; yaw: number }>;
}

const _snapshotPools = new WeakMap<KartRaceLiveFrame, SnapshotHazardEntryPool>();

function getSnapshotHazardPool(frame: KartRaceLiveFrame): SnapshotHazardEntryPool {
  let pool = _snapshotPools.get(frame);
  if (!pool) {
    pool = {
      bananas: Array.from({ length: MAX_KART_BANANAS }, () => ({ x: 0, z: 0 })),
      shells: Array.from({ length: MAX_KART_SHELLS }, () => ({ x: 0, z: 0, yaw: 0 })),
    };
    _snapshotPools.set(frame, pool);
  }
  return pool;
}

function makeEmptyPose(): KartPoseFrame {
  return {
    x: 0, z: 0, wx: 0, wy: 0, yaw: 0, visualYaw: 0, steerAngle: 0, wheelSpin: 0,
    hopY: 0, bodyRoll: 0, bodyPitch: 0, speedKph: 0, boostActive: false, shielded: false, spinning: false,
    dizzyIntensity: 0,
  };
}

function writePose(
  dst: KartPoseFrame, x: number, z: number, yaw: number, visYaw: number, steer: number,
  spin: number, hopY: number, roll: number, pitch: number, kph: number,
  boost: boolean, shielded: boolean, spinning: boolean, dizzyIntensity: number,
): void {
  dst.x = x; dst.z = z; dst.wx = from3dX(x); dst.wy = from3dZ(z);
  dst.yaw = yaw; dst.visualYaw = visYaw; dst.steerAngle = steer;
  dst.wheelSpin = spin; dst.hopY = hopY; dst.bodyRoll = roll; dst.bodyPitch = pitch;
  dst.speedKph = kph; dst.boostActive = boost; dst.shielded = shielded; dst.spinning = spinning;
  dst.dizzyIntensity = dizzyIntensity;
}

/** Captures a live render/HUD frame from `state` (reuses `out` when supplied for zero-GC rAF loops). */
export function snapshotKartRaceFrame(state: KartRaceState, out?: KartRaceLiveFrame): KartRaceLiveFrame {
  const t: KartRaceLiveFrame = out ?? {
    trackId: state.trackId, mode: state.mode, difficulty: state.difficulty, totalRacers: state.mode === "time-trial" ? 1 : 4,
    status: state.status, countdownSec: 3, lap: 1, totalLaps: 3, lapSec: 0, totalRaceSec: 0, bestLapSec: null,
    position: state.position, wrongWay: false, speedKph: 0, isDrifting: false, driftCharge: 0, turboStage: 0,
    boostActive: false, boostTimer: 0, drafting: false, eventBanner: null, offTrack: false, inGravel: false,
    items: {
      heldItem: null, rouletteTimer: 0, rouletteDuration: KART_ROULETTE_DURATION_SEC,
      roulettePreview: null, rouletteTarget: null, rouletteSeq: 0, boxSmashSeq: 0, itemLockSeq: 0,
      nextItem: null, nextRouletteTimer: 0, nextRoulettePreview: null, nextRouletteTarget: null,
      nextRouletteSeq: 0, nextItemLockSeq: 0,
      shieldTimer: 0, spinOutTimer: 0, dizzyTimer: 0, collisionSeq: 0, lastCollisionKind: null, airY: 0,
      itemBoxes: state.itemBoxes.map(() => true), itemBoxRespawn: state.itemBoxes.map(() => 0),
      bananas: [], shells: [],
    },
    player: makeEmptyPose(), rivals: state.rivals.map(() => makeEmptyPose()),
  };
  t.trackId = state.trackId; t.mode = state.mode; t.difficulty = state.difficulty;
  t.totalRacers = state.mode === "time-trial" ? 1 : 4;
  t.status = state.status; t.countdownSec = state.countdownSec; t.lap = state.lap; t.totalLaps = 3;
  t.lapSec = state.lapSec; t.totalRaceSec = state.totalRaceSec; t.bestLapSec = state.bestLapSec;
  t.position = state.position; t.wrongWay = state.wrongWay; t.speedKph = Math.round(Math.abs(state.speedKph));
  t.isDrifting = state.isDrifting; t.driftCharge = state.driftCharge; t.turboStage = state.turboStage;
  t.boostActive = state.boostTimer > 0; t.boostTimer = state.boostTimer; t.drafting = state.drafting;
  t.eventBanner = state.eventBanner; t.offTrack = state.offTrack; t.inGravel = state.inGravel;

  t.items.heldItem = state.heldItem; t.items.rouletteTimer = state.rouletteTimer;
  t.items.rouletteDuration = KART_ROULETTE_DURATION_SEC;
  t.items.rouletteTarget = state.rouletteTimer > 0 ? state.pendingItem : state.heldItem;
  t.items.roulettePreview = state.rouletteTimer > 0
    ? getRoulettePreviewItem(state.rouletteTimer, KART_ROULETTE_DURATION_SEC, state.pendingItem)
    : null;
  t.items.rouletteSeq = state.rouletteSeq; t.items.boxSmashSeq = state.boxSmashSeq; t.items.itemLockSeq = state.itemLockSeq;
  t.items.nextItem = state.nextItem; t.items.nextRouletteTimer = state.nextRouletteTimer;
  t.items.nextRouletteTarget = state.nextRouletteTimer > 0 ? state.nextPendingItem : state.nextItem;
  t.items.nextRoulettePreview = state.nextRouletteTimer > 0
    ? getRoulettePreviewItem(state.nextRouletteTimer, KART_ROULETTE_DURATION_SEC, state.nextPendingItem)
    : null;
  t.items.nextRouletteSeq = state.nextRouletteSeq; t.items.nextItemLockSeq = state.nextItemLockSeq;
  t.items.shieldTimer = state.shieldTimer; t.items.spinOutTimer = state.spinOutTimer;
  t.items.dizzyTimer = state.dizzyTimer; t.items.collisionSeq = state.collisionSeq;
  t.items.lastCollisionKind = state.lastCollisionKind; t.items.airY = state.airY;
  for (let i = 0; i < state.itemBoxes.length; i += 1) {
    const rt = state.itemBoxes[i]!.respawnTimer;
    t.items.itemBoxes[i] = rt <= 0;
    t.items.itemBoxRespawn[i] = rt;
  }
  const pool = getSnapshotHazardPool(t);
  t.items.bananas.length = 0;
  let bIdx = 0;
  for (let i = 0; i < state.bananas.length; i += 1) {
    const b = state.bananas[i]!;
    if (!b.active) continue;
    let slot = pool.bananas[bIdx];
    if (!slot) {
      slot = { x: 0, z: 0 };
      pool.bananas.push(slot);
    }
    slot.x = b.x;
    slot.z = b.z;
    t.items.bananas.push(slot);
    bIdx += 1;
  }
  t.items.shells.length = 0;
  let sIdx = 0;
  for (let i = 0; i < state.shells.length; i += 1) {
    const s = state.shells[i]!;
    if (!s.active) continue;
    let slot = pool.shells[sIdx];
    if (!slot) {
      slot = { x: 0, z: 0, yaw: 0 };
      pool.shells.push(slot);
    }
    slot.x = s.x;
    slot.z = s.z;
    slot.yaw = s.yaw;
    t.items.shells.push(slot);
    sIdx += 1;
  }

  const activeSpinTimer = Math.max(state.spinOutTimer, state.crashSpinTimer);
  const spinYaw = state.spinOutTimer > 0
    ? computeEasedSpinYaw(state.spinOutTimer, state.spinOutDuration, state.spinOutDir)
    : computeEasedSpinYaw(state.crashSpinTimer, state.crashSpinDuration, state.crashSpinDir);
  const spinWobble = activeSpinTimer > 0 ? Math.sin(activeSpinTimer * 24) * 0.16 : 0;
  t.items.spinOutTimer = activeSpinTimer;
  writePose(
    t.player, state.x, state.z, state.yaw, state.yaw + state.visualSlip + spinYaw,
    state.smoothedSteer * 0.44, state.wheelSpin, state.hopY + state.airY,
    state.bodyRoll + spinWobble, state.bodyPitch, state.speedKph,
    state.boostTimer > 0, state.shieldTimer > 0, activeSpinTimer > 0, computeDizzyIntensity(state.dizzyTimer),
  );
  while (t.rivals.length < state.rivals.length) t.rivals.push(makeEmptyPose());
  if (t.rivals.length > state.rivals.length) t.rivals.length = state.rivals.length;
  for (let i = 0; i < state.rivals.length; i += 1) {
    const rv = state.rivals[i]!;
    const rvSpin = computeEasedSpinYaw(rv.spinOutTimer, rv.spinOutDuration, rv.spinOutDir);
    const rvWobble = rv.spinOutTimer > 0 ? Math.sin(rv.spinOutTimer * 24 + i) * 0.16 : 0;
    writePose(
      t.rivals[i]!, rv.x, rv.z, rv.yaw, rv.yaw + rvSpin, rv.steerAngle, rv.wheelSpin, rv.airY,
      rv.bodyRoll + rvWobble, rv.airY > 0.05 ? -0.15 : rv.boostTimer > 0 ? -0.04 : 0, rv.speedKph,
      rv.boostTimer > 0, rv.shieldTimer > 0, rv.spinOutTimer > 0, computeDizzyIntensity(rv.dizzyTimer),
    );
  }
  return t;
}
