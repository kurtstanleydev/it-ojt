/**
 * Factory & item-box pickup / boost-pad helpers extracted from `kart-physics.ts`
 * so `kart-physics.ts` stays slim and strictly under the 500 LOC boundary.
 */
import {
  clampPlayerInsideTrackWall,
  getEffectiveWallHalfWidth,
  resolvePlayerRivalBump,
} from "@/lib/world/vehicles/kart-collisions";
import {
  projectOntoGpLoopInto,
  sampleGpLoop,
  type GpLoopSample,
  type GpProjectionOut,
  type PrecomputedGpLoop,
} from "@/lib/world/vehicles/kart-gp-layout";
import { createInitialCrateStates } from "@/lib/world/vehicles/kart-gp-nonlinear";
import { getKartTrackSpec, type KartTrackSpec } from "@/lib/world/vehicles/kart-gp-tracks";
import {
  createBananaPool,
  createBlueShellState,
  createFakeBoxPool,
  createFireworkPool,
  createInitialCoins,
  createInitialItemBoxes,
  createOilBombPool,
  createShellPool,
  createSpringTrapPool,
  KART_ROULETTE_DURATION_SEC,
  rollKartItemForPosition,
  type KartBananaHazard,
  type KartBlueShellProjectile,
  type KartCoinState,
  type KartFakeBoxHazard,
  type KartFireworkProjectile,
  type KartItemBoxState,
  type KartOilBombHazard,
  type KartShellProjectile,
  type KartSpringTrapHazard,
} from "@/lib/world/vehicles/kart-items";
import type { KartRaceConfig, KartRaceMode, KartRaceState } from "@/lib/world/vehicles/kart-physics";
import {
  createInitialRivals,
  resolveRivalPackSpacing,
  stepRivalKart,
  type KartRaceDifficulty,
  type RivalStepItemPools,
} from "@/lib/world/vehicles/kart-rivals-hazards";
import { getKartChassisSpec } from "@/lib/world/vehicles/kart-roster";

const _initSample: GpLoopSample = { x: 0, z: 0, yaw: 0, turnRate: 0, segmentIndex: 0 };
const _rivalProj: GpProjectionOut = { dist: 0, lateral: 0, segYaw: 0, cx: 0, cz: 0, segIndex: 0 };
let _activeRivalEffectState: KartRaceState | null = null;
const _onRivalInk = () => {
  const st = _activeRivalEffectState;
  if (!st || st.status !== "racing" || st.starTimer > 0 || st.shieldTimer > 0 || st.hyperJetTimer > 0) return;
  st.inkTimer = Math.max(st.inkTimer, 3.2);
  st.eventBanner = "INK SPLATTERED!";
  st.eventBannerTimer = 1.0;
};
const _onRivalFreeze = () => {
  const st = _activeRivalEffectState;
  if (!st || st.status !== "racing" || st.starTimer > 0 || st.shieldTimer > 0 || st.hyperJetTimer > 0) return;
  st.freezeTimer = Math.max(st.freezeTimer, 2.8);
  st.speedKph *= 0.72;
  st.eventBanner = "ICE CHILLED!";
  st.eventBannerTimer = 1.0;
};
const _rivalPoolsScratch: {
  itemBoxes: KartItemBoxState[];
  bananas: KartBananaHazard[];
  shells: KartShellProjectile[];
  oilBombs: KartOilBombHazard[];
  springTraps: KartSpringTrapHazard[];
  fakeBoxes: KartFakeBoxHazard[];
  fireworks: KartFireworkProjectile[];
  blueShell: KartBlueShellProjectile | undefined;
  coinStates: KartCoinState[];
  playerX: number;
  playerZ: number;
  playerId: string;
  onPlayerInk: () => void;
  onPlayerFreeze: () => void;
} = {
  itemBoxes: [], bananas: [], shells: [], oilBombs: [], springTraps: [],
  fakeBoxes: [], fireworks: [], blueShell: undefined, coinStates: [],
  playerX: 0, playerZ: 0, playerId: "player",
  onPlayerInk: _onRivalInk, onPlayerFreeze: _onRivalFreeze,
};

