/**
 * Pure zero-GC Power-Item (25 items), balanced position+distance probability tables,
 * Item Box Roulette, Hazards (Banana, Oil Bomb, Spring Trap, Fake Box), Homing Shell,
 * Spiny Blue Leader Shell, Firework Rocket, Hyper Jet, Star, Magnet & Coin primitives.
 */
import type { GpCoinSlot } from "@/lib/world/vehicles/kart-gp-hazards";
import type { GpSurfaceZoneKind } from "@/lib/world/vehicles/kart-gp-nonlinear";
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
  | "magnet"
  | "firework"
  | "spring-trap"
  | "warp-portal"
  | "ice-freeze"
  | "triple-nitro"
  | "hyper-jet"
  | "ink-splat"
  | "fake-box"
  | "shockwave"
  | "turbo-barrage"
  | "coin-jackpot"
  | "phantom-cloak"
  | "mega-mushroom"
  | "boomerang"
  | "frost-nova"
  | "nitro-vortex";

export type KartCollisionKind = "wall" | "kart" | "hazard";
export type KartIncomingThreat = "blue-shell" | "firework" | "shell" | null;
export type KartVfxEventKind = "boomerang" | "shockwave" | "frost" | "warp" | "parry" | "zap" | null;

export const KART_ROULETTE_DURATION_SEC = 0.84;
export const KART_ITEM_ROULETTE_CYCLE: readonly KartItemKind[] = [
  "nitro", "banana", "shell", "shield", "zap", "star", "blue-shell", "oil-bomb", "magnet",
  "firework", "spring-trap", "warp-portal", "ice-freeze", "triple-nitro", "hyper-jet", "ink-splat", "fake-box",
  "shockwave", "turbo-barrage", "coin-jackpot", "phantom-cloak",
  "mega-mushroom", "boomerang", "frost-nova", "nitro-vortex",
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
  firework: "Firework Rocket",
  "spring-trap": "Spring Trap",
  "warp-portal": "Warp Portal",
  "ice-freeze": "Ice Freeze",
  "triple-nitro": "Triple Nitro",
  "hyper-jet": "Hyper Jet",
  "ink-splat": "Blooper Ink",
  "fake-box": "Fake Item Box",
  shockwave: "EMP Pulse",
  "turbo-barrage": "Triple Shell",
  "coin-jackpot": "Gold Jackpot",
  "phantom-cloak": "Phantom Cloak",
  "mega-mushroom": "Mega Grow",
  boomerang: "Turbo Boomerang",
  "frost-nova": "Frost Nova",
  "nitro-vortex": "Slipstream Vortex",
};

export interface KartItemBoxState { id: number; x: number; z: number; respawnTimer: number; }
export interface KartCoinState { id: number; x: number; z: number; respawnTimer: number; }
export interface KartBananaHazard { active: boolean; ownerId: string; x: number; z: number; armTimer: number; lifeTimer: number; }
export interface KartOilBombHazard { active: boolean; ownerId: string; x: number; z: number; radius: number; armTimer: number; lifeTimer: number; }
export interface KartSpringTrapHazard { active: boolean; ownerId: string; x: number; z: number; armTimer: number; lifeTimer: number; }
export interface KartFakeBoxHazard { active: boolean; ownerId: string; x: number; z: number; armTimer: number; lifeTimer: number; }
export interface KartFireworkProjectile { active: boolean; ownerId: string; x: number; z: number; yaw: number; speedMps: number; lifeTimer: number; }
export interface KartShellProjectile { active: boolean; ownerId: string; x: number; z: number; yaw: number; arcDist: number; laneOffset: number; speedMps: number; lifeTimer: number; }
export interface KartBlueShellProjectile {
  active: boolean; ownerId: string; targetId: string;
  x: number; y: number; z: number; yaw: number;
  arcDist: number; laneOffset: number; diving: boolean; diveTimer: number; lifeTimer: number;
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
  tripleNitroCharges: number;
  shieldTimer: number;
  starTimer: number;
  magnetTimer: number;
  hyperJetTimer: number;
  inkTimer: number;
  freezeTimer: number;
  abilityCharge: number;
  abilityActiveTimer: number;
  abilitySeq: number;
  incomingThreat: KartIncomingThreat;
  vfxEventSeq: number;
  vfxEventKind: KartVfxEventKind;
  crateSmashSeq: number;
  crateSmashX: number;
  crateSmashY: number;
  crateSmashZ: number;
  lastLapDeltaSec: number | null;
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
  cratesActive: boolean[];
  activeSurfaceZone: GpSurfaceZoneKind | null;
  inShortcut: boolean;
  bananas: Array<{ x: number; z: number }>;
  oilBombs: Array<{ x: number; z: number; radius: number }>;
  springTraps: Array<{ x: number; z: number }>;
  fakeBoxes: Array<{ x: number; z: number }>;
  fireworks: Array<{ x: number; z: number; yaw: number }>;
  shells: Array<{ x: number; z: number; yaw: number }>;
  blueShell: { active: boolean; x: number; y: number; z: number; yaw: number; diving: boolean };
}

