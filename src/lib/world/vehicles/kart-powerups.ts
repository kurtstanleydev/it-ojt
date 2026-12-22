/**
 * Zero-GC Karting GP power-up activation (all 9 items), Track Coin & Magnet pickup,
 * and pre-allocated hazard target pool shared by `kart-physics.ts` & `kart-collisions.ts`.
 */
import {
  triggerPlayerSpinOut,
  triggerRivalSpinOut,
  type KartCollisionActorState,
} from "@/lib/world/vehicles/kart-collisions";
import {
  MAX_KART_COINS,
  spawnKartBanana,
  spawnKartBlueShell,
  spawnKartOilBomb,
  spawnKartShell,
  type KartBananaHazard,
  type KartBlueShellProjectile,
  type KartCoinState,
  type KartHazardStepRacer,
  type KartItemKind,
  type KartOilBombHazard,
  type KartShellProjectile,
} from "@/lib/world/vehicles/kart-items";
import type { AiRivalInternal } from "@/lib/world/vehicles/kart-rivals-hazards";

export interface KartPowerupActorState extends KartCollisionActorState {
  heldItem: KartItemKind | null;
  rouletteTimer: number;
  pendingItem: KartItemKind | null;
  rouletteSeq: number;
  itemLockSeq: number;
  nextItem: KartItemKind | null;
  nextRouletteTimer: number;
  nextPendingItem: KartItemKind | null;
  boostPeakKph: number;
  starTimer: number;
  magnetTimer: number;
  coins: number;
  coinSeq: number;
  arcDist: number;
  lateral: number;
  bananas: KartBananaHazard[];
  oilBombs: KartOilBombHazard[];
  shells: KartShellProjectile[];
  blueShell: KartBlueShellProjectile;
  coinStates: KartCoinState[];
  rivals: AiRivalInternal[];
}

function setBanner(state: KartCollisionActorState, text: string, dur = 1.15): void {
  state.eventBanner = text;
  state.eventBannerTimer = dur;
}

/** Finds the rival currently leading the race ahead of `ownerId` for the Spiny Blue Shell. */
export function findRaceLeaderId(
  rivals: readonly AiRivalInternal[],
  loopLen: number,
): string {
  let bestId = rivals[0]?.id ?? "player";
  let bestProg = -1e9;
  for (let i = 0; i < rivals.length; i += 1) {
    const rv = rivals[i]!;
    const rArc = !rv.passedMid && rv.arcDist > loopLen * 0.75 ? rv.arcDist - loopLen : rv.arcDist;
    const prog = (rv.lap - 1) * loopLen + rArc;
    if (prog > bestProg) {
      bestProg = prog;
      bestId = rv.id;
    }
  }
  return bestId;
}

/** Activates any of the 9 held Power Items and immediately promotes the Reserve slot. */
export function activateKartPowerItem(
  state: KartPowerupActorState,
  boostMult: number,
  loopLen: number,
): boolean {
  if (state.status !== "racing" || !state.heldItem || state.rouletteTimer > 0) return false;
  const item = state.heldItem;
  state.heldItem = null;
  if (item === "nitro") {
    state.boostTimer = Math.max(state.boostTimer, 1.55 * boostMult);
    state.boostPeakKph = Math.max(state.boostPeakKph, 134);
    state.speedKph = Math.max(state.speedKph, 120);
    setBanner(state, "NITRO BOOST!", 1.15);
  } else if (item === "banana") {
    spawnKartBanana(state.bananas, "player", state.x, state.z, state.yaw);
    setBanner(state, "BANANA DROPPED!", 0.95);
  } else if (item === "oil-bomb") {
    spawnKartOilBomb(state.oilBombs, "player", state.x, state.z, state.yaw);
    setBanner(state, "OIL BOMB DROPPED!", 1.0);
  } else if (item === "shell") {
    spawnKartShell(state.shells, "player", state.arcDist, state.lateral, state.x, state.z, state.yaw);
    setBanner(state, "SHELL FIRED!", 0.95);
  } else if (item === "blue-shell") {
    const targetId = state.rivals.length > 0 ? findRaceLeaderId(state.rivals, loopLen) : "player";
    spawnKartBlueShell(state.blueShell, "player", targetId, state.arcDist, state.lateral, state.x, state.z, state.yaw);
    setBanner(state, "SPINY SHELL LAUNCHED!", 1.25);
  } else if (item === "shield") {
    state.shieldTimer = Math.max(state.shieldTimer, 6.0);
    setBanner(state, "PLASMA SHIELD!", 1.15);
  } else if (item === "star") {
    state.starTimer = Math.max(state.starTimer, 5.5 * boostMult);
    state.boostTimer = Math.max(state.boostTimer, 5.5 * boostMult);
    state.boostPeakKph = Math.max(state.boostPeakKph, 132);
    state.speedKph = Math.max(state.speedKph, 122);
    setBanner(state, "SUPER STAR OVERDRIVE!", 1.35);
  } else if (item === "magnet") {
    state.magnetTimer = Math.max(state.magnetTimer, 7.0);
    // Steal up to 2 coins immediately if any rival is nearby
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rv = state.rivals[i]!;
      if ((rv.x - state.x) ** 2 + (rv.z - state.z) ** 2 <= 18 * 18) {
        state.coins = Math.min(MAX_KART_COINS, state.coins + 2);
        state.coinSeq += 1;
        break;
      }
    }
    setBanner(state, "COIN MAGNET!", 1.15);
  } else if (item === "zap") {
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rv = state.rivals[i]!;
      if (rv.starTimer > 0) continue;
      if (rv.shieldTimer > 0) rv.shieldTimer = 0;
      else {
        triggerRivalSpinOut(rv, 1.05, 2.2, i % 2 === 0 ? 1 : -1);
        rv.speedKph *= 0.55;
      }
    }
    setBanner(state, "STORM ZAP!", 1.25);
  }

  if (state.nextItem && state.nextRouletteTimer <= 0) {
    state.heldItem = state.nextItem;
    state.nextItem = null;
    state.itemLockSeq += 1;
  } else if (state.nextRouletteTimer > 0) {
    state.rouletteTimer = state.nextRouletteTimer;
    state.pendingItem = state.nextPendingItem;
    state.rouletteSeq += 1;
    state.nextRouletteTimer = 0;
    state.nextPendingItem = null;
  }
  return true;
}

