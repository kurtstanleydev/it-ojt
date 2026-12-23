/**
 * Zero-GC live snapshot builder converting mutable `KartRaceState` into a reused
 * `KartRaceLiveFrame` buffer for 3D GP Arena visuals & React HUD updates.
 */
import { from3dX, from3dZ } from "@/lib/world/studio/room-types";
import { computeDizzyIntensity, computeEasedSpinYaw } from "@/lib/world/vehicles/kart-collisions";
import { getKartTrackSpec, type KartTrackId } from "@/lib/world/vehicles/kart-gp-tracks";
import {
  getRoulettePreviewItem,
  KART_ROULETTE_DURATION_SEC,
  MAX_KART_BANANAS,
  MAX_KART_FAKE_BOXES,
  MAX_KART_FIREWORKS,
  MAX_KART_OIL_BOMBS,
  MAX_KART_SHELLS,
  MAX_KART_SPRING_TRAPS,
  type KartDynamicItemsSnapshot,
} from "@/lib/world/vehicles/kart-items";
import type { KartRaceState, KartRaceMode, KartRaceStatus, KartTurboStage } from "@/lib/world/vehicles/kart-physics";
import type { KartRaceDifficulty } from "@/lib/world/vehicles/kart-rivals-hazards";
import { getKartChassisSpec, type KartChassisId } from "@/lib/world/vehicles/kart-roster";

export interface KartStandingEntry {
  id: string;
  label: string;
  kartId: KartChassisId;
  numberText: string;
  bodyHex: string;
  accentHex: string;
  position: number;
  isPlayer: boolean;
  rivalIndex: number; // -1 for player, 0..4 for rival
  finished: boolean;
  finishSec: number;
  progress: number;
}

export interface KartPoseFrame {
  x: number; elevationY: number; z: number; wx: number; wy: number;
  yaw: number; visualYaw: number; steerAngle: number; wheelSpin: number;
  hopY: number; bodyRoll: number; bodyPitch: number; trickRoll: number;
  speedKph: number; boostActive: boolean; shielded: boolean; starActive: boolean; magnetActive: boolean;
  hyperJetActive: boolean; megaActive: boolean; cloakActive: boolean; frozenActive: boolean;
  spinning: boolean; dizzyIntensity: number;
}

export interface KartRaceLiveFrame {
  trackId: KartTrackId; kartId: KartChassisId; mode: KartRaceMode; difficulty: KartRaceDifficulty; totalRacers: 1 | 6;
  status: KartRaceStatus; countdownSec: number; lap: number; totalLaps: 3;
  lapSec: number; totalRaceSec: number; simTimeSec: number; bestLapSec: number | null;
  position: 1 | 2 | 3 | 4 | 5 | 6; wrongWay: boolean; speedKph: number;
  isDrifting: boolean; driftCharge: number; turboStage: KartTurboStage;
  boostActive: boolean; boostTimer: number; drafting: boolean; comboCount: number;
  eventBanner: string | null; offTrack: boolean; inGravel: boolean;
  winnerId: string;
  winnerRivalIndex: number; // -1 for player, 0..4 for winning rival
  standings: KartStandingEntry[];
  items: KartDynamicItemsSnapshot;
  player: KartPoseFrame;
  rivals: KartPoseFrame[];
}

interface SnapshotHazardEntryPool {
  bananas: Array<{ x: number; z: number }>;
  oilBombs: Array<{ x: number; z: number; radius: number }>;
  springTraps: Array<{ x: number; z: number }>;
  fakeBoxes: Array<{ x: number; z: number }>;
  fireworks: Array<{ x: number; z: number; yaw: number }>;
  shells: Array<{ x: number; z: number; yaw: number }>;
}

const _snapshotPools = new WeakMap<KartRaceLiveFrame, SnapshotHazardEntryPool>();

function getSnapshotHazardPool(frame: KartRaceLiveFrame): SnapshotHazardEntryPool {
  let pool = _snapshotPools.get(frame);
  if (!pool) {
    pool = {
      bananas: Array.from({ length: MAX_KART_BANANAS }, () => ({ x: 0, z: 0 })),
      oilBombs: Array.from({ length: MAX_KART_OIL_BOMBS }, () => ({ x: 0, z: 0, radius: 2.65 })),
      springTraps: Array.from({ length: MAX_KART_SPRING_TRAPS }, () => ({ x: 0, z: 0 })),
      fakeBoxes: Array.from({ length: MAX_KART_FAKE_BOXES }, () => ({ x: 0, z: 0 })),
      fireworks: Array.from({ length: MAX_KART_FIREWORKS }, () => ({ x: 0, z: 0, yaw: 0 })),
      shells: Array.from({ length: MAX_KART_SHELLS }, () => ({ x: 0, z: 0, yaw: 0 })),
    };
    _snapshotPools.set(frame, pool);
  }
  return pool;
}

