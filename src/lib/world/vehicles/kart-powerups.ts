/**
 * Zero-GC Karting GP power-up activation (all 25 items), 14 Chassis Signature Superpowers,
 * Track Coin & Magnet pickup, and pre-allocated hazard target pool.
 */
import {
  triggerPlayerSpinOut,
  triggerRivalSpinOut,
  type KartCollisionActorState,
} from "@/lib/world/vehicles/kart-collisions";
import { applySafeForwardWarp } from "@/lib/world/vehicles/kart-gameplay-craft";
import type { PrecomputedGpLoop } from "@/lib/world/vehicles/kart-gp-layout";
import type { GpSplitIslandSpec } from "@/lib/world/vehicles/kart-gp-nonlinear";
import {
  MAX_KART_COINS,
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
  type KartHazardStepRacer,
  type KartItemKind,
  type KartOilBombHazard,
  type KartShellProjectile,
  type KartSpringTrapHazard,
  type KartVfxEventKind,
} from "@/lib/world/vehicles/kart-items";
import type { AiRivalInternal } from "@/lib/world/vehicles/kart-rivals-hazards";
export { activateKartSignatureAbility } from "@/lib/world/vehicles/kart-abilities";

export interface KartPowerupActorState extends KartCollisionActorState {
  heldItem: KartItemKind | null;
  rouletteTimer: number;
  pendingItem: KartItemKind | null;
  rouletteSeq: number;
  itemLockSeq: number;
  nextItem: KartItemKind | null;
  nextRouletteTimer: number;
  nextPendingItem: KartItemKind | null;
  tripleNitroCharges: number;
  boostPeakKph: number;
  starTimer: number;
  megaTimer?: number;
  cloakTimer?: number;
  magnetTimer: number;
  hyperJetTimer: number;
  inkTimer: number;
  freezeTimer: number;
  vfxEventSeq?: number;
  vfxEventKind?: KartVfxEventKind;
  abilityCharge: number;
  abilityActiveTimer: number;
  abilitySeq: number;
  globalChaosCooldown: number;
  airVy: number;
  elevationY: number;
  slope: number;
  lastSegIdx: number;
  maxCheckpoint?: 0 | 1 | 2;
  coins: number;
  coinSeq: number;
  arcDist: number;
  lateral: number;
  bananas: KartBananaHazard[];
  oilBombs: KartOilBombHazard[];
  springTraps: KartSpringTrapHazard[];
  fakeBoxes: KartFakeBoxHazard[];
  fireworks: KartFireworkProjectile[];
  shells: KartShellProjectile[];
  blueShell: KartBlueShellProjectile;
  coinStates: KartCoinState[];
  rivals: AiRivalInternal[];
}

function setBanner(state: KartCollisionActorState, text: string, dur = 1.15): void {
  state.eventBanner = text;
  state.eventBannerTimer = dur;
}

export function findRaceLeaderId(rivals: readonly AiRivalInternal[], loopLen: number): string {
  let bestId = rivals[0]?.id ?? "player";
  let bestProg = -1e9;
  for (let i = 0; i < rivals.length; i += 1) {
    const rv = rivals[i]!;
    const rArc = !rv.passedMid && rv.arcDist > loopLen * 0.75 ? rv.arcDist - loopLen : rv.arcDist;
    const prog = (rv.lap - 1) * loopLen + rArc;
    if (prog > bestProg) { bestProg = prog; bestId = rv.id; }
  }
  return bestId;
}

function promoteReserveSlot(state: KartPowerupActorState): void {
  if (state.nextItem && state.nextRouletteTimer <= 0) {
    state.heldItem = state.nextItem;
    state.tripleNitroCharges = state.heldItem === "triple-nitro" ? 3 : 0;
    state.nextItem = null;
    state.itemLockSeq += 1;
  } else if (state.nextRouletteTimer > 0) {
    state.rouletteTimer = state.nextRouletteTimer;
    state.pendingItem = state.nextPendingItem;
    state.rouletteSeq += 1;
    state.nextRouletteTimer = 0;
    state.nextPendingItem = null;
  }
}

