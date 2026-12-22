import { getActiveFpsMap } from "@/lib/world/fps/fps-maps";
import { hasFpsLineOfSight } from "@/lib/world/fps/fps-physics";
import type {
  FpsBotDifficulty,
  FpsCombatantState,
  FpsInputState,
  FpsPickupState,
} from "@/lib/world/fps/fps-types";

interface BotDifficultyProfile {
  readonly reactionSec: number;
  readonly turnSpeed: number;
  readonly aimJitterRad: number;
  readonly fireHoldRatio: number;
  readonly maxEngageDist: number;
  readonly strafeSwitchSec: number;
}

const BOT_PROFILES: Readonly<Record<FpsBotDifficulty, BotDifficultyProfile>> = {
  rookie: {
    reactionSec: 0.48,
    turnSpeed: 5.2,
    aimJitterRad: 0.088,
    fireHoldRatio: 0.55,
    maxEngageDist: 44,
    strafeSwitchSec: 1.35,
  },
  veteran: {
    reactionSec: 0.26,
    turnSpeed: 8.4,
    aimJitterRad: 0.044,
    fireHoldRatio: 0.78,
    maxEngageDist: 62,
    strafeSwitchSec: 0.85,
  },
  global: {
    reactionSec: 0.13,
    turnSpeed: 12.6,
    aimJitterRad: 0.02,
    fireHoldRatio: 0.92,
    maxEngageDist: 78,
    strafeSwitchSec: 0.55,
  },
};

function wrapAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

function findNearestWaypoint(x: number, z: number): number {
  const waypoints = getActiveFpsMap().waypoints;
  let best = 0;
  let bestSq = Infinity;
  for (let i = 0; i < waypoints.length; i += 1) {
    const wp = waypoints[i]!;
    const dSq = (wp.x - x) ** 2 + (wp.z - z) ** 2;
    if (dSq < bestSq) {
      bestSq = dSq;
      best = i;
    }
  }
  return best;
}

/**
 * Populates a zero-GC `FpsInputState` for an AI combatant based on difficulty,
 * line-of-sight targets, waypoint graph navigation, and tactical strafing.
 */
