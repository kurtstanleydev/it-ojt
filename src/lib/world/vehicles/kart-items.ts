/**
 * Pure zero-GC Power-Item (9 items), Item Box Roulette, Hazard (Banana & Oil Bomb),
 * Homing Shell, Spiny Blue Leader Shell, Star Overdrive, Magnet & Coin primitives
 * shared by kart-physics.ts, 3D GP Arena visuals, and WorldKartHud.
 */
import type { GpCoinSlot } from "@/lib/world/vehicles/kart-gp-hazards";
import {
  GP_ITEM_BOX_SLOTS,
  sampleGpLoop,
  type GpItemBoxSlot,
  type GpLoopSample,
  type PrecomputedGpLoop,
} from "@/lib/world/vehicles/kart-gp-layout";

export type KartItemKind =
  | "nitro"
  | "banana"
  | "shell"
  | "shield"
  | "zap"
  | "star"
  | "blue-shell"
  | "oil-bomb"
  | "magnet";

export type KartCollisionKind = "wall" | "kart" | "hazard";

export const KART_ROULETTE_DURATION_SEC = 0.84;
export const KART_ITEM_ROULETTE_CYCLE: readonly KartItemKind[] = [
  "nitro",
  "banana",
  "shell",
  "shield",
  "zap",
  "star",
  "blue-shell",
  "oil-bomb",
  "magnet",
];

export const KART_ITEM_LABELS: Record<KartItemKind, string> = {
  nitro: "Nitro Boost",
  banana: "Banana Peel",
  shell: "Turbo Shell",
  shield: "Plasma Shield",
  zap: "Storm Zap",
  star: "Super Star",
  "blue-shell": "Spiny Shell",
  "oil-bomb": "Oil Bomb",
  magnet: "Coin Magnet",
};

export interface KartItemBoxState {
  id: number;
  x: number;
  z: number;
  respawnTimer: number;
}

