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
  createDefaultFpsConfig,
  createFpsMatchState,
  setSelfFpsLoadout,
  snapshotFpsFrame,
  stepFpsMatch,
  type FpsMatchState,
} from "@/lib/world/fps/fps-sim";
import {
  DEFAULT_FPS_CONTROL_SETTINGS,
  type FpsControlSettings,
  type FpsInputState,
  type FpsLiveFrame,
  type FpsMatchConfig,
  type FpsPrimaryWeaponId,
  type FpsRealtimeFireEvent,
  type FpsRealtimeLeaveEvent,
  type FpsRealtimeMoveEvent,
  type FpsWeaponSlot,
} from "@/lib/world/fps/fps-types";
import { isEditableElement } from "@/lib/world/engine/engine-input";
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
  viewmodel: FpsViewmodelRig | null;
  match: FpsMatchState | null;
  frame: FpsLiveFrame | null;
  controls: FpsControlSettings;
  pendingLookX: number;
  pendingLookY: number;
  mouseFireHeld: boolean;
  prevFireHeld: boolean;
  jumpQueued: boolean;
  scopeQueued: boolean;
  reloadQueued: boolean;
  switchSlotQueued: FpsWeaponSlot | 0;
  quickSwitchQueued: boolean;
  moveBroadcastAt: number;
  lastFrameEmitAt: number;
  keysDown: Set<string>;
  touch: {
    moveX: number;
    moveZ: number;
    fireHeld: boolean;
    crouchHeld: boolean;
    jumpQueued: boolean;
    scopeQueued: boolean;
    reloadQueued: boolean;
    switchSlot: FpsWeaponSlot | 0;
    quickSwitchQueued: boolean;
  };
}

export function createFpsEngineRuntime(): FpsEngineRuntime {
  return {
    arena: null,
    viewmodel: null,
    match: null,
    frame: null,
    controls: { ...DEFAULT_FPS_CONTROL_SETTINGS, keybinds: { ...DEFAULT_FPS_CONTROL_SETTINGS.keybinds }, mobileLayout: {} },
    pendingLookX: 0,
    pendingLookY: 0,
    mouseFireHeld: false,
    prevFireHeld: false,
    jumpQueued: false,
    scopeQueued: false,
    reloadQueued: false,
    switchSlotQueued: 0,
    quickSwitchQueued: false,
    moveBroadcastAt: 0,
    lastFrameEmitAt: 0,
    keysDown: new Set(),
    touch: {
      moveX: 0, moveZ: 0, fireHeld: false, crouchHeld: false,
      jumpQueued: false, scopeQueued: false, reloadQueued: false,
      switchSlot: 0, quickSwitchQueued: false,
    },
  };
}

const FPS_INPUT_SCRATCH: FpsInputState = {
  moveX: 0, moveZ: 0, lookDeltaX: 0, lookDeltaY: 0,
  jumpPressed: false, jumpHeld: false, crouchHeld: false,
  fireHeld: false, fireJustPressed: false, scopePressed: false,
  reloadPressed: false, switchSlot: 0, quickSwitchPressed: false,
};

function syncFpsFirstPersonCamera(ctx: EngineContext, dt: number): void {
  const st = ctx.fps.match;
  if (!st) return;
  const self = st.combatants[0]!;
  const spec = getFpsWeaponSpec(self.weapon);

  const targetFov = self.scoped ? spec.scopeFov : ctx.camera.aspect < 0.95 ? 78 : 74;
  ctx.camera.fov += (targetFov - ctx.camera.fov) * Math.min(1, dt * 18);
  ctx.camera.near = 0.08;
  ctx.camera.far = Math.max(ctx.camera.far, 420);
  ctx.camera.updateProjectionMatrix();

  const eyeY = self.y + self.eyeHeight;
  const speed = Math.min(1, Math.hypot(self.vx, self.vz) / 7.2);
  const bobY = self.grounded ? Math.sin(self.walkPhase * 2) * 0.028 * speed : 0;

  ctx.camera.position.set(self.x, eyeY + bobY, self.z);
  const pitch = self.pitch + self.recoilPitch;
  const yaw = self.yaw + self.recoilYaw;
  const cp = Math.cos(pitch);
  ctx.orbit.lookAt.set(
    self.x + Math.sin(yaw) * cp * 10,
    eyeY + bobY + Math.sin(pitch) * 10,
    self.z + Math.cos(yaw) * cp * 10,
  );
  ctx.camera.up.set(0, 1, 0);
  ctx.camera.lookAt(ctx.orbit.lookAt);

  ctx.fps.viewmodel?.sync(self, dt, ctx.camera.aspect);
}

