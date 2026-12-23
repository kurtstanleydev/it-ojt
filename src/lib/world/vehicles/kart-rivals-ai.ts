/**
 * Competitive Rival AI racing brain for Karting Grand Prix:
 * - Distinct chassis assignments matching the 5 rival 3D rigs
 * - Real racing craft across Club / Pro / Apex: apex-hugging, corner-exit drift turbos,
 *   slipstream drafting, coin collection, ramp/pad/cannon aiming, active hazard dodging
 *   (sweepers, oil slicks, bananas, oil bombs, crushers, pulsing hazards), full 17-item
 *   offensive/defensive usage, and rival-to-rival pack overtaking!
 */
import {
  evalCrusherInto,
  evalSweeperWorldPosInto,
  GP_AIR_RING_MIN_AIR_Y,
  GP_SWEEPER_CLEAR_AIR_Y,
  isPulseHazardActive,
  type GpCrusherEvalOut,
  type GpSweeperPosOut,
} from "@/lib/world/vehicles/kart-gp-hazards";
import { sampleGpLoop, type GpLoopSample, type PrecomputedGpLoop } from "@/lib/world/vehicles/kart-gp-layout";
import type { KartTrackSpec } from "@/lib/world/vehicles/kart-gp-tracks";
import {
  MAX_KART_COINS,
  rollKartItemForPosition,
  spawnKartBanana,
  spawnKartBlueShell,
  spawnKartFakeBox,
  spawnKartFirework,
  spawnKartOilBomb,
  spawnKartShell,
  spawnKartSpringTrap,
  type KartBananaHazard,
  type KartBlueShellProjectile,
  type KartCoinState,
  type KartFakeBoxHazard,
  type KartFireworkProjectile,
  type KartItemBoxState,
  type KartItemKind,
  type KartOilBombHazard,
  type KartShellProjectile,
  type KartSpringTrapHazard,
} from "@/lib/world/vehicles/kart-items";
import {
  getKartChassisSpec,
  KART_CHASSIS_IDS,
  type KartChassisId,
} from "@/lib/world/vehicles/kart-roster";
import { computeRivalSteerBiasInto, type RivalSteerOut } from "@/lib/world/vehicles/kart-rivals-steer";

export type KartRaceDifficulty = "club" | "pro" | "apex";

export interface AiRivalInternal {
  id: string; kartId: KartChassisId; displayName: string; numberText: string; bodyHex: string; accentHex: string;
  arcDist: number; laneOffset: number; baseLane: number; lanePhase: number; baseKph: number; cornerSkill: number;
  speedKph: number; lap: number; passedMid: boolean; finished: boolean; finishSec: number;
  x: number; y: number; slope: number; z: number; yaw: number; steerAngle: number; wheelSpin: number;
  boostTimer: number; bodyRoll: number; airY: number; airVy: number; trickTimer: number; abilityCharge: number;
  spinOutTimer: number; spinOutDuration: number; spinOutDir: -1 | 1; dizzyTimer: number;
  bumpCooldown: number; hazardCooldown: number; shieldTimer: number; starTimer: number; freezeTimer: number; inkedTimer: number;
  coins: number; draftTimer: number; cornerCharge: number;
  heldItem: KartItemKind | null; itemUseTimer: number; prevPeakTurn: number;
}

export interface RivalStepItemPools {
  readonly itemBoxes: KartItemBoxState[];
  readonly bananas: KartBananaHazard[];
  readonly shells: KartShellProjectile[];
  readonly oilBombs?: KartOilBombHazard[];
  readonly springTraps?: KartSpringTrapHazard[];
  readonly fakeBoxes?: KartFakeBoxHazard[];
  readonly fireworks?: KartFireworkProjectile[];
  readonly blueShell?: KartBlueShellProjectile;
  readonly coinStates?: KartCoinState[];
  readonly playerX?: number;
  readonly playerZ?: number;
  readonly playerId?: string;
  readonly onPlayerInk?: () => void;
  readonly onPlayerFreeze?: () => void;
}

