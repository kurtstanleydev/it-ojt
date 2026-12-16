/**
 * Pure zero-GC Power-Item, Item Box Roulette, Hazard (Banana), Homing Shell & Shield
 * primitives shared by kart-physics.ts, 3D GP Arena visuals, and WorldKartHud.
 */
import {
  GP_ITEM_BOX_SLOTS,
  sampleGpLoop,
  type GpItemBoxSlot,
  type GpLoopSample,
  type PrecomputedGpLoop,
} from "@/lib/world/vehicles/kart-gp-layout";

export type KartItemKind = "nitro" | "banana" | "shell" | "shield" | "zap";

export const KART_ITEM_LABELS: Record<KartItemKind, string> = {
  nitro: "Nitro Boost",
  banana: "Banana Peel",
  shell: "Turbo Shell",
  shield: "Plasma Shield",
  zap: "Storm Zap",
};

export interface KartItemBoxState {
  id: number;
  x: number;
  z: number;
  respawnTimer: number;
}

export interface KartBananaHazard {
  active: boolean;
  ownerId: string;
  x: number;
  z: number;
  armTimer: number;
  lifeTimer: number;
}

export interface KartShellProjectile {
  active: boolean;
  ownerId: string;
  x: number;
  z: number;
  yaw: number;
  arcDist: number;
  laneOffset: number;
  speedMps: number;
  lifeTimer: number;
}

export interface KartDynamicItemsSnapshot {
  heldItem: KartItemKind | null;
  rouletteTimer: number;
  roulettePreview: KartItemKind | null;
  shieldTimer: number;
  spinOutTimer: number;
  airY: number;
  itemBoxes: boolean[]; // active flags matching GP_ITEM_BOX_SLOTS indices
  bananas: Array<{ x: number; z: number }>;
  shells: Array<{ x: number; z: number; yaw: number }>;
}

export const MAX_KART_BANANAS = 6;
export const MAX_KART_SHELLS = 4;
const ROULETTE_CYCLE: readonly KartItemKind[] = ["nitro", "banana", "shell", "shield", "zap"];

export function createInitialItemBoxes(
  slots: readonly GpItemBoxSlot[] = GP_ITEM_BOX_SLOTS,
): KartItemBoxState[] {
  return slots.map((slot) => ({
    id: slot.id,
    x: slot.x,
    z: slot.z,
    respawnTimer: 0,
  }));
}

export function createBananaPool(): KartBananaHazard[] {
  return Array.from({ length: MAX_KART_BANANAS }, () => ({
    active: false,
    ownerId: "",
    x: 0,
    z: 0,
    armTimer: 0,
    lifeTimer: 0,
  }));
}

export function createShellPool(): KartShellProjectile[] {
  return Array.from({ length: MAX_KART_SHELLS }, () => ({
    active: false,
    ownerId: "",
    x: 0,
    z: 0,
    yaw: 0,
    arcDist: 0,
    laneOffset: 0,
    speedMps: 36,
    lifeTimer: 0,
  }));
}

/** Position-weighted item roll (1st gets defensive/tactical items; trailing racers get catch-up power). */
export function rollKartItemForPosition(position: 1 | 2 | 3 | 4, seed: number): KartItemKind {
  const r = Math.abs(Math.sin(seed * 12.9898 + position * 78.233) * 43758.5453) % 1;
  if (position === 1) {
    if (r < 0.42) return "banana";
    if (r < 0.78) return "shield";
    return "nitro";
  }
  if (position === 2) {
    if (r < 0.34) return "shell";
    if (r < 0.64) return "nitro";
    if (r < 0.84) return "shield";
    return "banana";
  }
  if (position === 3) {
    if (r < 0.36) return "nitro";
    if (r < 0.72) return "shell";
    if (r < 0.88) return "shield";
    return "zap";
  }
  // 4th place catch-up firepower
  if (r < 0.36) return "nitro";
  if (r < 0.66) return "shell";
  if (r < 0.92) return "zap";
  return "shield";
}

export function getRoulettePreviewItem(rouletteTimer: number): KartItemKind {
  const idx = Math.floor(Math.max(0, rouletteTimer) * 14) % ROULETTE_CYCLE.length;
  return ROULETTE_CYCLE[idx]!;
}

export function spawnKartBanana(
  pool: KartBananaHazard[],
  ownerId: string,
  kartX: number,
  kartZ: number,
  kartYaw: number,
): void {
  let slot = pool.find((b) => !b.active);
  if (!slot) {
    slot = pool.reduce((oldest, cur) => (cur.lifeTimer < oldest.lifeTimer ? cur : oldest), pool[0]!);
  }
  slot.active = true;
  slot.ownerId = ownerId;
  slot.x = kartX - Math.sin(kartYaw) * 2.0;
  slot.z = kartZ - Math.cos(kartYaw) * 2.0;
  slot.armTimer = 0.42;
  slot.lifeTimer = 28;
}

