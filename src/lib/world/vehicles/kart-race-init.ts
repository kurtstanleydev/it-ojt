/**
 * Factory & item-box pickup / boost-pad helpers extracted from `kart-physics.ts`
 * so `kart-physics.ts` stays slim and strictly under the 500 LOC boundary.
 */
import { sampleGpLoop, type GpLoopSample, type PrecomputedGpLoop } from "@/lib/world/vehicles/kart-gp-layout";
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
} from "@/lib/world/vehicles/kart-items";
import type { KartRaceConfig, KartRaceMode, KartRaceState } from "@/lib/world/vehicles/kart-physics";
import { createInitialRivals, type KartRaceDifficulty } from "@/lib/world/vehicles/kart-rivals-hazards";
import { getKartChassisSpec } from "@/lib/world/vehicles/kart-roster";

const _initSample: GpLoopSample = { x: 0, z: 0, yaw: 0, turnRate: 0, segmentIndex: 0 };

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
  const p = isTimeTrial ? gridSlot(loop, len - 4.0, 0) : gridSlot(loop, len - 19.8, 2.4);
  const rivals = createInitialRivals(loop, difficulty, isTimeTrial);

  return {
    trackId: track.id, kartId: chassis.id, mode, difficulty, heavyBumper: chassis.heavyBumper,
    status: "countdown", countdownSec: 3.0, lap: 1, totalLaps: 3, lapSec: 0, totalRaceSec: 0,
    bestLapSec: null, lastLapDeltaSec: null, position: isTimeTrial ? 1 : 6, wrongWay: false, offTrack: false, inGravel: false,
    x: p.x, elevationY: p.y, slope: 0, roadHalfWidth: track.trackHalfWidth,
    z: p.z, yaw: p.yaw, visualSlip: 0, speedKph: 0, smoothedSteer: 0, wheelSpin: 0,
    hopT: 0, hopY: 0, airY: 0, airVy: 0, bodyRoll: 0, bodyPitch: 0,
    trickActive: false, trickTimer: 0, trickSeq: 0,
    isDrifting: false, driftDir: 0, driftBlend: 0, driftCharge: 0, turboStage: 0,
    boostTimer: 0, boostPeakKph: 98 + chassis.topSpeedDeltaKph, padCooldown: 0, oilCooldown: 0, rampCooldown: 0,
    sweeperCooldown: 0, airRingCooldown: 0, pulseCooldown: 0, crusherCooldown: 0, springPadCooldown: 0, cannonCooldown: 0,
    wallHitCooldown: 0, bumpCooldown: 0, launchGraceTimer: 0, itemPickupCooldown: 0,
    activeSurfaceZone: null, inShortcut: false, crateStates: createInitialCrateStates(track.nonLinear.crates),
    spinOutTimer: 0, spinOutDuration: 0.8, spinOutDir: 1,
    crashSpinTimer: 0, crashSpinDuration: 0.68, crashSpinDir: 1,
    dizzyTimer: 0, invulnTimer: 0, shieldTimer: 0, starTimer: 0, magnetTimer: 0, hyperJetTimer: 0,
    inkTimer: 0, freezeTimer: 0, abilityCharge: 0.25, abilityActiveTimer: 0, abilitySeq: 0,
    tripleNitroCharges: 0, globalChaosCooldown: 0, incomingThreat: null,
    coins: 0, coinSeq: 0, collisionSeq: 0, lastCollisionKind: null,
    heldItem: null, rouletteTimer: 0, pendingItem: null, rouletteSeq: 0, boxSmashSeq: 0, itemLockSeq: 0,
    nextItem: null, nextRouletteTimer: 0, nextPendingItem: null, nextRouletteSeq: 0, nextItemLockSeq: 0,
    itemBoxes: createInitialItemBoxes(track.itemBoxSlots), coinStates: createInitialCoins(track.coinSlots),
    bananas: createBananaPool(), oilBombs: createOilBombPool(),
    springTraps: createSpringTrapPool(), fakeBoxes: createFakeBoxPool(),
    fireworks: createFireworkPool(), shells: createShellPool(), blueShell: createBlueShellState(),
    drafting: false, eventBanner: null, eventBannerTimer: 0,
    prevDriftHeld: false, prevUseItem: false, prevUseAbility: false,
    arcDist: isTimeTrial ? len - 4.0 : len - 19.8, lateral: isTimeTrial ? 0 : 2.4,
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
      if (box.respawnTimer > 0) continue;
      if ((state.x - box.x) ** 2 + (state.z - box.z) ** 2 <= 2.15 * 2.15) {
        box.respawnTimer = 5.0;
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
      if ((state.x - pad.x) ** 2 + (state.z - pad.z) ** 2 <= 3.0 * 3.0) {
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
