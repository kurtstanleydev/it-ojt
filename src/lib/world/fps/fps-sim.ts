import { computeFpsBotInputInto } from "@/lib/world/fps/fps-bot-ai";
import {
  applyMobileAimAssist,
  collectFpsPickups,
  fireCombatantWeapon,
  handleFpsKill,
} from "@/lib/world/fps/fps-combat";
import {
  FPS_DEATHMAP_PICKUPS,
  FPS_DEATHMAP_SPAWNS,
} from "@/lib/world/fps/fps-deathmap-layout";
import {
  FPS_MAX_PITCH,
  FPS_STAND_EYE,
  stepCombatantPhysics,
} from "@/lib/world/fps/fps-physics";
import type {
  FpsCombatantState,
  FpsControlSettings,
  FpsImpactVisual,
  FpsInputState,
  FpsKillFeedEntry,
  FpsLiveFrame,
  FpsLoadout,
  FpsMatchConfig,
  FpsMatchPhase,
  FpsPickupState,
  FpsPrimaryWeaponId,
  FpsRealtimeFireEvent,
  FpsRealtimeLeaveEvent,
  FpsRealtimeMoveEvent,
  FpsSoundCue,
  FpsTeamId,
  FpsTracerVisual,
  FpsWeaponId,
} from "@/lib/world/fps/fps-types";
import { FPS_PRIMARY_WEAPON_IDS, getFpsWeaponSpec } from "@/lib/world/fps/fps-weapons";

export interface FpsMatchState {
  config: FpsMatchConfig;
  phase: FpsMatchPhase;
  countdownSec: number;
  timeRemainingSec: number;
  roundNumber: number;
  roundResetTimer: number;
  alphaScore: number;
  bravoScore: number;
  winnerLabel: string | null;
  combatants: FpsCombatantState[];
  pickups: FpsPickupState[];
  tracers: FpsTracerVisual[];
  impacts: FpsImpactVisual[];
  killFeed: FpsKillFeedEntry[];
  cues: FpsSoundCue[];
  hitMarkerTimer: number;
  hitMarkerHeadshot: boolean;
  hitMarkerKill: boolean;
  killBannerText: string | null;
  killBannerTimer: number;
  scavengerText: string | null;
  pointerLocked: boolean;
  nextFxId: number;
  pendingLocalFire: FpsRealtimeFireEvent | null;
}

const BOT_NAMES = [
  "Kuya Ghost", "Tactical Carlo", "Sniper JM", "Clutch Miko",
  "Bantay Ace", "Flick Nico", "Lodi Ken",
];

const BOT_INPUT_SCRATCH: FpsInputState = {
  moveX: 0, moveZ: 0, lookDeltaX: 0, lookDeltaY: 0,
  jumpPressed: false, jumpHeld: false, crouchHeld: false,
  fireHeld: false, fireJustPressed: false, scopePressed: false,
  reloadPressed: false, switchSlot: 0, quickSwitchPressed: false,
};

export function createDefaultFpsConfig(mode: FpsMatchConfig["mode"] = "ffa"): FpsMatchConfig {
  return {
    mode,
    ruleset: "deathmatch",
    difficulty: "veteran",
    botCount: mode === "1v1" ? 1 : mode === "tdm" ? 7 : 5,
    targetScore: mode === "1v1" ? 10 : mode === "tdm" ? 30 : 20,
    timeLimitSec: mode === "1v1" ? 180 : mode === "tdm" ? 300 : 240,
    loadout: { primary: "ak47", secondary: "deagle" },
  };
}

function pickSpawn(team: FpsTeamId, combatants: readonly FpsCombatantState[], fallbackIdx: number) {
  const candidates =
    team === "ffa" ? FPS_DEATHMAP_SPAWNS : FPS_DEATHMAP_SPAWNS.filter((s) => s.team === team);
  const fallback = candidates[fallbackIdx % candidates.length] ?? FPS_DEATHMAP_SPAWNS[0]!;
  if (combatants.length === 0) return fallback;
  let best = fallback;
  let bestMinDistSq = -1;
  for (let i = 0; i < candidates.length; i += 1) {
    const sp = candidates[i]!;
    let nearestAnySq = Infinity;
    for (let j = 0; j < combatants.length; j += 1) {
      const c = combatants[j]!;
      if (!c.alive) continue;
      const dSq = (sp.x - c.x) ** 2 + (sp.z - c.z) ** 2;
      if (dSq < nearestAnySq) nearestAnySq = dSq;
    }
    if (nearestAnySq > bestMinDistSq) {
      bestMinDistSq = nearestAnySq;
      best = sp;
    }
  }
  return best;
}

