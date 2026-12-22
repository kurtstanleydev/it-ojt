import { computeFpsBotInputInto } from "@/lib/world/fps/fps-bot-ai";
import { applyMobileAimAssist, collectFpsPickups, fireCombatantWeapon } from "@/lib/world/fps/fps-combat";
import { applyFpsRemoteEvent, emitFpsMovementAudio, pickSafeFpsSpawn, stepRemoteFpsCombatant } from "@/lib/world/fps/fps-net";
export { applyFpsRemoteEvent };
import {
  awardFpsMoney,
  buyFpsItem,
  stepFpsGrenades,
  throwFpsGrenade,
} from "@/lib/world/fps/fps-economy";
import { getActiveFpsMap, isPointInFpsBuyZone, setActiveFpsMap } from "@/lib/world/fps/fps-maps";
import {
  FPS_MAX_PITCH,
  FPS_STAND_EYE,
  stepCombatantPhysics,
} from "@/lib/world/fps/fps-physics";
import type {
  FpsBuyItemId, FpsCombatantState, FpsControlSettings, FpsExplosionVisual,
  FpsGrenadeState, FpsImpactVisual, FpsInputState, FpsKillFeedEntry, FpsLiveFrame,
  FpsLoadout, FpsMatchConfig, FpsMatchPhase, FpsPickupState, FpsPrimaryWeaponId,
  FpsRealtimeFireEvent, FpsSoundCue, FpsTeamId, FpsTracerVisual, FpsWeaponId,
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
  grenades: FpsGrenadeState[];
  explosions: FpsExplosionVisual[];
  killFeed: FpsKillFeedEntry[];
  cues: FpsSoundCue[];
  hitMarkerTimer: number;
  hitMarkerHeadshot: boolean;
  hitMarkerKill: boolean;
  lastHitDamage: number;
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
  jumpPressed: false, jumpHeld: false, sprintHeld: false, crouchHeld: false,
  fireHeld: false, fireJustPressed: false, scopePressed: false,
  reloadPressed: false, throwHePressed: false, throwFlashPressed: false,
  switchSlot: 0, quickSwitchPressed: false,
};

export function createDefaultFpsConfig(mode: FpsMatchConfig["mode"] = "ffa"): FpsMatchConfig {
  return {
    mode,
    ruleset: "deathmatch",
    mapId: "cs_deathmap",
    difficulty: "veteran",
    botCount: mode === "1v1" ? 1 : mode === "tdm" ? 7 : 5,
    targetScore: mode === "1v1" ? 10 : mode === "tdm" ? 30 : 20,
    timeLimitSec: mode === "1v1" ? 180 : mode === "tdm" ? 300 : 240,
    loadout: { primary: "ak47", secondary: "deagle" },
  };
}

function buildFreshAmmoMap(): Record<FpsWeaponId, { mag: number; reserve: number }> {
  const m = (id: FpsWeaponId) => {
    const s = getFpsWeaponSpec(id);
    return { mag: s.magSize, reserve: s.reserveAmmo };
  };
  return {
    knife: m("knife"), usp: m("usp"), deagle: m("deagle"), ak47: m("ak47"), m4a1: m("m4a1"),
    famas: m("famas"), mp5: m("mp5"), p90: m("p90"), shotgun: m("shotgun"), scout: m("scout"), awp: m("awp"),
  };
}

export function createCombatant(
  id: string, name: string, isSelf: boolean, isBot: boolean,
  team: FpsTeamId, loadout: FpsLoadout, spawnIdx: number,
  existing: readonly FpsCombatantState[] = [],
  requireBuyZone = false,
): FpsCombatantState {
  const sp = pickSafeFpsSpawn(team, existing, spawnIdx, requireBuyZone);
  const spec = getFpsWeaponSpec(loadout.primary);
  return {
    id, name, isSelf, isBot, team,
    x: sp.x, y: sp.y, z: sp.z, vx: 0, vy: 0, vz: 0,
    yaw: sp.yaw, pitch: 0, eyeHeight: FPS_STAND_EYE,
    crouching: false, sprinting: false, grounded: true, coyoteTimer: 0, jumpBufferTimer: 0,
    hp: 100, maxHp: 100, armor: 50, money: 2400, moneyDeltaText: null, moneyDeltaTimer: 0,
    inBuyZone: isPointInFpsBuyZone(sp.x, sp.z, team), buyZoneLockTimer: 0,
    heGrenades: 1, flashbangs: 1, blindTimer: 0, alive: true,
    respawnTimer: 0, spawnShieldTimer: 1.5,
    weapon: loadout.primary, prevWeapon: loadout.secondary, loadout: { ...loadout },
    ammoInMag: spec.magSize, ammoReserve: spec.reserveAmmo,
    ammoByWeapon: buildFreshAmmoMap(),
    fireCooldown: 0, fireBufferTimer: 0, equipTimer: spec.equipSec, reloadTimer: 0, reloadStagePlayed: 0, scoped: false,
    recoilPitch: 0, recoilYaw: 0, sprayIndex: 0, sprayResetTimer: 0, spreadBloom: 0, shotSeq: 0,
    kills: 0, deaths: 0, headshots: 0, streak: 0, bestStreak: 0, radarPingTimer: 0,
    hitFlashTimer: 0, hurtFlinchTimer: 0, deathAnimTimer: 0, muzzleFlashTimer: 0,
    hurtAngleRad: 0, hurtIndicatorTimer: 0, scavengerBannerTimer: 0,
    walkPhase: 0, aiTargetWaypoint: -1, aiStrafeDir: 1,
    aiStrafeTimer: 0.7, aiReactionTimer: 0.25, aiBurstTimer: 0, aiLastSeenTargetId: null,
  };
}

