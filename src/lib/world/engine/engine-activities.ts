import { updatePandesalSpatialAudio } from "@/lib/world/audio/pandesal-audio";
import {
  isMaleAvatarStyle,
  PICKLEBALL_GLAM_CALLOUTS,
} from "@/lib/world/avatar/avatar-pickleball-glam";
import { cancelWalkTargets, spawnDust } from "@/lib/world/engine/engine-path-trail";
import { broadcastCurrentMove } from "@/lib/world/engine/engine-remote-avatars";
import { unseatOutdoorPlayer } from "@/lib/world/engine/engine-stations";
import type { EngineContext } from "@/lib/world/engine/engine-types";
import { dismountVehicle } from "@/lib/world/engine/engine-vehicles";
import { triggerWorldHaptic } from "@/lib/world/game-feel";
import type { RacquetLiveFrame } from "@/lib/world/games/racquet-sim";
import type { NearbyInteractable } from "@/lib/world/layout";
import { KARTING_PIT_POS } from "@/lib/world/outdoors/karting-track";
import { isInsidePickleballCourt } from "@/lib/world/outdoors/sports-courts";
import { playWorldChime, setWorldSoundtrackDuck } from "@/lib/world/sfx";
import { from3dX, from3dZ, to3dX, to3dZ } from "@/lib/world/three-room";
import {
  createKartRaceState,
  snapshotKartRaceFrame,
  stepKartRace,
  type KartRaceInput,
  type KartRaceLiveFrame,
} from "@/lib/world/vehicles/kart-physics";

const KART_INPUT_SCRATCH: KartRaceInput = {
  throttle: 0,
  brake: 0,
  drift: 0,
  steer: 0,
};

function cloneKartFrameForReact(src: KartRaceLiveFrame): KartRaceLiveFrame {
  return {
    ...src,
    player: { ...src.player },
    rivals: [{ ...src.rivals[0] }, { ...src.rivals[1] }],
  };
}

export function startKartRace(ctx: EngineContext): void {
  if (ctx.activeInterior || ctx.activeBasketballPose || ctx.activeRacquetFrame?.active) return;
  if (ctx.activeVehicle) dismountVehicle(ctx);
  if (ctx.selfAvatar.sittingAtDeskUserId || ctx.selfAvatar.sittingSpot) unseatOutdoorPlayer(ctx);
  cancelWalkTargets(ctx);

  const st = createKartRaceState();
  ctx.activeKartRace = st;
  const frame = snapshotKartRaceFrame(st);
  ctx.activeKartFrame = frame;
  ctx.outdoors.syncKartRaceFrame(frame);
  ctx.selfAvatar.x = frame.player.wx;
  ctx.selfAvatar.y = frame.player.wy;
  ctx.selfAvatar.yaw = frame.player.yaw;
  ctx.selfAvatar.isMoving = false;
  setWorldSoundtrackDuck(true);
  playWorldChime(660);
  ctx.state.onKartRaceChange?.(cloneKartFrameForReact(frame));
  broadcastCurrentMove(ctx, true);
}

export function restartKartRace(ctx: EngineContext): void {
  if (!ctx.activeKartRace) {
    startKartRace(ctx);
    return;
  }
  const st = createKartRaceState();
  ctx.activeKartRace = st;
  const frame = ctx.activeKartFrame ? snapshotKartRaceFrame(st, ctx.activeKartFrame) : snapshotKartRaceFrame(st);
  ctx.activeKartFrame = frame;
  ctx.outdoors.syncKartRaceFrame(frame);
  ctx.selfAvatar.x = frame.player.wx;
  ctx.selfAvatar.y = frame.player.wy;
  ctx.selfAvatar.yaw = frame.player.yaw;
  playWorldChime(660);
  ctx.state.onKartRaceChange?.(cloneKartFrameForReact(frame));
}

export function stopKartRace(ctx: EngineContext): void {
  if (!ctx.activeKartRace && !ctx.activeKartFrame) return;
  ctx.activeKartRace = null;
  ctx.activeKartFrame = null;
  ctx.kartTouch = { throttle: 0, brake: 0, drift: 0, steer: 0 };
  ctx.outdoors.syncKartRaceFrame(null);
  ctx.selfAvatar.x = KARTING_PIT_POS.x;
  ctx.selfAvatar.y = KARTING_PIT_POS.y;
  ctx.selfAvatar.yaw = -Math.PI * 0.5;
  ctx.selfAvatar.isMoving = false;
  setWorldSoundtrackDuck(false);
  ctx.state.onKartRaceChange?.(null);
  broadcastCurrentMove(ctx, true);
}

