import { prewarmOppositeAngle } from "@/lib/world/engine/boot-warmup";
import {
  applyRenderQuality,
  applySkyMood,
  updateDynamicSunShadow,
} from "@/lib/world/engine/engine-lighting";
import { cancelWalkTargets } from "@/lib/world/engine/engine-path-trail";
import { unseatOutdoorPlayer } from "@/lib/world/engine/engine-stations";
import type { EngineContext } from "@/lib/world/engine/engine-types";
import { dismountVehicle } from "@/lib/world/engine/engine-vehicles";
import {
  applyFpsRemoteEvent,
  buySelfFpsItem,
  createDefaultFpsConfig,
  createFpsMatchState,
  setSelfFpsLoadout,
  snapshotFpsFrame,
  stepFpsMatch,
  type FpsMatchState,
} from "@/lib/world/fps/fps-sim";
import {
  DEFAULT_FPS_CONTROL_SETTINGS,
  type FpsBuyItemId,
  type FpsControlSettings,
  type FpsInputState,
  type FpsLiveFrame,
  type FpsMapId,
  type FpsMatchConfig,
  type FpsPrimaryWeaponId,
  type FpsRealtimeFireEvent,
  type FpsRealtimeLeaveEvent,
  type FpsRealtimeMoveEvent,
  type FpsWeaponSlot,
} from "@/lib/world/fps/fps-types";
export { attachFpsInputs } from "@/lib/world/engine/engine-fps-input";
import { getFpsWeaponSpec } from "@/lib/world/fps/fps-weapons";
import { FPS_INTERACT_POS } from "@/lib/world/outdoors/fps-compound";
import {
  buildFullScaleFpsDeathmapArena,
  type BuiltFpsDeathmapArena,
} from "@/lib/world/outdoors/fps-deathmap-arena";
import {
  createFpsViewmodelRig,
  type FpsViewmodelRig,
} from "@/lib/world/outdoors/fps-viewmodel";
import { setWorldSoundtrackDuck } from "@/lib/world/sfx";
import { playFpsSoundCues } from "@/lib/world/sfx-fps";

export interface FpsEngineRuntime {
  arena: BuiltFpsDeathmapArena | null;
  arenaMapId: FpsMapId | null;
  viewmodel: FpsViewmodelRig | null;
  match: FpsMatchState | null;
  frame: FpsLiveFrame | null;
  controls: FpsControlSettings;
  pendingLookX: number;
  pendingLookY: number;
  mouseFireHeld: boolean;
  mouseFireQueued: boolean;
  prevFireHeld: boolean;
  jumpQueued: boolean;
  scopeQueued: boolean;
  reloadQueued: boolean;
  throwHeQueued: boolean;
  throwFlashQueued: boolean;
  switchSlotQueued: FpsWeaponSlot | 0;
  quickSwitchQueued: boolean;
  cameraShake: number;
  fovPunch: number;
  lastShotSeq: number;
  moveBroadcastAt: number;
  lastFrameEmitAt: number;
  keysDown: Set<string>;
  touch: {
    moveX: number;
    moveZ: number;
    fireHeld: boolean;
    fireQueued: boolean;
    crouchHeld: boolean;
    sprintHeld: boolean;
    jumpQueued: boolean;
    scopeQueued: boolean;
    reloadQueued: boolean;
    throwHeQueued: boolean;
    throwFlashQueued: boolean;
    switchSlot: FpsWeaponSlot | 0;
    quickSwitchQueued: boolean;
  };
}

export function createFpsEngineRuntime(): FpsEngineRuntime {
  return {
    arena: null,
    arenaMapId: null,
    viewmodel: null,
    match: null,
    frame: null,
    controls: { ...DEFAULT_FPS_CONTROL_SETTINGS, keybinds: { ...DEFAULT_FPS_CONTROL_SETTINGS.keybinds }, mobileLayout: {} },
    pendingLookX: 0,
    pendingLookY: 0,
    mouseFireHeld: false,
    mouseFireQueued: false,
    prevFireHeld: false,
    jumpQueued: false,
    scopeQueued: false,
    reloadQueued: false,
    throwHeQueued: false,
    throwFlashQueued: false,
    switchSlotQueued: 0,
    quickSwitchQueued: false,
    cameraShake: 0,
    fovPunch: 0,
    lastShotSeq: -1,
    moveBroadcastAt: 0,
    lastFrameEmitAt: 0,
    keysDown: new Set(),
    touch: {
      moveX: 0, moveZ: 0, fireHeld: false, fireQueued: false, crouchHeld: false, sprintHeld: false,
      jumpQueued: false, scopeQueued: false, reloadQueued: false,
      throwHeQueued: false, throwFlashQueued: false,
      switchSlot: 0, quickSwitchQueued: false,
    },
  };
}