export function createFpsMatchState(
  config: FpsMatchConfig, selfId: string, selfName: string,
): FpsMatchState {
  const map = setActiveFpsMap(config.mapId);
  const targetScore =
    config.mode === "1v1" && config.ruleset === "elimination" ? 7 : config.targetScore;
  const normalized: FpsMatchConfig = { ...config, mapId: map.id, targetScore };
  const startMoney = normalized.ruleset === "elimination" ? 1600 : 2400;
  const selfTeam: FpsTeamId = normalized.mode === "ffa" ? "ffa" : "alpha";
  const selfC = createCombatant(selfId, selfName, true, false, selfTeam, normalized.loadout, 0, [], true);
  selfC.money = startMoney;
  const combatants: FpsCombatantState[] = [selfC];

  const botCount = normalized.mode === "1v1" ? 1 : Math.max(1, Math.min(7, normalized.botCount));
  for (let i = 0; i < botCount; i += 1) {
    const team: FpsTeamId =
      normalized.mode === "ffa" ? "ffa" : normalized.mode === "1v1" ? "bravo" : i % 2 === 0 ? "bravo" : "alpha";
    const primary: FpsPrimaryWeaponId =
      FPS_PRIMARY_WEAPON_IDS[i % FPS_PRIMARY_WEAPON_IDS.length] ?? "ak47";
    combatants.push(
      createCombatant(`bot-${i + 1}`, BOT_NAMES[i % BOT_NAMES.length] ?? `Bot ${i + 1}`, false, true, team, { primary, secondary: "deagle" }, i + 1, combatants, true),
    );
  }

  return {
    config: normalized,
    phase: "countdown",
    countdownSec: 5.0,
    timeRemainingSec: normalized.timeLimitSec,
    roundNumber: 1,
    roundResetTimer: 0,
    alphaScore: 0,
    bravoScore: 0,
    winnerLabel: null,
    combatants,
    pickups: map.pickups.map((p) => ({ ...p, available: true, respawnTimer: 0 })),
    tracers: [],
    impacts: [],
    grenades: [],
    explosions: [],
    killFeed: [],
    cues: [{ kind: "round_start" }],
    hitMarkerTimer: 0,
    hitMarkerHeadshot: false,
    hitMarkerKill: false,
    lastHitDamage: 0,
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
  c.weapon = nextWeapon; c.scoped = false; c.reloadTimer = 0; c.reloadStagePlayed = 0;
  c.fireBufferTimer = 0; c.recoilPitch = 0; c.recoilYaw = 0; c.sprayIndex = 0; c.sprayResetTimer = 0;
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

export function buySelfFpsItem(st: FpsMatchState, itemId: FpsBuyItemId): { ok: boolean; reason?: string } {
  const self = st.combatants[0];
  if (!self) return { ok: false };
  return buyFpsItem(st, self, itemId);
}

function respawnCombatant(st: FpsMatchState, c: FpsCombatantState, idx: number): void {
  const sp = pickSafeFpsSpawn(c.team, st.combatants, idx + st.roundNumber, st.config.ruleset === "elimination");
  c.x = sp.x; c.y = sp.y; c.z = sp.z;
  c.vx = 0; c.vy = 0; c.vz = 0;
  c.yaw = sp.yaw; c.pitch = 0;
  c.crouching = false; c.sprinting = false; c.grounded = true;
  c.hp = c.maxHp; c.armor = 50; c.alive = true; c.blindTimer = 0; c.hurtIndicatorTimer = 0;
  c.buyZoneLockTimer = 0; c.inBuyZone = isPointInFpsBuyZone(sp.x, sp.z, c.team);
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
    // Classic CS 5-second Buy Freeze: look around, buy gear, switch weapons; movement & combat locked!
    const self = st.combatants[0];
    if (self && self.alive) {
      self.yaw += selfInput.lookDeltaX;
      self.pitch = Math.max(-FPS_MAX_PITCH, Math.min(FPS_MAX_PITCH, self.pitch + selfInput.lookDeltaY));
      const prevW = self.weapon;
      if (selfInput.switchSlot === 1) equipFpsWeapon(self, self.loadout.primary);
      else if (selfInput.switchSlot === 2) equipFpsWeapon(self, self.loadout.secondary);
      else if (selfInput.switchSlot === 3) equipFpsWeapon(self, "knife");
      else if (selfInput.quickSwitchPressed) equipFpsWeapon(self, self.prevWeapon);
      if (self.weapon !== prevW) st.cues.push({ kind: "equip", weapon: self.weapon });
    }
    for (let i = 0; i < st.combatants.length; i += 1) {
      const c = st.combatants[i]!;
      c.inBuyZone = c.alive && isPointInFpsBuyZone(c.x, c.z, c.team);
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
      st.countdownSec = 5.0;
      st.grenades.length = 0;
      for (let i = 0; i < st.combatants.length; i += 1) {
        const c = st.combatants[i]!;
        awardFpsMoney(c, c.alive ? 3250 : 1900);
        respawnCombatant(st, c, i);
      }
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

  stepFpsGrenades(st, cDt);

  for (let i = 0; i < st.combatants.length; i += 1) {
    const c = st.combatants[i]!;
    if (c.hitFlashTimer > 0) c.hitFlashTimer = Math.max(0, c.hitFlashTimer - cDt);
    if (c.hurtFlinchTimer > 0) c.hurtFlinchTimer = Math.max(0, c.hurtFlinchTimer - cDt);
    if (c.deathAnimTimer > 0) c.deathAnimTimer = Math.max(0, c.deathAnimTimer - cDt);
    if (c.muzzleFlashTimer > 0) c.muzzleFlashTimer = Math.max(0, c.muzzleFlashTimer - cDt);
    if (c.radarPingTimer > 0) c.radarPingTimer = Math.max(0, c.radarPingTimer - cDt);
    if (c.hurtIndicatorTimer > 0) c.hurtIndicatorTimer = Math.max(0, c.hurtIndicatorTimer - cDt);
    if (c.blindTimer > 0) c.blindTimer = Math.max(0, c.blindTimer - cDt);
    if (c.buyZoneLockTimer > 0) c.buyZoneLockTimer = Math.max(0, c.buyZoneLockTimer - cDt);
    c.inBuyZone = c.alive && c.buyZoneLockTimer <= 0 && isPointInFpsBuyZone(c.x, c.z, c.team);
    if (c.moneyDeltaTimer > 0) {
      c.moneyDeltaTimer = Math.max(0, c.moneyDeltaTimer - cDt);
      if (c.moneyDeltaTimer === 0) c.moneyDeltaText = null;
    }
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

    if (!c.isSelf && !c.isBot) { stepRemoteFpsCombatant(st, c, cDt); continue; }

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
    if (inp.sprintHeld && c.scoped) c.scoped = false;
    if (inp.scopePressed && !spec.isMelee) c.scoped = !c.scoped;
    if (inp.reloadPressed && !spec.isMelee && c.reloadTimer <= 0 && c.ammoInMag < spec.magSize && c.ammoReserve > 0) {
      c.reloadTimer = spec.reloadSec;
      c.reloadStagePlayed = 0;
      c.scoped = false;
    }

    if (inp.fireJustPressed) c.fireBufferTimer = 0.13;
    if (inp.throwHePressed) throwFpsGrenade(st, c, "he");
    if (inp.throwFlashPressed) throwFpsGrenade(st, c, "flash");

    const wasGrounded = c.grounded;
    const prevWalkPhase = c.walkPhase;
    const preLandVy = c.vy;
    stepCombatantPhysics(c, inp.moveX, inp.moveZ, inp.jumpPressed, inp.crouchHeld, spec.moveSpeedMult, cDt, inp.sprintHeld);
    emitFpsMovementAudio(st, c, wasGrounded, prevWalkPhase, preLandVy);
    const wantsFire = spec.automatic || (c.isSelf && isTouchDevice)
      ? inp.fireHeld || c.fireBufferTimer > 0
      : inp.fireJustPressed || c.fireBufferTimer > 0;
    // Allow tactical reload-cancel when firing if there are still rounds in the magazine!
    if (wantsFire && c.reloadTimer > 0 && c.ammoInMag > 0) {
      c.reloadTimer = 0;
      c.reloadStagePlayed = 0;
    }
    if (wantsFire && c.fireCooldown <= 0 && c.reloadTimer <= 0) {
      c.fireBufferTimer = 0;
      fireCombatantWeapon(st, c);
    }
    collectFpsPickups(st, c);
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
    impacts: [...st.impacts], grenades: st.grenades.map((g) => ({ ...g })),
    explosions: [...st.explosions], killFeed: [...st.killFeed],
    hitMarkerTimer: st.hitMarkerTimer, hitMarkerHeadshot: st.hitMarkerHeadshot,
    hitMarkerKill: st.hitMarkerKill, lastHitDamage: st.lastHitDamage,
    killBannerText: st.killBannerText, killBannerTimer: st.killBannerTimer,
    scavengerText: st.scavengerText,
    pointerLocked: st.pointerLocked, cues: [...st.cues],
  };
}
