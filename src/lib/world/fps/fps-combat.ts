import {
  FPS_MAX_PITCH,
  raycastFpsShotInto,
  type FpsRayHit,
} from "@/lib/world/fps/fps-physics";
import type { FpsMatchState } from "@/lib/world/fps/fps-sim";
import type {
  FpsCombatantState,
  FpsControlSettings,
  FpsInputState,
  FpsWeaponId,
} from "@/lib/world/fps/fps-types";
import { getFpsWeaponSpec } from "@/lib/world/fps/fps-weapons";

const RAY_HIT_SCRATCH: FpsRayHit = {
  hit: false, dist: 0, x: 0, y: 0, z: 0, targetId: null, headshot: false,
};

export function handleFpsKill(
  st: FpsMatchState,
  killer: FpsCombatantState,
  victim: FpsCombatantState,
  weapon: FpsWeaponId,
  headshot: boolean,
): void {
  victim.alive = false;
  victim.hp = 0;
  victim.deaths += 1;
  victim.streak = 0;
  victim.scoped = false;
  victim.respawnTimer = st.config.ruleset === "elimination" ? 999 : 2.5;

  killer.kills += 1;
  killer.streak += 1;
  if (headshot) killer.headshots += 1;

  if (killer.team === "alpha") st.alphaScore += 1;
  else if (killer.team === "bravo") st.bravoScore += 1;

  st.killFeed.unshift({
    id: st.nextFxId++,
    killerName: killer.name,
    victimName: victim.name,
    weapon,
    headshot,
    ttl: 5.5,
  });
  if (st.killFeed.length > 5) st.killFeed.length = 5;

  if (killer.isSelf) {
    st.cues.push({ kind: "kill" });
    const streakText =
      killer.streak >= 5
        ? "GODLIKE!"
        : killer.streak === 3
          ? "TRIPLE KILL!"
          : headshot
            ? "HEADSHOT!"
            : "ELIMINATED";
    st.killBannerText = `${streakText} · ${victim.name}`;
    st.killBannerTimer = 2.0;
  }

  if (st.config.mode === "1v1" && st.config.ruleset === "elimination") {
    if (st.alphaScore >= st.config.targetScore || st.bravoScore >= st.config.targetScore) {
      st.phase = "finished";
      st.winnerLabel =
        st.alphaScore >= st.bravoScore
          ? `${st.combatants[0]!.name} Wins!`
          : `${st.combatants[1]?.name ?? "Rival"} Wins!`;
      st.cues.push({ kind: "victory" });
    } else {
      st.phase = "round_end";
      st.roundResetTimer = 2.2;
    }
    return;
  }

  if (st.config.mode === "tdm") {
    if (st.alphaScore >= st.config.targetScore || st.bravoScore >= st.config.targetScore) {
      st.phase = "finished";
      st.winnerLabel = st.alphaScore >= st.bravoScore ? "Team Alpha Victory!" : "Team Bravo Victory!";
      st.cues.push({ kind: "victory" });
    }
  } else if (killer.kills >= st.config.targetScore) {
    st.phase = "finished";
    st.winnerLabel = `${killer.name} Wins!`;
    st.cues.push({ kind: "victory" });
  }
}