function makeEmptyStanding(): KartStandingEntry {
  return {
    id: "player", label: "You", kartId: "apex-f1", numberText: "01",
    bodyHex: "#EF4444", accentHex: "#F8FAFC", position: 1,
    isPlayer: true, rivalIndex: -1, finished: false, finishSec: 0, progress: 0,
  };
}

function makeEmptyPose(): KartPoseFrame {
  return {
    x: 0, elevationY: 0, z: 0, wx: 0, wy: 0, yaw: 0, visualYaw: 0, steerAngle: 0, wheelSpin: 0,
    hopY: 0, bodyRoll: 0, bodyPitch: 0, trickRoll: 0, speedKph: 0,
    boostActive: false, shielded: false, starActive: false, magnetActive: false, hyperJetActive: false,
    megaActive: false, cloakActive: false, frozenActive: false,
    spinning: false, dizzyIntensity: 0,
  };
}

function writePose(
  dst: KartPoseFrame, x: number, elevationY: number, z: number, yaw: number, visYaw: number, steer: number,
  spin: number, hopY: number, roll: number, pitch: number, trickRoll: number, kph: number,
  boost: boolean, shielded: boolean, starActive: boolean, magnetActive: boolean, hyperJetActive: boolean,
  megaActive: boolean, cloakActive: boolean, frozenActive: boolean,
  spinning: boolean, dizzyIntensity: number,
): void {
  dst.x = x; dst.elevationY = elevationY; dst.z = z; dst.wx = from3dX(x); dst.wy = from3dZ(z);
  dst.yaw = yaw; dst.visualYaw = visYaw; dst.steerAngle = steer;
  dst.wheelSpin = spin; dst.hopY = hopY; dst.bodyRoll = roll; dst.bodyPitch = pitch; dst.trickRoll = trickRoll;
  dst.speedKph = kph; dst.boostActive = boost; dst.shielded = shielded;
  dst.starActive = starActive; dst.magnetActive = magnetActive; dst.hyperJetActive = hyperJetActive;
  dst.megaActive = megaActive; dst.cloakActive = cloakActive; dst.frozenActive = frozenActive;
  dst.spinning = spinning; dst.dizzyIntensity = dizzyIntensity;
}

