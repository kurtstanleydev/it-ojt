/**
 * Zero-GC Signature Superpower (`Q`) activation for all 14 playable Karting GP vehicles.
 * Every chassis has a mechanically unique superpower — distinct projectiles, hazards,
 * transformations, physics states, and 3D VFX rings rather than generic speed boosts.
 */
import { triggerRivalSpinOut } from "@/lib/world/vehicles/kart-collisions";
import { applySafeForwardWarp } from "@/lib/world/vehicles/kart-gameplay-craft";
import type { PrecomputedGpLoop } from "@/lib/world/vehicles/kart-gp-layout";
import type { GpSplitIslandSpec } from "@/lib/world/vehicles/kart-gp-nonlinear";
import {
  MAX_KART_COINS,
  spawnKartBanana,
  spawnKartFakeBox,
  spawnKartFirework,
  spawnKartOilBomb,
  spawnKartShell,
  spawnKartSpringTrap,
  type KartVfxEventKind,
} from "@/lib/world/vehicles/kart-items";
import type { KartPowerupActorState } from "@/lib/world/vehicles/kart-powerups";
import type { KartChassisSpec } from "@/lib/world/vehicles/kart-roster";

function setBanner(state: KartPowerupActorState, text: string, dur = 1.25): void {
  state.eventBanner = text;
  state.eventBannerTimer = dur;
}

function triggerVfx(state: KartPowerupActorState, kind: Exclude<KartVfxEventKind, null>): void {
  state.vfxEventSeq = (state.vfxEventSeq ?? 0) + 1;
  state.vfxEventKind = kind;
}

function clearEnemyProjectilesInRadius(state: KartPowerupActorState, radius: number): void {
  const rSq = radius * radius;
  for (let i = 0; i < state.shells.length; i += 1) {
    const sh = state.shells[i]!;
    if (sh.active && sh.ownerId !== "player" && (sh.x - state.x) ** 2 + (sh.z - state.z) ** 2 <= rSq) {
      sh.active = false;
    }
  }
  for (let i = 0; i < state.fireworks.length; i += 1) {
    const fw = state.fireworks[i]!;
    if (fw.active && fw.ownerId !== "player" && (fw.x - state.x) ** 2 + (fw.z - state.z) ** 2 <= rSq) {
      fw.active = false;
    }
  }
  if (
    state.blueShell.active &&
    state.blueShell.targetId === "player" &&
    (state.blueShell.x - state.x) ** 2 + (state.blueShell.z - state.z) ** 2 <= rSq
  ) {
    state.blueShell.active = false;
  }
}

