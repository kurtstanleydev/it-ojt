import { awardFpsMoney, getKillCashReward } from "@/lib/world/fps/fps-economy";
import {
  FPS_MAX_PITCH,
  raycastFpsShotInto,
  type FpsRayHit,
} from "@/lib/world/fps/fps-physics";
import { createCombatant, equipFpsWeapon, type FpsMatchState } from "@/lib/world/fps/fps-sim";
import type {
  FpsCombatantState,
  FpsControlSettings,
  FpsInputState,
  FpsRealtimeFireEvent,
  FpsRealtimeLeaveEvent,
  FpsRealtimeMoveEvent,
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
  weapon: FpsWeaponId | "hegrenade",
  headshot: boolean,
): void {
  victim.alive = false;
  victim.hp = 0;
  victim.deaths += 1;
  victim.streak = 0;
  victim.scoped = false;
  victim.deathAnimTimer = 0.48;
  victim.respawnTimer = st.config.ruleset === "elimination" ? 999 : 2.5;

  killer.kills += 1;
  killer.streak += 1;
  if (killer.streak > killer.bestStreak) killer.bestStreak = killer.streak;
  if (headshot) killer.headshots += 1;
  awardFpsMoney(killer, getKillCashReward(weapon, headshot));

  // Scavenger resupply: refund +1 full magazine to killer's active weapon reserve
  const killerSpec = getFpsWeaponSpec(killer.weapon);
  if (!killerSpec.isMelee && killerSpec.magSize > 0) {
    const cap = Math.round(killerSpec.reserveAmmo * 1.5);
    killer.ammoReserve = Math.min(cap, killer.ammoReserve + killerSpec.magSize);
    killer.ammoByWeapon[killer.weapon] = { mag: killer.ammoInMag, reserve: killer.ammoReserve };
    if (killer.isSelf) {
      killer.scavengerBannerTimer = 1.35;
      st.scavengerText = `+${killerSpec.magSize} ${killerSpec.shortName} AMMO`;
    }
  }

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
    st.hitMarkerTimer = 0.28;
    st.hitMarkerHeadshot = headshot;
    st.hitMarkerKill = true;
    st.cues.push({ kind: "kill" });
    const streakText =
      killer.streak >= 6
        ? "GODLIKE!"
        : killer.streak === 5
          ? "RAMPAGE!"
          : killer.streak === 4
            ? "QUADRA KILL!"
            : killer.streak === 3
              ? "TRIPLE KILL!"
              : killer.streak === 2
                ? "DOUBLE KILL!"
                : headshot
                  ? "HEADSHOT!"
                  : "ELIMINATED";
    st.killBannerText = `${streakText} · ${victim.name}`;
    st.killBannerTimer = 2.1;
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
        c.reloadStagePlayed = 0;
        c.scoped = false;
      } else {
        // Zero-ammo auto-switch so the player is never stuck unable to shoot!
        const secId = c.loadout.secondary;
        const secAmmo = c.ammoByWeapon[secId];
        const canUseSec = c.weapon !== secId && secAmmo && secAmmo.mag + secAmmo.reserve > 0;
        equipFpsWeapon(c, canUseSec ? secId : "knife");
        if (c.isSelf) st.cues.push({ kind: "equip", weapon: c.weapon });
      }
      return;
    }
    c.ammoInMag -= 1;
    c.ammoByWeapon[c.weapon] = { mag: c.ammoInMag, reserve: c.ammoReserve };
  }

  c.fireCooldown = spec.fireIntervalSec;
  c.muzzleFlashTimer = 0.065;
  if (!spec.isMelee) c.radarPingTimer = 1.9;
  c.shotSeq += 1;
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
  const moveFactor = Math.min(1.25, speed / 7.2) + (c.grounded ? 0 : 0.85);
  const spread =
    (spec.baseSpreadRad + spec.moveSpreadRad * moveFactor + c.spreadBloom) *
    (c.scoped ? 0.16 : c.crouching ? 0.65 : c.sprinting ? 1.45 : 1.0);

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
    const yaw = c.yaw + c.recoilYaw + rx;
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
        victim.hurtFlinchTimer = 0.18;
        victim.buyZoneLockTimer = 5.0;
        victim.inBuyZone = false;
        lastHitTargetId = victim.id;
        lastDamage += hpDmg;
        lastHeadshot = lastHeadshot || hit.headshot;

        if (c.isSelf) {
          st.hitMarkerTimer = 0.22;
          st.hitMarkerHeadshot = hit.headshot;
          st.hitMarkerKill = false;
          st.lastHitDamage = lastDamage;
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

  // Deterministic CS/Valorant-style spray pattern step (pulling down cancels recoilPitch directly!)
  const pat = spec.recoilPattern;
  const step = pat[Math.min(c.sprayIndex, pat.length - 1)] ?? [spec.recoilPitchRad, 0];
  c.recoilPitch = Math.min(spec.maxRecoilPitchRad, c.recoilPitch + step[0]);
  c.recoilYaw = Math.max(-0.14, Math.min(0.14, c.recoilYaw + step[1]));
  c.sprayIndex = Math.min(pat.length - 1, c.sprayIndex + 1);
  c.sprayResetTimer = 0.28;
  c.spreadBloom = Math.min(0.055, c.spreadBloom + spec.recoilPitchRad * 0.36);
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

export function collectFpsPickups(st: FpsMatchState, c: FpsCombatantState): void {
  for (let pIdx = 0; pIdx < st.pickups.length; pIdx += 1) {
    const pk = st.pickups[pIdx]!;
    if (!pk.available) continue;
    if ((pk.x - c.x) ** 2 + (pk.z - c.z) ** 2 > 2.89 || Math.abs(pk.y - c.y) > 1.8) continue;
    if (pk.kind === "medkit" && c.hp < c.maxHp) {
      c.hp = Math.min(c.maxHp, c.hp + 50);
      pk.available = false;
      pk.respawnTimer = 14;
      if (c.isSelf) st.cues.push({ kind: "pickup" });
    } else if (pk.kind === "armor" && c.armor < 100) {
      c.armor = 100;
      pk.available = false;
      pk.respawnTimer = 18;
      if (c.isSelf) st.cues.push({ kind: "pickup" });
    } else if (pk.kind === "awp" && c.weapon !== "awp") {
      c.loadout.primary = "awp";
      equipFpsWeapon(c, "awp", true);
      pk.available = false;
      pk.respawnTimer = 22;
      if (c.isSelf) st.cues.push({ kind: "pickup" });
    } else if (pk.kind === "ammo") {
      const pSpec = getFpsWeaponSpec(c.loadout.primary);
      const sSpec = getFpsWeaponSpec(c.loadout.secondary);
      const pCur = c.weapon === c.loadout.primary ? c.ammoReserve : (c.ammoByWeapon[c.loadout.primary]?.reserve ?? 0);
      const sCur = c.weapon === c.loadout.secondary ? c.ammoReserve : (c.ammoByWeapon[c.loadout.secondary]?.reserve ?? 0);
      if (pCur < pSpec.reserveAmmo || sCur < sSpec.reserveAmmo) {
        c.ammoByWeapon[c.loadout.primary] = {
          mag: c.weapon === c.loadout.primary ? c.ammoInMag : (c.ammoByWeapon[c.loadout.primary]?.mag ?? pSpec.magSize),
          reserve: pSpec.reserveAmmo,
        };
        c.ammoByWeapon[c.loadout.secondary] = {
          mag: c.weapon === c.loadout.secondary ? c.ammoInMag : (c.ammoByWeapon[c.loadout.secondary]?.mag ?? sSpec.magSize),
          reserve: sSpec.reserveAmmo,
        };
        if (c.weapon === c.loadout.primary) c.ammoReserve = pSpec.reserveAmmo;
        else if (c.weapon === c.loadout.secondary) c.ammoReserve = sSpec.reserveAmmo;
        pk.available = false;
        pk.respawnTimer = 12;
        if (c.isSelf) {
          c.scavengerBannerTimer = 1.35;
          st.scavengerText = "AMMO REFILLED";
          st.cues.push({ kind: "pickup" });
        }
      }
    }
  }
}

/** Smooth 60Hz exponential interpolation + capped velocity dead-reckoning for remote human teammates. */
export function stepRemoteFpsCombatant(st: FpsMatchState, c: FpsCombatantState, dt: number): void {
  c.netSilenceSec = (c.netSilenceSec ?? 0) + dt;
  if (c.netTargetX === undefined || c.netTargetY === undefined || c.netTargetZ === undefined) return;
  // Cap dead-reckoning extrapolation at 0.16s so packet jitter glides smoothly without wall-clipping
  if (c.netSilenceSec <= 0.16) {
    c.netTargetX += (c.netTargetVx ?? 0) * dt;
    c.netTargetZ += (c.netTargetVz ?? 0) * dt;
  }
  const posAlpha = 1 - Math.exp(-18 * dt);
  const rotAlpha = 1 - Math.exp(-22 * dt);
  const prevX = c.x;
  const prevZ = c.z;
  c.x += (c.netTargetX - c.x) * posAlpha;
  c.y += (c.netTargetY - c.y) * posAlpha;
  c.z += (c.netTargetZ - c.z) * posAlpha;

  let dYaw = (c.netTargetYaw ?? c.yaw) - c.yaw;
  while (dYaw > Math.PI) dYaw -= Math.PI * 2;
  while (dYaw < -Math.PI) dYaw += Math.PI * 2;
  c.yaw += dYaw * rotAlpha;
  c.pitch += ((c.netTargetPitch ?? c.pitch) - c.pitch) * rotAlpha;

  // Derive smooth local velocity & stride walkPhase so 3D opponent limbs animate fluidly at 60 FPS
  c.vx = (c.x - prevX) / Math.max(0.001, dt);
  c.vz = (c.z - prevZ) / Math.max(0.001, dt);
  const horizSpeed = Math.hypot(c.vx, c.vz);
  if (horizSpeed > 0.35 && c.alive) {
    c.walkPhase += Math.min(12, horizSpeed) * dt * 1.45;
  }
  // Auto-prune disconnected peers after 14s of silence
  if (c.netSilenceSec > 14) {
    const idx = st.combatants.indexOf(c);
    if (idx >= 1) st.combatants.splice(idx, 1);
  }
}

export function applyFpsRemoteEvent(
  st: FpsMatchState, ev: FpsRealtimeMoveEvent | FpsRealtimeFireEvent | FpsRealtimeLeaveEvent,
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
      const created = createCombatant(ev.userId, ev.name, false, false, ev.team, { primary: "ak47", secondary: "deagle" }, st.combatants.length, st.combatants);
      if (botIdx >= 1) st.combatants[botIdx] = created;
      else st.combatants.push(created);
      remote = created;
    }
    const jumpDistSq = (ev.x - remote.x) ** 2 + (ev.z - remote.z) ** 2;
    if (isNew || jumpDistSq > 56) {
      // Snap cleanly on initial join or respawn teleport
      remote.x = ev.x; remote.y = ev.y; remote.z = ev.z;
      remote.yaw = ev.yaw; remote.pitch = ev.pitch;
    }
    remote.netTargetX = ev.x; remote.netTargetY = ev.y; remote.netTargetZ = ev.z;
    remote.netTargetYaw = ev.yaw; remote.netTargetPitch = ev.pitch;
    remote.netTargetVx = ev.vx ?? 0; remote.netTargetVz = ev.vz ?? 0;
    remote.netSilenceSec = 0;
    remote.crouching = ev.crouching; remote.sprinting = Boolean(ev.sprinting);
    remote.weapon = ev.weapon;
    if (remote.alive && !ev.alive) remote.deathAnimTimer = 0.48;
    remote.alive = ev.alive; remote.hp = ev.hp; remote.armor = ev.armor;
    return;
  }
  st.tracers.push({
    id: st.nextFxId++, x0: ev.x0, y0: ev.y0, z0: ev.z0, x1: ev.x1, y1: ev.y1, z1: ev.z1,
    ttl: ev.weapon === "awp" || ev.weapon === "scout" ? 0.16 : 0.08,
    maxTtl: ev.weapon === "awp" || ev.weapon === "scout" ? 0.16 : 0.08,
    isSniper: ev.weapon === "awp" || ev.weapon === "scout", isHeadshot: Boolean(ev.headshot),
  });
  const attacker = st.combatants.find((c) => c.id === ev.userId);
  const self = st.combatants[0];
  if (attacker) {
    attacker.muzzleFlashTimer = 0.065;
    attacker.radarPingTimer = 1.9;
    if (self) {
      const dist = Math.hypot(attacker.x - self.x, attacker.z - self.z);
      if (dist < 65) {
        st.cues.push({ kind: "fire", weapon: ev.weapon, volume: Math.max(0.14, 1 - dist / 68) * 0.65 });
      }
    }
  }
  if (self && ev.hitUserId === self.id && ev.damage && self.alive && self.spawnShieldTimer <= 0) {
    self.hp = Math.max(0, self.hp - ev.damage);
    self.buyZoneLockTimer = 5.0;
    self.inBuyZone = false;
    self.hurtIndicatorTimer = 0.65;
    if (attacker) self.hurtAngleRad = Math.atan2(attacker.x - self.x, attacker.z - self.z) - self.yaw;
    st.cues.push({ kind: "hurt" });
    if (self.hp <= 0 && attacker) handleFpsKill(st, attacker, self, ev.weapon, Boolean(ev.headshot));
  }
}