const FPS_INPUT_SCRATCH: FpsInputState = {
  moveX: 0, moveZ: 0, lookDeltaX: 0, lookDeltaY: 0,
  jumpPressed: false, jumpHeld: false, sprintHeld: false, crouchHeld: false,
  fireHeld: false, fireJustPressed: false, scopePressed: false,
  reloadPressed: false, throwHePressed: false, throwFlashPressed: false,
  switchSlot: 0, quickSwitchPressed: false,
};

function syncFpsFirstPersonCamera(ctx: EngineContext, dt: number, strafeInput = 0): void {
  const st = ctx.fps.match;
  if (!st) return;
  const self = st.combatants[0]!;
  const spec = getFpsWeaponSpec(self.weapon);

  // Micro camera shake & FOV punch on heavy shots, kills, and taking damage
  if (ctx.fps.lastShotSeq !== -1 && self.shotSeq !== ctx.fps.lastShotSeq && !spec.isMelee) {
    ctx.fps.cameraShake = Math.min(0.025, ctx.fps.cameraShake + spec.recoilPitchRad * 0.22);
    if (self.weapon === "awp" || self.weapon === "shotgun") {
      ctx.fps.fovPunch = Math.min(3.5, ctx.fps.fovPunch + 2.4);
    }
  }
  ctx.fps.lastShotSeq = self.shotSeq;
  if (self.hurtIndicatorTimer > 0.55) {
    ctx.fps.cameraShake = Math.min(0.032, ctx.fps.cameraShake + 0.018);
  }
  ctx.fps.cameraShake = Math.max(0, ctx.fps.cameraShake - dt * 0.14);
  ctx.fps.fovPunch = Math.max(0, ctx.fps.fovPunch - dt * 14);

  const sprintBoost = self.sprinting ? 4.5 : 0;
  const targetFov = (self.scoped ? spec.scopeFov : ctx.camera.aspect < 0.95 ? 78 : 74) + sprintBoost + ctx.fps.fovPunch;
  const nextFov = ctx.camera.fov + (targetFov - ctx.camera.fov) * Math.min(1, dt * 18);
  const nextFar = Math.max(ctx.camera.far, 420);
  if (Math.abs(nextFov - ctx.camera.fov) > 0.02 || ctx.camera.near !== 0.04 || ctx.camera.far !== nextFar) {
    ctx.camera.fov = nextFov;
    ctx.camera.near = 0.04;
    ctx.camera.far = nextFar;
    ctx.camera.updateProjectionMatrix();
  }

  const eyeY = self.y + self.eyeHeight;
  const speed = Math.min(1, Math.hypot(self.vx, self.vz) / 7.2);
  const bobY = self.grounded ? Math.sin(self.walkPhase * 2) * 0.028 * speed : 0;
  const shake = ctx.fps.cameraShake;
  const shakeX = shake > 0 ? (Math.random() - 0.5) * shake : 0;
  const shakeY = shake > 0 ? (Math.random() - 0.5) * shake : 0;

  ctx.camera.position.set(self.x, eyeY + bobY, self.z);
  const pitch = self.pitch + self.recoilPitch + shakeY;
  const yaw = self.yaw + self.recoilYaw + shakeX;
  const cp = Math.cos(pitch);
  ctx.orbit.lookAt.set(
    self.x + Math.sin(yaw) * cp * 10,
    eyeY + bobY + Math.sin(pitch) * 10,
    self.z + Math.cos(yaw) * cp * 10,
  );
  ctx.camera.up.set(0, 1, 0);
  ctx.camera.lookAt(ctx.orbit.lookAt);

  ctx.fps.viewmodel?.sync(self, dt, ctx.camera.aspect, strafeInput, !ctx.isCompactDevice);
}

