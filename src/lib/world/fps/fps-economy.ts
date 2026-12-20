import { handleFpsKill } from "@/lib/world/fps/fps-combat";
import { getActiveFpsMap } from "@/lib/world/fps/fps-maps";
import { hasFpsLineOfSight, resolveFpsFloorHeight } from "@/lib/world/fps/fps-physics";
import { equipFpsWeapon, type FpsMatchState } from "@/lib/world/fps/fps-sim";
import type {
  FpsBuyItemId,
  FpsCombatantState,
  FpsWeaponId,
} from "@/lib/world/fps/fps-types";
import { getFpsWeaponSpec } from "@/lib/world/fps/fps-weapons";

export const FPS_MAX_MONEY = 16000;

export interface FpsBuyCatalogEntry {
  readonly id: FpsBuyItemId;
  readonly name: string;
  readonly shortName: string;
  readonly category: "primary" | "secondary" | "gear";
  readonly price: number;
  readonly desc: string;
}

export const FPS_BUY_CATALOG: readonly FpsBuyCatalogEntry[] = [
  { id: "usp", name: "USP .45 Tactical", shortName: "USP .45", category: "secondary", price: 500, desc: "Silenced precision sidearm · Crisp headshots" },
  { id: "deagle", name: "Desert Eagle", shortName: "DEAGLE", category: "secondary", price: 700, desc: "Heavy .50 hand cannon · High pen" },
  { id: "shotgun", name: "M3 Pump", shortName: "SHOTGUN", category: "primary", price: 1700, desc: "7-pellet close burst · +$600/kill" },
  { id: "mp5", name: "MP5-Navy", shortName: "MP5", category: "primary", price: 1500, desc: "High mobility SMG · +$600/kill" },
  { id: "p90", name: "FN P90", shortName: "P90", category: "primary", price: 2350, desc: "50-round rapid-fire rush SMG · +$600/kill" },
  { id: "famas", name: "FAMAS F1", shortName: "FAMAS", category: "primary", price: 2250, desc: "Affordable fast-fire tactical rifle" },
  { id: "ak47", name: "AK-47", shortName: "AK-47", category: "primary", price: 2700, desc: "1-tap headshot rifle · High dmg" },
  { id: "m4a1", name: "M4A1 Tactical", shortName: "M4A1", category: "primary", price: 3100, desc: "Suppressed tight recoil rifle" },
  { id: "scout", name: "Steyr Scout", shortName: "SCOUT", category: "primary", price: 2750, desc: "Lightweight fast-peek sniper w/ scope" },
  { id: "awp", name: "AWP Magnum", shortName: "AWP", category: "primary", price: 4750, desc: "1-shot bolt-action sniper" },
  { id: "armor", name: "Kevlar + Helmet", shortName: "ARMOR", category: "gear", price: 650, desc: "Refill armor to 100" },
  { id: "ammo", name: "Full Ammo Pack", shortName: "AMMO", category: "gear", price: 250, desc: "Max primary & sidearm ammo" },
  { id: "hegrenade", name: "HE Grenade", shortName: "HE FRAG", category: "gear", price: 300, desc: "High-explosive frag (G, max 2)" },
  { id: "flashbang", name: "Flashbang", shortName: "FLASH", category: "gear", price: 200, desc: "Blinds enemies in LOS (F, max 2)" },
];

export function getKillCashReward(weapon: FpsWeaponId | "hegrenade", headshot: boolean): number {
  const base =
    weapon === "knife"
      ? 1500
      : weapon === "mp5" || weapon === "p90" || weapon === "shotgun"
        ? 600
        : weapon === "awp"
          ? 100
          : 300;
  return base + (headshot ? 150 : 0);
}

export function awardFpsMoney(c: FpsCombatantState, delta: number): void {
  c.money = Math.max(0, Math.min(FPS_MAX_MONEY, c.money + delta));
  if (delta !== 0) {
    c.moneyDeltaText = delta > 0 ? `+$${delta}` : `-$${Math.abs(delta)}`;
    c.moneyDeltaTimer = 1.6;
  }
}