export function computeFpsBotInputInto(
  bot: FpsCombatantState,
  combatants: readonly FpsCombatantState[],
  pickups: readonly FpsPickupState[],
  difficulty: FpsBotDifficulty,
  dt: number,
  out: FpsInputState,
): void {
  out.moveX = 0;
  out.moveZ = 0;
  out.lookDeltaX = 0;
  out.lookDeltaY = 0;
  out.jumpPressed = false;
  out.jumpHeld = false;
  out.sprintHeld = false;
  out.crouchHeld = false;
  out.fireHeld = false;
  out.fireJustPressed = false;
  out.scopePressed = false;
  out.reloadPressed = false;
  out.throwHePressed = false;
  out.throwFlashPressed = false;
  out.switchSlot = 0;
  out.quickSwitchPressed = false;

  if (!bot.alive) return;
  if (bot.blindTimer > 0) {
    out.moveX = bot.aiStrafeDir * 0.55;
    out.moveZ = -0.3;
    return;
  }

  const prof = BOT_PROFILES[difficulty];
  const eyeY = bot.y + bot.eyeHeight;

  // Reload automatically when mag is dry
  if (bot.ammoInMag <= 0 && bot.reloadTimer <= 0 && bot.weapon !== "knife") {
    out.reloadPressed = true;
  }

  // 1. Acquire nearest genuinely visible enemy (using exact posture aimY so bots never shoot through crouch cover!)
  let target: FpsCombatantState | null = null;
  let targetAimY = 1.2;
  let bestDistSq = prof.maxEngageDist * prof.maxEngageDist;
  for (let i = 0; i < combatants.length; i += 1) {
    const c = combatants[i]!;
    if (!c.alive || c.id === bot.id) continue;
    if (bot.team !== "ffa" && c.team === bot.team) continue;
    const dx = c.x - bot.x;
    const dz = c.z - bot.z;
    const dSq = dx * dx + dz * dz;
    if (dSq >= bestDistSq) continue;
    const chestY = c.y + (c.crouching ? 0.86 : 1.2);
    const headY = c.y + (c.crouching ? 1.02 : 1.46);
    const canSeeChest = hasFpsLineOfSight(bot.x, eyeY, bot.z, c.x, chestY, c.z);
    const canSeeHead = !canSeeChest && hasFpsLineOfSight(bot.x, eyeY, bot.z, c.x, headY, c.z);
    if (canSeeChest || canSeeHead) {
      bestDistSq = dSq;
      target = c;
      targetAimY = canSeeHead ? headY : (difficulty === "global" && hasFpsLineOfSight(bot.x, eyeY, bot.z, c.x, headY, c.z) ? headY : chestY);
    }
  }

  if (target) {
    const dist = Math.sqrt(bestDistSq);
    if (bot.aiLastSeenTargetId !== target.id) {
      bot.aiLastSeenTargetId = target.id;
      bot.aiReactionTimer = prof.reactionSec;
    } else {
      bot.aiReactionTimer = Math.max(0, bot.aiReactionTimer - dt);
    }

    // Smoothly turn yaw & pitch toward verified visible target point (chest or exposed head)
    const aimY = targetAimY;
    const desiredYaw = Math.atan2(target.x - bot.x, target.z - bot.z);
    const desiredPitch = Math.atan2(aimY - eyeY, Math.max(0.5, dist));

    // Deterministic smooth aim sway (jitter scales by difficulty)
    const sway = Math.sin(bot.walkPhase * 1.9 + bot.id.length) * prof.aimJitterRad;
    const yawDiff = wrapAngle(desiredYaw + sway - bot.yaw);
    const pitchDiff = desiredPitch + sway * 0.45 - bot.pitch;
    const step = Math.min(1, prof.turnSpeed * dt);
    out.lookDeltaX = yawDiff * step;
    out.lookDeltaY = pitchDiff * step;

    // Tactical strafe-dueling + occasional crouch peek for Veteran/Global bots
    bot.aiStrafeTimer -= dt;
    if (bot.aiStrafeTimer <= 0) {
      bot.aiStrafeTimer = prof.strafeSwitchSec * (0.75 + Math.random() * 0.5);
      bot.aiStrafeDir = bot.aiStrafeDir === 1 ? -1 : 1;
    }
    out.moveX = bot.aiStrafeDir * (difficulty === "rookie" ? 0.45 : 0.85);
    out.moveZ = dist > 20 ? 0.65 : dist < 7 ? -0.55 : 0.1;
    if (difficulty !== "rookie" && dist > 10 && dist < 34 && bot.aiStrafeTimer < 0.24) {
      out.crouchHeld = true;
    }

    // Tactical HE grenade lob on Veteran/Global when enemy is mid-range
    if (
      difficulty !== "rookie" &&
      bot.heGrenades > 0 &&
      dist > 11 &&
      dist < 28 &&
      bot.aiReactionTimer <= 0 &&
      Math.abs(yawDiff) < 0.16 &&
      Math.random() < dt * (difficulty === "global" ? 0.32 : 0.16)
    ) {
      out.throwHePressed = true;
    }

    // Switch to sidearm mid-duel if primary mag runs dry instead of standing still reloading
    const secAmmo = bot.ammoByWeapon[bot.loadout.secondary];
    if (bot.ammoInMag <= 0 && bot.weapon === bot.loadout.primary && secAmmo && secAmmo.mag > 0) {
      out.reloadPressed = false;
      out.switchSlot = 2;
    }

    // Burst fire when aligned and reaction elapsed
    bot.aiBurstTimer += dt;
    const burstCycle = bot.aiBurstTimer % 0.65;
    if (
      bot.aiReactionTimer <= 0 &&
      Math.abs(yawDiff) < 0.22 &&
      burstCycle < 0.65 * prof.fireHoldRatio
    ) {
      out.fireHeld = true;
      out.fireJustPressed = bot.fireCooldown <= 0;
    }
    return;
  }

  bot.aiLastSeenTargetId = null;

  // 1b. Rear-damage awareness: turn quickly toward attacker when hit from behind
  if (bot.hurtIndicatorTimer > 0.35 && difficulty !== "rookie") {
    const turnDiff = wrapAngle(bot.hurtAngleRad);
    out.lookDeltaX = turnDiff * Math.min(1, prof.turnSpeed * 1.15 * dt);
    out.moveX = bot.aiStrafeDir * 0.7;
    return;
  }

  // 2. Patrol / flank via waypoint graph (or seek nearby medkit/armor/ammo when low)
  let goalX = 0;
  let goalZ = 0;
  let seekingPickup = false;
  const needHp = bot.hp < 55;
  const needArmor = bot.armor < 25;
  const needAmmo = bot.ammoReserve < 15 && bot.weapon !== "knife";
  if (needHp || needArmor || needAmmo) {
    for (let i = 0; i < pickups.length; i += 1) {
      const p = pickups[i]!;
      if (!p.available) continue;
      const matches =
        (needHp && p.kind === "medkit") ||
        (needArmor && p.kind === "armor") ||
        (needAmmo && p.kind === "ammo");
      if (matches) {
        const dSq = (p.x - bot.x) ** 2 + (p.z - bot.z) ** 2;
        if (dSq < 26 * 26) {
          goalX = p.x;
          goalZ = p.z;
          seekingPickup = true;
          break;
        }
      }
    }
  }

  if (!seekingPickup) {
    const waypoints = getActiveFpsMap().waypoints;
    if (bot.aiTargetWaypoint < 0 || bot.aiTargetWaypoint >= waypoints.length) {
      bot.aiTargetWaypoint = findNearestWaypoint(bot.x, bot.z);
    }
    let wp = waypoints[bot.aiTargetWaypoint]!;
    if ((wp.x - bot.x) ** 2 + (wp.z - bot.z) ** 2 < 2.6 * 2.6) {
      const nextList = wp.neighbors;
      const pickIdx = Math.floor(Math.random() * nextList.length);
      bot.aiTargetWaypoint = nextList[pickIdx] ?? 0;
      wp = waypoints[bot.aiTargetWaypoint]!;
    }
    goalX = wp.x;
    goalZ = wp.z;
  }

  const desiredYaw = Math.atan2(goalX - bot.x, goalZ - bot.z);
  const yawDiff = wrapAngle(desiredYaw - bot.yaw);
  out.lookDeltaX = yawDiff * Math.min(1, prof.turnSpeed * 0.75 * dt);
  out.lookDeltaY = -bot.pitch * Math.min(1, 5 * dt);
  out.moveZ = 0.92;
  out.sprintHeld = Math.abs(yawDiff) < 0.45;
  if (Math.hypot(bot.vx, bot.vz) < 0.7 && bot.grounded) {
    out.jumpPressed = true;
  }
}