export function stepActiveKartRaceSim(ctx: EngineContext, dt: number, nowMs: number): boolean {
  const st = ctx.activeKartRace;
  if (!st || ctx.activeInterior) return false;
  if (ctx.state.isModalOpen) return true;
  const k = ctx.keys;
  KART_INPUT_SCRATCH.throttle = Math.max(k.has("w") || k.has("arrowup") ? 1 : 0, ctx.kartTouch.throttle);
  KART_INPUT_SCRATCH.brake = Math.max(k.has("s") || k.has("arrowdown") ? 1 : 0, ctx.kartTouch.brake);
  KART_INPUT_SCRATCH.drift = Math.max(k.has(" ") ? 1 : 0, ctx.kartTouch.drift);
  const keySteer = (k.has("a") || k.has("arrowleft") ? 1 : 0) - (k.has("d") || k.has("arrowright") ? 1 : 0);
  KART_INPUT_SCRATCH.steer = Math.max(-1, Math.min(1, keySteer + ctx.kartTouch.steer));

  const prevBoost = st.boostTimer > 0;
  const prevLap = st.lap;
  const prevStatus = st.status;
  const prevCountTick = Math.ceil(st.countdownSec);
  stepKartRace(st, KART_INPUT_SCRATCH, dt, nowMs);

  // Zero-GC in-place snapshot update every frame; clone only on 65ms React HUD tick!
  const frame: KartRaceLiveFrame = ctx.activeKartFrame
    ? snapshotKartRaceFrame(st, ctx.activeKartFrame)
    : snapshotKartRaceFrame(st);
  ctx.activeKartFrame = frame;
  ctx.outdoors.syncKartRaceFrame(frame);

  ctx.selfAvatar.x = frame.player.wx;
  ctx.selfAvatar.y = frame.player.wy;
  ctx.selfAvatar.yaw = frame.player.yaw;
  ctx.selfAvatar.isMoving = false;

  if (prevStatus === "countdown" && st.status === "countdown" && Math.ceil(st.countdownSec) < prevCountTick) {
    playWorldChime(660);
  }
  if (prevStatus === "countdown" && st.status === "racing") {
    playWorldChime(990);
    triggerWorldHaptic("bump", ctx.reducedMotion);
  }
  if (!prevBoost && st.boostTimer > 0) {
    playWorldChime(920);
    triggerWorldHaptic("bump", ctx.reducedMotion);
    spawnDust(ctx, frame.player.wx, frame.player.wy, 3);
  }
  if (st.lap > prevLap) playWorldChime(880);
  if (prevStatus !== "finished" && st.status === "finished") playWorldChime(1046);
  if (frame.isDrifting || frame.boostActive) {
    ctx.sprintDustAcc += dt;
    if (ctx.sprintDustAcc > 0.06) {
      ctx.sprintDustAcc = 0;
      spawnDust(ctx, frame.player.wx, frame.player.wy, 1);
    }
  }
  if (nowMs - ctx.lastKartHudMs >= 65 || prevStatus !== st.status || st.lap !== prevLap) {
    ctx.lastKartHudMs = nowMs;
    ctx.state.onKartRaceChange?.(cloneKartFrameForReact(frame));
  }
  if (ctx.lastNearbyKey !== "") {
    ctx.lastNearbyKey = "";
    ctx.state.onNearbyChange(null);
  }
  broadcastCurrentMove(ctx, false);
  return true;
}

export function stepActiveRacquetSim(ctx: EngineContext, dt: number): boolean {
  const frame: RacquetLiveFrame | null = ctx.activeRacquetFrame;
  if (!frame || !frame.active || ctx.activeInterior) return false;
  const isGuest = frame.perspective === "opponent";
  // `frame.playerX/Z` and `frame.opponentX/Z` are ALREADY world 3D coordinates!
  const targetWx = from3dX(isGuest ? frame.opponentX : frame.playerX);
  const targetWy = from3dZ(isGuest ? frame.opponentZ : frame.playerZ);
  const movedDist = Math.hypot(targetWx - ctx.selfAvatar.x, targetWy - ctx.selfAvatar.y);
  ctx.selfAvatar.x = targetWx;
  ctx.selfAvatar.y = targetWy;
  ctx.selfAvatar.yaw = isGuest ? 0 : Math.PI;
  const moving = movedDist > 0.35;
  ctx.selfAvatar.isMoving = moving;
  if (moving) ctx.selfAvatar.walkPhase += dt * 13.5;
  if (ctx.lastNearbyKey !== "") {
    ctx.lastNearbyKey = "";
    ctx.state.onNearbyChange(null);
  }
  return true;
}