function gridSlot(loop: PrecomputedGpLoop, arcDist: number, lane: number) {
  sampleGpLoop(loop, arcDist, _initSample);
  return {
    x: _initSample.x - Math.cos(_initSample.yaw) * lane,
    y: _initSample.y ?? 0,
    z: _initSample.z + Math.sin(_initSample.yaw) * lane,
    yaw: _initSample.yaw,
    segIdx: _initSample.segmentIndex,
  };
}

/** Creates a fresh 3-lap Grand Prix (6-kart grid) or Time Trial (solo) race state on any of the 8 tracks. */
export function createKartRaceStateImpl(config: KartRaceConfig = {}): KartRaceState {
  const track = getKartTrackSpec(config.trackId);
  const chassis = getKartChassisSpec(config.kartId);
  const mode: KartRaceMode = config.mode ?? "gp";
  const difficulty: KartRaceDifficulty = config.difficulty ?? "club";
  const loop = track.loop;
  const len = loop.totalLength;
  const isTimeTrial = mode === "time-trial";
  const p = isTimeTrial ? gridSlot(loop, len - 4.0, 0) : gridSlot(loop, len - 19.8, 3.2);
  const rivals = createInitialRivals(loop, difficulty, isTimeTrial, chassis.id);

  return {
    trackId: track.id, kartId: chassis.id, mode, difficulty, heavyBumper: chassis.heavyBumper,
    status: "countdown", countdownSec: 3.0, lap: 1, totalLaps: 3, lapSec: 0, totalRaceSec: 0, simTimeSec: 0,
    bestLapSec: null, lastLapDeltaSec: null, position: isTimeTrial ? 1 : 6, wrongWay: false, offTrack: false, inGravel: false,
    x: p.x, elevationY: p.y, slope: 0, roadHalfWidth: track.trackHalfWidth,
    z: p.z, yaw: p.yaw, visualSlip: 0, speedKph: 0, smoothedSteer: 0, wheelSpin: 0,
    hopT: 0, hopY: 0, airY: 0, airVy: 0, bodyRoll: 0, bodyPitch: 0,
    trickActive: false, trickTimer: 0, trickSeq: 0,
    isDrifting: false, driftDir: 0, driftBlend: 0, driftCharge: 0, turboStage: 0,
    boostTimer: 0, boostPeakKph: 98 + chassis.topSpeedDeltaKph, padCooldown: 0, oilCooldown: 0, rampCooldown: 0,
    sweeperCooldown: 0, airRingCooldown: 0, pulseCooldown: 0, laserCooldown: 0, slalomCooldown: 0,
    crusherCooldown: 0, springPadCooldown: 0, cannonCooldown: 0,
    wallHitCooldown: 0, bumpCooldown: 0, launchGraceTimer: 0, itemPickupCooldown: 0,
    parryWindowTimer: 0, parryCooldown: 0, stuckTimer: 0, apexHoldSec: 0,
    activeSurfaceZone: null, inShortcut: false, crateStates: createInitialCrateStates(track.nonLinear.crates),
    spinOutTimer: 0, spinOutDuration: 0.8, spinOutDir: 1,
    crashSpinTimer: 0, crashSpinDuration: 0.68, crashSpinDir: 1,
    dizzyTimer: 0, invulnTimer: 0, shieldTimer: 0, starTimer: 0, megaTimer: 0, cloakTimer: 0,
    magnetTimer: 0, hyperJetTimer: 0, inkTimer: 0, freezeTimer: 0,
    vfxEventSeq: 0, vfxEventKind: null, crateSmashSeq: 0, crateSmashX: 0, crateSmashY: 0, crateSmashZ: 0, abilityCharge: 0.25, abilityActiveTimer: 0, abilitySeq: 0,
    tripleNitroCharges: 0, globalChaosCooldown: 0, incomingThreat: null,
    coins: 0, coinSeq: 0, collisionSeq: 0, lastCollisionKind: null,
    heldItem: null, rouletteTimer: 0, pendingItem: null, rouletteSeq: 0, boxSmashSeq: 0, itemLockSeq: 0,
    nextItem: null, nextRouletteTimer: 0, nextPendingItem: null, nextRouletteSeq: 0, nextItemLockSeq: 0,
    itemBoxes: createInitialItemBoxes(track.itemBoxSlots), coinStates: createInitialCoins(track.coinSlots),
    bananas: createBananaPool(), oilBombs: createOilBombPool(),
    springTraps: createSpringTrapPool(), fakeBoxes: createFakeBoxPool(),
    fireworks: createFireworkPool(), shells: createShellPool(), blueShell: createBlueShellState(),
    drafting: false, draftHoldSec: 0, launchHoldSec: 0, comboCount: 0, comboTimer: 0, eventBanner: null, eventBannerTimer: 0,
    prevDriftHeld: false, prevUseItem: false, prevUseAbility: false,
    arcDist: isTimeTrial ? len - 4.0 : len - 19.8, lateral: isTimeTrial ? 0 : 3.2,
    lastSegIdx: p.segIdx, maxCheckpoint: 0, lastStepMs: 0, rivals,
  };
}

