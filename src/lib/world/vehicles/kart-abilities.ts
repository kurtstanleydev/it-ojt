/**
 * Zero-GC Signature Superpower (`Q`) activation for all 14 playable Karting GP vehicles.
 * Extracted from `kart-powerups.ts` so both modules stay strictly under the 500 LOC boundary.
 */
import { triggerRivalSpinOut } from "@/lib/world/vehicles/kart-collisions";
import {
  sampleGpLoop,
  type GpLoopSample,
  type PrecomputedGpLoop,
} from "@/lib/world/vehicles/kart-gp-layout";
import {
  MAX_KART_COINS,
  spawnKartFirework,
} from "@/lib/world/vehicles/kart-items";
import type { KartPowerupActorState } from "@/lib/world/vehicles/kart-powerups";
import type { KartChassisSpec } from "@/lib/world/vehicles/kart-roster";

const _abilityWarpSample: GpLoopSample = { x: 0, z: 0, yaw: 0, turnRate: 0, segmentIndex: 0 };

function setBanner(state: KartPowerupActorState, text: string, dur = 1.25): void {
  state.eventBanner = text;
  state.eventBannerTimer = dur;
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
    setBanner(state, "DRS OVERBOOST!");
  } else if (chassis.id === "drift-gt") {
    state.abilityActiveTimer = 2.2;
    state.driftCharge = 1;
    state.turboStage = 3;
    state.boostTimer = Math.max(state.boostTimer, 2.2);
    state.boostPeakKph = Math.max(state.boostPeakKph, 134);
    state.speedKph = Math.max(state.speedKph, 126);
    setBanner(state, "INSTANT ULTRA-DRIFT!");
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
    setBanner(state, "CHROME RAM WAVE!");
  } else if (chassis.id === "cyber-blade") {
    state.abilityActiveTimer = 1.6;
    const nextArc = (state.arcDist + 24) % loop.totalLength;
    sampleGpLoop(loop, nextArc, _abilityWarpSample);
    state.arcDist = nextArc;
    state.x = _abilityWarpSample.x; state.z = _abilityWarpSample.z; state.yaw = _abilityWarpSample.yaw;
    state.elevationY = _abilityWarpSample.y ?? 0; state.slope = _abilityWarpSample.slope ?? 0;
    state.lastSegIdx = _abilityWarpSample.segmentIndex;
    state.boostTimer = Math.max(state.boostTimer, 1.35);
    state.boostPeakKph = Math.max(state.boostPeakKph, 134);
    state.invulnTimer = Math.max(state.invulnTimer ?? 0, 1.2);
    setBanner(state, "PHASE BLINK +24M!");
  } else if (chassis.id === "baja-buggy") {
    state.abilityActiveTimer = 4.0;
    state.airVy = Math.max(state.airVy, 7.6);
    state.boostTimer = Math.max(state.boostTimer, 2.0);
    state.boostPeakKph = Math.max(state.boostPeakKph, 130);
    setBanner(state, "DUNE HOPPER!");
  } else if (chassis.id === "rally-evo") {
    state.abilityActiveTimer = 3.2; state.boostTimer = Math.max(state.boostTimer, 2.2);
    state.boostPeakKph = Math.max(state.boostPeakKph, 132); state.speedKph = Math.max(state.speedKph, 126); state.freezeTimer = 0;
    setBanner(state, "ANTI-LAG BURST!");
  } else if (chassis.id === "toda-trike") {
    state.abilityActiveTimer = 2.8; state.shieldTimer = Math.max(state.shieldTimer, 2.8);
    state.boostTimer = Math.max(state.boostTimer, 2.0); state.boostPeakKph = Math.max(state.boostPeakKph, 130); state.speedKph = Math.max(state.speedKph, 122);
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rv = state.rivals[i]!;
      if ((rv.x - state.x) ** 2 + (rv.z - state.z) ** 2 <= 16 * 16) {
        state.coins = Math.min(MAX_KART_COINS, state.coins + 2);
        state.coinSeq += 1;
        break;
      }
    }
    setBanner(state, "PASADA NITRO!");
  } else if (chassis.id === "muscle-v8") {
    state.abilityActiveTimer = 2.6; state.boostTimer = Math.max(state.boostTimer, 2.6);
    state.boostPeakKph = Math.max(state.boostPeakKph, 138); state.speedKph = Math.max(state.speedKph, 130);
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rv = state.rivals[i]!;
      if ((rv.x - state.x) ** 2 + (rv.z - state.z) ** 2 <= 10 * 10) {
        triggerRivalSpinOut(rv, 0.85, 1.8, i % 2 === 0 ? 1 : -1);
        rv.speedKph *= 0.62;
      }
    }
    setBanner(state, "SUPERCHARGER ROAR!");
  } else if (chassis.id === "hover-glider") {
    state.abilityActiveTimer = 3.0; state.airVy = Math.max(state.airVy, 9.2);
    state.boostTimer = Math.max(state.boostTimer, 2.4); state.boostPeakKph = Math.max(state.boostPeakKph, 136); state.speedKph = Math.max(state.speedKph, 128);
    setBanner(state, "AERO GLIDE!");
  } else if (chassis.id === "formula-e") {
    state.abilityActiveTimer = 2.5; state.shieldTimer = Math.max(state.shieldTimer, 2.5);
    state.boostTimer = Math.max(state.boostTimer, 2.5); state.boostPeakKph = Math.max(state.boostPeakKph, 136); state.speedKph = Math.max(state.speedKph, 128);
    setBanner(state, "VOLT OVERDRIVE!");
  } else if (chassis.id === "monster-rig") {
    state.abilityActiveTimer = 3.2; state.airVy = Math.max(state.airVy, 6.4);
    state.boostTimer = Math.max(state.boostTimer, 1.8); state.boostPeakKph = Math.max(state.boostPeakKph, 128);
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rv = state.rivals[i]!;
      if ((rv.x - state.x) ** 2 + (rv.z - state.z) ** 2 <= 14 * 14) {
        rv.airVy = 6.2;
        triggerRivalSpinOut(rv, 0.9, 1.9, i % 2 === 0 ? 1 : -1);
      }
    }
    setBanner(state, "EARTHQUAKE STOMP!");
  } else if (chassis.id === "samurai-bike") {
    state.abilityActiveTimer = 2.8; state.boostTimer = Math.max(state.boostTimer, 2.8);
    state.boostPeakKph = Math.max(state.boostPeakKph, 142); state.speedKph = Math.max(state.speedKph, 132);
    state.coins = Math.min(MAX_KART_COINS, state.coins + 2); state.coinSeq += 1;
    setBanner(state, "HYPER SLIPSTREAM!");
  } else if (chassis.id === "sari-cart") {
    state.abilityActiveTimer = 2.4; state.boostTimer = Math.max(state.boostTimer, 2.4);
    state.boostPeakKph = Math.max(state.boostPeakKph, 132); state.speedKph = Math.max(state.speedKph, 122);
    spawnKartFirework(state.fireworks, "player", state.x, state.z, state.yaw - 0.08);
    spawnKartFirework(state.fireworks, "player", state.x, state.z, state.yaw + 0.08);
    setBanner(state, "FIESTA FIREWORKS!");
  } else {
    state.abilityActiveTimer = 3.2;
    state.boostTimer = Math.max(state.boostTimer, 3.2);
    state.boostPeakKph = Math.max(state.boostPeakKph, 140);
    state.speedKph = Math.max(state.speedKph, 130);
    state.coins = Math.min(MAX_KART_COINS, state.coins + 3);
    state.coinSeq += 1;
    setBanner(state, "OVERCLOCK SURGE!");
  }
  return true;
}