const _rvSample: GpLoopSample = { x: 0, z: 0, yaw: 0, turnRate: 0, segmentIndex: 0 };
const _swPos: GpSweeperPosOut = { x: 0, z: 0, lateral: 0, velDir: 0 };
const _crusherEval: GpCrusherEvalOut = { phase: "up", heightY: 4.6, crushing: false, warnIntensity: 0 };
const _steerOut: RivalSteerOut = { hazardSteer: 0, aimBias: 0 };

export function createInitialRivals(
  loop: PrecomputedGpLoop,
  difficulty: KartRaceDifficulty,
  isTimeTrial: boolean,
  playerKartId: KartChassisId = "apex-f1",
): AiRivalInternal[] {
  if (isTimeTrial) return [];
  const len = loop.totalLength;
  const kphBonus = difficulty === "apex" ? 15 : difficulty === "pro" ? 8.5 : 1.5;
  const skillScale = difficulty === "apex" ? 0.34 : difficulty === "pro" ? 0.54 : 0.8;
  const rivalChassisIds = KART_CHASSIS_IDS.filter((id) => id !== playerKartId);
  const specs = [
    ["rival-1", len - 3.8, -3.2, -3.2, 0.4, 100.5 + kphBonus, skillScale] as const,
    ["rival-2", len - 7.0, 3.2, 3.2, 1.6, 98.8 + kphBonus, skillScale + 0.04] as const,
    ["rival-3", len - 10.2, -3.2, 0.2, 2.8, 97.0 + kphBonus, skillScale + 0.08] as const,
    ["rival-4", len - 13.4, 3.2, -2.4, 4.0, 95.2 + kphBonus, skillScale + 0.12] as const,
    ["rival-5", len - 16.6, -3.2, 2.4, 5.2, 93.5 + kphBonus, skillScale + 0.16] as const,
  ];
  return specs.map(([id, arc, lane, baseLane, phase, kph, skill], idx) => {
    sampleGpLoop(loop, arc, _rvSample);
    const ch = getKartChassisSpec(rivalChassisIds[idx] ?? "drift-gt");
    return {
      id, kartId: ch.id, displayName: ch.shortName, numberText: ch.numberText,
      bodyHex: ch.bodyHex, accentHex: ch.accentHex,
      arcDist: arc, laneOffset: lane, baseLane, lanePhase: phase,
      baseKph: kph + ch.topSpeedDeltaKph * 0.35, cornerSkill: skill,
      speedKph: 0, lap: 1, passedMid: false, finished: false, finishSec: 0,
      x: _rvSample.x - Math.cos(_rvSample.yaw) * lane, y: _rvSample.y ?? 0, slope: _rvSample.slope ?? 0,
      z: _rvSample.z + Math.sin(_rvSample.yaw) * lane, yaw: _rvSample.yaw,
      steerAngle: 0, wheelSpin: 0, boostTimer: 0, bodyRoll: 0, airY: 0, airVy: 0, trickTimer: 0, abilityCharge: 0.25,
      spinOutTimer: 0, spinOutDuration: 0.85, spinOutDir: 1, dizzyTimer: 0,
      bumpCooldown: 0, hazardCooldown: 0, shieldTimer: 0, starTimer: 0, freezeTimer: 0, inkedTimer: 0,
      coins: 0, draftTimer: 0, cornerCharge: 0, heldItem: null, itemUseTimer: 0, prevPeakTurn: 0,
    };
  });
}

function triggerRivalHazardSpin(rv: AiRivalInternal, dir: -1 | 1, dur = 0.76, speedMult = 0.52): void {
  rv.spinOutDuration = dur;
  rv.spinOutTimer = Math.max(rv.spinOutTimer, dur);
  rv.spinOutDir = dir;
  rv.dizzyTimer = Math.max(rv.dizzyTimer, dur + 0.95);
  rv.speedKph *= speedMult;
  rv.cornerCharge = 0;
}

