export type FpsGameMode = "1v1" | "ffa" | "tdm";
export type FpsRuleset = "deathmatch" | "elimination";
export type FpsBotDifficulty = "rookie" | "veteran" | "global";
export type FpsTeamId = "alpha" | "bravo" | "ffa";
export type FpsMapId = "cs_deathmap" | "cs_canyon";

export type FpsBuyItemId =
  | "usp"
  | "deagle"
  | "shotgun"
  | "mp5"
  | "p90"
  | "famas"
  | "ak47"
  | "m4a1"
  | "scout"
  | "awp"
  | "armor"
  | "ammo"
  | "hegrenade"
  | "flashbang";

export type FpsWeaponId =
  | "knife"
  | "usp"
  | "deagle"
  | "ak47"
  | "m4a1"
  | "famas"
  | "mp5"
  | "p90"
  | "shotgun"
  | "scout"
  | "awp";

export type FpsPrimaryWeaponId = Exclude<FpsWeaponId, "knife" | "usp" | "deagle">;
export type FpsSecondaryWeaponId = "usp" | "deagle";

export type FpsWeaponSlot = 1 | 2 | 3;

export interface FpsLoadout {
  primary: FpsPrimaryWeaponId;
  secondary: FpsSecondaryWeaponId;
}

export interface FpsMatchConfig {
  mode: FpsGameMode;
  ruleset: FpsRuleset;
  mapId?: FpsMapId;
  difficulty: FpsBotDifficulty;
  botCount: number;
  targetScore: number;
  timeLimitSec: number;
  loadout: FpsLoadout;
  roomId?: string;
  isMultiplayer?: boolean;
  isHost?: boolean;
}

export type FpsMobileSlotId =
  | "moveStick"
  | "fireBtn"
  | "scopeBtn"
  | "jumpBtn"
  | "crouchBtn"
  | "reloadBtn"
  | "weaponBtn";

export interface FpsControlSlotOffset {
  dxPct: number;
  dyPct: number;
}

export interface FpsKeybinds {
  forward: string;
  backward: string;
  left: string;
  right: string;
  jump: string;
  sprint: string;
  crouch: string;
  reload: string;
  quickSwitch: string;
  throwHe: string;
  throwFlash: string;
  loadout: string;
  scoreboard: string;
}

export interface FpsControlSettings {
  mouseSensitivity: number;
  touchSensitivity: number;
  adsSensitivityMult: number;
  invertY: boolean;
  autoFire: boolean;
  aimAssist: boolean;
  crosshairColor: "#22C55E" | "#38BDF8" | "#FACC15" | "#F43F5E" | "#FFFFFF";
  crosshairGap: number;
  buttonScale: number;
  controlOpacity: number;
  leftHanded: boolean;
  keybinds: FpsKeybinds;
  mobileLayout: Partial<Record<FpsMobileSlotId, FpsControlSlotOffset>>;
}

export const FPS_CONTROLS_STORAGE_KEY = "it-ojt:fps-controls-v1";

export const DEFAULT_FPS_KEYBINDS: FpsKeybinds = {
  forward: "KeyW",
  backward: "KeyS",
  left: "KeyA",
  right: "KeyD",
  jump: "Space",
  sprint: "ShiftLeft",
  crouch: "ControlLeft",
  reload: "KeyR",
  quickSwitch: "KeyQ",
  throwHe: "KeyG",
  throwFlash: "KeyF",
  loadout: "KeyB",
  scoreboard: "Tab",
};

export const DEFAULT_FPS_CONTROL_SETTINGS: FpsControlSettings = {
  mouseSensitivity: 1.0,
  touchSensitivity: 1.0,
  adsSensitivityMult: 0.45,
  invertY: false,
  autoFire: false,
  aimAssist: true,
  crosshairColor: "#22C55E",
  crosshairGap: 4,
  buttonScale: 1.0,
  controlOpacity: 0.62,
  leftHanded: false,
  keybinds: { ...DEFAULT_FPS_KEYBINDS },
  mobileLayout: {},
};

export interface FpsInputState {
  moveX: number; // -1 left .. +1 right
  moveZ: number; // -1 back .. +1 forward
  lookDeltaX: number; // radians
  lookDeltaY: number; // radians
  jumpPressed: boolean;
  jumpHeld: boolean;
  sprintHeld: boolean;
  crouchHeld: boolean;
  fireHeld: boolean;
  fireJustPressed: boolean;
  scopePressed: boolean;
  reloadPressed: boolean;
  throwHePressed: boolean;
  throwFlashPressed: boolean;
  switchSlot: FpsWeaponSlot | 0;
  quickSwitchPressed: boolean;
}