/** Triggers the active chassis's unique Signature Superpower when `abilityCharge >= 1`. */
export function activateKartSignatureAbility(
  state: KartPowerupActorState,
  chassis: KartChassisSpec,
  loop: PrecomputedGpLoop,
  splitIslands?: readonly GpSplitIslandSpec[],
): boolean {
  if (state.status !== "racing" || state.abilityCharge < 0.999) return false;
  state.abilityCharge = 0;
  state.abilitySeq += 1;
  state.inkTimer = 0;

  if (chassis.id === "apex-f1") {
    // DRS Downforce Lock (zero high-speed understeer + extra corner bite in kart-physics.ts) + Line-Clear Homing Shell
    state.abilityActiveTimer = 3.2;
    state.boostTimer = Math.max(state.boostTimer, 2.2);
    state.boostPeakKph = Math.max(state.boostPeakKph, 136);
    state.speedKph = Math.max(state.speedKph, 124);
    spawnKartShell(state.shells, "player", state.arcDist, state.lateral, state.x, state.z, state.yaw);
    triggerVfx(state, "parry");
    setBanner(state, "DRS LOCK + LINE-CLEAR SHELL!");
  } else if (chassis.id === "drift-gt") {
    // Touge Smoke & Drift Overdrive: drops Oil Slick behind, locks Stage 3 Ultra-Drift & 2x drift charge for 3.2s
    state.abilityActiveTimer = 3.2;
    state.driftCharge = 1;
    state.turboStage = 3;
    state.boostTimer = Math.max(state.boostTimer, 1.8);
    state.boostPeakKph = Math.max(state.boostPeakKph, 132);
    state.speedKph = Math.max(state.speedKph, 120);
    spawnKartOilBomb(state.oilBombs, "player", state.x, state.z, state.yaw);
    triggerVfx(state, "parry");
    setBanner(state, "TOUGE OIL & DRIFT OVERDRIVE!");
  } else if (chassis.id === "jeepney-turbo") {
    // Patok Juggernaut Ram: Mega Grow + Shield + 14m Chrome Horn Shockwave that knocks rivals & clears projectiles
    state.abilityActiveTimer = 3.6;
    state.megaTimer = Math.max(state.megaTimer ?? 0, 3.6);
    state.shieldTimer = Math.max(state.shieldTimer, 3.6);
    state.boostTimer = Math.max(state.boostTimer, 1.8);
    state.boostPeakKph = Math.max(state.boostPeakKph, 130);
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rv = state.rivals[i]!;
      if ((rv.x - state.x) ** 2 + (rv.z - state.z) ** 2 <= 14 * 14) {
        triggerRivalSpinOut(rv, 0.95, 2.0, i % 2 === 0 ? 1 : -1);
        rv.speedKph *= 0.55;
      }
    }
    clearEnemyProjectilesInRadius(state, 18);
    triggerVfx(state, "shockwave");
    setBanner(state, "PATOK JUGGERNAUT RAM!");
  } else if (chassis.id === "cyber-blade") {
    // Phase Blink & Decoy: leaves Fake Item Box decoy at origin, warps +26m forward, and turns Phantom Cloaked
    const oldX = state.x;
    const oldZ = state.z;
    const oldYaw = state.yaw;
    state.abilityActiveTimer = 2.4;
    spawnKartFakeBox(state.fakeBoxes, "player", oldX, oldZ, oldYaw);
    applySafeForwardWarp(state, loop, 26, splitIslands);
    state.cloakTimer = Math.max(state.cloakTimer ?? 0, 2.4);
    state.invulnTimer = Math.max(state.invulnTimer ?? 0, 2.4);
    state.boostTimer = Math.max(state.boostTimer, 1.25);
    state.boostPeakKph = Math.max(state.boostPeakKph, 134);
    triggerVfx(state, "warp");
    setBanner(state, "PHASE BLINK + DECOY!");
  } else if (chassis.id === "baja-buggy") {
    // Dune Hopper & Spring Ambush: big off-road jump, 4.2s shortcut/grass immunity & drops 2 Spring Traps behind
    state.abilityActiveTimer = 4.2;
    state.airVy = Math.max(state.airVy, 8.4);
    state.boostTimer = Math.max(state.boostTimer, 1.9);
    state.boostPeakKph = Math.max(state.boostPeakKph, 128);
    spawnKartSpringTrap(state.springTraps, "player", state.x, state.z, state.yaw - 0.14);
    spawnKartSpringTrap(state.springTraps, "player", state.x, state.z, state.yaw + 0.14);
    triggerVfx(state, "parry");
    setBanner(state, "DUNE HOPPER + SPRING AMBUSH!");
  } else if (chassis.id === "rally-evo") {
    // WRC Anti-Lag Gravel Barrage: sprays 3 Bananas behind, cleanses freeze, 3.6s all-terrain immunity +40% corner accel
    state.abilityActiveTimer = 3.6;
    state.freezeTimer = 0;
    state.boostTimer = Math.max(state.boostTimer, 2.0);
    state.boostPeakKph = Math.max(state.boostPeakKph, 132);
    state.speedKph = Math.max(state.speedKph, 122);
    spawnKartBanana(state.bananas, "player", state.x, state.z, state.yaw - 0.22);
    spawnKartBanana(state.bananas, "player", state.x, state.z, state.yaw);
    spawnKartBanana(state.bananas, "player", state.x, state.z, state.yaw + 0.22);
    triggerVfx(state, "shockwave");
    setBanner(state, "ANTI-LAG GRAVEL BARRAGE!");
  } else if (chassis.id === "toda-trike") {
    // Pasada Coin Siphon: 6s Coin Magnet, siphons +2 Coins & slows nearby rivals, drops sidecar Banana + shield
    state.abilityActiveTimer = 3.0;
    state.magnetTimer = Math.max(state.magnetTimer, 6.0);
    state.shieldTimer = Math.max(state.shieldTimer, 2.8);
    state.boostTimer = Math.max(state.boostTimer, 1.6);
    state.boostPeakKph = Math.max(state.boostPeakKph, 126);
    spawnKartBanana(state.bananas, "player", state.x, state.z, state.yaw);
    let siphoned = false;
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rv = state.rivals[i]!;
      if ((rv.x - state.x) ** 2 + (rv.z - state.z) ** 2 <= 18 * 18) {
        rv.speedKph *= 0.78;
        if (!siphoned) {
          state.coins = Math.min(MAX_KART_COINS, state.coins + 2);
          state.coinSeq += 1;
          siphoned = true;
        }
      }
    }
    triggerVfx(state, "parry");
    setBanner(state, "PASADA COIN SIPHON!");
  } else if (chassis.id === "muscle-v8") {
    // Supercharger Sonic Sweep: 32m forward boomerang exhaust wave that spins rivals ahead + 142 kph drag blast
    state.abilityActiveTimer = 2.4;
    state.boostTimer = Math.max(state.boostTimer, 2.4);
    state.boostPeakKph = Math.max(state.boostPeakKph, 142);
    state.speedKph = Math.max(state.speedKph, 132);
    const fx = Math.sin(state.yaw);
    const fz = Math.cos(state.yaw);
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rv = state.rivals[i]!;
      const rx = rv.x - state.x;
      const rz = rv.z - state.z;
      const fwd = rx * fx + rz * fz;
      const side = Math.abs(rx * fz - rz * fx);
      if (fwd > 0 && fwd <= 32 && side <= 6.2 && rv.starTimer <= 0) {
        if (rv.shieldTimer > 0) rv.shieldTimer = 0;
        else {
          triggerRivalSpinOut(rv, 0.9, 1.9, i % 2 === 0 ? 1 : -1);
          rv.speedKph *= 0.58;
        }
      }
    }
    triggerVfx(state, "boomerang");
    setBanner(state, "SUPERCHARGER SONIC SWEEP!");
  } else if (chassis.id === "hover-glider") {
    // Aero Thermal Glide: high launch + true low-gravity wing glide (in kart-physics.ts) to fly over hazards
    state.abilityActiveTimer = 3.0;
    state.airVy = Math.max(state.airVy, 9.6);
    state.boostTimer = Math.max(state.boostTimer, 2.4);
    state.boostPeakKph = Math.max(state.boostPeakKph, 134);
    state.speedKph = Math.max(state.speedKph, 124);
    triggerVfx(state, "warp");
    setBanner(state, "AERO THERMAL GLIDE!");
  } else if (chassis.id === "formula-e") {
    // EMP Volt Freeze: 24m electric cryo-pulse freezes rivals, strips shields, clears projectiles + 3s Plasma Shield
    state.abilityActiveTimer = 3.0;
    state.shieldTimer = Math.max(state.shieldTimer, 3.0);
    state.boostTimer = Math.max(state.boostTimer, 1.6);
    state.boostPeakKph = Math.max(state.boostPeakKph, 130);
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rv = state.rivals[i]!;
      if (rv.starTimer > 0) continue;
      if ((rv.x - state.x) ** 2 + (rv.z - state.z) ** 2 <= 24 * 24) {
        if (rv.shieldTimer > 0) rv.shieldTimer = 0;
        rv.freezeTimer = Math.max(rv.freezeTimer, 3.2);
        rv.speedKph *= 0.65;
      }
    }
    clearEnemyProjectilesInRadius(state, 24);
    triggerVfx(state, "zap");
    setBanner(state, "EMP VOLT FREEZE!");
  } else if (chassis.id === "monster-rig") {
    // Earthquake Stomp & Crush: Mega Grow + heavy stomp hop that launches rivals within 18m sky-high
    state.abilityActiveTimer = 3.4;
    state.megaTimer = Math.max(state.megaTimer ?? 0, 3.4);
    state.airVy = Math.max(state.airVy, 6.8);
    state.boostTimer = Math.max(state.boostTimer, 1.6);
    state.boostPeakKph = Math.max(state.boostPeakKph, 128);
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rv = state.rivals[i]!;
      if ((rv.x - state.x) ** 2 + (rv.z - state.z) ** 2 <= 18 * 18) {
        rv.airVy = 8.2;
        triggerRivalSpinOut(rv, 0.95, 2.0, i % 2 === 0 ? 1 : -1);
      }
    }
    triggerVfx(state, "shockwave");
    setBanner(state, "EARTHQUAKE STOMP & CRUSH!");
  } else if (chassis.id === "samurai-bike") {
    // Katana Shadow Interceptor: Phantom Cloak phase-through + Homing Turbo Shell slice + 144 kph cut + 2 Coins
    state.abilityActiveTimer = 2.8;
    state.cloakTimer = Math.max(state.cloakTimer ?? 0, 2.8);
    state.invulnTimer = Math.max(state.invulnTimer ?? 0, 2.8);
    state.boostTimer = Math.max(state.boostTimer, 2.2);
    state.boostPeakKph = Math.max(state.boostPeakKph, 144);
    state.speedKph = Math.max(state.speedKph, 132);
    state.coins = Math.min(MAX_KART_COINS, state.coins + 2);
    state.coinSeq += 1;
    spawnKartShell(state.shells, "player", state.arcDist, state.lateral, state.x, state.z, state.yaw);
    triggerVfx(state, "warp");
    setBanner(state, "KATANA SHADOW INTERCEPT!");
  } else if (chassis.id === "sari-cart") {
    // Fiesta Chaos Barrage: fires Twin Fireworks ahead, drops Fake Box behind & splatters Blooper Ink on rivals
    state.abilityActiveTimer = 2.6;
    state.boostTimer = Math.max(state.boostTimer, 1.8);
    state.boostPeakKph = Math.max(state.boostPeakKph, 128);
    spawnKartFirework(state.fireworks, "player", state.x, state.z, state.yaw - 0.08);
    spawnKartFirework(state.fireworks, "player", state.x, state.z, state.yaw + 0.08);
    spawnKartFakeBox(state.fakeBoxes, "player", state.x, state.z, state.yaw);
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rv = state.rivals[i]!;
      if (rv.starTimer <= 0 && rv.shieldTimer <= 0) {
        rv.inkedTimer = Math.max(rv.inkedTimer ?? 0, 3.0);
        rv.speedKph *= 0.86;
      }
    }
    triggerVfx(state, "frost");
    setBanner(state, "FIESTA CHAOS BARRAGE!");
  } else {
    // Neon Hypercar — Plasma Hyper-Jet Overclock: 2.2s 160 kph spline autopilot + 3 Gold Coins
    state.abilityActiveTimer = 2.2;
    state.hyperJetTimer = Math.max(state.hyperJetTimer, 2.2);
    state.starTimer = Math.max(state.starTimer, 2.2);
    state.boostTimer = Math.max(state.boostTimer, 2.2);
    state.boostPeakKph = 160;
    state.speedKph = Math.max(state.speedKph, 152);
    state.coins = Math.min(MAX_KART_COINS, state.coins + 3);
    state.coinSeq += 1;
    triggerVfx(state, "warp");
    setBanner(state, "PLASMA HYPER-JET OVERCLOCK!");
  }
  return true;
}