export const MAX_KART_BANANAS = 6;
export const MAX_KART_OIL_BOMBS = 4;
export const MAX_KART_SPRING_TRAPS = 4;
export const MAX_KART_FAKE_BOXES = 4;
export const MAX_KART_FIREWORKS = 3;
export const MAX_KART_SHELLS = 6;
export const MAX_KART_COINS = 10;

export function createInitialItemBoxes(slots: readonly GpItemBoxSlot[] = GP_ITEM_BOX_SLOTS): KartItemBoxState[] {
  return slots.map((slot) => ({ id: slot.id, x: slot.x, z: slot.z, respawnTimer: 0 }));
}
export function createInitialCoins(slots: readonly GpCoinSlot[]): KartCoinState[] {
  return slots.map((slot) => ({ id: slot.id, x: slot.x, z: slot.z, respawnTimer: 0 }));
}
export function createBananaPool(): KartBananaHazard[] {
  return Array.from({ length: MAX_KART_BANANAS }, () => ({ active: false, ownerId: "", x: 0, z: 0, armTimer: 0, lifeTimer: 0 }));
}
export function createOilBombPool(): KartOilBombHazard[] {
  return Array.from({ length: MAX_KART_OIL_BOMBS }, () => ({ active: false, ownerId: "", x: 0, z: 0, radius: 2.65, armTimer: 0, lifeTimer: 0 }));
}
export function createSpringTrapPool(): KartSpringTrapHazard[] {
  return Array.from({ length: MAX_KART_SPRING_TRAPS }, () => ({ active: false, ownerId: "", x: 0, z: 0, armTimer: 0, lifeTimer: 0 }));
}
export function createFakeBoxPool(): KartFakeBoxHazard[] {
  return Array.from({ length: MAX_KART_FAKE_BOXES }, () => ({ active: false, ownerId: "", x: 0, z: 0, armTimer: 0, lifeTimer: 0 }));
}
export function createFireworkPool(): KartFireworkProjectile[] {
  return Array.from({ length: MAX_KART_FIREWORKS }, () => ({ active: false, ownerId: "", x: 0, z: 0, yaw: 0, speedMps: 56, lifeTimer: 0 }));
}
export function createShellPool(): KartShellProjectile[] {
  return Array.from({ length: MAX_KART_SHELLS }, () => ({ active: false, ownerId: "", x: 0, z: 0, yaw: 0, arcDist: 0, laneOffset: 0, speedMps: 36, lifeTimer: 0 }));
}
export function createBlueShellState(): KartBlueShellProjectile {
  return { active: false, ownerId: "", targetId: "", x: 0, y: 2.6, z: 0, yaw: 0, arcDist: 0, laneOffset: 0, diving: false, diveTimer: 0, lifeTimer: 0 };
}

/**
 * Balanced 25-item Mario Kart / Beach Buggy probability table gated by race position (1..6),
 * distance behind leader (`distBehindLeaderM`), and global chaos cooldown (`chaosAllowed`).
 */