export interface FpsCombatantState {
  id: string;
  name: string;
  isSelf: boolean;
  isBot: boolean;
  team: FpsTeamId;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  eyeHeight: number;
  crouching: boolean;
  sprinting: boolean;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  hp: number;
  maxHp: number;
  armor: number;
  money: number;
  moneyDeltaText: string | null;
  moneyDeltaTimer: number;
  inBuyZone: boolean;
  buyZoneLockTimer: number;
  heGrenades: number;
  flashbangs: number;
  blindTimer: number;
  alive: boolean;
  respawnTimer: number;
  spawnShieldTimer: number;
  weapon: FpsWeaponId;
  prevWeapon: FpsWeaponId;
  loadout: FpsLoadout;
  ammoInMag: number;
  ammoReserve: number;
  ammoByWeapon: Record<FpsWeaponId, { mag: number; reserve: number }>;
  fireCooldown: number;
  fireBufferTimer: number;
  equipTimer: number;
  reloadTimer: number;
  reloadStagePlayed: number;
  scoped: boolean;
  recoilPitch: number;
  recoilYaw: number;
  sprayIndex: number;
  sprayResetTimer: number;
  spreadBloom: number;
  shotSeq: number;
  kills: number;
  deaths: number;
  headshots: number;
  streak: number;
  bestStreak: number;
  radarPingTimer: number;
  hitFlashTimer: number;
  hurtFlinchTimer: number;
  deathAnimTimer: number;
  muzzleFlashTimer: number;
  hurtAngleRad: number;
  hurtIndicatorTimer: number;
  scavengerBannerTimer: number;
  walkPhase: number;
  /** Bot AI runtime fields (ignored for human players). */
  aiTargetWaypoint: number;
  aiStrafeDir: -1 | 1;
  aiStrafeTimer: number;
  aiReactionTimer: number;
  aiBurstTimer: number;
  aiLastSeenTargetId: string | null;
  /** Smooth 60Hz remote multiplayer interpolation & dead-reckoning targets. */
  netTargetX?: number;
  netTargetY?: number;
  netTargetZ?: number;
  netTargetYaw?: number;
  netTargetPitch?: number;
  netTargetVx?: number;
  netTargetVz?: number;
  netSilenceSec?: number;
}

export interface FpsTracerVisual {
  id: number;
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
  ttl: number;
  maxTtl: number;
  isSniper: boolean;
  isHeadshot: boolean;
}

export interface FpsImpactVisual {
  id: number;
  x: number;
  y: number;
  z: number;
  ttl: number;
  isFlesh: boolean;
}

export interface FpsGrenadeState {
  id: number;
  kind: "he" | "flash";
  ownerId: string;
  ownerTeam: FpsTeamId;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fuseTimer: number;
}

export interface FpsExplosionVisual {
  id: number;
  kind: "he" | "flash";
  x: number;
  y: number;
  z: number;
  ttl: number;
  maxTtl: number;
}

export interface FpsKillFeedEntry {
  id: number;
  killerName: string;
  victimName: string;
  weapon: FpsWeaponId | "hegrenade";
  headshot: boolean;
  ttl: number;
}

export interface FpsPickupState {
  id: string;
  kind: "awp" | "medkit" | "armor" | "ammo";
  x: number;
  y: number;
  z: number;
  available: boolean;
  respawnTimer: number;
}

export type FpsMatchPhase = "countdown" | "playing" | "round_end" | "finished";

export interface FpsSoundCue {
  kind:
    | "fire" | "reload" | "reload_mag_out" | "reload_mag_in" | "reload_bolt"
    | "equip" | "empty" | "hit_body" | "hit_head" | "kill" | "pickup" | "hurt"
    | "grenade_bounce" | "explosion" | "flashbang" | "buy" | "buy_fail"
    | "round_start" | "victory" | "footstep" | "land";
  weapon?: FpsWeaponId;
  volume?: number;
  /** Stereo pan in [-1 (left), 1 (right)] relative to player facing. */
  pan?: number;
}

export interface FpsLiveFrame {
  active: boolean;
  config: FpsMatchConfig;
  phase: FpsMatchPhase;
  countdownSec: number;
  timeRemainingSec: number;
  roundNumber: number;
  alphaScore: number;
  bravoScore: number;
  winnerLabel: string | null;
  self: FpsCombatantState;
  combatants: readonly FpsCombatantState[];
  pickups: readonly FpsPickupState[];
  tracers: readonly FpsTracerVisual[];
  impacts: readonly FpsImpactVisual[];
  grenades: readonly FpsGrenadeState[];
  explosions: readonly FpsExplosionVisual[];
  killFeed: readonly FpsKillFeedEntry[];
  hitMarkerTimer: number;
  hitMarkerHeadshot: boolean;
  hitMarkerKill: boolean;
  lastHitDamage: number;
  killBannerText: string | null;
  killBannerTimer: number;
  scavengerText: string | null;
  pointerLocked: boolean;
  /** Latest audio cues drained by engine each frame. */
  cues: readonly FpsSoundCue[];
}