export function startFpsMatch(ctx: EngineContext, config?: Partial<FpsMatchConfig>): void {
  if (ctx.activeInterior || ctx.activeBasketballPose || ctx.activeRacquetFrame?.active || ctx.activeKartRace) {
    return;
  }
  if (ctx.activeVehicle) dismountVehicle(ctx);
  if (ctx.selfAvatar.sittingAtDeskUserId || ctx.selfAvatar.sittingSpot) unseatOutdoorPlayer(ctx);
  cancelWalkTargets(ctx);
  ctx.currentNearby = null;
  if (ctx.lastNearbyKey !== "") {
    ctx.lastNearbyKey = "";
    ctx.state.onNearbyChange(null);
  }

  const base = createDefaultFpsConfig(config?.mode ?? "ffa");
  const merged: FpsMatchConfig = {
    ...base,
    ...config,
    loadout: { ...base.loadout, ...(config?.loadout ?? {}) },
  };

  const mapId: FpsMapId = merged.mapId ?? "cs_deathmap";
  if (ctx.fps.arena && ctx.fps.arenaMapId !== mapId) {
    ctx.scene.remove(ctx.fps.arena.root);
    ctx.fps.arena.dispose();
    ctx.fps.arena = null;
    ctx.fps.arenaMapId = null;
  }

  if (!ctx.fps.arena) {
    if (!ctx.savedOutdoorOrbit) {
      ctx.savedOutdoorOrbit = {
        yaw: ctx.orbit.yaw,
        pitch: ctx.orbit.pitch,
        distance: ctx.orbit.distance,
      };
    }
    ctx.outdoorRoot.visible = false;
    if (ctx.isCompactDevice) {
      ctx.renderer.setPixelRatio(Math.min(1.25, window.devicePixelRatio || 1));
    }
    const arena = buildFullScaleFpsDeathmapArena(ctx.three, ctx.activeQuality, ctx.maxAniso, mapId, ctx.isCompactDevice);
    ctx.scene.add(arena.root);
    ctx.fps.arena = arena;
    ctx.fps.arenaMapId = mapId;

    if (!ctx.fps.viewmodel) {
      const vm = createFpsViewmodelRig(ctx.three);
      ctx.camera.add(vm.root);
      if (!ctx.camera.parent) ctx.scene.add(ctx.camera);
      ctx.fps.viewmodel = vm;
    }

    applySkyMood(ctx, "day", true);
    arena.applySky(ctx.currentSky);
    ctx.sceneFog.far = Math.max(ctx.sceneFog.far, 280);
  }

  const st = createFpsMatchState(merged, ctx.currentUser.id, ctx.currentUser.firstName || ctx.currentUser.fullName);
  ctx.fps.match = st;
  ctx.fps.pendingLookX = 0;
  ctx.fps.pendingLookY = 0;
  ctx.fps.moveBroadcastAt = 0;
  ctx.fps.lastFrameEmitAt = 0;
  ctx.fps.keysDown.clear();

  const frame = snapshotFpsFrame(st);
  ctx.fps.frame = frame;
  ctx.fps.arena.syncFrame(frame, performance.now() * 0.001, ctx.activeQuality);
  const selfSpawn = st.combatants[0]!;
  prewarmOppositeAngle(ctx.renderer, ctx.scene, ctx.camera, [ctx.fps.arena.root, ctx.fps.viewmodel?.root], (yaw) => { selfSpawn.yaw = yaw; syncFpsFirstPersonCamera(ctx, 0.016); }, selfSpawn.yaw);
  updateDynamicSunShadow(ctx, selfSpawn.x, selfSpawn.z, performance.now());
  setWorldSoundtrackDuck(true);
  ctx.state.onFpsFrameChange?.(frame);
}