/** Activates any of the 25 held Power Items (with Triple Nitro multi-charge & global chaos cooldown). */
export function activateKartPowerItem(
  state: KartPowerupActorState,
  boostMult: number,
  loop: PrecomputedGpLoop,
  splitIslands?: readonly GpSplitIslandSpec[],
): boolean {
  if (state.status !== "racing" || !state.heldItem || state.rouletteTimer > 0) return false;
  const item = state.heldItem;
  const len = loop.totalLength;

  if (item === "triple-nitro") {
    const remaining = state.tripleNitroCharges > 0 ? state.tripleNitroCharges - 1 : 2;
    state.boostTimer = Math.max(state.boostTimer, 1.25 * boostMult);
    state.boostPeakKph = Math.max(state.boostPeakKph, 134);
    state.speedKph = Math.max(state.speedKph, 122);
    state.inkTimer = 0;
    if (remaining > 0) {
      state.tripleNitroCharges = remaining;
      setBanner(state, `TRIPLE NITRO (${remaining} LEFT)`, 0.95);
      return true;
    }
    state.tripleNitroCharges = 0;
    state.heldItem = null;
    setBanner(state, "FINAL NITRO!", 1.0);
    promoteReserveSlot(state);
    return true;
  }

  state.heldItem = null;
  state.tripleNitroCharges = 0;

  if (item === "nitro") {
    state.boostTimer = Math.max(state.boostTimer, 1.55 * boostMult);
    state.boostPeakKph = Math.max(state.boostPeakKph, 134);
    state.speedKph = Math.max(state.speedKph, 120);
    state.inkTimer = 0;
    setBanner(state, "NITRO BOOST!", 1.15);
  } else if (item === "banana") {
    spawnKartBanana(state.bananas, "player", state.x, state.z, state.yaw);
    setBanner(state, "BANANA DROPPED!", 0.95);
  } else if (item === "oil-bomb") {
    spawnKartOilBomb(state.oilBombs, "player", state.x, state.z, state.yaw);
    setBanner(state, "OIL BOMB DROPPED!", 1.0);
  } else if (item === "spring-trap") {
    spawnKartSpringTrap(state.springTraps, "player", state.x, state.z, state.yaw);
    setBanner(state, "SPRING TRAP SET!", 1.0);
  } else if (item === "fake-box") {
    spawnKartFakeBox(state.fakeBoxes, "player", state.x, state.z, state.yaw);
    setBanner(state, "FAKE BOX DROPPED!", 1.0);
  } else if (item === "firework") {
    spawnKartFirework(state.fireworks, "player", state.x, state.z, state.yaw);
    setBanner(state, "FIREWORK LAUNCHED!", 1.0);
  } else if (item === "shell") {
    spawnKartShell(state.shells, "player", state.arcDist, state.lateral, state.x, state.z, state.yaw);
    setBanner(state, "SHELL FIRED!", 0.95);
  } else if (item === "blue-shell") {
    const targetId = state.rivals.length > 0 ? findRaceLeaderId(state.rivals, len) : "player";
    spawnKartBlueShell(state.blueShell, "player", targetId, state.arcDist, state.lateral, state.x, state.z, state.yaw, state.elevationY);
    state.globalChaosCooldown = 18;
    setBanner(state, "SPINY SHELL LAUNCHED!", 1.25);
  } else if (item === "shield") {
    state.shieldTimer = Math.max(state.shieldTimer, 6.0);
    setBanner(state, "PLASMA SHIELD!", 1.15);
  } else if (item === "star") {
    state.starTimer = Math.max(state.starTimer, 5.5 * boostMult);
    state.boostTimer = Math.max(state.boostTimer, 5.5 * boostMult);
    state.boostPeakKph = Math.max(state.boostPeakKph, 134);
    state.speedKph = Math.max(state.speedKph, 124);
    state.inkTimer = 0; state.freezeTimer = 0;
    setBanner(state, "SUPER STAR OVERDRIVE!", 1.35);
  } else if (item === "hyper-jet") {
    state.hyperJetTimer = Math.max(state.hyperJetTimer, 4.2);
    state.starTimer = Math.max(state.starTimer, 4.4);
    state.boostTimer = Math.max(state.boostTimer, 4.4);
    state.boostPeakKph = 160;
    state.speedKph = 156;
    state.inkTimer = 0; state.freezeTimer = 0;
    state.globalChaosCooldown = 18;
    setBanner(state, "HYPER JET AUTOPILOT!", 1.45);
  } else if (item === "warp-portal") {
    applySafeForwardWarp(state, loop, 28, splitIslands);
    state.boostTimer = Math.max(state.boostTimer, 1.1);
    state.boostPeakKph = Math.max(state.boostPeakKph, 132);
    state.speedKph = Math.max(state.speedKph, 118);
    state.invulnTimer = Math.max(state.invulnTimer ?? 0, 1.2);
    state.vfxEventSeq = (state.vfxEventSeq ?? 0) + 1;
    state.vfxEventKind = "warp";
    setBanner(state, "WARP PORTAL +28M!", 1.15);
  } else if (item === "ice-freeze") {
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rv = state.rivals[i]!;
      if (rv.starTimer > 0) continue;
      if ((rv.x - state.x) ** 2 + (rv.z - state.z) ** 2 <= 28 * 28) {
        rv.freezeTimer = 3.6;
        rv.speedKph *= 0.62;
      }
    }
    state.vfxEventSeq = (state.vfxEventSeq ?? 0) + 1;
    state.vfxEventKind = "frost";
    setBanner(state, "ICE FREEZE BLAST!", 1.15);
  } else if (item === "ink-splat") {
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rv = state.rivals[i]!;
      if (rv.starTimer <= 0 && rv.shieldTimer <= 0) {
        rv.inkedTimer = Math.max(rv.inkedTimer ?? 0, 3.2);
        rv.speedKph *= 0.84;
      }
    }
    setBanner(state, "BLOOPER INK SPLAT!", 1.15);
  } else if (item === "magnet") {
    state.magnetTimer = Math.max(state.magnetTimer, 7.0);
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rv = state.rivals[i]!;
      if ((rv.x - state.x) ** 2 + (rv.z - state.z) ** 2 <= 18 * 18) {
        state.coins = Math.min(MAX_KART_COINS, state.coins + 2);
        state.coinSeq += 1;
        break;
      }
    }
    setBanner(state, "COIN MAGNET!", 1.15);
  } else if (item === "shockwave") {
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rv = state.rivals[i]!;
      if ((rv.x - state.x) ** 2 + (rv.z - state.z) ** 2 > 16 * 16) continue;
      if (rv.shieldTimer > 0) rv.shieldTimer = 0;
      else if (rv.starTimer <= 0) { triggerRivalSpinOut(rv, 0.95, 2.0, i % 2 === 0 ? 1 : -1); rv.speedKph *= 0.55; }
    }
    for (let i = 0; i < state.shells.length; i += 1) {
      const sh = state.shells[i]!;
      if (sh.active && sh.ownerId !== "player" && (sh.x - state.x) ** 2 + (sh.z - state.z) ** 2 <= 22 * 22) sh.active = false;
    }
    for (let i = 0; i < state.fireworks.length; i += 1) {
      const fw = state.fireworks[i]!;
      if (fw.active && fw.ownerId !== "player" && (fw.x - state.x) ** 2 + (fw.z - state.z) ** 2 <= 24 * 24) fw.active = false;
    }
    if (state.blueShell.active && state.blueShell.targetId === "player" && (state.blueShell.x - state.x) ** 2 + (state.blueShell.z - state.z) ** 2 <= 26 * 26) state.blueShell.active = false;
    state.shieldTimer = Math.max(state.shieldTimer, 1.5);
    state.vfxEventSeq = (state.vfxEventSeq ?? 0) + 1;
    state.vfxEventKind = "shockwave";
    setBanner(state, "EMP SHOCKWAVE!", 1.2);
  } else if (item === "turbo-barrage") {
    for (const off of [-2.6, 0, 2.6] as const) spawnKartShell(state.shells, "player", state.arcDist, state.lateral + off, state.x, state.z, state.yaw);
    setBanner(state, "TRIPLE SHELL BARRAGE!", 1.15);
  } else if (item === "coin-jackpot") {
    state.coins = Math.min(MAX_KART_COINS, state.coins + 4); state.coinSeq += 1;
    state.boostTimer = Math.max(state.boostTimer, 1.25 * boostMult); state.boostPeakKph = Math.max(state.boostPeakKph, 128); state.speedKph = Math.max(state.speedKph, 118);
    setBanner(state, "GOLD JACKPOT! +4 COINS", 1.2);
  } else if (item === "phantom-cloak") {
    state.shieldTimer = Math.max(state.shieldTimer, 4.5); state.invulnTimer = Math.max(state.invulnTimer ?? 0, 4.5);
    state.cloakTimer = Math.max(state.cloakTimer ?? 0, 4.5);
    state.boostTimer = Math.max(state.boostTimer, 4.5 * boostMult); state.boostPeakKph = Math.max(state.boostPeakKph, 126);
    state.inkTimer = 0; state.freezeTimer = 0;
    setBanner(state, "PHANTOM CLOAK!", 1.25);
  } else if (item === "mega-mushroom") {
    state.starTimer = Math.max(state.starTimer, 5.0 * boostMult); state.shieldTimer = Math.max(state.shieldTimer, 5.0);
    state.megaTimer = Math.max(state.megaTimer ?? 0, 5.0 * boostMult);
    state.boostTimer = Math.max(state.boostTimer, 5.0 * boostMult); state.boostPeakKph = Math.max(state.boostPeakKph, 132);
    state.speedKph = Math.max(state.speedKph, 122); state.inkTimer = 0; state.freezeTimer = 0;
    setBanner(state, "MEGA GROW JUGGERNAUT!", 1.3);
  } else if (item === "boomerang") {
    const fx = Math.sin(state.yaw); const fz = Math.cos(state.yaw);
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rv = state.rivals[i]!;
      const rx = rv.x - state.x; const rz = rv.z - state.z;
      const fwd = rx * fx + rz * fz; const side = Math.abs(rx * fz - rz * fx);
      if (fwd > 0 && fwd <= 34 && side <= 6.2 && rv.starTimer <= 0) {
        if (rv.shieldTimer > 0) rv.shieldTimer = 0;
        else { triggerRivalSpinOut(rv, 0.9, 1.9, i % 2 === 0 ? 1 : -1); rv.speedKph *= 0.56; }
      }
    }
    state.vfxEventSeq = (state.vfxEventSeq ?? 0) + 1;
    state.vfxEventKind = "boomerang";
    setBanner(state, "TURBO BOOMERANG!", 1.15);
  } else if (item === "frost-nova") {
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rv = state.rivals[i]!;
      if (rv.starTimer <= 0 && (rv.x - state.x) ** 2 + (rv.z - state.z) ** 2 <= 22 * 22) {
        rv.freezeTimer = Math.max(rv.freezeTimer, 4.0); rv.speedKph *= 0.6;
      }
    }
    state.boostTimer = Math.max(state.boostTimer, 1.15 * boostMult); state.boostPeakKph = Math.max(state.boostPeakKph, 126);
    state.vfxEventSeq = (state.vfxEventSeq ?? 0) + 1;
    state.vfxEventKind = "frost";
    setBanner(state, "FROST NOVA!", 1.2);
  } else if (item === "nitro-vortex") {
    state.magnetTimer = Math.max(state.magnetTimer, 4.0);
    state.boostTimer = Math.max(state.boostTimer, 2.4 * boostMult); state.boostPeakKph = Math.max(state.boostPeakKph, 138);
    state.speedKph = Math.max(state.speedKph, 128); state.inkTimer = 0;
    setBanner(state, "SLIPSTREAM VORTEX!", 1.25);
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
    state.globalChaosCooldown = 18;
    state.vfxEventSeq = (state.vfxEventSeq ?? 0) + 1;
    state.vfxEventKind = "zap";
    setBanner(state, "STORM ZAP!", 1.25);
  }

  promoteReserveSlot(state);
  return true;
}