export function rollKartItemForPosition(
  position: 1 | 2 | 3 | 4 | 5 | 6,
  seed: number,
  distBehindLeaderM = 0,
  chaosAllowed = true,
): KartItemKind {
  const r = Math.abs(Math.sin(seed * 12.9898 + position * 78.233) * 43758.5453) % 1;
  const farBehind = distBehindLeaderM >= 45 && chaosAllowed;
  if (position === 1) {
    if (r < 0.18) return "banana";
    if (r < 0.34) return "shield";
    if (r < 0.48) return "fake-box";
    if (r < 0.61) return "oil-bomb";
    if (r < 0.73) return "spring-trap";
    if (r < 0.83) return "shockwave";
    if (r < 0.92) return "coin-jackpot";
    return "ink-splat";
  }
  if (position === 2) {
    if (r < 0.12) return "shell";
    if (r < 0.23) return "nitro";
    if (r < 0.34) return "boomerang";
    if (r < 0.45) return "firework";
    if (r < 0.55) return "shockwave";
    if (r < 0.65) return "coin-jackpot";
    if (r < 0.74) return "frost-nova";
    if (r < 0.83) return "magnet";
    if (r < 0.92) return "ice-freeze";
    return "shield";
  }
  if (position === 3) {
    if (r < 0.12) return "triple-nitro";
    if (r < 0.24) return "turbo-barrage";
    if (r < 0.36) return "boomerang";
    if (r < 0.48) return "frost-nova";
    if (r < 0.6) return "nitro-vortex";
    if (r < 0.71) return "phantom-cloak";
    if (r < 0.81) return "magnet";
    if (r < 0.9) return "ink-splat";
    return "warp-portal";
  }
  if (position === 4) {
    if (r < 0.14) return "triple-nitro";
    if (r < 0.28) return "mega-mushroom";
    if (r < 0.42) return "nitro-vortex";
    if (r < 0.56) return "turbo-barrage";
    if (r < 0.69) return "star";
    if (r < 0.79) return "ice-freeze";
    if (r < 0.9) return farBehind ? "blue-shell" : "phantom-cloak";
    return chaosAllowed ? "zap" : "boomerang";
  }
  // 5th–6th place comeback firepower
  if (r < 0.2) return farBehind ? "hyper-jet" : "mega-mushroom";
  if (r < 0.38) return "mega-mushroom";
  if (r < 0.54) return "star";
  if (r < 0.7) return "nitro-vortex";
  if (r < 0.85) return farBehind ? "blue-shell" : "turbo-barrage";
  return chaosAllowed ? "zap" : "triple-nitro";
}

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

function pickPoolSlot<T extends { active: boolean; lifeTimer: number }>(pool: T[]): T {
  let slot = pool[0]!;
  for (let i = 0; i < pool.length; i += 1) {
    const cur = pool[i]!;
    if (!cur.active) return cur;
    if (cur.lifeTimer < slot.lifeTimer) slot = cur;
  }
  return slot;
}

export function spawnKartBanana(pool: KartBananaHazard[], ownerId: string, kx: number, kz: number, kyaw: number): void {
  const s = pickPoolSlot(pool);
  s.active = true; s.ownerId = ownerId; s.x = kx - Math.sin(kyaw) * 2.0; s.z = kz - Math.cos(kyaw) * 2.0; s.armTimer = 0.42; s.lifeTimer = 28;
}
export function spawnKartOilBomb(pool: KartOilBombHazard[], ownerId: string, kx: number, kz: number, kyaw: number): void {
  const s = pickPoolSlot(pool);
  s.active = true; s.ownerId = ownerId; s.x = kx - Math.sin(kyaw) * 2.6; s.z = kz - Math.cos(kyaw) * 2.6; s.radius = 2.65; s.armTimer = 0.5; s.lifeTimer = 22;
}
export function spawnKartSpringTrap(pool: KartSpringTrapHazard[], ownerId: string, kx: number, kz: number, kyaw: number): void {
  const s = pickPoolSlot(pool);
  s.active = true; s.ownerId = ownerId; s.x = kx - Math.sin(kyaw) * 2.3; s.z = kz - Math.cos(kyaw) * 2.3; s.armTimer = 0.45; s.lifeTimer = 26;
}
export function spawnKartFakeBox(pool: KartFakeBoxHazard[], ownerId: string, kx: number, kz: number, kyaw: number): void {
  const s = pickPoolSlot(pool);
  s.active = true; s.ownerId = ownerId; s.x = kx - Math.sin(kyaw) * 2.2; s.z = kz - Math.cos(kyaw) * 2.2; s.armTimer = 0.45; s.lifeTimer = 30;
}
export function spawnKartFirework(pool: KartFireworkProjectile[], ownerId: string, kx: number, kz: number, kyaw: number): void {
  const s = pickPoolSlot(pool);
  s.active = true; s.ownerId = ownerId; s.x = kx + Math.sin(kyaw) * 2.4; s.z = kz + Math.cos(kyaw) * 2.4; s.yaw = kyaw; s.speedMps = 56; s.lifeTimer = 4.2;
}
export function spawnKartShell(
  pool: KartShellProjectile[], ownerId: string, arcDist: number, laneOffset: number, kx: number, kz: number, kyaw: number,
): void {
  const s = pickPoolSlot(pool);
  s.active = true; s.ownerId = ownerId; s.arcDist = arcDist + 2.6; s.laneOffset = Math.max(-3.6, Math.min(3.6, laneOffset));
  s.x = kx + Math.sin(kyaw) * 2.4; s.z = kz + Math.cos(kyaw) * 2.4; s.yaw = kyaw; s.speedMps = 40; s.lifeTimer = 6.5;
}
export function spawnKartBlueShell(
  shell: KartBlueShellProjectile, ownerId: string, targetId: string, arcDist: number, laneOffset: number, kx: number, kz: number, kyaw: number, elevY = 0,
): void {
  shell.active = true; shell.ownerId = ownerId; shell.targetId = targetId; shell.arcDist = arcDist + 3.0; shell.laneOffset = laneOffset;
  shell.x = kx + Math.sin(kyaw) * 2.6; shell.y = elevY + 2.6; shell.z = kz + Math.cos(kyaw) * 2.6; shell.yaw = kyaw;
  shell.diving = false; shell.diveTimer = 0; shell.lifeTimer = 11.0;
}

