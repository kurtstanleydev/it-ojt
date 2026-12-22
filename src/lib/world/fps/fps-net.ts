import { handleFpsKill } from "@/lib/world/fps/fps-combat";
import { getActiveFpsMap, isPointInFpsBuyZone } from "@/lib/world/fps/fps-maps";
import {
  FPS_STAND_EYE,
  hasFpsLineOfSight,
  resolveFpsFloorHeight,
} from "@/lib/world/fps/fps-physics";
import { createCombatant, type FpsMatchState } from "@/lib/world/fps/fps-sim";
import type {
  FpsCombatantState,
  FpsRealtimeFireEvent,
  FpsRealtimeLeaveEvent,
  FpsRealtimeMoveEvent,
  FpsTeamId,
} from "@/lib/world/fps/fps-types";

/**
 * Computes stereo pan in [-1 (left), +1 (right)] for a 3D sound source relative to the listener's yaw.
 * Convention: forward = (sin(yaw), cos(yaw)), right = (-cos(yaw), sin(yaw)).
 */
export function computeFpsSpatialPan(
  listener: Pick<FpsCombatantState, "x" | "z" | "yaw">,
  srcX: number,
  srcZ: number,
): number {
  const dx = srcX - listener.x;
  const dz = srcZ - listener.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.35) return 0;
  const rightX = -Math.cos(listener.yaw);
  const rightZ = Math.sin(listener.yaw);
  const dot = (dx * rightX + dz * rightZ) / dist;
  return Math.max(-0.92, Math.min(0.92, dot));
}

/** Emits stereo-panned footsteps (silent when crouched!) & jump landing thuds for local/bot combatants. */
export function emitFpsMovementAudio(
  st: FpsMatchState,
  c: FpsCombatantState,
  wasGrounded: boolean,
  prevWalkPhase: number,
  preLandVy: number,
): void {
  const selfC = st.combatants[0];
  if (!selfC) return;
  if (!wasGrounded && c.grounded && preLandVy < -3.5) {
    const dist = c.isSelf ? 0 : Math.hypot(c.x - selfC.x, c.z - selfC.z);
    if (dist < 24) {
      st.cues.push({
        kind: "land",
        volume: c.isSelf ? 0.65 : Math.max(0.1, (1 - dist / 24) * 0.55),
        pan: c.isSelf ? 0 : computeFpsSpatialPan(selfC, c.x, c.z),
      });
    }
  } else if (c.grounded && !c.crouching && Math.floor(c.walkPhase / Math.PI) > Math.floor(prevWalkPhase / Math.PI)) {
    const dist = c.isSelf ? 0 : Math.hypot(c.x - selfC.x, c.z - selfC.z);
    if (dist < 24) {
      st.cues.push({
        kind: "footstep",
        volume: c.isSelf ? (c.sprinting ? 0.42 : 0.28) : Math.max(0.08, (1 - dist / 24) * (c.sprinting ? 0.5 : 0.34)),
        pan: c.isSelf ? 0 : computeFpsSpatialPan(selfC, c.x, c.z),
      });
    }
  }
}

/**
 * Smooth 60Hz exponential interpolation + damped velocity dead-reckoning for remote human teammates.
 * Produces fluid limb strides, jump arcs, reload states, and spatial footsteps without packet teleporting.
 */
