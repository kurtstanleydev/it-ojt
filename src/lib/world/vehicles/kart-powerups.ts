/**
 * Zero-GC Karting GP power-up activation (all 17 items), 6 Chassis Signature Superpowers,
 * Track Coin & Magnet pickup, and pre-allocated hazard target pool.
 */
import {
  triggerPlayerSpinOut,
  triggerRivalSpinOut,
  type KartCollisionActorState,
} from "@/lib/world/vehicles/kart-collisions";
import {
  sampleGpLoop,
  type GpLoopSample,
  type PrecomputedGpLoop,
} from "@/lib/world/vehicles/kart-gp-layout";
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
} from "@/lib/world/vehicles/kart-items";
import type { AiRivalInternal } from "@/lib/world/vehicles/kart-rivals-hazards";
import type { KartChassisSpec } from "@/lib/world/vehicles/kart-roster";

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
  magnetTimer: number;
  hyperJetTimer: number;
  inkTimer: number;
  freezeTimer: number;
  abilityCharge: number;
  abilityActiveTimer: number;
  abilitySeq: number;
  globalChaosCooldown: number;
  airVy: number;
  elevationY: number;
  slope: number;
  lastSegIdx: number;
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

const _warpSample: GpLoopSample = { x: 0, z: 0, yaw: 0, turnRate: 0, segmentIndex: 0 };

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

/** Activates any of the 17 held Power Items (with Triple Nitro multi-charge & global chaos cooldown). */
export function activateKartPowerItem(
  state: KartPowerupActorState,
  boostMult: number,
  loop: PrecomputedGpLoop,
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
    spawnKartBlueShell(state.blueShell, "player", targetId, state.arcDist, state.lateral, state.x, state.z, state.yaw);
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
    const nextArc = (state.arcDist + 28) % len;
    sampleGpLoop(loop, nextArc, _warpSample);
    state.arcDist = nextArc;
    state.x = _warpSample.x; state.z = _warpSample.z; state.yaw = _warpSample.yaw;
    state.elevationY = _warpSample.y ?? 0; state.slope = _warpSample.slope ?? 0;
    state.lastSegIdx = _warpSample.segmentIndex;
    state.boostTimer = Math.max(state.boostTimer, 1.1);
    state.boostPeakKph = Math.max(state.boostPeakKph, 132);
    state.speedKph = Math.max(state.speedKph, 118);
    state.invulnTimer = Math.max(state.invulnTimer ?? 0, 1.2);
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
    setBanner(state, "ICE FREEZE BLAST!", 1.15);
  } else if (item === "ink-splat") {
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rv = state.rivals[i]!;
      if (rv.starTimer <= 0 && rv.shieldTimer <= 0) rv.speedKph *= 0.82;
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
    state.boostTimer = Math.max(state.boostTimer, 4.5 * boostMult); state.boostPeakKph = Math.max(state.boostPeakKph, 126);
    state.inkTimer = 0; state.freezeTimer = 0;
    setBanner(state, "PHANTOM CLOAK!", 1.25);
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
    setBanner(state, "STORM ZAP!", 1.25);
  }

  promoteReserveSlot(state);
  return true;
}