/** Steps item box respawn timers, player box pickups (with balanced distance-to-leader rolls) & boost pads. */
export function stepKartBoxesAndPads(state: KartRaceState, track: KartTrackSpec, dt: number, nowMs: number): void {
  const len = track.loop.totalLength;
  for (let i = 0; i < state.itemBoxes.length; i += 1) {
    const box = state.itemBoxes[i]!;
    if (box.respawnTimer > 0) box.respawnTimer = Math.max(0, box.respawnTimer - dt);
  }
  if (state.status === "racing" && state.itemPickupCooldown <= 0) {
    const playerCurProg = (state.lap - 1) * len + (state.maxCheckpoint === 0 && state.arcDist > len * 0.75 ? state.arcDist - len : state.arcDist);
    let leaderProg = playerCurProg;
    for (let r = 0; r < state.rivals.length; r += 1) {
      const rv = state.rivals[r]!;
      const rArc = !rv.passedMid && rv.arcDist > len * 0.75 ? rv.arcDist - len : rv.arcDist;
      const rp = (rv.lap - 1) * len + rArc;
      if (rp > leaderProg) leaderProg = rp;
    }
    const distBehindLeaderM = Math.max(0, leaderProg - playerCurProg);
    const chaosAllowed = state.globalChaosCooldown <= 0;
    for (let i = 0; i < state.itemBoxes.length; i += 1) {
      const box = state.itemBoxes[i]!;
      if (box.respawnTimer > 0 || state.airY > 2.1) continue;
      if ((state.x - box.x) ** 2 + (state.z - box.z) ** 2 <= 2.15 * 2.15) {
        box.respawnTimer = state.lap >= 3 ? 3.5 : 5.0;
        state.boxSmashSeq += 1;
        state.itemPickupCooldown = 0.32;
        if (!state.heldItem && state.rouletteTimer <= 0) {
          state.rouletteTimer = KART_ROULETTE_DURATION_SEC;
          state.pendingItem = rollKartItemForPosition(state.position, nowMs * 0.01 + box.id * 17, distBehindLeaderM, chaosAllowed);
          state.rouletteSeq += 1;
        } else if (!state.nextItem && state.nextRouletteTimer <= 0) {
          state.nextRouletteTimer = KART_ROULETTE_DURATION_SEC;
          state.nextPendingItem = rollKartItemForPosition(state.position, nowMs * 0.01 + box.id * 31 + 7, distBehindLeaderM, chaosAllowed);
          state.nextRouletteSeq += 1;
        } else if (state.eventBannerTimer <= 0 || state.eventBanner === "ITEMS FULL!") {
          state.eventBanner = "ITEMS FULL!";
          state.eventBannerTimer = 0.7;
        }
        break;
      }
    }
  }
  if (state.status === "racing" && state.padCooldown <= 0 && state.airY <= 0.05) {
    for (let p = 0; p < track.boostPads.length; p += 1) {
      const pad = track.boostPads[p]!;
      const dx = state.x - pad.x;
      const dz = state.z - pad.z;
      const c = Math.cos(pad.yaw);
      const s = Math.sin(pad.yaw);
      if (Math.abs(dx * c - dz * s) <= 1.95 && Math.abs(dx * s + dz * c) <= 2.95) {
        state.boostTimer = Math.max(state.boostTimer, 1.25);
        state.boostPeakKph = Math.max(state.boostPeakKph, 126);
        state.speedKph = Math.max(state.speedKph, 114);
        state.padCooldown = 1.5;
        state.eventBanner = "BOOST PAD!";
        state.eventBannerTimer = 0.95;
        break;
      }
    }
  }
}