export interface KartCoinState {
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

export interface KartOilBombHazard {
  active: boolean;
  ownerId: string;
  x: number;
  z: number;
  radius: number;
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

export interface KartBlueShellProjectile {
  active: boolean;
  ownerId: string;
  targetId: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  arcDist: number;
  laneOffset: number;
  diving: boolean;
  diveTimer: number;
  lifeTimer: number;
}

export interface KartDynamicItemsSnapshot {
  heldItem: KartItemKind | null;
  rouletteTimer: number;
  rouletteDuration: number;
  roulettePreview: KartItemKind | null;
  rouletteTarget: KartItemKind | null;
  rouletteSeq: number;
  boxSmashSeq: number;
  itemLockSeq: number;
  nextItem: KartItemKind | null;
  nextRouletteTimer: number;
  nextRoulettePreview: KartItemKind | null;
  nextRouletteTarget: KartItemKind | null;
  nextRouletteSeq: number;
  nextItemLockSeq: number;
  shieldTimer: number;
  starTimer: number;
  magnetTimer: number;
  coins: number;
  coinSeq: number;
  trickSeq: number;
  spinOutTimer: number;
  dizzyTimer: number;
  collisionSeq: number;
  lastCollisionKind: KartCollisionKind | null;
  airY: number;
  itemBoxes: boolean[];
  itemBoxRespawn: number[];
  coinsActive: boolean[];
  bananas: Array<{ x: number; z: number }>;
  oilBombs: Array<{ x: number; z: number; radius: number }>;
  shells: Array<{ x: number; z: number; yaw: number }>;
  blueShell: { active: boolean; x: number; y: number; z: number; yaw: number; diving: boolean };
}

export const MAX_KART_BANANAS = 6;
export const MAX_KART_OIL_BOMBS = 4;
export const MAX_KART_SHELLS = 4;
export const MAX_KART_COINS = 10;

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

export function createInitialCoins(slots: readonly GpCoinSlot[]): KartCoinState[] {
  return slots.map((slot) => ({
    id: slot.id,
    x: slot.x,
    z: slot.z,
    respawnTimer: 0,
  }));
}

export function createBananaPool(): KartBananaHazard[] {
  return Array.from({ length: MAX_KART_BANANAS }, () => ({
    active: false, ownerId: "", x: 0, z: 0, armTimer: 0, lifeTimer: 0,
  }));
}

export function createOilBombPool(): KartOilBombHazard[] {
  return Array.from({ length: MAX_KART_OIL_BOMBS }, () => ({
    active: false, ownerId: "", x: 0, z: 0, radius: 2.65, armTimer: 0, lifeTimer: 0,
  }));
}

export function createShellPool(): KartShellProjectile[] {
  return Array.from({ length: MAX_KART_SHELLS }, () => ({
    active: false, ownerId: "", x: 0, z: 0, yaw: 0, arcDist: 0, laneOffset: 0, speedMps: 36, lifeTimer: 0,
  }));
}

export function createBlueShellState(): KartBlueShellProjectile {
  return {
    active: false, ownerId: "", targetId: "", x: 0, y: 2.6, z: 0, yaw: 0,
    arcDist: 0, laneOffset: 0, diving: false, diveTimer: 0, lifeTimer: 0,
  };
}

/** Position-weighted 9-item roll (1st gets defensive/tactical items; trailing racers get Star, Spiny Shell & Zap). */
export function rollKartItemForPosition(position: 1 | 2 | 3 | 4, seed: number): KartItemKind {
  const r = Math.abs(Math.sin(seed * 12.9898 + position * 78.233) * 43758.5453) % 1;
  if (position === 1) {
    if (r < 0.3) return "banana";
    if (r < 0.56) return "shield";
    if (r < 0.76) return "oil-bomb";
    if (r < 0.9) return "magnet";
    return "nitro";
  }
  if (position === 2) {
    if (r < 0.26) return "shell";
    if (r < 0.48) return "nitro";
    if (r < 0.64) return "oil-bomb";
    if (r < 0.78) return "shield";
    if (r < 0.9) return "magnet";
    return "banana";
  }
  if (position === 3) {
    if (r < 0.24) return "nitro";
    if (r < 0.46) return "shell";
    if (r < 0.62) return "magnet";
    if (r < 0.78) return "star";
    if (r < 0.9) return "blue-shell";
    return "zap";
  }
  // 4th place maximum comeback firepower
  if (r < 0.28) return "star";
  if (r < 0.52) return "blue-shell";
  if (r < 0.7) return "zap";
  if (r < 0.86) return "nitro";
  return "shell";
}

/** Decelerating ease-out Mario Kart roulette preview step settling cleanly on `target`. */
export function getRoulettePreviewItem(
  rouletteTimer: number,
  duration = KART_ROULETTE_DURATION_SEC,
  target: KartItemKind | null = null,
): KartItemKind {
  const safeDur = Math.max(0.05, duration);
  const u = Math.max(0, Math.min(1, 1 - rouletteTimer / safeDur));
  if (target && u >= 0.9) return target;
  const eased = 1 - Math.pow(1 - u, 2.15);
  const step = Math.floor(eased * 13);
  const targetIdx = target ? KART_ITEM_ROULETTE_CYCLE.indexOf(target) : 0;
  const offset = (targetIdx - 12 + KART_ITEM_ROULETTE_CYCLE.length * 4) % KART_ITEM_ROULETTE_CYCLE.length;
  return KART_ITEM_ROULETTE_CYCLE[(offset + step) % KART_ITEM_ROULETTE_CYCLE.length]!;
}

export function spawnKartBanana(
  pool: KartBananaHazard[], ownerId: string, kartX: number, kartZ: number, kartYaw: number,
): void {
  let slot = pool[0]!;
  for (let i = 0; i < pool.length; i += 1) {
    const cur = pool[i]!;
    if (!cur.active) { slot = cur; break; }
    if (cur.lifeTimer < slot.lifeTimer) slot = cur;
  }
  slot.active = true;
  slot.ownerId = ownerId;
  slot.x = kartX - Math.sin(kartYaw) * 2.0;
  slot.z = kartZ - Math.cos(kartYaw) * 2.0;
  slot.armTimer = 0.42;
  slot.lifeTimer = 28;
}

export function spawnKartOilBomb(
  pool: KartOilBombHazard[], ownerId: string, kartX: number, kartZ: number, kartYaw: number,
): void {
  let slot = pool[0]!;
  for (let i = 0; i < pool.length; i += 1) {
    const cur = pool[i]!;
    if (!cur.active) { slot = cur; break; }
    if (cur.lifeTimer < slot.lifeTimer) slot = cur;
  }
  slot.active = true;
  slot.ownerId = ownerId;
  slot.x = kartX - Math.sin(kartYaw) * 2.6;
  slot.z = kartZ - Math.cos(kartYaw) * 2.6;
  slot.radius = 2.65;
  slot.armTimer = 0.5;
  slot.lifeTimer = 22;
}

export function spawnKartShell(
  pool: KartShellProjectile[], ownerId: string, arcDist: number, laneOffset: number,
  kartX: number, kartZ: number, kartYaw: number,
): void {
  let slot = pool[0]!;
  for (let i = 0; i < pool.length; i += 1) {
    const cur = pool[i]!;
    if (!cur.active) { slot = cur; break; }
    if (cur.lifeTimer < slot.lifeTimer) slot = cur;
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

export function spawnKartBlueShell(
  shell: KartBlueShellProjectile, ownerId: string, targetId: string,
  arcDist: number, laneOffset: number, kartX: number, kartZ: number, kartYaw: number,
): void {
  shell.active = true;
  shell.ownerId = ownerId;
  shell.targetId = targetId;
  shell.arcDist = arcDist + 3.0;
  shell.laneOffset = laneOffset;
  shell.x = kartX + Math.sin(kartYaw) * 2.6;
  shell.y = 2.6;
  shell.z = kartZ + Math.cos(kartYaw) * 2.6;
  shell.yaw = kartYaw;
  shell.diving = false;
  shell.diveTimer = 0;
  shell.lifeTimer = 11.0;
}

const _shellSample: GpLoopSample = { x: 0, z: 0, yaw: 0, turnRate: 0, segmentIndex: 0 };

export interface KartHazardStepRacer {
  id: string;
  x: number;
  z: number;
  airY: number;
  laneOffset: number;
  arcDist: number;
  shielded: boolean;
  starActive?: boolean;
  onHit: () => void;
  onBlocked: () => void;
}

/** Advances active red homing shells along the track spline. */
export function stepKartShellProjectiles(
  pool: KartShellProjectile[], loop: PrecomputedGpLoop, racers: ReadonlyArray<KartHazardStepRacer>, dt: number,
): void {
  const len = loop.totalLength;
  for (let i = 0; i < pool.length; i += 1) {
    const sh = pool[i]!;
    if (!sh.active) continue;
    sh.lifeTimer -= dt;
    if (sh.lifeTimer <= 0) { sh.active = false; continue; }
    sh.arcDist = (sh.arcDist + sh.speedMps * dt) % len;
    let bestAhead = 42;
    let targetLane = sh.laneOffset;
    for (let r = 0; r < racers.length; r += 1) {
      const target = racers[r]!;
      if (target.id === sh.ownerId) continue;
      const ahead = ((target.arcDist - sh.arcDist) % len + len) % len;
      if (ahead > 0.5 && ahead < bestAhead) { bestAhead = ahead; targetLane = target.laneOffset; }
    }
    sh.laneOffset += (targetLane - sh.laneOffset) * Math.min(1, dt * 4.8);
    sampleGpLoop(loop, sh.arcDist, _shellSample);
    sh.x = _shellSample.x - Math.cos(_shellSample.yaw) * sh.laneOffset;
    sh.z = _shellSample.z + Math.sin(_shellSample.yaw) * sh.laneOffset;
    sh.yaw = _shellSample.yaw;

    for (let r = 0; r < racers.length; r += 1) {
      const target = racers[r]!;
      if (target.id === sh.ownerId) continue;
      if ((target.x - sh.x) ** 2 + (target.z - sh.z) ** 2 <= 1.85 * 1.85) {
        sh.active = false;
        if (target.starActive || target.shielded) target.onBlocked();
        else target.onHit();
        break;
      }
    }
  }
}

/** Advances the winged Spiny Blue Shell at 66 m/s toward the 1st-place leader and dives in a blast! */
export function stepKartBlueShell(
  shell: KartBlueShellProjectile, loop: PrecomputedGpLoop, racers: ReadonlyArray<KartHazardStepRacer>, dt: number,
): boolean {
  if (!shell.active) return false;
  shell.lifeTimer -= dt;
  if (shell.lifeTimer <= 0) { shell.active = false; return false; }

  let target: KartHazardStepRacer | null = null;
  for (let i = 0; i < racers.length; i += 1) {
    if (racers[i]!.id === shell.targetId) { target = racers[i]!; break; }
  }
  if (!target) {
    for (let i = 0; i < racers.length; i += 1) {
      if (racers[i]!.id !== shell.ownerId) { target = racers[i]!; break; }
    }
  }
  if (!target) { shell.active = false; return false; }

  const len = loop.totalLength;
  if (shell.diving) {
    shell.diveTimer += dt;
    shell.x += (target.x - shell.x) * Math.min(1, dt * 16);
    shell.z += (target.z - shell.z) * Math.min(1, dt * 16);
    shell.y = Math.max(0.35, 2.8 - shell.diveTimer * 5.2);
    if (shell.diveTimer >= 0.45) {
      shell.active = false;
      // Blast radius hits the leader and anyone within 3.6m!
      for (let r = 0; r < racers.length; r += 1) {
        const cur = racers[r]!;
        if ((cur.x - target.x) ** 2 + (cur.z - target.z) ** 2 <= 3.6 * 3.6) {
          if (cur.starActive || cur.shielded) cur.onBlocked();
          else cur.onHit();
        }
      }
      return true;
    }
    return false;
  }

  shell.arcDist = (shell.arcDist + 66 * dt) % len;
  shell.laneOffset += (target.laneOffset - shell.laneOffset) * Math.min(1, dt * 7.5);
  sampleGpLoop(loop, shell.arcDist, _shellSample);
  shell.x = _shellSample.x - Math.cos(_shellSample.yaw) * shell.laneOffset;
  shell.z = _shellSample.z + Math.sin(_shellSample.yaw) * shell.laneOffset;
  shell.y = 2.6 + Math.sin(shell.lifeTimer * 9) * 0.22;
  shell.yaw = _shellSample.yaw;

  const ahead = ((target.arcDist - shell.arcDist) % len + len) % len;
  const distSq = (target.x - shell.x) ** 2 + (target.z - shell.z) ** 2;
  if (ahead < 8.5 || ahead > len - 6.0 || distSq < 9.5 * 9.5) {
    shell.diving = true;
    shell.diveTimer = 0;
  }
  return false;
}

/** Steps active Banana Peel arm/life timers and resolves grounded kart slip collisions. */
export function stepKartBananaHazards(
  bananas: KartBananaHazard[], racers: ReadonlyArray<KartHazardStepRacer>, dt: number,
): void {
  for (let b = 0; b < bananas.length; b += 1) {
    const ban = bananas[b]!;
    if (!ban.active) continue;
    ban.armTimer = Math.max(0, ban.armTimer - dt);
    ban.lifeTimer -= dt;
    if (ban.lifeTimer <= 0) { ban.active = false; continue; }
    if (ban.armTimer > 0) continue;
    for (let r = 0; r < racers.length; r += 1) {
      const target = racers[r]!;
      if (target.airY > 0.15) continue;
      if ((target.x - ban.x) ** 2 + (target.z - ban.z) ** 2 <= 1.55 * 1.55) {
        ban.active = false;
        if (target.starActive || target.shielded) target.onBlocked();
        else target.onHit();
        break;
      }
    }
  }
}

/** Steps persistent Oil Bomb slick puddles dropped behind karts. */
export function stepKartOilBombHazards(
  oils: KartOilBombHazard[], racers: ReadonlyArray<KartHazardStepRacer>, dt: number,
): void {
  for (let i = 0; i < oils.length; i += 1) {
    const oil = oils[i]!;
    if (!oil.active) continue;
    oil.armTimer = Math.max(0, oil.armTimer - dt);
    oil.lifeTimer -= dt;
    if (oil.lifeTimer <= 0) { oil.active = false; continue; }
    if (oil.armTimer > 0) continue;
    const hitSq = (oil.radius + 0.35) ** 2;
    for (let r = 0; r < racers.length; r += 1) {
      const target = racers[r]!;
      if (target.airY > 0.15) continue;
      if ((target.x - oil.x) ** 2 + (target.z - oil.z) ** 2 <= hitSq) {
        oil.active = false;
        if (target.starActive || target.shielded) target.onBlocked();
        else target.onHit();
        break;
      }
    }
  }
}