/** Triggers the active chassis's Beach Buggy-style Signature Superpower when `abilityCharge >= 1`. */
export function activateKartSignatureAbility(
  state: KartPowerupActorState,
  chassis: KartChassisSpec,
  loop: PrecomputedGpLoop,
): boolean {
  if (state.status !== "racing" || state.abilityCharge < 0.999) return false;
  state.abilityCharge = 0;
  state.abilitySeq += 1;
  state.inkTimer = 0;

  if (chassis.id === "apex-f1") {
    state.abilityActiveTimer = 2.6;
    state.boostTimer = Math.max(state.boostTimer, 2.6);
    state.boostPeakKph = Math.max(state.boostPeakKph, 136);
    state.speedKph = Math.max(state.speedKph, 126);
    setBanner(state, "DRS OVERBOOST!", 1.25);
  } else if (chassis.id === "drift-gt") {
    state.abilityActiveTimer = 2.2;
    state.driftCharge = 1;
    state.turboStage = 3;
    state.boostTimer = Math.max(state.boostTimer, 2.2);
    state.boostPeakKph = Math.max(state.boostPeakKph, 134);
    state.speedKph = Math.max(state.speedKph, 126);
    setBanner(state, "INSTANT ULTRA-DRIFT!", 1.25);
  } else if (chassis.id === "jeepney-turbo") {
    state.abilityActiveTimer = 3.2;
    state.shieldTimer = Math.max(state.shieldTimer, 3.2);
    state.boostTimer = Math.max(state.boostTimer, 1.4);
    state.boostPeakKph = Math.max(state.boostPeakKph, 128);
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rv = state.rivals[i]!;
      if ((rv.x - state.x) ** 2 + (rv.z - state.z) ** 2 <= 12 * 12) {
        triggerRivalSpinOut(rv, 0.95, 2.0, i % 2 === 0 ? 1 : -1);
        rv.speedKph *= 0.55;
      }
    }
    setBanner(state, "CHROME RAM WAVE!", 1.25);
  } else if (chassis.id === "cyber-blade") {
    state.abilityActiveTimer = 1.6;
    const nextArc = (state.arcDist + 24) % loop.totalLength;
    sampleGpLoop(loop, nextArc, _warpSample);
    state.arcDist = nextArc;
    state.x = _warpSample.x; state.z = _warpSample.z; state.yaw = _warpSample.yaw;
    state.elevationY = _warpSample.y ?? 0; state.slope = _warpSample.slope ?? 0;
    state.lastSegIdx = _warpSample.segmentIndex;
    state.boostTimer = Math.max(state.boostTimer, 1.35);
    state.boostPeakKph = Math.max(state.boostPeakKph, 134);
    state.invulnTimer = Math.max(state.invulnTimer ?? 0, 1.2);
    setBanner(state, "PHASE BLINK +24M!", 1.25);
  } else if (chassis.id === "baja-buggy") {
    state.abilityActiveTimer = 4.0;
    state.airVy = Math.max(state.airVy, 7.6);
    state.boostTimer = Math.max(state.boostTimer, 2.0);
    state.boostPeakKph = Math.max(state.boostPeakKph, 130);
    setBanner(state, "DUNE HOPPER!", 1.25);
  } else if (chassis.id === "rally-evo") {
    state.abilityActiveTimer = 3.2; state.boostTimer = Math.max(state.boostTimer, 2.2);
    state.boostPeakKph = Math.max(state.boostPeakKph, 132); state.speedKph = Math.max(state.speedKph, 126); state.freezeTimer = 0;
    setBanner(state, "ANTI-LAG BURST!", 1.25);
  } else if (chassis.id === "toda-trike") {
    state.abilityActiveTimer = 2.8; state.shieldTimer = Math.max(state.shieldTimer, 2.8);
    state.boostTimer = Math.max(state.boostTimer, 2.0); state.boostPeakKph = Math.max(state.boostPeakKph, 130); state.speedKph = Math.max(state.speedKph, 122);
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rv = state.rivals[i]!;
      if ((rv.x - state.x) ** 2 + (rv.z - state.z) ** 2 <= 16 * 16) { state.coins = Math.min(MAX_KART_COINS, state.coins + 2); state.coinSeq += 1; break; }
    }
    setBanner(state, "PASADA NITRO!", 1.25);
  } else if (chassis.id === "muscle-v8") {
    state.abilityActiveTimer = 2.6; state.boostTimer = Math.max(state.boostTimer, 2.6);
    state.boostPeakKph = Math.max(state.boostPeakKph, 138); state.speedKph = Math.max(state.speedKph, 130);
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rv = state.rivals[i]!;
      if ((rv.x - state.x) ** 2 + (rv.z - state.z) ** 2 <= 10 * 10) { triggerRivalSpinOut(rv, 0.85, 1.8, i % 2 === 0 ? 1 : -1); rv.speedKph *= 0.62; }
    }
    setBanner(state, "SUPERCHARGER ROAR!", 1.25);
  } else if (chassis.id === "hover-glider") {
    state.abilityActiveTimer = 3.0; state.airVy = Math.max(state.airVy, 9.2);
    state.boostTimer = Math.max(state.boostTimer, 2.4); state.boostPeakKph = Math.max(state.boostPeakKph, 136); state.speedKph = Math.max(state.speedKph, 128);
    setBanner(state, "AERO GLIDE!", 1.25);
  } else {
    state.abilityActiveTimer = 3.2;
    state.boostTimer = Math.max(state.boostTimer, 3.2);
    state.boostPeakKph = Math.max(state.boostPeakKph, 140);
    state.speedKph = Math.max(state.speedKph, 130);
    state.coins = Math.min(MAX_KART_COINS, state.coins + 3);
    state.coinSeq += 1;
    setBanner(state, "OVERCLOCK SURGE!", 1.25);
  }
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