export interface StepRivalsResult {
  ahead: number;
  draftFound: boolean;
}
const _rivalsResScratch: StepRivalsResult = { ahead: 0, draftFound: false };

/** Zero-GC step of all AI rivals, pack overtaking, player-rival bumps, drafting & race position count. */
export function stepAllRivalsAndBumps(
  state: KartRaceState,
  track: KartTrackSpec,
  playerProg: number,
  kartDiameter: number,
  dt: number,
  simClockSec: number,
): StepRivalsResult {
  const loop = track.loop;
  const len = loop.totalLength;
  const fwdX = Math.sin(state.yaw);
  const fwdZ = Math.cos(state.yaw);
  let ahead = 0;
  let draftFound = false;

  _activeRivalEffectState = state;
  _rivalPoolsScratch.itemBoxes = state.itemBoxes;
  _rivalPoolsScratch.bananas = state.bananas;
  _rivalPoolsScratch.shells = state.shells;
  _rivalPoolsScratch.oilBombs = state.oilBombs;
  _rivalPoolsScratch.springTraps = state.springTraps;
  _rivalPoolsScratch.fakeBoxes = state.fakeBoxes;
  _rivalPoolsScratch.fireworks = state.fireworks;
  _rivalPoolsScratch.blueShell = state.blueShell;
  _rivalPoolsScratch.coinStates = state.coinStates;
  _rivalPoolsScratch.playerX = state.x;
  _rivalPoolsScratch.playerZ = state.z;
  try {
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rv = state.rivals[i]!;
      stepRivalKart(
        rv, track, playerProg, state.difficulty, state.itemBoxes, state.bananas, state.shells,
        dt, simClockSec, state.oilBombs, _rivalPoolsScratch as RivalStepItemPools,
      );
      if (resolvePlayerRivalBump(state, rv, kartDiameter)) {
        projectOntoGpLoopInto(loop, state.x, state.z, _rivalProj, state.lastSegIdx);
        state.lastSegIdx = _rivalProj.segIndex ?? -1;
        if (Math.abs(_rivalProj.lateral) > getEffectiveWallHalfWidth(track, _rivalProj, state.x, state.z)) {
          clampPlayerInsideTrackWall(state, track, _rivalProj);
          projectOntoGpLoopInto(loop, state.x, state.z, _rivalProj, state.lastSegIdx);
          state.lastSegIdx = _rivalProj.segIndex ?? -1;
        }
        state.lateral = _rivalProj.lateral;
      }
      const relX = rv.x - state.x;
      const relZ = rv.z - state.z;
      const aheadDist = relX * fwdX + relZ * fwdZ;
      const sideDist = Math.abs(relX * fwdZ - relZ * fwdX);
      if (aheadDist > 2.4 && aheadDist < 12.0 && sideDist < 1.65 && state.speedKph > 48) draftFound = true;
      const rArc = !rv.passedMid && rv.arcDist > len * 0.75 ? rv.arcDist - len : rv.arcDist;
      const rProg = (rv.lap - 1) * len + rArc;
      if (rv.finished && (state.status !== "finished" || rv.finishSec < state.totalRaceSec)) ahead += 1;
      else if (!rv.finished && state.status !== "finished" && rProg > playerProg) ahead += 1;
    }
    if (state.rivals.length > 1) resolveRivalPackSpacing(state.rivals, dt);
  } finally {
    _activeRivalEffectState = null;
  }
  _rivalsResScratch.ahead = ahead;
  _rivalsResScratch.draftFound = draftFound;
  return _rivalsResScratch;
}