/**
 * Classic CS Auto-Buy (F1 / Buy Menu 7): picks the optimal affordable sequence
 * (Kevlar+Helmet -> best primary rifle/SMG -> HE Grenade -> Flashbang).
 */
export function getFpsAutoBuySequence(c: FpsCombatantState): FpsBuyItemId[] {
  const items: FpsBuyItemId[] = [];
  let budget = c.money;
  if (c.armor < 100 && budget >= 650) {
    items.push("armor");
    budget -= 650;
  }
  const tierOrder: readonly { id: FpsBuyItemId; price: number }[] = [
    { id: "m4a1", price: 3100 },
    { id: "ak47", price: 2700 },
    { id: "famas", price: 2250 },
    { id: "mp5", price: 1500 },
  ];
  const hasRifle =
    c.loadout.primary === "ak47" ||
    c.loadout.primary === "m4a1" ||
    c.loadout.primary === "famas" ||
    c.loadout.primary === "scout" ||
    c.loadout.primary === "awp";
  if (!hasRifle) {
    for (const pick of tierOrder) {
      if (budget >= pick.price && c.loadout.primary !== pick.id) {
        items.push(pick.id);
        budget -= pick.price;
        break;
      }
    }
  }
  if (c.heGrenades < 1 && budget >= 300) {
    items.push("hegrenade");
    budget -= 300;
  }
  if (c.flashbangs < 1 && budget >= 200) {
    items.push("flashbang");
    budget -= 200;
  }
  return items;
}

export function buyFpsItem(
  st: FpsMatchState,
  c: FpsCombatantState,
  itemId: FpsBuyItemId,
): { ok: boolean; reason?: string } {
  if (!c.alive || !c.inBuyZone) {
    if (c.isSelf) st.cues.push({ kind: "buy_fail" });
    return { ok: false, reason: "Outside buy zone" };
  }
  const entry = FPS_BUY_CATALOG.find((e) => e.id === itemId);
  if (!entry) return { ok: false, reason: "Unknown item" };
  if (c.money < entry.price) {
    if (c.isSelf) st.cues.push({ kind: "buy_fail" });
    return { ok: false, reason: "Insufficient funds" };
  }

  if (entry.category === "primary") {
    const wid = entry.id as Exclude<FpsWeaponId, "knife" | "usp" | "deagle">;
    awardFpsMoney(c, -entry.price);
    c.loadout.primary = wid;
    if (c.isSelf) st.config.loadout = { ...st.config.loadout, primary: wid };
    equipFpsWeapon(c, wid, true);
    if (c.isSelf) st.cues.push({ kind: "buy" });
    return { ok: true };
  }

  if (entry.id === "deagle" || entry.id === "usp") {
    awardFpsMoney(c, -entry.price);
    c.loadout.secondary = entry.id;
    if (c.isSelf) st.config.loadout = { ...st.config.loadout, secondary: entry.id };
    equipFpsWeapon(c, entry.id, true);
    if (c.isSelf) st.cues.push({ kind: "buy" });
    return { ok: true };
  }

  if (entry.id === "armor") {
    if (c.armor >= 100) {
      if (c.isSelf) st.cues.push({ kind: "buy_fail" });
      return { ok: false, reason: "Armor full" };
    }
    awardFpsMoney(c, -entry.price);
    c.armor = 100;
    if (c.isSelf) st.cues.push({ kind: "buy" });
    return { ok: true };
  }

  if (entry.id === "ammo") {
    awardFpsMoney(c, -entry.price);
    const pSpec = getFpsWeaponSpec(c.loadout.primary);
    const sSpec = getFpsWeaponSpec(c.loadout.secondary);
    c.ammoByWeapon[c.loadout.primary] = { mag: pSpec.magSize, reserve: pSpec.reserveAmmo };
    c.ammoByWeapon[c.loadout.secondary] = { mag: sSpec.magSize, reserve: sSpec.reserveAmmo };
    if (c.weapon === c.loadout.primary) { c.ammoInMag = pSpec.magSize; c.ammoReserve = pSpec.reserveAmmo; }
    else if (c.weapon === c.loadout.secondary) { c.ammoInMag = sSpec.magSize; c.ammoReserve = sSpec.reserveAmmo; }
    if (c.isSelf) st.cues.push({ kind: "buy" });
    return { ok: true };
  }

  if (entry.id === "hegrenade") {
    if (c.heGrenades >= 2) {
      if (c.isSelf) st.cues.push({ kind: "buy_fail" });
      return { ok: false, reason: "Max HE grenades" };
    }
    awardFpsMoney(c, -entry.price);
    c.heGrenades += 1;
    if (c.isSelf) st.cues.push({ kind: "buy" });
    return { ok: true };
  }

  if (entry.id === "flashbang") {
    if (c.flashbangs >= 2) {
      if (c.isSelf) st.cues.push({ kind: "buy_fail" });
      return { ok: false, reason: "Max flashbangs" };
    }
    awardFpsMoney(c, -entry.price);
    c.flashbangs += 1;
    if (c.isSelf) st.cues.push({ kind: "buy" });
    return { ok: true };
  }

  return { ok: false };
}