export function stopFpsMatch(ctx: EngineContext): void {
  if (!ctx.fps.match && !ctx.fps.arena) return;
  if (ctx.fps.match?.config.isMultiplayer && ctx.fps.match.config.roomId && ctx.state.onFpsRealtimeSend) {
    ctx.state.onFpsRealtimeSend({
      type: "fps_leave",
      roomId: ctx.fps.match.config.roomId,
      userId: ctx.currentUser.id,
    });
  }
  if (typeof document !== "undefined" && document.pointerLockElement) {
    try { document.exitPointerLock(); } catch { /* ignore */ }
  }
  ctx.fps.match = null;
  ctx.fps.frame = null;
  ctx.fps.mouseFireHeld = false;
  ctx.fps.mouseFireQueued = false;
  ctx.fps.cameraShake = 0;
  ctx.fps.fovPunch = 0;
  ctx.fps.lastShotSeq = -1;
  ctx.fps.keysDown.clear();
  ctx.fps.touch = {
    moveX: 0, moveZ: 0, fireHeld: false, fireQueued: false, crouchHeld: false, sprintHeld: false,
    jumpQueued: false, scopeQueued: false, reloadQueued: false,
    throwHeQueued: false, throwFlashQueued: false,
    switchSlot: 0, quickSwitchQueued: false,
  };

  if (ctx.fps.viewmodel) {
    ctx.camera.remove(ctx.fps.viewmodel.root);
    ctx.fps.viewmodel.dispose();
    ctx.fps.viewmodel = null;
  }
  if (ctx.fps.arena) {
    ctx.scene.remove(ctx.fps.arena.root);
    ctx.fps.arena.dispose();
    ctx.fps.arena = null;
    ctx.fps.arenaMapId = null;
  }

  ctx.outdoorRoot.visible = true;
  ctx.selfAvatar.x = FPS_INTERACT_POS.x;
  ctx.selfAvatar.y = FPS_INTERACT_POS.y;
  ctx.camera.near = 0.25;
  ctx.camera.fov = 38;
  ctx.camera.updateProjectionMatrix();
  if (ctx.savedOutdoorOrbit) {
    ctx.orbit.yaw = ctx.savedOutdoorOrbit.yaw;
    ctx.orbit.pitch = ctx.savedOutdoorOrbit.pitch;
    ctx.orbit.distance = ctx.savedOutdoorOrbit.distance;
    ctx.savedOutdoorOrbit = null;
  }
  applySkyMood(ctx, ctx.state.skyMood, true);
  applyRenderQuality(ctx, ctx.activeQuality);
  setWorldSoundtrackDuck(false);
  ctx.state.onFpsFrameChange?.(null);
}

export function setFpsPrimaryWeapon(ctx: EngineContext, weapon: FpsPrimaryWeaponId): void {
  if (!ctx.fps.match) return;
  setSelfFpsLoadout(ctx.fps.match, weapon);
  const frame = snapshotFpsFrame(ctx.fps.match);
  ctx.fps.frame = frame;
  ctx.state.onFpsFrameChange?.(frame);
}

export function pushFpsLookDelta(ctx: EngineContext, dx: number, dy: number): void {
  const self = ctx.fps.match?.combatants[0];
  const sens = self?.scoped ? ctx.fps.controls.adsSensitivityMult : 1;
  ctx.fps.pendingLookX += dx * sens;
  ctx.fps.pendingLookY += (ctx.fps.controls.invertY ? -dy : dy) * sens;
}

export function buyFpsItemInMatch(ctx: EngineContext, itemId: FpsBuyItemId): void {
  if (!ctx.fps.match) return;
  buySelfFpsItem(ctx.fps.match, itemId);
  playFpsSoundCues(ctx.fps.match.cues);
  const frame = snapshotFpsFrame(ctx.fps.match);
  ctx.fps.frame = frame;
  ctx.state.onFpsFrameChange?.(frame);
}