/** Zero-GC per-frame timer & cooldown decrement for `KartRaceState`. */
export function tickKartRaceTimers(state: KartRaceState, dt: number): void {
  if (state.boostTimer > 0) state.boostTimer = Math.max(0, state.boostTimer - dt);
  if (state.padCooldown > 0) state.padCooldown = Math.max(0, state.padCooldown - dt);
  if (state.oilCooldown > 0) state.oilCooldown = Math.max(0, state.oilCooldown - dt);
  if (state.rampCooldown > 0) state.rampCooldown = Math.max(0, state.rampCooldown - dt);
  if (state.sweeperCooldown > 0) state.sweeperCooldown = Math.max(0, state.sweeperCooldown - dt);
  if (state.airRingCooldown > 0) state.airRingCooldown = Math.max(0, state.airRingCooldown - dt);
  if (state.pulseCooldown > 0) state.pulseCooldown = Math.max(0, state.pulseCooldown - dt);
  if (state.laserCooldown > 0) state.laserCooldown = Math.max(0, state.laserCooldown - dt);
  if (state.slalomCooldown > 0) state.slalomCooldown = Math.max(0, state.slalomCooldown - dt);
  if (state.crusherCooldown > 0) state.crusherCooldown = Math.max(0, state.crusherCooldown - dt);
  if (state.springPadCooldown > 0) state.springPadCooldown = Math.max(0, state.springPadCooldown - dt);
  if (state.wallHitCooldown > 0) state.wallHitCooldown = Math.max(0, state.wallHitCooldown - dt);
  if (state.bumpCooldown > 0) state.bumpCooldown = Math.max(0, state.bumpCooldown - dt);
  if (state.launchGraceTimer > 0) state.launchGraceTimer = Math.max(0, state.launchGraceTimer - dt);
  if (state.itemPickupCooldown > 0) state.itemPickupCooldown = Math.max(0, state.itemPickupCooldown - dt);
  if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
  if (state.shieldTimer > 0) state.shieldTimer = Math.max(0, state.shieldTimer - dt);
  if (state.starTimer > 0) state.starTimer = Math.max(0, state.starTimer - dt);
  if (state.megaTimer > 0) state.megaTimer = Math.max(0, state.megaTimer - dt);
  if (state.cloakTimer > 0) state.cloakTimer = Math.max(0, state.cloakTimer - dt);
  if (state.magnetTimer > 0) state.magnetTimer = Math.max(0, state.magnetTimer - dt);
  if (state.hyperJetTimer > 0) state.hyperJetTimer = Math.max(0, state.hyperJetTimer - dt);
  if (state.inkTimer > 0) state.inkTimer = Math.max(0, state.inkTimer - dt);
  if (state.freezeTimer > 0) state.freezeTimer = Math.max(0, state.freezeTimer - dt);
  if (state.abilityActiveTimer > 0) state.abilityActiveTimer = Math.max(0, state.abilityActiveTimer - dt);
  if (state.globalChaosCooldown > 0) state.globalChaosCooldown = Math.max(0, state.globalChaosCooldown - dt);
  if (state.trickTimer > 0) state.trickTimer = Math.max(0, state.trickTimer - dt);
  if (state.spinOutTimer > 0) state.spinOutTimer = Math.max(0, state.spinOutTimer - dt);
  if (state.crashSpinTimer > 0) state.crashSpinTimer = Math.max(0, state.crashSpinTimer - dt);
  if (state.dizzyTimer > 0) state.dizzyTimer = Math.max(0, state.dizzyTimer - dt);
}