export function throwFpsGrenade(
  st: FpsMatchState,
  c: FpsCombatantState,
  kind: "he" | "flash",
): void {
  if (!c.alive) return;
  if (kind === "he") {
    if (c.heGrenades <= 0) return;
    c.heGrenades -= 1;
  } else {
    if (c.flashbangs <= 0) return;
    c.flashbangs -= 1;
  }

  const cp = Math.cos(c.pitch);
  const dx = Math.sin(c.yaw) * cp;
  const dy = Math.sin(c.pitch);
  const dz = Math.cos(c.yaw) * cp;
  const throwSpeed = 17.5;

  st.grenades.push({
    id: st.nextFxId++,
    kind,
    ownerId: c.id,
    ownerTeam: c.team,
    x: c.x + dx * 0.55,
    y: c.y + c.eyeHeight - 0.1,
    z: c.z + dz * 0.55,
    vx: c.vx * 0.35 + dx * throwSpeed,
    vy: Math.max(2.5, dy * throwSpeed + 4.0),
    vz: c.vz * 0.35 + dz * throwSpeed,
    fuseTimer: kind === "he" ? 1.55 : 1.3,
  });
  if (c.isSelf) st.cues.push({ kind: "equip" });
}

export function stepFpsGrenades(st: FpsMatchState, dt: number): void {
  const map = getActiveFpsMap();
  for (let i = st.explosions.length - 1; i >= 0; i -= 1) {
    st.explosions[i]!.ttl -= dt;
    if (st.explosions[i]!.ttl <= 0) st.explosions.splice(i, 1);
  }

  for (let i = st.grenades.length - 1; i >= 0; i -= 1) {
    const g = st.grenades[i]!;
    g.fuseTimer -= dt;
    g.vy -= 18.5 * dt;
    const nx = g.x + g.vx * dt;
    const ny = g.y + g.vy * dt;
    const nz = g.z + g.vz * dt;

    // Bounce off arena perimeter
    let bounced = false;
    if (nx < -map.halfX + 0.3 || nx > map.halfX - 0.3) {
      g.vx = -g.vx * 0.52;
      bounced = true;
    } else {
      g.x = nx;
    }
    if (nz < -map.halfZ + 0.3 || nz > map.halfZ - 0.3) {
      g.vz = -g.vz * 0.52;
      bounced = true;
    } else {
      g.z = nz;
    }

    // Bounce off map obstacles
    for (let bIdx = 0; bIdx < map.boxes.length; bIdx += 1) {
      const b = map.boxes[bIdx]!;
      if (g.x > b.minX - 0.16 && g.x < b.maxX + 0.16 && g.z > b.minZ - 0.16 && g.z < b.maxZ + 0.16 && ny > b.minY && ny < b.maxY) {
        const dxL = Math.abs(g.x - b.minX);
        const dxR = Math.abs(b.maxX - g.x);
        const dzN = Math.abs(g.z - b.minZ);
        const dzS = Math.abs(b.maxZ - g.z);
        if (Math.min(dxL, dxR) < Math.min(dzN, dzS)) g.vx = -g.vx * 0.5;
        else g.vz = -g.vz * 0.5;
        bounced = true;
        break;
      }
    }

    const floorY = resolveFpsFloorHeight(g.x, g.y, g.z) + 0.14;
    if (ny <= floorY) {
      g.y = floorY;
      if (Math.abs(g.vy) > 1.4) bounced = true;
      g.vy = Math.abs(g.vy) > 1.2 ? -g.vy * 0.44 : 0;
      g.vx *= 0.78;
      g.vz *= 0.78;
    } else {
      g.y = ny;
    }
    if (bounced) st.cues.push({ kind: "grenade_bounce", volume: 0.4 });

    if (g.fuseTimer > 0) continue;

    // Detonate!
    st.grenades.splice(i, 1);
    st.explosions.push({
      id: st.nextFxId++,
      kind: g.kind,
      x: g.x,
      y: g.y,
      z: g.z,
      ttl: g.kind === "he" ? 0.55 : 0.38,
      maxTtl: g.kind === "he" ? 0.55 : 0.38,
    });
    st.cues.push({ kind: g.kind === "he" ? "explosion" : "flashbang", volume: 1.0 });

    const owner = st.combatants.find((u) => u.id === g.ownerId);
    for (let uIdx = 0; uIdx < st.combatants.length; uIdx += 1) {
      const target = st.combatants[uIdx]!;
      if (!target.alive || target.spawnShieldTimer > 0) continue;
      const dist = Math.hypot(target.x - g.x, target.y + 0.9 - g.y, target.z - g.z);
      if (g.kind === "he") {
        if (dist > 8.2) continue;
        if (g.ownerTeam !== "ffa" && target.team === g.ownerTeam && target.id !== g.ownerId) continue;
        if (!hasFpsLineOfSight(g.x, g.y + 0.25, g.z, target.x, target.y + 1.1, target.z)) continue;
        const dmg = Math.max(8, Math.round(92 * (1 - dist / 8.5)));
        const absorb = target.armor > 0 ? Math.min(target.armor, Math.round(dmg * 0.35)) : 0;
        const hpDmg = Math.max(1, dmg - absorb);
        target.armor = Math.max(0, target.armor - absorb);
        target.hp = Math.max(0, target.hp - hpDmg);
        target.hitFlashTimer = 0.22;
        target.hurtFlinchTimer = 0.22;
        target.buyZoneLockTimer = 5.0;
        target.inBuyZone = false;
        if (target.isSelf) {
          target.hurtAngleRad = Math.atan2(g.x - target.x, g.z - target.z) - target.yaw;
          target.hurtIndicatorTimer = 0.7;
          st.cues.push({ kind: "hurt" });
        }
        if (owner?.isSelf && target.id !== owner.id) {
          st.hitMarkerTimer = 0.26;
          st.hitMarkerHeadshot = false;
          st.hitMarkerKill = target.hp <= 0;
          st.lastHitDamage = hpDmg;
          st.cues.push({ kind: "hit_body" });
        }
        if (target.hp <= 0 && owner) {
          handleFpsKill(st, owner, target, "hegrenade", false);
        }
      } else {
        if (dist > 16.5) continue;
        if (!hasFpsLineOfSight(g.x, g.y + 0.25, g.z, target.x, target.y + target.eyeHeight, target.z)) continue;
        const toFlashX = (g.x - target.x) / Math.max(0.01, dist);
        const toFlashZ = (g.z - target.z) / Math.max(0.01, dist);
        const lookDot = Math.sin(target.yaw) * toFlashX + Math.cos(target.yaw) * toFlashZ;
        const blindSec = lookDot > 0.2 ? Math.max(1.2, 2.7 * (1 - dist / 18)) : 0.75;
        target.blindTimer = Math.max(target.blindTimer, blindSec);
      }
    }
  }
}