export function spawnKartShell(
  pool: KartShellProjectile[],
  ownerId: string,
  arcDist: number,
  laneOffset: number,
  kartX: number,
  kartZ: number,
  kartYaw: number,
): void {
  let slot = pool.find((s) => !s.active);
  if (!slot) {
    slot = pool.reduce((oldest, cur) => (cur.lifeTimer < oldest.lifeTimer ? cur : oldest), pool[0]!);
  }
  slot.active = true;
  slot.ownerId = ownerId;
  slot.arcDist = arcDist + 2.6;
  slot.laneOffset = Math.max(-3.6, Math.min(3.6, laneOffset));
  slot.x = kartX + Math.sin(kartYaw) * 2.4;
  slot.z = kartZ + Math.cos(kartYaw) * 2.4;
  slot.yaw = kartYaw;
  slot.speedMps = 40;
  slot.lifeTimer = 6.5;
}

const _shellSample: GpLoopSample = { x: 0, z: 0, yaw: 0, turnRate: 0, segmentIndex: 0 };

/** Advances active shells along the track spline with gentle homing toward the nearest racer ahead. */
export function stepKartShellProjectiles(
  pool: KartShellProjectile[],
  loop: PrecomputedGpLoop,
  racers: ReadonlyArray<{
    id: string;
    x: number;
    z: number;
    laneOffset: number;
    arcDist: number;
    shielded: boolean;
    onHit: () => void;
    onBlocked: () => void;
  }>,
  dt: number,
): void {
  const len = loop.totalLength;
  for (let i = 0; i < pool.length; i += 1) {
    const sh = pool[i]!;
    if (!sh.active) continue;
    sh.lifeTimer -= dt;
    if (sh.lifeTimer <= 0) {
      sh.active = false;
      continue;
    }
    sh.arcDist = (sh.arcDist + sh.speedMps * dt) % len;
    // Gentle homing pull toward closest valid racer within 40m ahead
    let bestAhead = 42;
    let targetLane = sh.laneOffset;
    for (let r = 0; r < racers.length; r += 1) {
      const target = racers[r]!;
      if (target.id === sh.ownerId) continue;
      const ahead = ((target.arcDist - sh.arcDist) % len + len) % len;
      if (ahead > 0.5 && ahead < bestAhead) {
        bestAhead = ahead;
        targetLane = target.laneOffset;
      }
    }
    sh.laneOffset += (targetLane - sh.laneOffset) * Math.min(1, dt * 4.8);
    sampleGpLoop(loop, sh.arcDist, _shellSample);
    sh.x = _shellSample.x - Math.cos(_shellSample.yaw) * sh.laneOffset;
    sh.z = _shellSample.z + Math.sin(_shellSample.yaw) * sh.laneOffset;
    sh.yaw = _shellSample.yaw;

    // Collision check against non-owner racers
    for (let r = 0; r < racers.length; r += 1) {
      const target = racers[r]!;
      if (target.id === sh.ownerId) continue;
      const dSq = (target.x - sh.x) ** 2 + (target.z - sh.z) ** 2;
      if (dSq <= 1.85 * 1.85) {
        sh.active = false;
        if (target.shielded) target.onBlocked();
        else target.onHit();
        break;
      }
    }
  }
}

/** Steps active Banana Peel arm/life timers and resolves grounded kart slip collisions. */
export function stepKartBananaHazards(
  bananas: KartBananaHazard[],
  racers: ReadonlyArray<{
    x: number;
    z: number;
    airY: number;
    shielded: boolean;
    onHit: () => void;
    onBlocked: () => void;
  }>,
  dt: number,
): void {
  for (let b = 0; b < bananas.length; b += 1) {
    const ban = bananas[b]!;
    if (!ban.active) continue;
    ban.armTimer = Math.max(0, ban.armTimer - dt);
    ban.lifeTimer -= dt;
    if (ban.lifeTimer <= 0) {
      ban.active = false;
      continue;
    }
    if (ban.armTimer > 0) continue;
    for (let r = 0; r < racers.length; r += 1) {
      const target = racers[r]!;
      if (target.airY > 0.15) continue;
      if ((target.x - ban.x) ** 2 + (target.z - ban.z) ** 2 <= 1.55 * 1.55) {
        ban.active = false;
        if (target.shielded) target.onBlocked();
        else target.onHit();
        break;
      }
    }
  }
}