/** Steps Track Coin respawn timers & picks up coins within normal (2.1m) or Magnet (11.0m) radius. */
export function stepKartCoins(state: KartPowerupActorState, dt: number): void {
  const pickupRad = state.magnetTimer > 0 ? 11.0 : 2.15;
  const pickupSq = pickupRad * pickupRad;
  for (let i = 0; i < state.coinStates.length; i += 1) {
    const c = state.coinStates[i]!;
    if (c.respawnTimer > 0) {
      c.respawnTimer = Math.max(0, c.respawnTimer - dt);
      continue;
    }
    if (state.status !== "racing") continue;
    const dx = state.x - c.x;
    const dz = state.z - c.z;
    if (dx * dx + dz * dz <= pickupSq) {
      c.respawnTimer = 8.0;
      if (state.coins < MAX_KART_COINS) {
        state.coins += 1;
      } else {
        // At max 10 coins, picking up extra coins grants a crisp micro-boost!
        state.boostTimer = Math.max(state.boostTimer, 0.32);
        state.boostPeakKph = Math.max(state.boostPeakKph, 114);
      }
      state.coinSeq += 1;
    }
  }
}

interface ScratchHazardTarget extends KartHazardStepRacer {
  state: KartCollisionActorState | null;
  rival: AiRivalInternal | null;
  rivalIdx: number;
}

function makeScratchHazardTarget(): ScratchHazardTarget {
  const slot: ScratchHazardTarget = {
    id: "",
    x: 0,
    z: 0,
    airY: 0,
    laneOffset: 0,
    arcDist: 0,
    shielded: false,
    starActive: false,
    state: null,
    rival: null,
    rivalIdx: -1,
    onHit() {
      const st = slot.state;
      if (!st) return;
      const rv = slot.rival;
      if (rv) {
        rv.speedKph *= 0.5;
        triggerRivalSpinOut(rv, 1.0, 2.15, slot.rivalIdx % 2 === 0 ? 1 : -1);
        st.eventBanner = "DIRECT HIT!";
        st.eventBannerTimer = 0.95;
      } else {
        st.speedKph *= 0.45;
        triggerPlayerSpinOut(st, 0.85, 1.95, st.spinOutDir === 1 ? -1 : 1, "hazard", "HIT!");
      }
    },
    onBlocked() {
      const st = slot.state;
      if (!st) return;
      if (slot.starActive) {
        if (!slot.rival) {
          st.eventBanner = "STAR INVINCIBLE!";
          st.eventBannerTimer = 0.85;
        }
        return;
      }
      slot.shielded = false;
      if (slot.rival) {
        slot.rival.shieldTimer = 0;
      } else {
        st.shieldTimer = 0;
        st.eventBanner = "SHIELD BLOCK!";
        st.eventBannerTimer = 0.95;
      }
    },
  };
  return slot;
}

export interface KartHazardTargetBuffer {
  readonly targets: readonly KartHazardStepRacer[];
  populate(
    state: KartCollisionActorState,
    playerLateral: number,
    playerArcDist: number,
    rivals: readonly AiRivalInternal[],
  ): readonly KartHazardStepRacer[];
  clearRefs(): void;
}

/** Pre-allocated zero-GC hazard target pool shared across 60fps banana, oil bomb & shell steps. */
export function createKartHazardTargetBuffer(initialSlots = 4): KartHazardTargetBuffer {
  const pool: ScratchHazardTarget[] = [];
  for (let i = 0; i < initialSlots; i += 1) pool.push(makeScratchHazardTarget());
  const targets: ScratchHazardTarget[] = [];

  return {
    targets,
    populate(state, playerLateral, playerArcDist, rivals) {
      const count = 1 + rivals.length;
      while (pool.length < count) pool.push(makeScratchHazardTarget());
      targets.length = count;

      const p = pool[0]!;
      p.id = "player";
      p.x = state.x;
      p.z = state.z;
      p.airY = state.airY;
      p.laneOffset = playerLateral;
      p.arcDist = playerArcDist;
      p.shielded = state.shieldTimer > 0;
      p.starActive = (state.starTimer ?? 0) > 0;
      p.state = state;
      p.rival = null;
      p.rivalIdx = -1;
      targets[0] = p;

      for (let i = 0; i < rivals.length; i += 1) {
        const rv = rivals[i]!;
        const t = pool[i + 1]!;
        t.id = rv.id;
        t.x = rv.x;
        t.z = rv.z;
        t.airY = rv.airY;
        t.laneOffset = rv.laneOffset;
        t.arcDist = rv.arcDist;
        t.shielded = rv.shieldTimer > 0;
        t.starActive = rv.starTimer > 0;
        t.state = state;
        t.rival = rv;
        t.rivalIdx = i;
        targets[i + 1] = t;
      }
      for (let i = count; i < pool.length; i += 1) {
        const stale = pool[i]!;
        stale.state = null;
        stale.rival = null;
      }
      return targets;
    },
    clearRefs() {
      for (let i = 0; i < pool.length; i += 1) {
        const t = pool[i]!;
        t.state = null;
        t.rival = null;
      }
    },
  };
}