/** Attaches desktop Pointer Lock + customizable keybinds exclusively when FPS match is active. */
export function attachFpsInputs(ctx: EngineContext): () => void {
  const canvas = ctx.renderer.domElement;

  const clearFpsHeldInputs = () => {
    ctx.fps.mouseFireHeld = false;
    ctx.fps.keysDown.clear();
    ctx.fps.touch.moveX = 0;
    ctx.fps.touch.moveZ = 0;
    ctx.fps.touch.fireHeld = false;
  };

  const onMouseMove = (e: MouseEvent) => {
    if (!ctx.fps.match || document.pointerLockElement !== canvas) return;
    const self = ctx.fps.match.combatants[0];
    const sensBase = 0.0022 * ctx.fps.controls.mouseSensitivity;
    const sens = self?.scoped ? sensBase * ctx.fps.controls.adsSensitivityMult : sensBase;
    ctx.fps.pendingLookX -= e.movementX * sens;
    ctx.fps.pendingLookY += (ctx.fps.controls.invertY ? 1 : -1) * e.movementY * sens;
  };

  const onMouseDown = (e: MouseEvent) => {
    if (!ctx.fps.match) return;
    if (document.pointerLockElement !== canvas) return;
    if (e.button === 0) ctx.fps.mouseFireHeld = true;
    else if (e.button === 2) ctx.fps.scopeQueued = true;
  };

  const onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) ctx.fps.mouseFireHeld = false;
  };

  const onContextMenu = (e: MouseEvent) => {
    if (ctx.fps.match) e.preventDefault();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!ctx.fps.match || isEditableElement(e.target)) return;
    if (!ctx.isCompactDevice && document.pointerLockElement !== canvas) return;
    const kb = ctx.fps.controls.keybinds;
    ctx.fps.keysDown.add(e.code);
    if (e.code === kb.jump) { e.preventDefault(); ctx.fps.jumpQueued = true; }
    else if (e.code === kb.reload) ctx.fps.reloadQueued = true;
    else if (e.code === kb.quickSwitch) ctx.fps.quickSwitchQueued = true;
    else if (e.code === "Digit1") ctx.fps.switchSlotQueued = 1;
    else if (e.code === "Digit2") ctx.fps.switchSlotQueued = 2;
    else if (e.code === "Digit3") ctx.fps.switchSlotQueued = 3;
    else if (e.code === kb.scoreboard) e.preventDefault();
  };

  const onKeyUp = (e: KeyboardEvent) => {
    ctx.fps.keysDown.delete(e.code);
  };

  const onPointerLockChange = () => {
    if (!ctx.fps.match) return;
    const locked = document.pointerLockElement === canvas;
    ctx.fps.match.pointerLocked = locked;
    if (!locked) clearFpsHeldInputs();
    const frame = snapshotFpsFrame(ctx.fps.match);
    ctx.fps.frame = frame;
    ctx.state.onFpsFrameChange?.(frame);
  };

  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mousedown", onMouseDown);
  window.addEventListener("mouseup", onMouseUp);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", clearFpsHeldInputs);
  canvas.addEventListener("contextmenu", onContextMenu);
  document.addEventListener("pointerlockchange", onPointerLockChange);

  return () => {
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mousedown", onMouseDown);
    window.removeEventListener("mouseup", onMouseUp);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", clearFpsHeldInputs);
    canvas.removeEventListener("contextmenu", onContextMenu);
    document.removeEventListener("pointerlockchange", onPointerLockChange);
  };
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

  if (!ctx.fps.arena) {
    if (!ctx.savedOutdoorOrbit) {
      ctx.savedOutdoorOrbit = {
        yaw: ctx.orbit.yaw,
        pitch: ctx.orbit.pitch,
        distance: ctx.orbit.distance,
      };
    }
    ctx.outdoorRoot.visible = false;
    const arena = buildFullScaleFpsDeathmapArena(ctx.three, ctx.activeQuality, ctx.maxAniso);
    ctx.scene.add(arena.root);
    ctx.fps.arena = arena;

    const vm = createFpsViewmodelRig(ctx.three);
    ctx.camera.add(vm.root);
    if (!ctx.camera.parent) ctx.scene.add(ctx.camera);
    ctx.fps.viewmodel = vm;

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
  syncFpsFirstPersonCamera(ctx, 0.016);
  updateDynamicSunShadow(ctx, st.combatants[0]!.x, st.combatants[0]!.z, performance.now());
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
  ctx.fps.keysDown.clear();
  ctx.fps.touch = {
    moveX: 0, moveZ: 0, fireHeld: false, crouchHeld: false,
    jumpQueued: false, scopeQueued: false, reloadQueued: false,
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

export function setFpsControlPatch(
  ctx: EngineContext,
  patch: {
    moveX?: number; moveZ?: number; fireHeld?: boolean; crouchHeld?: boolean;
    jump?: boolean; scope?: boolean; reload?: boolean; switchSlot?: FpsWeaponSlot; quickSwitch?: boolean;
  },
): void {
  const t = ctx.fps.touch;
  if (patch.moveX !== undefined) t.moveX = patch.moveX;
  if (patch.moveZ !== undefined) t.moveZ = patch.moveZ;
  if (patch.fireHeld !== undefined) t.fireHeld = patch.fireHeld;
  if (patch.crouchHeld !== undefined) t.crouchHeld = patch.crouchHeld;
  if (patch.jump) t.jumpQueued = true;
  if (patch.scope) t.scopeQueued = true;
  if (patch.reload) t.reloadQueued = true;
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
  inp.jumpPressed = ctx.fps.jumpQueued || t.jumpQueued;
  ctx.fps.jumpQueued = false;
  t.jumpQueued = false;

  inp.crouchHeld = k.has(kb.crouch) || t.crouchHeld;
  const fireNow = ctx.fps.mouseFireHeld || t.fireHeld;
  inp.fireJustPressed = fireNow && !ctx.fps.prevFireHeld;
  inp.fireHeld = fireNow;
  ctx.fps.prevFireHeld = fireNow;

  inp.scopePressed = ctx.fps.scopeQueued || t.scopeQueued;
  ctx.fps.scopeQueued = false;
  t.scopeQueued = false;

  inp.reloadPressed = ctx.fps.reloadQueued || t.reloadQueued;
  ctx.fps.reloadQueued = false;
  t.reloadQueued = false;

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
    if (st.pendingLocalFire) ctx.state.onFpsRealtimeSend(st.pendingLocalFire);
    if (nowMs - ctx.fps.moveBroadcastAt >= 66) {
      ctx.fps.moveBroadcastAt = nowMs;
      const self = st.combatants[0]!;
      ctx.state.onFpsRealtimeSend({
        type: "fps_move",
        roomId: st.config.roomId,
        userId: self.id,
        name: self.name,
        team: self.team,
        x: Math.round(self.x * 100) / 100,
        y: Math.round(self.y * 100) / 100,
        z: Math.round(self.z * 100) / 100,
        yaw: Math.round(self.yaw * 1000) / 1000,
        pitch: Math.round(self.pitch * 1000) / 1000,
        crouching: self.crouching,
        weapon: self.weapon,
        alive: self.alive,
        hp: self.hp,
        armor: self.armor,
      });
    }
  }

  const frame = snapshotFpsFrame(st);
  ctx.fps.frame = frame;
  ctx.fps.arena.syncFrame(frame, nowMs * 0.001, ctx.activeQuality);
  syncFpsFirstPersonCamera(ctx, dt);
  updateDynamicSunShadow(ctx, frame.self.x, frame.self.z);

  if (nowMs - ctx.fps.lastFrameEmitAt >= 33 || st.cues.length > 0 || st.phase !== "playing") {
    ctx.fps.lastFrameEmitAt = nowMs;
    ctx.state.onFpsFrameChange?.(frame);
  }
  return true;
}