/** Keeps AI rivals from stacking inside each other and creates clean side-by-side pack battles. */
export function resolveRivalPackSpacing(rivals: AiRivalInternal[], dt: number): void {
  const n = rivals.length;
  for (let i = 0; i < n; i += 1) {
    const a = rivals[i]!;
    for (let j = i + 1; j < n; j += 1) {
      const b = rivals[j]!;
      if (Math.abs(a.airY - b.airY) > 0.7) continue;
      const dx = a.x - b.x;
      const dz = a.z - b.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < 2.25 * 2.25) {
        const push = (2.25 - Math.sqrt(Math.max(1e-4, dSq))) * Math.min(1, dt * 8);
        const dir = a.laneOffset >= b.laneOffset ? 1 : -1;
        a.laneOffset = Math.max(-8.8, Math.min(8.8, a.laneOffset + dir * push * 0.55));
        b.laneOffset = Math.max(-8.8, Math.min(8.8, b.laneOffset - dir * push * 0.55));
      }
    }
  }
}

export function stepRivalKart(
  rv: AiRivalInternal,
  track: KartTrackSpec,
  playerProg: number,
  difficulty: KartRaceDifficulty,
  itemBoxes: KartItemBoxState[],
  bananas: KartBananaHazard[],
  shells: KartShellProjectile[],
  dt: number,
  simTimeSec: number,
  oilBombs?: KartOilBombHazard[],
  extras?: RivalStepItemPools,
): void {
  const loop = track.loop;
  const len = loop.totalLength;
  const isApex = difficulty === "apex";
  const isPro = difficulty === "pro" || isApex;

  if (rv.boostTimer > 0) rv.boostTimer = Math.max(0, rv.boostTimer - dt);
  if (rv.shieldTimer > 0) rv.shieldTimer = Math.max(0, rv.shieldTimer - dt);
  if (rv.starTimer > 0) rv.starTimer = Math.max(0, rv.starTimer - dt);
  if (rv.freezeTimer > 0) rv.freezeTimer = Math.max(0, rv.freezeTimer - dt);
  if (rv.inkedTimer > 0) rv.inkedTimer = Math.max(0, rv.inkedTimer - dt);
  if (rv.spinOutTimer > 0) rv.spinOutTimer = Math.max(0, rv.spinOutTimer - dt);
  if (rv.dizzyTimer > 0) rv.dizzyTimer = Math.max(0, rv.dizzyTimer - dt);
  if (rv.bumpCooldown > 0) rv.bumpCooldown = Math.max(0, rv.bumpCooldown - dt);
  if (rv.hazardCooldown > 0) rv.hazardCooldown = Math.max(0, rv.hazardCooldown - dt);
  if (rv.draftTimer > 0) rv.draftTimer = Math.max(0, rv.draftTimer - dt);
  if (rv.trickTimer > 0) rv.trickTimer = Math.max(0, rv.trickTimer - dt);

  if (rv.airY > 0 || rv.airVy > 0) {
    if (isPro && rv.airY >= 0.45 && rv.airVy > 1.2 && rv.trickTimer <= 0 && rv.spinOutTimer <= 0) {
      rv.trickTimer = 0.56;
    }
    rv.airY += rv.airVy * dt;
    rv.airVy -= 18.5 * dt;
    if (rv.airY >= GP_AIR_RING_MIN_AIR_Y) {
      for (let i = 0; i < track.airRings.length; i += 1) {
        const ring = track.airRings[i]!;
        if ((rv.x - ring.x) ** 2 + (rv.z - ring.z) ** 2 <= ring.radius * ring.radius) {
          rv.boostTimer = Math.max(rv.boostTimer, isApex ? 1.65 : 1.35);
          break;
        }
      }
    }
    if (rv.airY <= 0) {
      rv.airY = 0;
      rv.airVy = 0;
      const didTrick = rv.trickTimer > 0;
      rv.trickTimer = 0;
      rv.boostTimer = Math.max(rv.boostTimer, didTrick ? (isApex ? 1.5 : 1.25) : (isApex ? 1.15 : 0.9));
    }
  }

  sampleGpLoop(loop, rv.arcDist, _rvSample);

  // Boost pads (oriented box), jump ramps (oriented box), mega cannons (Lap 1/2/3 unlock) & coins
  for (let p = 0; p < track.boostPads.length; p += 1) {
    const pad = track.boostPads[p]!;
    const dx = rv.x - pad.x; const dz = rv.z - pad.z;
    const c = Math.cos(pad.yaw); const s = Math.sin(pad.yaw);
    if (Math.abs(dx * c - dz * s) <= 1.95 && Math.abs(dx * s + dz * c) <= 2.95 && rv.boostTimer <= 0.2) {
      rv.boostTimer = isApex ? 1.4 : 1.2;
    }
  }
  if (rv.airY <= 0.02) {
    for (let r = 0; r < track.jumpRamps.length; r += 1) {
      const ramp = track.jumpRamps[r]!;
      const dx = rv.x - ramp.x; const dz = rv.z - ramp.z;
      const c = Math.cos(ramp.yaw); const s = Math.sin(ramp.yaw);
      if (Math.abs(dx * c - dz * s) <= 2.1 && Math.abs(dx * s + dz * c) <= 2.55) {
        rv.airVy = 7.3;
        break;
      }
    }
    if (rv.airVy <= 0) {
      const cannons = track.nonLinear.megaCannons;
      for (let c = 0; c < cannons.length; c += 1) {
        const mc = cannons[c]!;
        if (rv.lap < (mc.unlockLap ?? (mc.lap2Only ? 2 : 1))) continue;
        if ((rv.x - mc.x) ** 2 + (rv.z - mc.z) ** 2 <= mc.radius * mc.radius) {
          rv.airVy = 10.6;
          rv.boostTimer = Math.max(rv.boostTimer, 1.9);
          break;
        }
      }
    }
  }
  if (extras?.coinStates && !rv.finished && rv.coins < MAX_KART_COINS) {
    const coins = extras.coinStates;
    for (let i = 0; i < coins.length; i += 1) {
      const c = coins[i]!;
      if (c.respawnTimer > 0) continue;
      if ((rv.x - c.x) ** 2 + (rv.z - c.z) ** 2 <= 2.15 * 2.15) {
        c.respawnTimer = 8.0;
        rv.coins = Math.min(MAX_KART_COINS, rv.coins + 1);
        break;
      }
    }
  }

  // Track hazard parity: sweepers, pulsing hazards, overhead crushers & spring pads
  const inv = rv.shieldTimer > 0 || rv.starTimer > 0;
  if (!rv.finished && rv.hazardCooldown <= 0 && rv.spinOutTimer <= 0) {
    if (rv.airY < GP_SWEEPER_CLEAR_AIR_Y) {
      for (let s = 0; s < track.sweepers.length; s += 1) {
        const sw = track.sweepers[s]!;
        evalSweeperWorldPosInto(sw, simTimeSec, _swPos);
        const minD = sw.radius + 0.78;
        if ((rv.x - _swPos.x) ** 2 + (rv.z - _swPos.z) ** 2 < minD * minD) {
          rv.hazardCooldown = 2.25;
          if (!inv) triggerRivalHazardSpin(rv, _swPos.velDir >= 0 ? 1 : -1, 0.76, 0.52);
          break;
        }
      }
    }
    if (rv.hazardCooldown <= 0 && rv.airY <= 0.15) {
      for (let i = 0; i < track.pulseHazards.length; i += 1) {
        const ph = track.pulseHazards[i]!;
        if (!isPulseHazardActive(ph, simTimeSec)) continue;
        if ((rv.x - ph.x) ** 2 + (rv.z - ph.z) ** 2 <= (ph.radius + 0.3) ** 2) {
          rv.hazardCooldown = 2.1;
          if (!inv) triggerRivalHazardSpin(rv, 1, 0.7, 0.54);
          break;
        }
      }
    }
    if (rv.hazardCooldown <= 0) {
      for (let i = 0; i < track.crushers.length; i += 1) {
        const cr = track.crushers[i]!;
        evalCrusherInto(cr, simTimeSec, _crusherEval);
        if (!_crusherEval.crushing) continue;
        const dx = rv.x - cr.x;
        const dz = rv.z - cr.z;
        const c = Math.cos(cr.yaw);
        const s = Math.sin(cr.yaw);
        if (Math.abs(dx * c - dz * s) <= cr.halfWidth + 0.6 && Math.abs(dx * s + dz * c) <= 1.8) {
          rv.hazardCooldown = 2.25;
          if (!inv) triggerRivalHazardSpin(rv, -1, 0.8, 0.44);
          break;
        }
      }
    }
    if (rv.hazardCooldown <= 0 && rv.airY <= 0.05 && !inv) {
      for (let i = 0; i < track.springPads.length; i += 1) {
        const sp = track.springPads[i]!;
        if ((rv.x - sp.x) ** 2 + (rv.z - sp.z) ** 2 <= (sp.radius + 0.35) ** 2) {
          rv.hazardCooldown = 1.8;
          rv.airVy = Math.max(rv.airVy, 7.6);
          triggerRivalHazardSpin(rv, sp.bounceDir, 0.56, 0.72);
          break;
        }
      }
    }
  }

  // Slipstream drafting behind player (gives AI real overtaking punch on straights!)
  if (extras?.playerX !== undefined && extras.playerZ !== undefined && !rv.finished && rv.speedKph > 55) {
    const fwdX = Math.sin(rv.yaw);
    const fwdZ = Math.cos(rv.yaw);
    const relX = extras.playerX - rv.x;
    const relZ = extras.playerZ - rv.z;
    const aheadD = relX * fwdX + relZ * fwdZ;
    const sideD = Math.abs(relX * fwdZ - relZ * fwdX);
    if (aheadD > 2.8 && aheadD < 13.5 && sideD < 1.85) {
      rv.draftTimer = 0.45;
    }
  }

  // Item Box pickup & tactical usage across ALL difficulties (Club uses calmly, Pro/Apex aggressively)
  const rvArcNow = !rv.passedMid && rv.arcDist > len * 0.75 ? rv.arcDist - len : rv.arcDist;
  const rvProgNow = (rv.lap - 1) * len + rvArcNow;
  if (!rv.heldItem && !rv.finished) {
    for (let i = 0; i < itemBoxes.length; i += 1) {
      const box = itemBoxes[i]!;
      if (box.respawnTimer > 0) continue;
      if ((rv.x - box.x) ** 2 + (rv.z - box.z) ** 2 <= 2.3 * 2.3) {
        box.respawnTimer = 5.0;
        const gapBehind = Math.max(0, playerProg - rvProgNow);
        const approxPos: 1 | 2 | 3 | 4 | 5 =
          rvProgNow >= playerProg + 14 ? 1
            : rvProgNow >= playerProg - 6 ? 2
              : gapBehind < 45 ? 3
                : gapBehind < 95 ? 4 : 5;
        rv.heldItem = rollKartItemForPosition(approxPos, simTimeSec * 7 + i * 13 + rv.lanePhase, gapBehind, isApex);
        rv.itemUseTimer = isApex ? 1.15 : isPro ? 1.85 : 3.2;
        break;
      }
    }
  } else if (rv.heldItem && !rv.finished && rv.spinOutTimer <= 0) {
    rv.itemUseTimer -= dt;
    // Tactical early trigger: reactive defense vs incoming shell, rear trap vs tailgater, or clean forward shot!
    let tacticalFire = false;
    if (isPro && extras?.playerX !== undefined && extras.playerZ !== undefined) {
      const fwdX = Math.sin(rv.yaw); const fwdZ = Math.cos(rv.yaw);
      const rx = extras.playerX - rv.x; const rz = extras.playerZ - rv.z;
      const aheadD = rx * fwdX + rz * fwdZ; const sideD = Math.abs(rx * fwdZ - rz * fwdX);
      const isRearTrap = rv.heldItem === "banana" || rv.heldItem === "oil-bomb" || rv.heldItem === "spring-trap" || rv.heldItem === "fake-box";
      const isShot = rv.heldItem === "shell" || rv.heldItem === "firework" || rv.heldItem === "boomerang" || rv.heldItem === "turbo-barrage";
      const isDef = rv.heldItem === "shield" || rv.heldItem === "shockwave" || rv.heldItem === "phantom-cloak";
      if (isRearTrap && aheadD < -2.5 && aheadD > -14 && sideD < 3.2) tacticalFire = true;
      else if (isShot && aheadD > 3.5 && aheadD < 26 && sideD < 2.8) tacticalFire = true;
      else if (isDef && extras.blueShell?.active && extras.blueShell.targetId === rv.id) tacticalFire = true;
    }
    if (rv.itemUseTimer <= 0 || tacticalFire) {
      const item = rv.heldItem;
      rv.heldItem = null;
      if (item === "nitro" || item === "triple-nitro" || item === "nitro-vortex") rv.boostTimer = Math.max(rv.boostTimer, item === "triple-nitro" || item === "nitro-vortex" ? 2.5 : 1.5);
      else if (item === "star" || item === "hyper-jet" || item === "mega-mushroom") { rv.starTimer = 4.6; rv.boostTimer = Math.max(rv.boostTimer, 4.6); }
      else if (item === "frost-nova" && isPro && extras?.onPlayerFreeze && extras.playerX !== undefined && extras.playerZ !== undefined && (rv.x - extras.playerX) ** 2 + (rv.z - extras.playerZ) ** 2 <= 22 * 22) { extras.onPlayerFreeze(); rv.boostTimer = Math.max(rv.boostTimer, 1.1); }
      else if (item === "boomerang") spawnKartShell(shells, rv.id, rv.arcDist, rv.laneOffset, rv.x, rv.z, rv.yaw);
      else if (item === "warp-portal") { rv.arcDist = (rv.arcDist + 24) % len; rv.boostTimer = Math.max(rv.boostTimer, 1.1); }
      else if (item === "shield" || item === "magnet" || item === "phantom-cloak") { rv.shieldTimer = 5.5; if (item === "phantom-cloak") rv.boostTimer = Math.max(rv.boostTimer, 3.2); }
      else if (item === "coin-jackpot") { rv.coins = Math.min(MAX_KART_COINS, rv.coins + 4); rv.boostTimer = Math.max(rv.boostTimer, 1.2); }
      else if (item === "shockwave") rv.shieldTimer = Math.max(rv.shieldTimer, 2.0);
      else if (item === "turbo-barrage") { spawnKartShell(shells, rv.id, rv.arcDist, rv.laneOffset - 2.2, rv.x, rv.z, rv.yaw); spawnKartShell(shells, rv.id, rv.arcDist, rv.laneOffset + 2.2, rv.x, rv.z, rv.yaw); }
      else if (item === "banana") spawnKartBanana(bananas, rv.id, rv.x, rv.z, rv.yaw);
      else if (item === "spring-trap" && extras?.springTraps) spawnKartSpringTrap(extras.springTraps, rv.id, rv.x, rv.z, rv.yaw);
      else if (item === "fake-box" && extras?.fakeBoxes) spawnKartFakeBox(extras.fakeBoxes, rv.id, rv.x, rv.z, rv.yaw);
      else if (item === "oil-bomb" && oilBombs) spawnKartOilBomb(oilBombs, rv.id, rv.x, rv.z, rv.yaw);
      else if (item === "firework" && extras?.fireworks) spawnKartFirework(extras.fireworks, rv.id, rv.x, rv.z, rv.yaw);
      else if (item === "blue-shell" && extras?.blueShell && !extras.blueShell.active && rvProgNow < playerProg - 30) spawnKartBlueShell(extras.blueShell, rv.id, extras.playerId ?? "player", rv.arcDist, rv.laneOffset, rv.x, rv.z, rv.yaw, rv.y);
      else if (item === "ink-splat" && isPro && extras?.onPlayerInk && rvProgNow < playerProg) extras.onPlayerInk();
      else if (item === "ice-freeze" && isPro && extras?.onPlayerFreeze && extras.playerX !== undefined && extras.playerZ !== undefined && (rv.x - extras.playerX) ** 2 + (rv.z - extras.playerZ) ** 2 <= 24 * 24) extras.onPlayerFreeze();
      else if (item === "shell" || item === "blue-shell" || item === "firework") spawnKartShell(shells, rv.id, rv.arcDist, rv.laneOffset, rv.x, rv.z, rv.yaw);
      else spawnKartBanana(bananas, rv.id, rv.x, rv.z, rv.yaw);
    }
  }
  // Pro/Apex rivals charge & unleash their chassis Signature Superpower on straights!
  if (isPro && !rv.finished && rv.spinOutTimer <= 0) {
    rv.abilityCharge = Math.min(1, rv.abilityCharge + dt * (isApex ? 0.068 : 0.048));
    if (rv.abilityCharge >= 1 && Math.abs(_rvSample.turnRate) < 0.018 && rv.boostTimer <= 0.1) {
      rv.abilityCharge = 0;
      rv.boostTimer = Math.max(rv.boostTimer, isApex ? 2.1 : 1.7);
      if (getKartChassisSpec(rv.kartId).heavyBumper) rv.shieldTimer = Math.max(rv.shieldTimer, 2.2);
    }
  }

  // Corner-entry reading & real corner-exit drift mini-turbo chaining
  const curTurn = _rvSample.turnRate;
  sampleGpLoop(loop, rv.arcDist + 16, _rvSample);
  const peakTurn = Math.max(Math.abs(curTurn), Math.abs(_rvSample.turnRate));
  if (peakTurn > 0.028 && rv.spinOutTimer <= 0 && !rv.finished) {
    rv.cornerCharge = Math.min(1, rv.cornerCharge + dt * (isApex ? 1.15 : isPro ? 0.85 : 0.4));
  } else if (rv.prevPeakTurn > 0.028 && peakTurn < 0.022 && rv.spinOutTimer <= 0 && !rv.finished) {
    if (isApex && rv.cornerCharge > 0.45) rv.boostTimer = Math.max(rv.boostTimer, 1.3);
    else if (isPro && rv.cornerCharge > 0.55) rv.boostTimer = Math.max(rv.boostTimer, 0.92);
    rv.cornerCharge = 0;
  } else if (peakTurn < 0.018) {
    rv.cornerCharge = Math.max(0, rv.cornerCharge - dt * 0.8);
  }
  rv.prevPeakTurn = peakTurn;

  const cornerSlow = Math.min(isApex ? 15 : isPro ? 20 : 25, peakTurn * 330 * rv.cornerSkill);
  const gap = playerProg - rvProgNow;
  // Balanced competitive rubber-banding: trailing rivals push hard, leaders stay tough on Pro/Apex!
  const rubber = isApex
    ? Math.max(-1.5, Math.min(16.5, gap * 0.2))
    : isPro
      ? Math.max(-3.0, Math.min(12.5, gap * 0.15))
      : Math.max(-5.5, Math.min(8.5, gap * 0.11));
  const coinBonus = rv.coins * 1.25;
  const draftBonus = rv.draftTimer > 0 ? (isApex ? 10 : 7) : 0;
  const boostBonus = rv.boostTimer > 0 ? (isApex ? 25 : isPro ? 21 : 17) : 0;
  const freezeScale = rv.freezeTimer > 0 ? 0.68 : 1;
  const inkScale = rv.inkedTimer > 0 ? 0.84 : 1;
  const finalLapScale = rv.lap >= 3 ? 1.05 : 1;
  const targetKph = rv.finished
    ? 62
    : rv.spinOutTimer > 0
      ? 26
      : Math.max(46, (rv.baseKph + coinBonus - cornerSlow + rubber + draftBonus + boostBonus) * freezeScale * inkScale * finalLapScale);
  const accel = targetKph > rv.speedKph ? (isApex ? 62 : isPro ? 52 : 42) : 64;
  rv.speedKph += Math.max(-accel * dt, Math.min(accel * dt, targetKph - rv.speedKph));

  const prevArc = rv.arcDist;
  const stepM = rv.speedKph * 0.235 * dt;
  rv.arcDist = (rv.arcDist + stepM) % len;
  if (rv.arcDist > len * 0.35 && rv.arcDist < len * 0.75) rv.passedMid = true;
  if (rv.passedMid && prevArc > len * 0.8 && rv.arcDist < len * 0.2) {
    rv.passedMid = false;
    if (rv.lap < 3) rv.lap += 1;
    else if (!rv.finished) {
      rv.finished = true;
      rv.finishSec = simTimeSec;
    }
  }

  sampleGpLoop(loop, rv.arcDist, _rvSample);
  computeRivalSteerBiasInto(rv, track, _rvSample, bananas, oilBombs, extras, isPro, isApex, simTimeSec, _steerOut);
  const hazardSteer = _steerOut.hazardSteer;
  const aimBias = _steerOut.aimBias;
  const apexBias = Math.max(-5.8, Math.min(5.8, -_rvSample.turnRate * (isApex ? 82 : 70)));
  const weave = rv.finished ? 0 : Math.sin(simTimeSec * 0.48 + rv.lanePhase) * (isApex ? 0.35 : isPro ? 0.6 : 1.0);
  const rawLane = hazardSteer !== 0
    ? hazardSteer
    : rv.finished
      ? rv.baseLane * 0.35
      : rv.baseLane * 0.45 + apexBias + weave + aimBias * 0.6;
  const roadHw = (_rvSample.halfWidth ?? track.trackHalfWidth) - 1.1;
  const desiredLane = Math.max(-roadHw, Math.min(roadHw, rawLane));
  const maxLaneStep = (isApex ? 26 : isPro ? 22 : 16) * dt;
  const laneDelta = (desiredLane - rv.laneOffset) * Math.min(1, dt * (isApex ? 4.8 : isPro ? 3.8 : 2.5));
  rv.laneOffset += Math.max(-maxLaneStep, Math.min(maxLaneStep, laneDelta));
  rv.x = _rvSample.x - Math.cos(_rvSample.yaw) * rv.laneOffset;
  rv.y = _rvSample.y ?? 0;
  rv.slope = _rvSample.slope ?? 0;
  rv.z = _rvSample.z + Math.sin(_rvSample.yaw) * rv.laneOffset;
  rv.yaw = _rvSample.yaw;
  rv.steerAngle = Math.max(-0.46, Math.min(0.46, _rvSample.turnRate * 6.4));
  rv.bodyRoll += (-rv.steerAngle * 0.25 - rv.bodyRoll) * Math.min(1, dt * 8);
  rv.wheelSpin += stepM / 0.185;
}