export function stepKartCoins(state: KartPowerupActorState, dt: number): void {
  const pickupRad = state.magnetTimer > 0 ? 11.0 : 2.15;
  const pickupSq = pickupRad * pickupRad;
  for (let i = 0; i < state.coinStates.length; i += 1) {
    const c = state.coinStates[i]!;
    if (c.respawnTimer > 0) { c.respawnTimer = Math.max(0, c.respawnTimer - dt); continue; }
    if (state.status !== "racing") continue;
    const dx = state.x - c.x; const dz = state.z - c.z;
    if (dx * dx + dz * dz <= pickupSq) {
      c.respawnTimer = 8.0;
      state.abilityCharge = Math.min(1, state.abilityCharge + 0.08);
      if (state.coins < MAX_KART_COINS) {
        state.coins += 1;
      } else {
        state.boostTimer = Math.max(state.boostTimer, 0.32);
        state.boostPeakKph = Math.max(state.boostPeakKph, 114);
      }
      state.coinSeq += 1;
    }
  }
}

interface ScratchHazardTarget extends KartHazardStepRacer {
  state: KartPowerupActorState | null;
  rival: AiRivalInternal | null;
  rivalIdx: number;
}

function makeScratchHazardTarget(): ScratchHazardTarget {
  const slot: ScratchHazardTarget = {
    id: "", x: 0, z: 0, airY: 0, laneOffset: 0, arcDist: 0,
    shielded: false, starActive: false, state: null, rival: null, rivalIdx: -1,
    onHit() {
      const st = slot.state;
      if (!st) return;
      const rv = slot.rival;
      if (rv) {
        rv.speedKph *= 0.5;
        triggerRivalSpinOut(rv, 1.0, 2.15, slot.rivalIdx % 2 === 0 ? 1 : -1);
        st.eventBanner = "DIRECT HIT!"; st.eventBannerTimer = 0.95;
      } else if ((st.invulnTimer ?? 0) <= 0) {
        st.speedKph *= 0.45;
        triggerPlayerSpinOut(st, 0.85, 1.95, st.spinOutDir === 1 ? -1 : 1, "hazard", "HIT!");
      }
    },
    onSpringBounce() {
      const st = slot.state;
      if (!st) return;
      const rv = slot.rival;
      if (rv) {
        rv.airVy = 7.4; rv.speedKph *= 0.65;
        triggerRivalSpinOut(rv, 0.75, 1.6, slot.rivalIdx % 2 === 0 ? 1 : -1);
      } else if ((st.invulnTimer ?? 0) <= 0) {
        st.airVy = 7.8; st.speedKph *= 0.62;
        triggerPlayerSpinOut(st, 0.65, 1.5, st.spinOutDir === 1 ? -1 : 1, "hazard", "SPRING BOUNCE!");
      }
    },
    onBlocked() {
      const st = slot.state;
      if (!st) return;
      if (slot.starActive) {
        if (!slot.rival) { st.eventBanner = "STAR INVINCIBLE!"; st.eventBannerTimer = 0.85; }
        return;
      }
      slot.shielded = false;
      if (slot.rival) slot.rival.shieldTimer = 0;
      else { st.shieldTimer = 0; st.eventBanner = "SHIELD BLOCK!"; st.eventBannerTimer = 0.95; }
    },
  };
  return slot;
}