/** Captures a live render/HUD frame from `state` (reuses `out` when supplied for zero-GC rAF loops). */
export function snapshotKartRaceFrame(state: KartRaceState, out?: KartRaceLiveFrame): KartRaceLiveFrame {
  const t: KartRaceLiveFrame = out ?? {
    trackId: state.trackId, kartId: state.kartId, mode: state.mode, difficulty: state.difficulty, totalRacers: state.mode === "time-trial" ? 1 : 6,
    status: state.status, countdownSec: 3, lap: 1, totalLaps: 3, lapSec: 0, totalRaceSec: 0, simTimeSec: 0, bestLapSec: null,
    position: state.position, wrongWay: false, speedKph: 0, isDrifting: false, driftCharge: 0, turboStage: 0,
    boostActive: false, boostTimer: 0, drafting: false, comboCount: 0, eventBanner: null, offTrack: false, inGravel: false,
    winnerId: "player", winnerRivalIndex: -1,
    standings: Array.from({ length: 1 + state.rivals.length }, () => makeEmptyStanding()),
    items: {
      heldItem: null, rouletteTimer: 0, rouletteDuration: KART_ROULETTE_DURATION_SEC,
      roulettePreview: null, rouletteTarget: null, rouletteSeq: 0, boxSmashSeq: 0, itemLockSeq: 0,
      nextItem: null, nextRouletteTimer: 0, nextRoulettePreview: null, nextRouletteTarget: null,
      nextRouletteSeq: 0, nextItemLockSeq: 0, tripleNitroCharges: 0,
      shieldTimer: 0, starTimer: 0, magnetTimer: 0, hyperJetTimer: 0, inkTimer: 0, freezeTimer: 0,
      abilityCharge: 0.25, abilityActiveTimer: 0, abilitySeq: 0, incomingThreat: null,
      vfxEventSeq: 0, vfxEventKind: null, crateSmashSeq: 0, crateSmashX: 0, crateSmashY: 0, crateSmashZ: 0,
      lastLapDeltaSec: null,
      coins: 0, coinSeq: 0, trickSeq: 0,
      spinOutTimer: 0, dizzyTimer: 0, collisionSeq: 0, lastCollisionKind: null, airY: 0,
      itemBoxes: state.itemBoxes.map(() => true), itemBoxRespawn: state.itemBoxes.map(() => 0),
      coinsActive: state.coinStates.map(() => true),
      cratesActive: state.crateStates.map(() => true),
      activeSurfaceZone: null, inShortcut: false,
      bananas: [], oilBombs: [], springTraps: [], fakeBoxes: [], fireworks: [], shells: [],
      blueShell: { active: false, x: 0, y: 2.6, z: 0, yaw: 0, diving: false },
    },
    player: makeEmptyPose(), rivals: state.rivals.map(() => makeEmptyPose()),
  };
  t.trackId = state.trackId; t.kartId = state.kartId; t.mode = state.mode; t.difficulty = state.difficulty;
  t.totalRacers = state.mode === "time-trial" ? 1 : 6;
  t.status = state.status; t.countdownSec = state.countdownSec; t.lap = state.lap; t.totalLaps = 3;
  t.lapSec = state.lapSec; t.totalRaceSec = state.totalRaceSec; t.simTimeSec = state.simTimeSec; t.bestLapSec = state.bestLapSec;
  t.position = state.position; t.wrongWay = state.wrongWay; t.speedKph = Math.round(Math.abs(state.speedKph));
  t.isDrifting = state.isDrifting; t.driftCharge = state.driftCharge; t.turboStage = state.turboStage;
  t.boostActive = state.boostTimer > 0 || state.starTimer > 0 || state.hyperJetTimer > 0;
  t.boostTimer = state.boostTimer; t.drafting = state.drafting; t.comboCount = state.comboCount;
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
  t.items.tripleNitroCharges = state.tripleNitroCharges;
  t.items.shieldTimer = state.shieldTimer; t.items.starTimer = state.starTimer; t.items.magnetTimer = state.magnetTimer;
  t.items.hyperJetTimer = state.hyperJetTimer; t.items.inkTimer = state.inkTimer; t.items.freezeTimer = state.freezeTimer;
  t.items.abilityCharge = state.abilityCharge; t.items.abilityActiveTimer = state.abilityActiveTimer; t.items.abilitySeq = state.abilitySeq;
  t.items.incomingThreat = state.incomingThreat;
  t.items.vfxEventSeq = state.vfxEventSeq; t.items.vfxEventKind = state.vfxEventKind;
  t.items.crateSmashSeq = state.crateSmashSeq; t.items.crateSmashX = state.crateSmashX; t.items.crateSmashY = state.crateSmashY; t.items.crateSmashZ = state.crateSmashZ;
  t.items.lastLapDeltaSec = state.lastLapDeltaSec;
  t.items.coins = state.coins; t.items.coinSeq = state.coinSeq; t.items.trickSeq = state.trickSeq;
  t.items.spinOutTimer = state.spinOutTimer;
  t.items.dizzyTimer = state.dizzyTimer; t.items.collisionSeq = state.collisionSeq;
  t.items.lastCollisionKind = state.lastCollisionKind; t.items.airY = state.airY;
  for (let i = 0; i < state.itemBoxes.length; i += 1) {
    const rt = state.itemBoxes[i]!.respawnTimer;
    t.items.itemBoxes[i] = rt <= 0; t.items.itemBoxRespawn[i] = rt;
  }
  for (let i = 0; i < state.coinStates.length; i += 1) t.items.coinsActive[i] = state.coinStates[i]!.respawnTimer <= 0;
  for (let i = 0; i < state.crateStates.length; i += 1) t.items.cratesActive[i] = state.crateStates[i]!.respawnTimer <= 0;
  t.items.activeSurfaceZone = state.activeSurfaceZone;
  t.items.inShortcut = state.inShortcut;
  const pool = getSnapshotHazardPool(t);
  t.items.bananas.length = 0;
  for (let i = 0, n = 0; i < state.bananas.length; i += 1) {
    const b = state.bananas[i]!; if (!b.active) continue;
    const slot = pool.bananas[n] ?? (pool.bananas[n] = { x: 0, z: 0 });
    slot.x = b.x; slot.z = b.z; t.items.bananas.push(slot); n += 1;
  }
  t.items.oilBombs.length = 0;
  for (let i = 0, n = 0; i < state.oilBombs.length; i += 1) {
    const o = state.oilBombs[i]!; if (!o.active) continue;
    const slot = pool.oilBombs[n] ?? (pool.oilBombs[n] = { x: 0, z: 0, radius: o.radius });
    slot.x = o.x; slot.z = o.z; slot.radius = o.radius; t.items.oilBombs.push(slot); n += 1;
  }
  t.items.springTraps.length = 0;
  for (let i = 0, n = 0; i < state.springTraps.length; i += 1) {
    const sp = state.springTraps[i]!; if (!sp.active) continue;
    const slot = pool.springTraps[n] ?? (pool.springTraps[n] = { x: 0, z: 0 });
    slot.x = sp.x; slot.z = sp.z; t.items.springTraps.push(slot); n += 1;
  }
  t.items.fakeBoxes.length = 0;
  for (let i = 0, n = 0; i < state.fakeBoxes.length; i += 1) {
    const fb = state.fakeBoxes[i]!; if (!fb.active) continue;
    const slot = pool.fakeBoxes[n] ?? (pool.fakeBoxes[n] = { x: 0, z: 0 });
    slot.x = fb.x; slot.z = fb.z; t.items.fakeBoxes.push(slot); n += 1;
  }
  t.items.fireworks.length = 0;
  for (let i = 0, n = 0; i < state.fireworks.length; i += 1) {
    const fw = state.fireworks[i]!; if (!fw.active) continue;
    const slot = pool.fireworks[n] ?? (pool.fireworks[n] = { x: 0, z: 0, yaw: 0 });
    slot.x = fw.x; slot.z = fw.z; slot.yaw = fw.yaw; t.items.fireworks.push(slot); n += 1;
  }
  t.items.shells.length = 0;
  for (let i = 0, n = 0; i < state.shells.length; i += 1) {
    const s = state.shells[i]!; if (!s.active) continue;
    const slot = pool.shells[n] ?? (pool.shells[n] = { x: 0, z: 0, yaw: 0 });
    slot.x = s.x; slot.z = s.z; slot.yaw = s.yaw; t.items.shells.push(slot); n += 1;
  }
  t.items.blueShell.active = state.blueShell.active;
  t.items.blueShell.x = state.blueShell.x; t.items.blueShell.y = state.blueShell.y;
  t.items.blueShell.z = state.blueShell.z; t.items.blueShell.yaw = state.blueShell.yaw;
  t.items.blueShell.diving = state.blueShell.diving;

  const activeSpinTimer = Math.max(state.spinOutTimer, state.crashSpinTimer);
  const spinYaw = state.spinOutTimer > 0
    ? computeEasedSpinYaw(state.spinOutTimer, state.spinOutDuration, state.spinOutDir)
    : computeEasedSpinYaw(state.crashSpinTimer, state.crashSpinDuration, state.crashSpinDir);
  const spinWobble = activeSpinTimer > 0 ? Math.sin(activeSpinTimer * 24) * 0.16 : 0;
  const trickRoll = state.trickTimer > 0 ? (1 - state.trickTimer / 0.56) * Math.PI * 2 : 0;
  const slopePitch = -Math.atan(state.slope) * 0.85;
  t.items.spinOutTimer = activeSpinTimer;
  writePose(
    t.player, state.x, state.elevationY, state.z, state.yaw, state.yaw + state.visualSlip + spinYaw,
    state.smoothedSteer * 0.44, state.wheelSpin, state.hopY + state.airY,
    state.bodyRoll + spinWobble, state.bodyPitch + slopePitch, trickRoll, state.speedKph,
    state.boostTimer > 0 || state.starTimer > 0 || state.hyperJetTimer > 0, state.shieldTimer > 0,
    state.starTimer > 0, state.magnetTimer > 0, state.hyperJetTimer > 0,
    state.megaTimer > 0, state.cloakTimer > 0, state.freezeTimer > 0,
    activeSpinTimer > 0, computeDizzyIntensity(state.dizzyTimer),
  );
  while (t.rivals.length < state.rivals.length) t.rivals.push(makeEmptyPose());
  if (t.rivals.length > state.rivals.length) t.rivals.length = state.rivals.length;
  for (let i = 0; i < state.rivals.length; i += 1) {
    const rv = state.rivals[i]!;
    const rvSpin = computeEasedSpinYaw(rv.spinOutTimer, rv.spinOutDuration, rv.spinOutDir);
    const rvWobble = rv.spinOutTimer > 0 ? Math.sin(rv.spinOutTimer * 24 + i) * 0.16 : 0;
    const rvSlopePitch = -Math.atan(rv.slope ?? 0) * 0.85;
    const rvTrickRoll = (rv.trickTimer ?? 0) > 0 ? (1 - (rv.trickTimer ?? 0) / 0.56) * Math.PI * 2 : 0;
    writePose(
      t.rivals[i]!, rv.x, rv.y, rv.z, rv.yaw, rv.yaw + rvSpin, rv.steerAngle, rv.wheelSpin, rv.airY,
      rv.bodyRoll + rvWobble, (rv.airY > 0.05 ? -0.15 : rv.boostTimer > 0 ? -0.04 : 0) + rvSlopePitch, rvTrickRoll, rv.speedKph,
      rv.boostTimer > 0 || rv.starTimer > 0, rv.shieldTimer > 0, rv.starTimer > 0, false, false,
      false, false, rv.freezeTimer > 0,
      rv.spinOutTimer > 0, computeDizzyIntensity(rv.dizzyTimer),
    );
  }

  // Zero-GC sorted standings & exact winner identity (supports player OR winning rival montage!)
  const totalCount = 1 + state.rivals.length;
  while (t.standings.length < totalCount) t.standings.push(makeEmptyStanding());
  if (t.standings.length > totalCount) t.standings.length = totalCount;
  const loopLen = getKartTrackSpec(state.trackId).loop.totalLength;
  const pSpec = getKartChassisSpec(state.kartId);
  const pArc = state.maxCheckpoint === 0 && state.arcDist > loopLen * 0.75 ? state.arcDist - loopLen : state.arcDist;
  const pSlot = t.standings[0]!;
  pSlot.id = "player"; pSlot.label = "You"; pSlot.kartId = pSpec.id; pSlot.numberText = pSpec.numberText;
  pSlot.bodyHex = pSpec.bodyHex; pSlot.accentHex = pSpec.accentHex; pSlot.isPlayer = true; pSlot.rivalIndex = -1;
  pSlot.finished = state.status === "finished"; pSlot.finishSec = state.totalRaceSec;
  pSlot.progress = (state.lap - 1) * loopLen + pArc;
  for (let i = 0; i < state.rivals.length; i += 1) {
    const rv = state.rivals[i]!;
    const rArc = !rv.passedMid && rv.arcDist > loopLen * 0.75 ? rv.arcDist - loopLen : rv.arcDist;
    const slot = t.standings[i + 1]!;
    slot.id = rv.id; slot.label = rv.displayName; slot.kartId = rv.kartId; slot.numberText = rv.numberText;
    slot.bodyHex = rv.bodyHex; slot.accentHex = rv.accentHex; slot.isPlayer = false; slot.rivalIndex = i;
    slot.finished = rv.finished; slot.finishSec = rv.finishSec;
    slot.progress = (rv.lap - 1) * loopLen + rArc;
  }
  // Insertion sort (<= 6 items, zero allocations)
  for (let i = 1; i < t.standings.length; i += 1) {
    const cur = t.standings[i]!;
    let j = i - 1;
    while (j >= 0) {
      const prev = t.standings[j]!;
      const curAhead =
        cur.finished && prev.finished
          ? cur.finishSec < prev.finishSec
          : cur.finished !== prev.finished
            ? cur.finished
            : cur.progress > prev.progress;
      if (!curAhead) break;
      t.standings[j + 1] = prev;
      j -= 1;
    }
    t.standings[j + 1] = cur;
  }
  for (let i = 0; i < t.standings.length; i += 1) t.standings[i]!.position = i + 1;
  const first = t.standings[0];
  t.winnerId = first ? first.id : "player";
  t.winnerRivalIndex = first ? first.rivalIndex : -1;
  return t;
}

/** Clones a reusable zero-GC `KartRaceLiveFrame` into a fresh immutable snapshot for React HUD ticks. */
export function cloneKartFrameForReact(src: KartRaceLiveFrame): KartRaceLiveFrame {
  return {
    ...src,
    items: {
      ...src.items,
      itemBoxes: [...src.items.itemBoxes], itemBoxRespawn: [...src.items.itemBoxRespawn],
      coinsActive: [...src.items.coinsActive],
      cratesActive: [...src.items.cratesActive],
      bananas: src.items.bananas.map((b) => ({ ...b })), oilBombs: src.items.oilBombs.map((o) => ({ ...o })),
      springTraps: src.items.springTraps.map((s) => ({ ...s })), fakeBoxes: src.items.fakeBoxes.map((f) => ({ ...f })),
      fireworks: src.items.fireworks.map((f) => ({ ...f })), shells: src.items.shells.map((s) => ({ ...s })),
      blueShell: { ...src.items.blueShell },
    },
    player: { ...src.player },
    rivals: src.rivals.map((r) => ({ ...r })),
    standings: src.standings.map((s) => ({ ...s })),
  };
}