function buildFreshAmmoMap(): Record<FpsWeaponId, { mag: number; reserve: number }> {
  return {
    knife: { mag: 0, reserve: 0 },
    deagle: { mag: getFpsWeaponSpec("deagle").magSize, reserve: getFpsWeaponSpec("deagle").reserveAmmo },
    ak47: { mag: getFpsWeaponSpec("ak47").magSize, reserve: getFpsWeaponSpec("ak47").reserveAmmo },
    m4a1: { mag: getFpsWeaponSpec("m4a1").magSize, reserve: getFpsWeaponSpec("m4a1").reserveAmmo },
    mp5: { mag: getFpsWeaponSpec("mp5").magSize, reserve: getFpsWeaponSpec("mp5").reserveAmmo },
    shotgun: { mag: getFpsWeaponSpec("shotgun").magSize, reserve: getFpsWeaponSpec("shotgun").reserveAmmo },
    awp: { mag: getFpsWeaponSpec("awp").magSize, reserve: getFpsWeaponSpec("awp").reserveAmmo },
  };
}

function createCombatant(
  id: string, name: string, isSelf: boolean, isBot: boolean,
  team: FpsTeamId, loadout: FpsLoadout, spawnIdx: number,
  existing: readonly FpsCombatantState[] = [],
): FpsCombatantState {
  const sp = pickSpawn(team, existing, spawnIdx);
  const spec = getFpsWeaponSpec(loadout.primary);
  return {
    id, name, isSelf, isBot, team,
    x: sp.x, y: sp.y, z: sp.z, vx: 0, vy: 0, vz: 0,
    yaw: sp.yaw, pitch: 0, eyeHeight: FPS_STAND_EYE,
    crouching: false, grounded: true, coyoteTimer: 0, jumpBufferTimer: 0,
    hp: 100, maxHp: 100, armor: 50, alive: true,
    respawnTimer: 0, spawnShieldTimer: 1.5,
    weapon: loadout.primary, prevWeapon: loadout.secondary, loadout: { ...loadout },
    ammoInMag: spec.magSize, ammoReserve: spec.reserveAmmo,
    ammoByWeapon: buildFreshAmmoMap(),
    fireCooldown: 0, fireBufferTimer: 0, equipTimer: spec.equipSec, reloadTimer: 0, reloadStagePlayed: 0, scoped: false,
    recoilPitch: 0, recoilYaw: 0, sprayIndex: 0, sprayResetTimer: 0, spreadBloom: 0, shotSeq: 0,
    kills: 0, deaths: 0, headshots: 0, streak: 0,
    hitFlashTimer: 0, hurtFlinchTimer: 0, deathAnimTimer: 0, muzzleFlashTimer: 0,
    hurtAngleRad: 0, hurtIndicatorTimer: 0, scavengerBannerTimer: 0,
    walkPhase: 0, aiTargetWaypoint: -1, aiStrafeDir: 1,
    aiStrafeTimer: 0.7, aiReactionTimer: 0.25, aiBurstTimer: 0, aiLastSeenTargetId: null,
  };
}