export function setFpsControlPatch(
  ctx: EngineContext,
  patch: {
    moveX?: number; moveZ?: number; fireHeld?: boolean; crouchHeld?: boolean; sprintHeld?: boolean;
    jump?: boolean; scope?: boolean; reload?: boolean; throwHe?: boolean; throwFlash?: boolean;
    switchSlot?: FpsWeaponSlot; quickSwitch?: boolean;
  },
): void {
  const t = ctx.fps.touch;
  if (patch.moveX !== undefined) t.moveX = patch.moveX;
  if (patch.moveZ !== undefined) t.moveZ = patch.moveZ;
  if (patch.fireHeld !== undefined) {
    t.fireHeld = patch.fireHeld;
    if (patch.fireHeld) t.fireQueued = true;
  }
  if (patch.crouchHeld !== undefined) t.crouchHeld = patch.crouchHeld;
  if (patch.sprintHeld !== undefined) t.sprintHeld = patch.sprintHeld;
  if (patch.jump) t.jumpQueued = true;
  if (patch.scope) t.scopeQueued = true;
  if (patch.reload) t.reloadQueued = true;
  if (patch.throwHe) t.throwHeQueued = true;
  if (patch.throwFlash) t.throwFlashQueued = true;
  if (patch.switchSlot) t.switchSlot = patch.switchSlot;
  if (patch.quickSwitch) t.quickSwitchQueued = true;
}

export function handleFpsRemoteRealtimeEvent(
  ctx: EngineContext,
  ev: FpsRealtimeMoveEvent | FpsRealtimeFireEvent | FpsRealtimeLeaveEvent,
): void {
  if (!ctx.fps.match) return;
  applyFpsRemoteEvent(ctx.fps.match, ev);
}

export function updateFpsControlSettings(ctx: EngineContext, settings: FpsControlSettings): void {
  ctx.fps.controls = settings;
}

export function createFpsHandleMethods(ctx: EngineContext, onExitShop: () => void) {
  return {
    startFpsMatch(config?: Partial<FpsMatchConfig>) {
      if (ctx.activeInterior) onExitShop();
      startFpsMatch(ctx, config);
    },
    stopFpsMatch() { stopFpsMatch(ctx); },
    setFpsPrimaryWeapon(weapon: FpsPrimaryWeaponId) { setFpsPrimaryWeapon(ctx, weapon); },
    buyFpsItem(itemId: FpsBuyItemId) { buyFpsItemInMatch(ctx, itemId); },
    setFpsControl(patch: Parameters<typeof setFpsControlPatch>[1]) { setFpsControlPatch(ctx, patch); },
    pushFpsLookDelta(dx: number, dy: number) { pushFpsLookDelta(ctx, dx, dy); },
    setFpsControlSettings(settings: FpsControlSettings) { updateFpsControlSettings(ctx, settings); },
    applyFpsRemoteEvent(ev: FpsRealtimeMoveEvent | FpsRealtimeFireEvent | FpsRealtimeLeaveEvent) { handleFpsRemoteRealtimeEvent(ctx, ev); },
  };
}