export interface KartHazardTargetBuffer {
  readonly targets: readonly KartHazardStepRacer[];
  populate(state: KartPowerupActorState, playerLateral: number, playerArcDist: number, rivals: readonly AiRivalInternal[]): readonly KartHazardStepRacer[];
  clearRefs(): void;
}

export function createKartHazardTargetBuffer(initialSlots = 6): KartHazardTargetBuffer {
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
      p.id = "player"; p.x = state.x; p.z = state.z; p.airY = state.airY; p.elevationY = state.elevationY;
      p.laneOffset = playerLateral; p.arcDist = playerArcDist;
      p.shielded = state.shieldTimer > 0; p.starActive = (state.starTimer ?? 0) > 0;
      p.state = state; p.rival = null; p.rivalIdx = -1;
      targets[0] = p;
      for (let i = 0; i < rivals.length; i += 1) {
        const rv = rivals[i]!; const t = pool[i + 1]!;
        t.id = rv.id; t.x = rv.x; t.z = rv.z; t.airY = rv.airY; t.elevationY = rv.y;
        t.laneOffset = rv.laneOffset; t.arcDist = rv.arcDist;
        t.shielded = rv.shieldTimer > 0; t.starActive = rv.starTimer > 0;
        t.state = state; t.rival = rv; t.rivalIdx = i;
        targets[i + 1] = t;
      }
      for (let i = count; i < pool.length; i += 1) { pool[i]!.state = null; pool[i]!.rival = null; }
      return targets;
    },
    clearRefs() {
      for (let i = 0; i < pool.length; i += 1) { pool[i]!.state = null; pool[i]!.rival = null; }
    },
  };
}