export function createFpsMatchState(
  config: FpsMatchConfig, selfId: string, selfName: string,
): FpsMatchState {
  const targetScore =
    config.mode === "1v1" && config.ruleset === "elimination" ? 7 : config.targetScore;
  const normalized: FpsMatchConfig = { ...config, targetScore };
  const selfTeam: FpsTeamId = normalized.mode === "ffa" ? "ffa" : "alpha";
  const combatants: FpsCombatantState[] = [
    createCombatant(selfId, selfName, true, false, selfTeam, normalized.loadout, 0),
  ];

  const botCount = normalized.mode === "1v1" ? 1 : Math.max(1, Math.min(7, normalized.botCount));
  for (let i = 0; i < botCount; i += 1) {
    const team: FpsTeamId =
      normalized.mode === "ffa" ? "ffa" : normalized.mode === "1v1" ? "bravo" : i % 2 === 0 ? "bravo" : "alpha";
    const primary: FpsPrimaryWeaponId =
      FPS_PRIMARY_WEAPON_IDS[i % FPS_PRIMARY_WEAPON_IDS.length] ?? "ak47";
    combatants.push(
      createCombatant(`bot-${i + 1}`, BOT_NAMES[i % BOT_NAMES.length] ?? `Bot ${i + 1}`, false, true, team, { primary, secondary: "deagle" }, i + 1, combatants),
    );
  }

  return {
    config: normalized,
    phase: "countdown",
    countdownSec: 2.2,
    timeRemainingSec: normalized.timeLimitSec,
    roundNumber: 1,
    roundResetTimer: 0,
    alphaScore: 0,
    bravoScore: 0,
    winnerLabel: null,
    combatants,
    pickups: FPS_DEATHMAP_PICKUPS.map((p) => ({ ...p, available: true, respawnTimer: 0 })),
    tracers: [],
    impacts: [],
    killFeed: [],
    cues: [{ kind: "round_start" }],
    hitMarkerTimer: 0,
    hitMarkerHeadshot: false,
    hitMarkerKill: false,
    killBannerText: null,
    killBannerTimer: 0,
    scavengerText: null,
    pointerLocked: false,
    nextFxId: 1,
    pendingLocalFire: null,
  };
}

export function equipFpsWeapon(c: FpsCombatantState, nextWeapon: FpsWeaponId, refill = false): void {
  if (c.weapon === nextWeapon && !refill) return;
  // Persist current weapon ammo before switching (prevents quick-switch infinite reload exploit!)
  c.ammoByWeapon[c.weapon] = { mag: c.ammoInMag, reserve: c.ammoReserve };
  if (c.weapon !== nextWeapon) c.prevWeapon = c.weapon;
  c.weapon = nextWeapon;
  c.scoped = false;
  c.reloadTimer = 0;
  c.reloadStagePlayed = 0;
  c.fireBufferTimer = 0;
  c.recoilPitch = 0;
  c.recoilYaw = 0;
  c.sprayIndex = 0;
  c.sprayResetTimer = 0;
  const spec = getFpsWeaponSpec(nextWeapon);
  c.equipTimer = spec.equipSec;
  c.fireCooldown = Math.min(0.18, spec.equipSec * 0.55);
  if (refill) {
    c.ammoByWeapon[nextWeapon] = { mag: spec.magSize, reserve: spec.reserveAmmo };
  }
  const saved = c.ammoByWeapon[nextWeapon];
  c.ammoInMag = saved ? saved.mag : spec.magSize;
  c.ammoReserve = saved ? saved.reserve : spec.reserveAmmo;
}

export function setSelfFpsLoadout(st: FpsMatchState, primary: FpsPrimaryWeaponId): void {
  const self = st.combatants[0];
  if (!self) return;
  st.config.loadout = { ...st.config.loadout, primary };
  self.loadout.primary = primary;
  equipFpsWeapon(self, primary, true);
}

function respawnCombatant(st: FpsMatchState, c: FpsCombatantState, idx: number): void {
  const sp = pickSpawn(c.team, st.combatants, idx + st.roundNumber);
  c.x = sp.x; c.y = sp.y; c.z = sp.z;
  c.vx = 0; c.vy = 0; c.vz = 0;
  c.yaw = sp.yaw; c.pitch = 0;
  c.crouching = false; c.grounded = true;
  c.hp = c.maxHp; c.armor = 50; c.alive = true;
  c.respawnTimer = 0; c.spawnShieldTimer = 1.5; c.deathAnimTimer = 0; c.hurtFlinchTimer = 0;
  c.scoped = false; c.reloadTimer = 0; c.reloadStagePlayed = 0; c.fireCooldown = 0.2; c.fireBufferTimer = 0;
  c.recoilPitch = 0; c.recoilYaw = 0; c.sprayIndex = 0; c.sprayResetTimer = 0; c.spreadBloom = 0;
  c.ammoByWeapon = buildFreshAmmoMap();
  const spec = getFpsWeaponSpec(c.loadout.primary);
  c.weapon = c.loadout.primary;
  c.equipTimer = spec.equipSec;
  c.ammoInMag = spec.magSize;
  c.ammoReserve = spec.reserveAmmo;
}