export function stepRemoteFpsCombatant(st: FpsMatchState, c: FpsCombatantState, dt: number): void {
  c.netSilenceSec = (c.netSilenceSec ?? 0) + dt;
  if (c.netTargetX === undefined || c.netTargetY === undefined || c.netTargetZ === undefined) return;

  // Capped, damped velocity dead-reckoning (0.18s max window prevents wall-clipping on packet drops)
  if (c.netSilenceSec <= 0.18) {
    const damp = Math.max(0.25, 1 - c.netSilenceSec * 3.5);
    c.netTargetX += (c.netTargetVx ?? 0) * dt * damp;
    c.netTargetZ += (c.netTargetVz ?? 0) * dt * damp;
  }

  const posAlpha = 1 - Math.exp(-20 * dt);
  const rotAlpha = 1 - Math.exp(-24 * dt);
  const prevX = c.x;
  const prevZ = c.z;
  const prevPhase = c.walkPhase;

  c.x += (c.netTargetX - c.x) * posAlpha;
  c.y += (c.netTargetY - c.y) * posAlpha;
  c.z += (c.netTargetZ - c.z) * posAlpha;

  let dYaw = (c.netTargetYaw ?? c.yaw) - c.yaw;
  while (dYaw > Math.PI) dYaw -= Math.PI * 2;
  while (dYaw < -Math.PI) dYaw += Math.PI * 2;
  c.yaw += dYaw * rotAlpha;
  c.pitch += ((c.netTargetPitch ?? c.pitch) - c.pitch) * rotAlpha;

  // Smoothly derive local velocity & stride walkPhase so 3D opponent legs animate fluidly at 60 FPS
  const rawVx = (c.x - prevX) / Math.max(0.001, dt);
  const rawVz = (c.z - prevZ) / Math.max(0.001, dt);
  const velBlend = 1 - Math.exp(-16 * dt);
  c.vx += (rawVx - c.vx) * velBlend;
  c.vz += (rawVz - c.vz) * velBlend;
  const horizSpeed = Math.hypot(c.vx, c.vz);

  if (horizSpeed > 0.4 && c.alive && c.y <= 0.12) {
    c.walkPhase += Math.min(12, horizSpeed) * dt * 1.45;
    // Spatial enemy/teammate footsteps (silent when crouching, just like CS!)
    if (!c.crouching && Math.floor(c.walkPhase / Math.PI) > Math.floor(prevPhase / Math.PI)) {
      const self = st.combatants[0];
      if (self) {
        const dist = Math.hypot(c.x - self.x, c.z - self.z);
        if (dist < 26) {
          const vol = Math.max(0.08, (1 - dist / 26) * (c.sprinting ? 0.52 : 0.34));
          st.cues.push({
            kind: "footstep",
            volume: vol,
            pan: computeFpsSpatialPan(self, c.x, c.z),
          });
        }
      }
    }
  }

  // Auto-prune disconnected peers after 14s of silence
  if (c.netSilenceSec > 14) {
    const idx = st.combatants.indexOf(c);
    if (idx >= 1) st.combatants.splice(idx, 1);
  }
}

export function applyFpsRemoteEvent(
  st: FpsMatchState,
  ev: FpsRealtimeMoveEvent | FpsRealtimeFireEvent | FpsRealtimeLeaveEvent,
): void {
  if (st.config.roomId && ev.roomId !== st.config.roomId) return;
  if (ev.type === "fps_leave") {
    const idx = st.combatants.findIndex((c) => c.id === ev.userId && !c.isSelf);
    if (idx >= 1) st.combatants.splice(idx, 1);
    return;
  }
  if (ev.type === "fps_move") {
    let remote = st.combatants.find((c) => c.id === ev.userId);
    const isNew = !remote;
    if (!remote) {
      const botIdx = st.combatants.findIndex((c) => c.isBot);
      const created = createCombatant(
        ev.userId,
        ev.name,
        false,
        false,
        ev.team,
        { primary: "ak47", secondary: "deagle" },
        st.combatants.length,
        st.combatants,
      );
      if (botIdx >= 1) st.combatants[botIdx] = created;
      else st.combatants.push(created);
      remote = created;
    }
    const jumpDistSq = (ev.x - remote.x) ** 2 + (ev.z - remote.z) ** 2;
    if (isNew || jumpDistSq > 56) {
      remote.x = ev.x;
      remote.y = ev.y;
      remote.z = ev.z;
      remote.yaw = ev.yaw;
      remote.pitch = ev.pitch;
    }
    remote.netTargetX = ev.x;
    remote.netTargetY = ev.y;
    remote.netTargetZ = ev.z;
    remote.netTargetYaw = ev.yaw;
    remote.netTargetPitch = ev.pitch;
    remote.netTargetVx = ev.vx ?? 0;
    remote.netTargetVz = ev.vz ?? 0;
    remote.netSilenceSec = 0;
    remote.crouching = ev.crouching;
    remote.sprinting = Boolean(ev.sprinting);
    remote.reloadTimer = ev.reloading ? Math.max(remote.reloadTimer, 0.35) : 0;
    remote.weapon = ev.weapon;
    if (remote.alive && !ev.alive) remote.deathAnimTimer = 0.48;
    remote.alive = ev.alive;
    remote.hp = ev.hp;
    remote.armor = ev.armor;
    if (typeof ev.kills === "number" && ev.kills > remote.kills) remote.kills = ev.kills;
    if (typeof ev.deaths === "number" && ev.deaths > remote.deaths) remote.deaths = ev.deaths;
    return;
  }

  // Remote gunfire event: tracer + muzzle flash + radar ping + stereo-panned gunshot audio + hit validation
  st.tracers.push({
    id: st.nextFxId++,
    x0: ev.x0,
    y0: ev.y0,
    z0: ev.z0,
    x1: ev.x1,
    y1: ev.y1,
    z1: ev.z1,
    ttl: ev.weapon === "awp" || ev.weapon === "scout" ? 0.16 : 0.08,
    maxTtl: ev.weapon === "awp" || ev.weapon === "scout" ? 0.16 : 0.08,
    isSniper: ev.weapon === "awp" || ev.weapon === "scout",
    isHeadshot: Boolean(ev.headshot),
  });
  const attacker = st.combatants.find((c) => c.id === ev.userId);
  const self = st.combatants[0];
  if (attacker) {
    attacker.muzzleFlashTimer = 0.065;
    attacker.radarPingTimer = 1.9;
    if (self) {
      const dist = Math.hypot(attacker.x - self.x, attacker.z - self.z);
      if (dist < 68) {
        st.cues.push({
          kind: "fire",
          weapon: ev.weapon,
          volume: Math.max(0.14, 1 - dist / 70) * 0.68,
          pan: computeFpsSpatialPan(self, attacker.x, attacker.z),
        });
      }
    }
  }
  if (self && ev.hitUserId === self.id && ev.damage && self.alive && self.spawnShieldTimer <= 0) {
    self.hp = Math.max(0, self.hp - ev.damage);
    self.vx *= 0.65;
    self.vz *= 0.65;
    self.buyZoneLockTimer = 5.0;
    self.inBuyZone = false;
    self.hurtIndicatorTimer = 0.65;
    if (attacker) self.hurtAngleRad = Math.atan2(attacker.x - self.x, attacker.z - self.z) - self.yaw;
    st.cues.push({ kind: "hurt" });
    if (self.hp <= 0 && attacker) {
      handleFpsKill(st, attacker, self, ev.weapon, Boolean(ev.headshot));
    }
  }
}