export function stepActiveFpsMatch(ctx: EngineContext, nowMs: number, dt: number): boolean {
  const st = ctx.fps.match;
  if (!st || !ctx.fps.arena) return false;

  const kb = ctx.fps.controls.keybinds;
  const k = ctx.fps.keysDown;
  const t = ctx.fps.touch;

  const keyForward = (k.has(kb.forward) ? 1 : 0) - (k.has(kb.backward) ? 1 : 0);
  const keyRight = (k.has(kb.right) ? 1 : 0) - (k.has(kb.left) ? 1 : 0);

  const inp = FPS_INPUT_SCRATCH;
  inp.moveX = Math.max(-1, Math.min(1, keyRight + t.moveX));
  inp.moveZ = Math.max(-1, Math.min(1, keyForward + t.moveZ));
  inp.lookDeltaX = ctx.fps.pendingLookX;
  inp.lookDeltaY = ctx.fps.pendingLookY;
  ctx.fps.pendingLookX = 0;
  ctx.fps.pendingLookY = 0;

  inp.jumpHeld = k.has(kb.jump);
  inp.jumpPressed = ctx.fps.jumpQueued || t.jumpQueued || (inp.jumpHeld && Boolean(st.combatants[0]?.grounded));
  ctx.fps.jumpQueued = false;
  t.jumpQueued = false;

  inp.sprintHeld = k.has(kb.sprint) || t.sprintHeld;
  inp.crouchHeld = k.has(kb.crouch) || k.has("KeyC") || t.crouchHeld;
  const fireQueued = ctx.fps.mouseFireQueued || t.fireQueued;
  ctx.fps.mouseFireQueued = false;
  t.fireQueued = false;
  const fireNow = ctx.fps.mouseFireHeld || t.fireHeld;
  inp.fireJustPressed = fireQueued || (fireNow && !ctx.fps.prevFireHeld);
  inp.fireHeld = fireNow || fireQueued;
  ctx.fps.prevFireHeld = fireNow;

  inp.scopePressed = ctx.fps.scopeQueued || t.scopeQueued;
  ctx.fps.scopeQueued = false;
  t.scopeQueued = false;

  inp.reloadPressed = ctx.fps.reloadQueued || t.reloadQueued;
  ctx.fps.reloadQueued = false;
  t.reloadQueued = false;

  inp.throwHePressed = ctx.fps.throwHeQueued || t.throwHeQueued;
  ctx.fps.throwHeQueued = false;
  t.throwHeQueued = false;

  inp.throwFlashPressed = ctx.fps.throwFlashQueued || t.throwFlashQueued;
  ctx.fps.throwFlashQueued = false;
  t.throwFlashQueued = false;

  inp.switchSlot = ctx.fps.switchSlotQueued || t.switchSlot;
  ctx.fps.switchSlotQueued = 0;
  t.switchSlot = 0;

  inp.quickSwitchPressed = ctx.fps.quickSwitchQueued || t.quickSwitchQueued;
  ctx.fps.quickSwitchQueued = false;
  t.quickSwitchQueued = false;

  st.pointerLocked = typeof document !== "undefined" && document.pointerLockElement === ctx.renderer.domElement;

  // Prevent stale outdoor island NPC/teammate nameplates from projecting onto the FPS screen!
  ctx.labelAnchorsScratch.length = 0;

  stepFpsMatch(st, inp, ctx.fps.controls, dt, ctx.isCompactDevice);
  playFpsSoundCues(st.cues);

  if (st.config.isMultiplayer && st.config.roomId && ctx.state.onFpsRealtimeSend) {
    const firedThisTick = Boolean(st.pendingLocalFire);
    if (st.pendingLocalFire) ctx.state.onFpsRealtimeSend(st.pendingLocalFire);
    if (firedThisTick || nowMs - ctx.fps.moveBroadcastAt >= 50) {
      ctx.fps.moveBroadcastAt = nowMs;
      const self = st.combatants[0]!;
      ctx.state.onFpsRealtimeSend({
        type: "fps_move", roomId: st.config.roomId, userId: self.id, name: self.name, team: self.team,
        x: Math.round(self.x * 100) / 100, y: Math.round(self.y * 100) / 100, z: Math.round(self.z * 100) / 100,
        vx: Math.round(self.vx * 100) / 100, vz: Math.round(self.vz * 100) / 100,
        yaw: Math.round(self.yaw * 1000) / 1000, pitch: Math.round(self.pitch * 1000) / 1000,
        crouching: self.crouching, sprinting: self.sprinting, reloading: self.reloadTimer > 0,
        weapon: self.weapon, alive: self.alive, hp: self.hp, armor: self.armor,
        kills: self.kills, deaths: self.deaths,
      });
    }
  }

  // Zero-GC 60Hz 3D sync directly from live match state (avoids 60Hz deep-clone churn!)
  ctx.fps.arena.syncFrame(st, nowMs * 0.001, ctx.activeQuality, dt);
  syncFpsFirstPersonCamera(ctx, dt, inp.moveX);
  const selfPos = st.combatants[0]!;
  if (!ctx.isCompactDevice || nowMs - ctx.fps.lastFrameEmitAt >= 180) {
    updateDynamicSunShadow(ctx, selfPos.x, selfPos.z);
  }

  const hudIntervalMs = ctx.isCompactDevice ? 66 : 33;
  if (nowMs - ctx.fps.lastFrameEmitAt >= hudIntervalMs || st.cues.length > 0 || st.phase !== "playing") {
    ctx.fps.lastFrameEmitAt = nowMs;
    const frame = snapshotFpsFrame(st);
    ctx.fps.frame = frame;
    ctx.state.onFpsFrameChange?.(frame);
  }
  return true;
}