const _shellSample: GpLoopSample = { x: 0, z: 0, yaw: 0, turnRate: 0, segmentIndex: 0 };

export interface KartHazardStepRacer {
  id: string; x: number; z: number; airY: number; elevationY?: number; laneOffset: number; arcDist: number;
  shielded: boolean; starActive?: boolean;
  onHit: () => void; onBlocked: () => void; onSpringBounce?: () => void;
}

export function stepKartShellProjectiles(pool: KartShellProjectile[], loop: PrecomputedGpLoop, racers: ReadonlyArray<KartHazardStepRacer>, dt: number): void {
  const len = loop.totalLength;
  for (let i = 0; i < pool.length; i += 1) {
    const sh = pool[i]!;
    if (!sh.active) continue;
    sh.lifeTimer -= dt;
    if (sh.lifeTimer <= 0) { sh.active = false; continue; }
    sh.arcDist = (sh.arcDist + sh.speedMps * dt) % len;
    let bestAhead = 42; let targetLane = sh.laneOffset;
    for (let r = 0; r < racers.length; r += 1) {
      const target = racers[r]!;
      if (target.id === sh.ownerId || target.airY > 1.85) continue;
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
      if (target.id === sh.ownerId || target.airY > 1.85) continue;
      if ((target.x - sh.x) ** 2 + (target.z - sh.z) ** 2 <= 1.85 * 1.85) {
        sh.active = false;
        if (target.starActive || target.shielded) target.onBlocked(); else target.onHit();
        break;
      }
    }
  }
}

export function stepKartFireworks(pool: KartFireworkProjectile[], racers: ReadonlyArray<KartHazardStepRacer>, dt: number): void {
  for (let i = 0; i < pool.length; i += 1) {
    const fw = pool[i]!;
    if (!fw.active) continue;
    fw.lifeTimer -= dt;
    if (fw.lifeTimer <= 0) { fw.active = false; continue; }
    fw.x += Math.sin(fw.yaw) * fw.speedMps * dt;
    fw.z += Math.cos(fw.yaw) * fw.speedMps * dt;
    for (let r = 0; r < racers.length; r += 1) {
      const target = racers[r]!;
      if (target.id === fw.ownerId || target.airY > 1.85) continue;
      if ((target.x - fw.x) ** 2 + (target.z - fw.z) ** 2 <= 2.35 * 2.35) {
        fw.active = false;
        for (let k = 0; k < racers.length; k += 1) {
          const splash = racers[k]!;
          if (splash.id === fw.ownerId) continue;
          if ((splash.x - fw.x) ** 2 + (splash.z - fw.z) ** 2 <= 3.4 * 3.4) {
            if (splash.starActive || splash.shielded) splash.onBlocked(); else splash.onHit();
          }
        }
        break;
      }
    }
  }
}