/**
 * Picks a validated, safe randomized spawn point:
 * - Honors team Buy Zones on initial match/round spawn so players can buy immediately
 * - Scores candidates by enemy clearance + zero enemy line-of-sight and randomizes among the safest options
 * - Resolves exact walkable floor height so players never spawn floating or clipped into geometry
 */
export function pickSafeFpsSpawn(
  team: FpsTeamId,
  combatants: readonly FpsCombatantState[],
  fallbackIdx: number,
  requireBuyZone = false,
) {
  const map = getActiveFpsMap();
  const teamPool = team === "ffa" ? map.spawns : map.spawns.filter((s) => s.team === team);
  const buyPool = requireBuyZone ? teamPool.filter((s) => isPointInFpsBuyZone(s.x, s.z, team)) : [];
  const candidates = buyPool.length > 0 ? buyPool : teamPool.length > 0 ? teamPool : map.spawns;

  const scored = candidates.map((sp) => {
    let minAnySq = Infinity;
    let minEnemySq = Infinity;
    let exposedToEnemy = false;
    for (let j = 0; j < combatants.length; j += 1) {
      const c = combatants[j]!;
      if (!c.alive) continue;
      const dSq = (sp.x - c.x) ** 2 + (sp.z - c.z) ** 2;
      if (dSq < minAnySq) minAnySq = dSq;
      const isEnemy = team === "ffa" || c.team !== team;
      if (isEnemy) {
        if (dSq < minEnemySq) minEnemySq = dSq;
        if (dSq < 58 * 58 && hasFpsLineOfSight(c.x, c.y + c.eyeHeight, c.z, sp.x, sp.y + FPS_STAND_EYE, sp.z)) {
          exposedToEnemy = true;
        }
      }
    }
    const safeScore = (exposedToEnemy ? 0 : 10000) + Math.min(2500, minEnemySq) + (minAnySq < 9 ? -5000 : 0);
    return { sp, safeScore };
  });

  scored.sort((a, b) => b.safeScore - a.safeScore);
  const topCount = Math.min(scored.length, Math.max(1, Math.min(4, Math.ceil(scored.length * 0.5))));
  const chosen = scored[Math.floor(Math.random() * topCount)]?.sp ?? candidates[fallbackIdx % candidates.length] ?? map.spawns[0]!;
  const safeY = resolveFpsFloorHeight(chosen.x, chosen.y, chosen.z);
  return { ...chosen, y: safeY };
}