export function fireCombatantWeapon(st: FpsMatchState, c: FpsCombatantState): void {
  const spec = getFpsWeaponSpec(c.weapon);
  if (c.fireCooldown > 0 || c.reloadTimer > 0) return;

  if (!spec.isMelee) {
    if (c.ammoInMag <= 0) {
      if (c.isSelf) st.cues.push({ kind: "empty" });
      if (c.ammoReserve > 0) {
        c.reloadTimer = spec.reloadSec;
        if (c.isSelf) st.cues.push({ kind: "reload", weapon: c.weapon });
      }
      return;
    }
    c.ammoInMag -= 1;
  }

  c.fireCooldown = spec.fireIntervalSec;
  c.muzzleFlashTimer = 0.065;
  if (c.isSelf) {
    st.cues.push({ kind: "fire", weapon: c.weapon, volume: 1.0 });
  } else {
    const self = st.combatants[0]!;
    const dist = Math.hypot(c.x - self.x, c.z - self.z);
    if (dist < 62) {
      st.cues.push({ kind: "fire", weapon: c.weapon, volume: Math.max(0.12, 1 - dist / 65) * 0.55 });
    }
  }

  const speed = Math.hypot(c.vx, c.vz);
  const moveFactor = Math.min(1, speed / 7.2) + (c.grounded ? 0 : 0.85);
  const spread =
    (spec.baseSpreadRad + spec.moveSpreadRad * moveFactor + c.spreadBloom) *
    (c.scoped ? 0.16 : c.crouching ? 0.65 : 1.0);

  const ox = c.x;
  const oy = c.y + c.eyeHeight;
  const oz = c.z;
  let lastHitTargetId: string | undefined;
  let lastDamage = 0;
  let lastHeadshot = false;
  let lastEndX = ox;
  let lastEndY = oy;
  let lastEndZ = oz;

  for (let p = 0; p < spec.pellets; p += 1) {
    const rx = (Math.random() - 0.5) * 2 * spread;
    const ry = (Math.random() - 0.5) * 2 * spread;
    const yaw = c.yaw + rx;
    const pitch = Math.max(-FPS_MAX_PITCH, Math.min(FPS_MAX_PITCH, c.pitch + c.recoilPitch + ry));
    const cp = Math.cos(pitch);
    const dx = Math.sin(yaw) * cp;
    const dy = Math.sin(pitch);
    const dz = Math.cos(yaw) * cp;

    const hit = raycastFpsShotInto(
      ox, oy, oz, dx, dy, dz, spec.rangeM, c.id, c.team, st.combatants, RAY_HIT_SCRATCH,
    );
    lastEndX = hit.x; lastEndY = hit.y; lastEndZ = hit.z;

    if (!spec.isMelee) {
      st.tracers.push({
        id: st.nextFxId++,
        x0: ox + Math.sin(c.yaw) * 0.52 + Math.cos(c.yaw) * -0.18,
        y0: oy - 0.12,
        z0: oz + Math.cos(c.yaw) * 0.52 + Math.sin(c.yaw) * 0.18,
        x1: hit.x, y1: hit.y, z1: hit.z,
        ttl: spec.hasScope ? 0.16 : 0.08,
        maxTtl: spec.hasScope ? 0.16 : 0.08,
        isSniper: spec.hasScope,
        isHeadshot: hit.headshot,
      });
    }

    if (hit.hit) {
      st.impacts.push({
        id: st.nextFxId++,
        x: hit.x, y: hit.y, z: hit.z,
        ttl: 0.24,
        isFlesh: Boolean(hit.targetId),
      });
    }

    if (hit.targetId) {
      const victim = st.combatants.find((u) => u.id === hit.targetId);
      if (victim && victim.alive && victim.spawnShieldTimer <= 0) {
        const rawDmg = Math.round(spec.damage * (hit.headshot ? spec.headshotMult : 1));
        const armorAbsorb =
          victim.armor > 0
            ? Math.min(victim.armor, Math.round(rawDmg * (1 - spec.armorPenetration) * 0.55))
            : 0;
        const hpDmg = Math.max(1, rawDmg - armorAbsorb);
        victim.armor = Math.max(0, victim.armor - armorAbsorb);
        victim.hp = Math.max(0, victim.hp - hpDmg);
        victim.hitFlashTimer = 0.18;
        lastHitTargetId = victim.id;
        lastDamage += hpDmg;
        lastHeadshot = lastHeadshot || hit.headshot;

        if (c.isSelf) {
          st.hitMarkerTimer = 0.22;
          st.hitMarkerHeadshot = hit.headshot;
          st.cues.push({ kind: hit.headshot ? "hit_head" : "hit_body" });
        }
        if (victim.isSelf) {
          victim.hurtAngleRad = Math.atan2(c.x - victim.x, c.z - victim.z) - victim.yaw;
          victim.hurtIndicatorTimer = 0.65;
          st.cues.push({ kind: "hurt" });
        }
        if (victim.hp <= 0) {
          handleFpsKill(st, c, victim, c.weapon, hit.headshot);
        }
      }
    }
  }

  c.recoilPitch = Math.min(0.18, c.recoilPitch + spec.recoilPitchRad);
  c.recoilYaw += (Math.random() - 0.5) * 2 * spec.recoilYawRad;
  c.spreadBloom = Math.min(0.06, c.spreadBloom + spec.recoilPitchRad * 0.42);
  if (spec.hasScope && c.scoped) c.scoped = false;

  if (c.isSelf && st.config.isMultiplayer && st.config.roomId) {
    st.pendingLocalFire = {
      type: "fps_fire",
      roomId: st.config.roomId,
      userId: c.id,
      weapon: c.weapon,
      x0: ox, y0: oy, z0: oz,
      x1: lastEndX, y1: lastEndY, z1: lastEndZ,
      hitUserId: lastHitTargetId,
      damage: lastDamage > 0 ? lastDamage : undefined,
      headshot: lastHeadshot || undefined,
    };
  }
}

export function applyMobileAimAssist(
  st: FpsMatchState,
  self: FpsCombatantState,
  input: FpsInputState,
  controls: FpsControlSettings,
  dt: number,
  isTouchDevice: boolean,
): void {
  if (!isTouchDevice || !self.alive || (!controls.aimAssist && !controls.autoFire)) return;
  const spec = getFpsWeaponSpec(self.weapon);
  const cp = Math.cos(self.pitch);
  const dx = Math.sin(self.yaw) * cp;
  const dy = Math.sin(self.pitch);
  const dz = Math.cos(self.yaw) * cp;

  if (controls.autoFire) {
    const hit = raycastFpsShotInto(
      self.x, self.y + self.eyeHeight, self.z, dx, dy, dz, spec.rangeM, self.id, self.team, st.combatants, RAY_HIT_SCRATCH,
    );
    if (hit.targetId) {
      input.fireHeld = true;
      input.fireJustPressed = true;
    }
  }

  if (controls.aimAssist && (Math.abs(input.lookDeltaX) > 1e-4 || Math.abs(input.moveX) > 0.1)) {
    let bestYawDiff = 0.085;
    let pullYaw = 0;
    for (let i = 1; i < st.combatants.length; i += 1) {
      const e = st.combatants[i]!;
      if (!e.alive || (self.team !== "ffa" && e.team === self.team)) continue;
      const desired = Math.atan2(e.x - self.x, e.z - self.z);
      let diff = desired - self.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) < bestYawDiff) {
        bestYawDiff = Math.abs(diff);
        pullYaw = diff;
      }
    }
    if (pullYaw !== 0) {
      self.yaw += pullYaw * Math.min(0.35, dt * 4.2);
    }
  }
}