export function stepKartBlueShell(shell: KartBlueShellProjectile, loop: PrecomputedGpLoop, racers: ReadonlyArray<KartHazardStepRacer>, dt: number): boolean {
  if (!shell.active) return false;
  shell.lifeTimer -= dt;
  if (shell.lifeTimer <= 0) { shell.active = false; return false; }
  let target: KartHazardStepRacer | null = null;
  for (let i = 0; i < racers.length; i += 1) { if (racers[i]!.id === shell.targetId) { target = racers[i]!; break; } }
  if (!target) { for (let i = 0; i < racers.length; i += 1) { if (racers[i]!.id !== shell.ownerId) { target = racers[i]!; break; } } }
  if (!target) { shell.active = false; return false; }
  const len = loop.totalLength;
  if (shell.diving) {
    shell.diveTimer += dt;
    shell.x += (target.x - shell.x) * Math.min(1, dt * 16);
    shell.z += (target.z - shell.z) * Math.min(1, dt * 16);
    shell.y = (target.elevationY ?? 0) + Math.max(0.35, 2.8 - shell.diveTimer * 5.2);
    if (shell.diveTimer >= 0.45) {
      shell.active = false;
      for (let r = 0; r < racers.length; r += 1) {
        const cur = racers[r]!;
        if ((cur.x - target.x) ** 2 + (cur.z - target.z) ** 2 <= 3.6 * 3.6) {
          if (cur.starActive || cur.shielded) cur.onBlocked(); else cur.onHit();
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
  shell.y = (_shellSample.y ?? 0) + 2.6 + Math.sin(shell.lifeTimer * 9) * 0.22;
  shell.yaw = _shellSample.yaw;
  const ahead = ((target.arcDist - shell.arcDist) % len + len) % len;
  const distSq = (target.x - shell.x) ** 2 + (target.z - shell.z) ** 2;
  if (ahead < 8.5 || ahead > len - 6.0 || distSq < 9.5 * 9.5) { shell.diving = true; shell.diveTimer = 0; }
  return false;
}

export function stepKartBananaHazards(bananas: KartBananaHazard[], racers: ReadonlyArray<KartHazardStepRacer>, dt: number): void {
  for (let b = 0; b < bananas.length; b += 1) {
    const ban = bananas[b]!;
    if (!ban.active) continue;
    ban.armTimer = Math.max(0, ban.armTimer - dt); ban.lifeTimer -= dt;
    if (ban.lifeTimer <= 0) { ban.active = false; continue; }
    if (ban.armTimer > 0) continue;
    for (let r = 0; r < racers.length; r += 1) {
      const target = racers[r]!;
      if (target.airY > 0.15) continue;
      if ((target.x - ban.x) ** 2 + (target.z - ban.z) ** 2 <= 1.55 * 1.55) {
        ban.active = false;
        if (target.starActive || target.shielded) target.onBlocked(); else target.onHit();
        break;
      }
    }
  }
}

export function stepKartOilBombHazards(oils: KartOilBombHazard[], racers: ReadonlyArray<KartHazardStepRacer>, dt: number): void {
  for (let i = 0; i < oils.length; i += 1) {
    const oil = oils[i]!;
    if (!oil.active) continue;
    oil.armTimer = Math.max(0, oil.armTimer - dt); oil.lifeTimer -= dt;
    if (oil.lifeTimer <= 0) { oil.active = false; continue; }
    if (oil.armTimer > 0) continue;
    const hitSq = (oil.radius + 0.35) ** 2;
    for (let r = 0; r < racers.length; r += 1) {
      const target = racers[r]!;
      if (target.airY > 0.15) continue;
      if ((target.x - oil.x) ** 2 + (target.z - oil.z) ** 2 <= hitSq) {
        oil.active = false;
        if (target.starActive || target.shielded) target.onBlocked(); else target.onHit();
        break;
      }
    }
  }
}

export function stepKartSpringTraps(traps: KartSpringTrapHazard[], racers: ReadonlyArray<KartHazardStepRacer>, dt: number): void {
  for (let i = 0; i < traps.length; i += 1) {
    const tr = traps[i]!;
    if (!tr.active) continue;
    tr.armTimer = Math.max(0, tr.armTimer - dt); tr.lifeTimer -= dt;
    if (tr.lifeTimer <= 0) { tr.active = false; continue; }
    if (tr.armTimer > 0) continue;
    for (let r = 0; r < racers.length; r += 1) {
      const target = racers[r]!;
      if (target.airY > 0.2) continue;
      if ((target.x - tr.x) ** 2 + (target.z - tr.z) ** 2 <= 1.65 * 1.65) {
        tr.active = false;
        if (target.starActive || target.shielded) target.onBlocked();
        else if (target.onSpringBounce) target.onSpringBounce();
        else target.onHit();
        break;
      }
    }
  }
}

export function stepKartFakeBoxes(boxes: KartFakeBoxHazard[], racers: ReadonlyArray<KartHazardStepRacer>, dt: number): void {
  for (let i = 0; i < boxes.length; i += 1) {
    const fb = boxes[i]!;
    if (!fb.active) continue;
    fb.armTimer = Math.max(0, fb.armTimer - dt); fb.lifeTimer -= dt;
    if (fb.lifeTimer <= 0) { fb.active = false; continue; }
    if (fb.armTimer > 0) continue;
    for (let r = 0; r < racers.length; r += 1) {
      const target = racers[r]!;
      if (target.airY > 0.3) continue;
      if ((target.x - fb.x) ** 2 + (target.z - fb.z) ** 2 <= 1.55 * 1.55) {
        fb.active = false;
        if (target.starActive || target.shielded) target.onBlocked(); else target.onHit();
        break;
      }
    }
  }
}