export interface FpsRealtimeMoveEvent {
  type: "fps_move";
  roomId: string;
  userId: string;
  name: string;
  team: FpsTeamId;
  x: number;
  y: number;
  z: number;
  vx?: number;
  vz?: number;
  yaw: number;
  pitch: number;
  crouching: boolean;
  sprinting?: boolean;
  reloading?: boolean;
  weapon: FpsWeaponId;
  alive: boolean;
  hp: number;
  armor: number;
  kills?: number;
  deaths?: number;
}

export interface FpsRealtimeFireEvent {
  type: "fps_fire";
  roomId: string;
  userId: string;
  weapon: FpsWeaponId;
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
  hitUserId?: string;
  damage?: number;
  headshot?: boolean;
}

export interface FpsRealtimeLobbyEvent {
  type: "fps_lobby";
  roomId: string;
  hostUserId: string;
  hostName: string;
  mode: FpsGameMode;
  ruleset: FpsRuleset;
  mapId?: FpsMapId;
  playerIds: string[];
  started: boolean;
}

export interface FpsRealtimeLeaveEvent {
  type: "fps_leave";
  roomId: string;
  userId: string;
}

export type FpsRealtimeEvent =
  | FpsRealtimeMoveEvent
  | FpsRealtimeFireEvent
  | FpsRealtimeLeaveEvent
  | FpsRealtimeLobbyEvent;

export function normalizeFpsControlSettings(
  raw: Partial<FpsControlSettings> | null | undefined,
): FpsControlSettings {
  if (!raw || typeof raw !== "object") {
    return {
      ...DEFAULT_FPS_CONTROL_SETTINGS,
      keybinds: { ...DEFAULT_FPS_KEYBINDS },
      mobileLayout: {},
    };
  }
  const clamp = (v: unknown, lo: number, hi: number, fallback: number) =>
    typeof v === "number" && Number.isFinite(v)
      ? Math.max(lo, Math.min(hi, Math.round(v * 100) / 100))
      : fallback;

  const validColors = new Set([
    "#22C55E",
    "#38BDF8",
    "#FACC15",
    "#F43F5E",
    "#FFFFFF",
  ]);
  const crosshairColor =
    typeof raw.crosshairColor === "string" && validColors.has(raw.crosshairColor)
      ? (raw.crosshairColor as FpsControlSettings["crosshairColor"])
      : DEFAULT_FPS_CONTROL_SETTINGS.crosshairColor;

  const keybinds: FpsKeybinds = { ...DEFAULT_FPS_KEYBINDS };
  if (raw.keybinds && typeof raw.keybinds === "object") {
    for (const k of Object.keys(DEFAULT_FPS_KEYBINDS) as (keyof FpsKeybinds)[]) {
      const code = raw.keybinds[k];
      if (typeof code === "string" && code.length >= 2 && code.length <= 24) {
        keybinds[k] = code;
      }
    }
  }

  const mobileLayout: Partial<Record<FpsMobileSlotId, FpsControlSlotOffset>> = {};
  if (raw.mobileLayout && typeof raw.mobileLayout === "object") {
    for (const [k, v] of Object.entries(raw.mobileLayout)) {
      if (v && typeof v === "object") {
        const dxPct = clamp(v.dxPct, -42, 42, 0);
        const dyPct = clamp(v.dyPct, -42, 42, 0);
        if (dxPct !== 0 || dyPct !== 0) {
          mobileLayout[k as FpsMobileSlotId] = { dxPct, dyPct };
        }
      }
    }
  }

  return {
    mouseSensitivity: clamp(raw.mouseSensitivity, 0.25, 3.0, 1.0),
    touchSensitivity: clamp(raw.touchSensitivity, 0.3, 3.0, 1.0),
    adsSensitivityMult: clamp(raw.adsSensitivityMult, 0.2, 1.0, 0.45),
    invertY: Boolean(raw.invertY),
    autoFire: Boolean(raw.autoFire),
    aimAssist: raw.aimAssist !== false,
    crosshairColor,
    crosshairGap: clamp(raw.crosshairGap, 1, 14, 4),
    buttonScale: clamp(raw.buttonScale, 0.7, 1.35, 1.0),
    controlOpacity: clamp(raw.controlOpacity, 0.25, 1.0, 0.62),
    leftHanded: Boolean(raw.leftHanded),
    keybinds,
    mobileLayout,
  };
}