export function stepFpsMatch(
  st: FpsMatchState, selfInput: FpsInputState, controls: FpsControlSettings, dt: number, isTouchDevice = false,
): void {
  const cDt = Math.min(0.05, Math.max(0.001, dt));
  st.cues.length = 0;
  st.pendingLocalFire = null;

  if (st.hitMarkerTimer > 0) st.hitMarkerTimer = Math.max(0, st.hitMarkerTimer - cDt);
  if (st.killBannerTimer > 0) {
    st.killBannerTimer = Math.max(0, st.killBannerTimer - cDt);
    if (st.killBannerTimer === 0) st.killBannerText = null;
  }
  for (let i = st.tracers.length - 1; i >= 0; i -= 1) {
    st.tracers[i]!.ttl -= cDt;
    if (st.tracers[i]!.ttl <= 0) st.tracers.splice(i, 1);
  }
  for (let i = st.impacts.length - 1; i >= 0; i -= 1) {
    st.impacts[i]!.ttl -= cDt;
    if (st.impacts[i]!.ttl <= 0) st.impacts.splice(i, 1);
  }
  for (let i = st.killFeed.length - 1; i >= 0; i -= 1) {
    st.killFeed[i]!.ttl -= cDt;
    if (st.killFeed[i]!.ttl <= 0) st.killFeed.splice(i, 1);
  }

  if (st.phase === "finished") return;
  if (st.phase === "countdown") {
    for (let i = 0; i < st.combatants.length; i += 1) {
      const c = st.combatants[i]!;
      if (c.equipTimer > 0) c.equipTimer = Math.max(0, c.equipTimer - cDt);
    }
    st.countdownSec -= cDt;
    if (st.countdownSec <= 0) {
      st.countdownSec = 0;
      st.phase = "playing";
      st.cues.push({ kind: "round_start" });
    }
    return;
  }
  if (st.phase === "round_end") {
    st.roundResetTimer -= cDt;
    if (st.roundResetTimer <= 0) {
      st.roundNumber += 1;
      st.phase = "countdown";
      st.countdownSec = 1.6;
      for (let i = 0; i < st.combatants.length; i += 1) respawnCombatant(st, st.combatants[i]!, i);
      st.cues.push({ kind: "round_start" });
    }
    return;
  }

  st.timeRemainingSec = Math.max(0, st.timeRemainingSec - cDt);
  if (st.timeRemainingSec <= 0) {
    st.phase = "finished";
    const sorted = [...st.combatants].sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);
    st.winnerLabel =
      st.config.mode === "tdm"
        ? st.alphaScore >= st.bravoScore ? "Team Alpha Wins!" : "Team Bravo Wins!"
        : `${sorted[0]?.name ?? "Player"} Wins!`;
    st.cues.push({ kind: "victory" });
    return;
  }

  for (let i = 0; i < st.pickups.length; i += 1) {
    const pk = st.pickups[i]!;
    if (!pk.available) {
      pk.respawnTimer -= cDt;
      if (pk.respawnTimer <= 0) { pk.available = true; pk.respawnTimer = 0; }
    }
  }

  for (let i = 0; i < st.combatants.length; i += 1) {
    const c = st.combatants[i]!;
    if (c.hitFlashTimer > 0) c.hitFlashTimer = Math.max(0, c.hitFlashTimer - cDt);
    if (c.hurtFlinchTimer > 0) c.hurtFlinchTimer = Math.max(0, c.hurtFlinchTimer - cDt);
    if (c.deathAnimTimer > 0) c.deathAnimTimer = Math.max(0, c.deathAnimTimer - cDt);
    if (c.muzzleFlashTimer > 0) c.muzzleFlashTimer = Math.max(0, c.muzzleFlashTimer - cDt);
    if (c.hurtIndicatorTimer > 0) c.hurtIndicatorTimer = Math.max(0, c.hurtIndicatorTimer - cDt);
    if (c.scavengerBannerTimer > 0) {
      c.scavengerBannerTimer = Math.max(0, c.scavengerBannerTimer - cDt);
      if (c.scavengerBannerTimer === 0 && c.isSelf) st.scavengerText = null;
    }

    if (!c.alive) {
      if (st.config.ruleset === "deathmatch") {
        c.respawnTimer -= cDt;
        if (c.respawnTimer <= 0) respawnCombatant(st, c, i);
      }
      continue;
    }

    if (c.spawnShieldTimer > 0) c.spawnShieldTimer = Math.max(0, c.spawnShieldTimer - cDt);
    if (c.fireCooldown > 0) c.fireCooldown = Math.max(0, c.fireCooldown - cDt);
    if (c.fireBufferTimer > 0) c.fireBufferTimer = Math.max(0, c.fireBufferTimer - cDt);
    if (c.equipTimer > 0) c.equipTimer = Math.max(0, c.equipTimer - cDt);

    const activeSpec = getFpsWeaponSpec(c.weapon);
    if (c.sprayResetTimer > 0) {
      c.sprayResetTimer = Math.max(0, c.sprayResetTimer - cDt);
      if (c.sprayResetTimer === 0) c.sprayIndex = 0;
    }
    const recRate = c.sprayResetTimer > 0 ? activeSpec.recoilRecoveryRate * 0.2 : activeSpec.recoilRecoveryRate;
    c.recoilPitch = Math.max(0, c.recoilPitch - recRate * cDt);
    if (Math.abs(c.recoilYaw) <= recRate * 0.65 * cDt) c.recoilYaw = 0;
    else c.recoilYaw -= Math.sign(c.recoilYaw) * recRate * 0.65 * cDt;
    c.spreadBloom = Math.max(0, c.spreadBloom - cDt * 0.095);

    if (c.reloadTimer > 0) {
      c.reloadTimer -= cDt;
      const prog = 1 - Math.max(0, c.reloadTimer) / Math.max(0.1, activeSpec.reloadSec);
      if (c.isSelf) {
        if (prog >= 0.18 && c.reloadStagePlayed < 1) {
          c.reloadStagePlayed = 1;
          st.cues.push({ kind: "reload_mag_out", weapon: c.weapon });
        } else if (prog >= 0.56 && c.reloadStagePlayed < 2) {
          c.reloadStagePlayed = 2;
          st.cues.push({ kind: "reload_mag_in", weapon: c.weapon });
        } else if (prog >= 0.82 && c.reloadStagePlayed < 3) {
          c.reloadStagePlayed = 3;
          st.cues.push({ kind: "reload_bolt", weapon: c.weapon });
        }
      }
      if (c.reloadTimer <= 0) {
        c.reloadTimer = 0;
        c.reloadStagePlayed = 0;
        const take = Math.min(activeSpec.magSize - c.ammoInMag, c.ammoReserve);
        c.ammoInMag += take;
        c.ammoReserve -= take;
        c.ammoByWeapon[c.weapon] = { mag: c.ammoInMag, reserve: c.ammoReserve };
      }
    }

    if (!c.isSelf && !c.isBot) continue;

    let inp: FpsInputState;
    if (c.isSelf) {
      inp = selfInput;
      applyMobileAimAssist(st, c, inp, controls, cDt, isTouchDevice);
    } else {
      computeFpsBotInputInto(c, st.combatants, st.pickups, st.config.difficulty, cDt, BOT_INPUT_SCRATCH);
      inp = BOT_INPUT_SCRATCH;
    }

    // CS/Valorant pull-down recoil compensation: pulling down cancels recoilPitch directly
    // without over-dipping base pitch once the player stops firing.
    let remLookY = inp.lookDeltaY;
    if (remLookY < 0 && c.recoilPitch > 0) {
      const cancelY = Math.min(c.recoilPitch, -remLookY);
      c.recoilPitch -= cancelY;
      remLookY += cancelY;
    }
    let remLookX = inp.lookDeltaX;
    if (remLookX !== 0 && c.recoilYaw !== 0 && Math.sign(remLookX) !== Math.sign(c.recoilYaw)) {
      const cancelX = Math.min(Math.abs(c.recoilYaw), Math.abs(remLookX));
      c.recoilYaw -= Math.sign(c.recoilYaw) * cancelX;
      remLookX -= Math.sign(remLookX) * cancelX;
    }
    c.yaw += remLookX;
    c.pitch = Math.max(-FPS_MAX_PITCH, Math.min(FPS_MAX_PITCH, c.pitch + remLookY));

    const prevW = c.weapon;
    if (inp.switchSlot === 1) equipFpsWeapon(c, c.loadout.primary);
    else if (inp.switchSlot === 2) equipFpsWeapon(c, c.loadout.secondary);
    else if (inp.switchSlot === 3) equipFpsWeapon(c, "knife");
    else if (inp.quickSwitchPressed) equipFpsWeapon(c, c.prevWeapon);
    if (c.isSelf && c.weapon !== prevW) st.cues.push({ kind: "equip", weapon: c.weapon });

    const spec = getFpsWeaponSpec(c.weapon);
    if (inp.scopePressed && !spec.isMelee) c.scoped = !c.scoped;
    if (inp.reloadPressed && !spec.isMelee && c.reloadTimer <= 0 && c.ammoInMag < spec.magSize && c.ammoReserve > 0) {
      c.reloadTimer = spec.reloadSec;
      c.reloadStagePlayed = 0;
      c.scoped = false;
    }

    if (inp.fireJustPressed) c.fireBufferTimer = 0.13;

    stepCombatantPhysics(c, inp.moveX, inp.moveZ, inp.jumpPressed, inp.crouchHeld, spec.moveSpeedMult, cDt);
    const wantsFire = spec.automatic
      ? inp.fireHeld || c.fireBufferTimer > 0
      : inp.fireJustPressed || c.fireBufferTimer > 0;
    if (wantsFire && c.fireCooldown <= 0 && c.reloadTimer <= 0) {
      c.fireBufferTimer = 0;
      fireCombatantWeapon(st, c);
    }
    collectFpsPickups(st, c);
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
    if (!remote) {
      const botIdx = st.combatants.findIndex((c) => c.isBot);
      const created = createCombatant(ev.userId, ev.name, false, false, ev.team, { primary: "ak47", secondary: "deagle" }, st.combatants.length);
      if (botIdx >= 1) st.combatants[botIdx] = created;
      else st.combatants.push(created);
      remote = created;
    }
    remote.x = ev.x; remote.y = ev.y; remote.z = ev.z;
    remote.yaw = ev.yaw; remote.pitch = ev.pitch;
    remote.crouching = ev.crouching; remote.weapon = ev.weapon;
    remote.alive = ev.alive; remote.hp = ev.hp; remote.armor = ev.armor;
    return;
  }
  st.tracers.push({
    id: st.nextFxId++, x0: ev.x0, y0: ev.y0, z0: ev.z0, x1: ev.x1, y1: ev.y1, z1: ev.z1,
    ttl: ev.weapon === "awp" ? 0.16 : 0.08, maxTtl: ev.weapon === "awp" ? 0.16 : 0.08,
    isSniper: ev.weapon === "awp", isHeadshot: Boolean(ev.headshot),
  });
  const self = st.combatants[0];
  if (self && ev.hitUserId === self.id && ev.damage && self.alive && self.spawnShieldTimer <= 0) {
    const attacker = st.combatants.find((c) => c.id === ev.userId);
    self.hp = Math.max(0, self.hp - ev.damage);
    self.hurtIndicatorTimer = 0.65;
    if (attacker) self.hurtAngleRad = Math.atan2(attacker.x - self.x, attacker.z - self.z) - self.yaw;
    st.cues.push({ kind: "hurt" });
    if (self.hp <= 0 && attacker) handleFpsKill(st, attacker, self, ev.weapon, Boolean(ev.headshot));
  }
}

export function snapshotFpsFrame(st: FpsMatchState): FpsLiveFrame {
  const self = st.combatants[0]!;
  return {
    active: true, config: st.config, phase: st.phase, countdownSec: st.countdownSec,
    timeRemainingSec: st.timeRemainingSec, roundNumber: st.roundNumber,
    alphaScore: st.alphaScore, bravoScore: st.bravoScore, winnerLabel: st.winnerLabel,
    self: { ...self }, combatants: st.combatants.map((c) => ({ ...c })),
    pickups: st.pickups.map((p) => ({ ...p })), tracers: [...st.tracers],
    impacts: [...st.impacts], killFeed: [...st.killFeed],
    hitMarkerTimer: st.hitMarkerTimer, hitMarkerHeadshot: st.hitMarkerHeadshot,
    hitMarkerKill: st.hitMarkerKill,
    killBannerText: st.killBannerText, killBannerTimer: st.killBannerTimer,
    scavengerText: st.scavengerText,
    pointerLocked: st.pointerLocked, cues: [...st.cues],
  };
}