/** Smooth arcade chase camera for Karting & behind-court broadcast camera for Badminton/Pickleball. */
export function applyActivityCamera(ctx: EngineContext, dt: number): boolean {
  const { camera, orbit, desiredTargetScratch } = ctx;
  if (!ctx.activeInterior && ctx.activeKartFrame) {
    const p = ctx.activeKartFrame.player;
    const boostFov = ctx.activeKartFrame.boostActive ? 58 : 46 + (Math.abs(p.speedKph) / 108) * 7;
    if (Math.abs(camera.fov - boostFov) > 0.15 || Math.abs(camera.near - 0.25) > 0.02) {
      camera.fov += (boostFov - camera.fov) * Math.min(1, dt * 10);
      camera.near = 0.25;
      camera.updateProjectionMatrix();
    }
    camera.up.set(0, 1, 0);
    const x3 = to3dX(p.wx);
    const z3 = to3dZ(p.wy);
    const back = ctx.activeKartFrame.boostActive ? 5.9 : 5.2;
    desiredTargetScratch.set(x3 - Math.sin(p.yaw) * back, 2.55, z3 - Math.cos(p.yaw) * back);
    camera.position.lerp(desiredTargetScratch, Math.min(1, dt * 9.5));
    desiredTargetScratch.set(x3 + Math.sin(p.yaw) * 3.2, 0.72, z3 + Math.cos(p.yaw) * 3.2);
    orbit.lookAt.lerp(desiredTargetScratch, Math.min(1, dt * 11));
    camera.lookAt(orbit.lookAt);
    return true;
  }

  if (!ctx.activeInterior && ctx.activeRacquetFrame?.active) {
    const r = ctx.activeRacquetFrame;
    const isGuest = r.perspective === "opponent";
    const sideSign = isGuest ? -1 : 1;
    // Subtract `courtCenterX` to get court-local offsets so camera stays strictly centered on the court!
    const localSelfX = (isGuest ? r.opponentX : r.playerX) - r.courtCenterX;
    const localBallX = r.ballX - r.courtCenterX;
    if (Math.abs(camera.fov - 46) > 0.15 || Math.abs(camera.near - 0.25) > 0.02) {
      camera.fov += (46 - camera.fov) * Math.min(1, dt * 8);
      camera.near = 0.25;
      camera.updateProjectionMatrix();
    }
    camera.up.set(0, 1, 0);
    desiredTargetScratch.set(r.courtCenterX + localSelfX * 0.35, 5.25, r.courtCenterZ + sideSign * 9.4);
    camera.position.lerp(desiredTargetScratch, Math.min(1, dt * 7.5));
    desiredTargetScratch.set(r.courtCenterX + localBallX * 0.24, 0.95, r.courtCenterZ - sideSign * 0.65);
    orbit.lookAt.lerp(desiredTargetScratch, Math.min(1, dt * 9));
    camera.lookAt(orbit.lookAt);
    return true;
  }
  return false;
}

export function findNearbyPandesalInteractable(ctx: EngineContext): NearbyInteractable | null {
  if (ctx.activeInterior || ctx.activeVehicle || ctx.activeBasketballPose || ctx.activeKartFrame) return null;
  const pose = ctx.outdoors.getPandesalVendorPose();
  const d = Math.hypot(ctx.selfAvatar.x - pose.wx, ctx.selfAvatar.y - pose.wy);
  if (d > 145) return null;
  return {
    kind: "zone",
    id: "pandesal-cart",
    label: "Buy Malunggay Pandesal",
    hint: "Mainit! ₱2 lang!",
    dist: d,
  };
}

/** Called at 10Hz inside spatial-audio tick so Web Audio updates cost ~0ms per frame. */
export function updatePandesalSpatialAudioTick(
  ctx: EngineContext,
  playerWorldX: number,
  playerWorldZ: number,
  listenerYaw: number,
): void {
  const vendor = ctx.outdoors.getPandesalVendorPose();
  updatePandesalSpatialAudio({
    listenerX3d: playerWorldX,
    listenerZ3d: playerWorldZ,
    listenerYaw,
    vendorX3d: vendor.x3d,
    vendorZ3d: vendor.z3d,
    active: !ctx.activeInterior && !ctx.motoMontage,
    isInterior: Boolean(ctx.activeInterior),
    isMuted: Boolean(
      ctx.activeKartFrame ||
      ctx.activeRacquetFrame?.active ||
      ctx.activeBasketballPose?.active ||
      ctx.motoMontage,
    ),
  });
}

export function stepPickleballGlamSelf(ctx: EngineContext): boolean {
  const glamActive =
    !ctx.activeInterior &&
    !ctx.activeVehicle &&
    !ctx.activeKartFrame &&
    isMaleAvatarStyle(ctx.state.selfStyle) &&
    (isInsidePickleballCourt(ctx.selfAvatar.x, ctx.selfAvatar.y) ||
      ctx.activeRacquetFrame?.sport === "pickleball");
  if (glamActive && !ctx.wasPickleballGlam) {
    const line = PICKLEBALL_GLAM_CALLOUTS[Math.floor(Date.now() / 1000) % PICKLEBALL_GLAM_CALLOUTS.length]!;
    ctx.selfAvatar.chatText = line;
    ctx.selfAvatar.chatExpiresAt = Date.now() + 3600;
  }
  ctx.wasPickleballGlam = glamActive;
  return glamActive;
}
