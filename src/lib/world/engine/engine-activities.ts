import { setKartMusicFinalLap, startKartRaceMusic, startKartVictoryMusic, stopKartRaceMusic } from "@/lib/world/audio/kart-soundtrack";
import { updatePandesalSpatialAudio } from "@/lib/world/audio/pandesal-audio";
import { isMaleAvatarStyle, PICKLEBALL_GLAM_CALLOUTS } from "@/lib/world/avatar/avatar-pickleball-glam";
import { applyRenderQuality, applySkyMood, updateDynamicSunShadow } from "@/lib/world/engine/engine-lighting";
import { cancelWalkTargets, spawnDust3d } from "@/lib/world/engine/engine-path-trail";
import { broadcastCurrentMove } from "@/lib/world/engine/engine-remote-avatars";
import { unseatOutdoorPlayer } from "@/lib/world/engine/engine-stations";
import type { EngineContext } from "@/lib/world/engine/engine-types";
import { dismountVehicle } from "@/lib/world/engine/engine-vehicles";
import { triggerWorldHaptic } from "@/lib/world/game-feel";
import { computeRacquetCameraPoseInto, createRacquetCameraPoseOut } from "@/lib/world/games/racquet-camera";
import type { RacquetLiveFrame } from "@/lib/world/games/racquet-sim";
import type { NearbyInteractable } from "@/lib/world/layout";
import { buildFullScaleKartGpArena } from "@/lib/world/outdoors/karting-gp-arena";
import { KARTING_PIT_POS } from "@/lib/world/outdoors/karting-track";
import { isInsidePickleballCourt } from "@/lib/world/outdoors/sports-courts";
import { playWorldChime, setWorldSoundtrackDuck } from "@/lib/world/sfx";
import { playKartRaceStepCues, suspendKartSfxAudio, type KartStepFeedbackInput } from "@/lib/world/sfx-kart";
import { from3dX, from3dZ } from "@/lib/world/three-room";
import {
  createKartRaceState, snapshotKartRaceFrame, stepKartRace,
  type KartRaceConfig, type KartRaceInput, type KartRaceLiveFrame,
} from "@/lib/world/vehicles/kart-physics";
import { cloneKartFrameForReact } from "@/lib/world/vehicles/kart-snapshot";
import { getKartTrackSpec } from "@/lib/world/vehicles/kart-gp-tracks";
import { applyKartIntroMontageCamera } from "@/lib/world/vehicles/kart-intro-montage";
import { applyKartWinnerMontageCamera, resetActiveKartWinnerMontage, startActiveKartWinnerMontage } from "@/lib/world/vehicles/kart-winner-montage";

const KART_INPUT_SCRATCH: KartRaceInput = { throttle: 0, brake: 0, drift: 0, steer: 0, useItem: false };
const KART_STEP_CUES_SCRATCH: KartStepFeedbackInput = {
  prevStatus: "countdown", status: "countdown", prevCountTick: 3, countdownSec: 3, prevDrifting: false, isDrifting: false,
  prevBoost: false, boostTimer: 0, boostPeakKph: 98, prevRoulette: 0, rouletteTimer: 0, rouletteDuration: 0.84,
  prevNextRoulette: 0, nextRouletteTimer: 0, prevBoxSmashSeq: 0, boxSmashSeq: 0, prevPreview: null, roulettePreview: null,
  prevNextPreview: null, nextRoulettePreview: null, prevHeld: null, heldItem: null, prevNextHeld: null, nextItem: null,
  prevItemLockSeq: 0, itemLockSeq: 0, prevNextItemLockSeq: 0, nextItemLockSeq: 0, prevAir: 0, airY: 0, prevSpin: 0, spinOutTimer: 0,
  prevCollisionSeq: 0, collisionSeq: 0, lastCollisionKind: null, prevLap: 1, lap: 1, prevCoinSeq: 0, coinSeq: 0,
  prevTrickSeq: 0, trickSeq: 0, prevStar: false, starTimer: 0, prevAbilitySeq: 0, abilitySeq: 0, prevThreat: null, incomingThreat: null,
};
const RACQUET_CAM_SCRATCH = createRacquetCameraPoseOut();

function snapKartChaseCamera(ctx: EngineContext, frame: KartRaceLiveFrame): void {
  const { camera, orbit } = ctx;
  const p = frame.player;
  const isPortrait = camera.aspect < 0.95;
  const back = 5.7 * (isPortrait ? 1.15 : 1.0);
  camera.fov = isPortrait ? 54 : 46;
  camera.near = 0.25;
  camera.far = Math.max(camera.far, 680);
  camera.updateProjectionMatrix();
  camera.up.set(0, 1, 0);
  camera.position.set(p.x - Math.sin(p.yaw) * back, p.elevationY + (isPortrait ? 3.2 : 2.75), p.z - Math.cos(p.yaw) * back);
  orbit.lookAt.set(p.x + Math.sin(p.yaw) * 5.2, p.elevationY + 0.85, p.z + Math.cos(p.yaw) * 5.2);
  camera.lookAt(orbit.lookAt);
}

export function startKartRace(ctx: EngineContext, config?: KartRaceConfig): void {
  if (ctx.activeInterior || ctx.activeBasketballPose || ctx.activeRacquetFrame?.active) return;
  if (ctx.activeVehicle) dismountVehicle(ctx);
  if (ctx.selfAvatar.sittingAtDeskUserId || ctx.selfAvatar.sittingSpot) unseatOutdoorPlayer(ctx);
  cancelWalkTargets(ctx);
  ctx.currentNearby = null;
  if (ctx.lastNearbyKey !== "") {
    ctx.lastNearbyKey = "";
    ctx.state.onNearbyChange(null);
  }

  ctx.activeKartConfig = config ? { ...ctx.activeKartConfig, ...config } : { ...ctx.activeKartConfig };
  const track = getKartTrackSpec(ctx.activeKartConfig.trackId);
  ctx.activeKartConfig.trackId = track.id;
  const kartId = ctx.activeKartConfig.kartId ?? "apex-f1";
  ctx.activeKartConfig.kartId = kartId;

  if (ctx.activeKartArena && (ctx.activeKartArena.trackId !== track.id || ctx.activeKartArena.kartId !== kartId)) {
    ctx.scene.remove(ctx.activeKartArena.root);
    ctx.activeKartArena.dispose();
    ctx.activeKartArena = null;
  }

  if (!ctx.activeKartArena) {
    if (!ctx.savedOutdoorOrbit) {
      ctx.savedOutdoorOrbit = {
        yaw: ctx.orbit.yaw,
        pitch: ctx.orbit.pitch,
        distance: ctx.orbit.distance,
      };
    }
    ctx.outdoorRoot.visible = false;
    const arena = buildFullScaleKartGpArena(ctx.three, ctx.activeQuality, ctx.maxAniso, track.id, kartId, {
      suitHex: ctx.state.selfStyle?.shirtColor,
      helmetHex: ctx.state.selfStyle?.hairColor,
    });
    ctx.scene.add(arena.root);
    ctx.activeKartArena = arena;
    applySkyMood(ctx, track.skyMoodOverride ?? ctx.state.skyMood, true);
    arena.applySky(ctx.currentSky);
    ctx.sceneFog.far = Math.max(ctx.sceneFog.far, 600);
  }

  const st = createKartRaceState(ctx.activeKartConfig);
  ctx.activeKartRace = st;
  resetActiveKartWinnerMontage();
  const frame = snapshotKartRaceFrame(st);
  ctx.activeKartFrame = frame;
  ctx.activeKartArena.syncFrame(frame);
  snapKartChaseCamera(ctx, frame);
  ctx.lastShadowAnchorX = 9999;
  ctx.lastShadowBakeMs = 0;
  updateDynamicSunShadow(ctx, frame.player.x, frame.player.z, performance.now());
  ctx.selfAvatar.isMoving = false;
  setWorldSoundtrackDuck(true);
  startKartRaceMusic(track.biome);
  playWorldChime(660);
  ctx.state.onKartRaceChange?.(cloneKartFrameForReact(frame));
  broadcastCurrentMove(ctx, true);
}

export function restartKartRace(ctx: EngineContext, config?: KartRaceConfig): void {
  const nextCfg = config ? { ...ctx.activeKartConfig, ...config } : ctx.activeKartConfig;
  const trackChanged = nextCfg.trackId && ctx.activeKartArena && nextCfg.trackId !== ctx.activeKartArena.trackId;
  const kartChanged = nextCfg.kartId && ctx.activeKartArena && nextCfg.kartId !== ctx.activeKartArena.kartId;
  if (!ctx.activeKartRace || !ctx.activeKartArena || trackChanged || kartChanged) {
    startKartRace(ctx, nextCfg);
    return;
  }
  ctx.activeKartConfig = { ...nextCfg };
  resetActiveKartWinnerMontage();
  const st = createKartRaceState(ctx.activeKartConfig);
  ctx.activeKartRace = st;
  const frame = ctx.activeKartFrame ? snapshotKartRaceFrame(st, ctx.activeKartFrame) : snapshotKartRaceFrame(st);
  ctx.activeKartFrame = frame;
  ctx.activeKartArena.syncFrame(frame);
  snapKartChaseCamera(ctx, frame);
  ctx.lastShadowAnchorX = 9999;
  ctx.lastShadowBakeMs = 0;
  updateDynamicSunShadow(ctx, frame.player.x, frame.player.z, performance.now());
  playWorldChime(660);
  startKartRaceMusic(getKartTrackSpec(ctx.activeKartConfig.trackId).biome);
  ctx.state.onKartRaceChange?.(cloneKartFrameForReact(frame));
}

export function stopKartRace(ctx: EngineContext): void {
  if (!ctx.activeKartRace && !ctx.activeKartFrame && !ctx.activeKartArena) return;
  ctx.activeKartRace = null;
  ctx.activeKartFrame = null;
  resetActiveKartWinnerMontage();
  ctx.kartTouch = { throttle: 0, brake: 0, drift: 0, steer: 0, useItem: false, useAbility: false };

  if (ctx.activeKartArena) {
    ctx.scene.remove(ctx.activeKartArena.root);
    ctx.activeKartArena.dispose();
    ctx.activeKartArena = null;
  }
  ctx.outdoorRoot.visible = true;
  ctx.outdoors.syncKartRaceFrame(null);
  for (const entry of ctx.remoteBikeMeshes.values()) {
    entry.built.group.visible = true;
  }

  ctx.selfAvatar.x = KARTING_PIT_POS.x;
  ctx.selfAvatar.y = KARTING_PIT_POS.y;
  ctx.selfAvatar.yaw = -Math.PI * 0.5;
  ctx.selfAvatar.isMoving = false;

  if (ctx.savedOutdoorOrbit) {
    ctx.orbit.yaw = ctx.savedOutdoorOrbit.yaw;
    ctx.orbit.targetYaw = ctx.savedOutdoorOrbit.yaw;
    ctx.orbit.pitch = ctx.savedOutdoorOrbit.pitch;
    ctx.orbit.targetPitch = ctx.savedOutdoorOrbit.pitch;
    ctx.orbit.distance = ctx.savedOutdoorOrbit.distance;
    ctx.orbit.targetDistance = ctx.savedOutdoorOrbit.distance;
    ctx.savedOutdoorOrbit = null;
  }
  if (!ctx.isDestroyed) {
    applyRenderQuality(ctx, ctx.activeQuality);
    applySkyMood(ctx, ctx.state.skyMood, true);
  }
  stopKartRaceMusic();
  suspendKartSfxAudio();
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
  KART_INPUT_SCRATCH.useItem = k.has("e") || k.has("shift") || k.has("enter") || k.has("f") || ctx.kartTouch.useItem;
  if (ctx.kartTouch.useItem) ctx.kartTouch.useItem = false;
  KART_INPUT_SCRATCH.useAbility = k.has("q") || Boolean(ctx.kartTouch.useAbility);
  if (ctx.kartTouch.useAbility) ctx.kartTouch.useAbility = false;

  const prevBoost = st.boostTimer > 0, prevDrifting = st.isDrifting, prevLap = st.lap;
  const prevStatus = st.status, prevCountTick = Math.ceil(st.countdownSec);
  const prevRoulette = st.rouletteTimer, prevNextRoulette = st.nextRouletteTimer;
  const prevBoxSmashSeq = st.boxSmashSeq, prevCollisionSeq = st.collisionSeq;
  const prevPreview = ctx.activeKartFrame?.items.roulettePreview ?? null;
  const prevNextPreview = ctx.activeKartFrame?.items.nextRoulettePreview ?? null;
  const prevHeld = st.heldItem, prevNextHeld = st.nextItem;
  const prevItemLockSeq = st.itemLockSeq, prevNextItemLockSeq = st.nextItemLockSeq;
  const prevAir = st.airY, prevSpin = st.spinOutTimer;
  const prevCoinSeq = st.coinSeq, prevTrickSeq = st.trickSeq, prevStar = st.starTimer > 0;
  const prevAbilitySeq = st.abilitySeq, prevThreat = st.incomingThreat;
  stepKartRace(st, KART_INPUT_SCRATCH, dt, nowMs);
  if (st.lap === 3 && prevLap < 3) setKartMusicFinalLap(true);
  if (prevStatus !== "finished" && st.status === "finished") {
    startKartVictoryMusic(st.position === 1);
    startActiveKartWinnerMontage(ctx.reducedMotion);
  }

  // Zero-GC in-place snapshot update every frame; clone only on 65ms React HUD tick!
  const frame: KartRaceLiveFrame = ctx.activeKartFrame
    ? snapshotKartRaceFrame(st, ctx.activeKartFrame)
    : snapshotKartRaceFrame(st);
  ctx.activeKartFrame = frame;
  if (ctx.activeKartArena) ctx.activeKartArena.syncFrame(frame);
  else ctx.outdoors.syncKartRaceFrame(frame);

  ctx.selfAvatar.isMoving = false;

  const cs = KART_STEP_CUES_SCRATCH;
  cs.prevStatus = prevStatus; cs.status = st.status; cs.prevCountTick = prevCountTick; cs.countdownSec = st.countdownSec;
  cs.prevDrifting = prevDrifting; cs.isDrifting = st.isDrifting; cs.prevBoost = prevBoost; cs.boostTimer = st.boostTimer; cs.boostPeakKph = st.boostPeakKph;
  cs.prevRoulette = prevRoulette; cs.rouletteTimer = st.rouletteTimer; cs.rouletteDuration = frame.items.rouletteDuration;
  cs.prevNextRoulette = prevNextRoulette; cs.nextRouletteTimer = st.nextRouletteTimer;
  cs.prevBoxSmashSeq = prevBoxSmashSeq; cs.boxSmashSeq = st.boxSmashSeq;
  cs.prevPreview = prevPreview; cs.roulettePreview = frame.items.roulettePreview; cs.prevNextPreview = prevNextPreview; cs.nextRoulettePreview = frame.items.nextRoulettePreview;
  cs.prevHeld = prevHeld; cs.heldItem = st.heldItem; cs.prevNextHeld = prevNextHeld; cs.nextItem = st.nextItem;
  cs.prevItemLockSeq = prevItemLockSeq; cs.itemLockSeq = st.itemLockSeq; cs.prevNextItemLockSeq = prevNextItemLockSeq; cs.nextItemLockSeq = st.nextItemLockSeq;
  cs.prevAir = prevAir; cs.airY = st.airY; cs.prevSpin = prevSpin; cs.spinOutTimer = st.spinOutTimer;
  cs.prevCollisionSeq = prevCollisionSeq; cs.collisionSeq = st.collisionSeq; cs.lastCollisionKind = st.lastCollisionKind;
  cs.prevLap = prevLap; cs.lap = st.lap;
  cs.prevCoinSeq = prevCoinSeq; cs.coinSeq = st.coinSeq; cs.prevTrickSeq = prevTrickSeq; cs.trickSeq = st.trickSeq; cs.prevStar = prevStar; cs.starTimer = st.starTimer;
  cs.prevAbilitySeq = prevAbilitySeq; cs.abilitySeq = st.abilitySeq; cs.prevThreat = prevThreat; cs.incomingThreat = st.incomingThreat;
  const cues = playKartRaceStepCues(cs, playWorldChime);
  if (cues.haptic) triggerWorldHaptic(cues.haptic, ctx.reducedMotion);
  if (cues.boostBurst) spawnDust3d(ctx, frame.player.x, frame.player.elevationY + 0.14, frame.player.z, 4);
  if (cues.crashShake > 0) {
    ctx.vehicleBumpShake = Math.max(ctx.vehicleBumpShake, cues.crashShake);
    spawnDust3d(ctx, frame.player.x, frame.player.elevationY + 0.16, frame.player.z, 5);
  }
  if (ctx.vehicleBumpShake > 0) ctx.vehicleBumpShake = Math.max(0, ctx.vehicleBumpShake - dt * 1.5);
  if (frame.isDrifting || frame.boostActive || frame.inGravel) {
    ctx.sprintDustAcc += dt;
    if (ctx.sprintDustAcc > 0.065) {
      ctx.sprintDustAcc = 0;
      spawnDust3d(ctx, frame.player.x, frame.player.elevationY + 0.1, frame.player.z, 1);
    }
  }
  const itemChanged =
    prevHeld !== st.heldItem || prevNextHeld !== st.nextItem ||
    prevItemLockSeq !== st.itemLockSeq || prevNextItemLockSeq !== st.nextItemLockSeq ||
    (prevRoulette > 0) !== (st.rouletteTimer > 0) || (prevNextRoulette > 0) !== (st.nextRouletteTimer > 0) ||
    st.boxSmashSeq !== prevBoxSmashSeq || st.collisionSeq !== prevCollisionSeq;
  if (nowMs - ctx.lastKartHudMs >= 65 || prevStatus !== st.status || st.lap !== prevLap || itemChanged) {
    ctx.lastKartHudMs = nowMs;
    ctx.state.onKartRaceChange?.(cloneKartFrameForReact(frame));
  }
  if (ctx.currentNearby !== null || ctx.lastNearbyKey !== "") {
    ctx.currentNearby = null;
    ctx.lastNearbyKey = "";
    ctx.state.onNearbyChange(null);
  }
  return true;
}

export function stepActiveRacquetSim(ctx: EngineContext, dt: number): boolean {
  const frame: RacquetLiveFrame | null = ctx.activeRacquetFrame;
  if (!frame || !frame.active || ctx.activeInterior) return false;
  const isGuest = frame.perspective === "opponent";
  const selfX = isGuest ? frame.opponentX : frame.playerX;
  const selfZ = isGuest ? frame.opponentZ : frame.playerZ;
  const selfVx = isGuest ? frame.opponentVx : frame.playerVx;
  const selfVz = isGuest ? frame.opponentVz : frame.playerVz;
  const selfJump = isGuest ? frame.opponentJumpY : frame.playerJumpY;
  const selfSwing = isGuest ? frame.opponentSwing : frame.playerSwing;
  const selfKind = isGuest ? frame.opponentSwingKind : frame.playerSwingKind;
  const selfSide = isGuest ? frame.opponentSideHand : frame.playerSideHand;
  const selfDashT = isGuest ? 0 : frame.playerDashT;

  ctx.selfAvatar.x = from3dX(selfX);
  ctx.selfAvatar.y = from3dZ(selfZ);
  ctx.selfAvatar.jumpY = selfJump;

  // Detect jump-smash landing -> squash-and-stretch impulse + court landing dust!
  if (ctx.prevRacquetJumpY > 0.05 && selfJump <= 0.01) {
    ctx.selfLandingSquash = 1;
    spawnDust3d(ctx, selfX, 0.06, selfZ, 4);
    if (!ctx.reducedMotion) ctx.vfx.spawnLandingRing(selfX, 0.04, selfZ);
  }
  ctx.prevRacquetJumpY = selfJump;

  // Detect Dive Dash / Quick Lunge burst -> court dust trail!
  if (selfDashT > ctx.prevRacquetDashT + 0.06) {
    spawnDust3d(ctx, selfX, 0.08, selfZ, 4);
  }
  ctx.prevRacquetDashT = selfDashT;

  // Impact & glass wall ricochet camera shake pulses
  if (frame.impactSeq !== ctx.lastRacquetImpactSeq) {
    ctx.lastRacquetImpactSeq = frame.impactSeq;
    const heavy = selfKind === "smash" || frame.opponentSwingKind === "smash" || frame.awakenTimer > 0;
    ctx.racquetCameraShake = Math.max(ctx.racquetCameraShake, heavy ? 0.34 : 0.16);
  }
  if (frame.wallBounceSeq !== ctx.lastRacquetWallSeq) {
    ctx.lastRacquetWallSeq = frame.wallBounceSeq;
    ctx.racquetCameraShake = Math.max(ctx.racquetCameraShake, 0.18);
  }
  if (ctx.racquetCameraShake > 0) {
    ctx.racquetCameraShake = Math.max(0, ctx.racquetCameraShake - dt * 1.6);
  }

  // Smooth directional court yaw (subtle turn toward movement/ball while always facing the net!)
  const baseYaw = isGuest ? 0 : Math.PI;
  const sideBias = Math.max(-0.28, Math.min(0.28, (isGuest ? 1 : -1) * selfVx * 0.032));
  const targetYaw = baseYaw + sideBias;
  let yawDiff = targetYaw - ctx.selfAvatar.yaw;
  while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
  while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
  ctx.selfAvatar.yaw += yawDiff * (1 - Math.exp(-14 * dt));

  const speed = Math.hypot(selfVx, selfVz);
  ctx.selfAvatar.isMoving = speed > 0.35;
  if (speed > 0.2) {
    ctx.selfAvatar.walkPhase += dt * (9.5 + Math.min(1, speed / 8.5) * 6.5);
  }

  // Populate zero-GC scratch pose for full-body articulated avatar animation
  const p = ctx.racquetPoseScratch;
  p.isGuest = isGuest;
  p.vx = selfVx;
  p.vz = selfVz;
  p.walkPhase = ctx.selfAvatar.walkPhase;
  p.jumpY = selfJump;
  p.landingSquash = ctx.selfLandingSquash;
  p.swing = selfSwing;
  p.swingKind = selfKind;
  p.sideHand = selfSide;
  p.charge = isGuest ? 0 : frame.playerCharge;
  p.dashT = selfDashT;
  p.dashDirX = frame.playerDashDirX;
  p.dashDirZ = frame.playerDashDirZ;
  p.ballDx = frame.ballX - selfX;
  p.ballY = frame.ballY;
  p.ballDz = frame.ballZ - selfZ;
  p.awakened = frame.awakenTimer > 0;
  p.pointReaction =
    frame.phase !== "point_pause" || frame.pointOutcome === "none"
      ? "none"
      : (isGuest ? frame.pointOutcome === "opponent" : frame.pointOutcome === "player")
        ? "win"
        : "lose";

  if (ctx.currentNearby !== null || ctx.lastNearbyKey !== "") {
    ctx.currentNearby = null;
    ctx.lastNearbyKey = "";
    ctx.state.onNearbyChange(null);
  }
  return true;
}

/** Smooth arcade chase camera for full-scale Karting GP & behind-court broadcast camera for Badminton/Pickleball. */
export function applyActivityCamera(ctx: EngineContext, dt: number): boolean {
  const { camera, orbit, desiredTargetScratch } = ctx;
  if (!ctx.activeInterior && ctx.activeKartFrame) {
    if (ctx.activeKartFrame.status === "finished") {
      applyKartWinnerMontageCamera(camera, orbit.lookAt, ctx.activeKartFrame, dt, ctx.reducedMotion);
      return true;
    }
    if (ctx.activeKartFrame.status === "countdown") {
      applyKartIntroMontageCamera(camera, orbit.lookAt, ctx.activeKartFrame, dt, ctx.reducedMotion);
      return true;
    }
    const p = ctx.activeKartFrame.player;
    const isPortrait = camera.aspect < 0.95;
    const baseFov = isPortrait ? 54 : 46;
    const boostFov = p.hyperJetActive ? baseFov + 20 : ctx.activeKartFrame.boostActive ? baseFov + 14 : baseFov + (Math.abs(p.speedKph) / 120) * 8;
    if (Math.abs(camera.fov - boostFov) > 0.15 || Math.abs(camera.near - 0.25) > 0.02) {
      camera.fov += (boostFov - camera.fov) * Math.min(1, dt * 10);
      camera.near = 0.25;
      camera.updateProjectionMatrix();
    }
    const bankRoll = ctx.activeKartFrame.isDrifting ? -p.bodyRoll * 0.42 : 0;
    camera.up.set(Math.sin(bankRoll), Math.cos(bankRoll), 0);
    const camYaw = p.spinning ? p.yaw : p.yaw + (p.visualYaw - p.yaw) * 0.24;
    const back = (p.hyperJetActive ? 7.2 : ctx.activeKartFrame.boostActive ? 6.6 : 5.7) * (isPortrait ? 1.15 : 1.0);
    const airLift = Math.max(0, p.hopY - 0.14);
    const elevY = p.elevationY;
    let shakeX = 0; let shakeY = 0;
    if (!ctx.reducedMotion && ctx.vehicleBumpShake > 0.01) {
      const now = performance.now(); const amp = ctx.vehicleBumpShake * 0.34;
      shakeX = Math.sin(now * 0.085) * amp; shakeY = Math.cos(now * 0.105) * amp * 0.65;
    }
    desiredTargetScratch.set(p.x - Math.sin(camYaw) * back + shakeX, elevY + (isPortrait ? 3.2 : 2.75) + airLift * 0.55 + shakeY, p.z - Math.cos(camYaw) * back);
    camera.position.lerp(desiredTargetScratch, Math.min(1, dt * 9.5));
    desiredTargetScratch.set(p.x + Math.sin(p.yaw) * 5.2, elevY + 0.85 + airLift * 0.65, p.z + Math.cos(p.yaw) * 5.2);
    orbit.lookAt.lerp(desiredTargetScratch, Math.min(1, dt * 11));
    camera.lookAt(orbit.lookAt);
    return true;
  }

  if (!ctx.activeInterior && ctx.activeRacquetFrame?.active) {
    const cam = computeRacquetCameraPoseInto(RACQUET_CAM_SCRATCH, ctx.activeRacquetFrame, camera.aspect);
    const fovAlpha = 1 - Math.exp(-9 * dt);
    if (Math.abs(camera.fov - cam.fov) > 0.1 || Math.abs(camera.near - 0.25) > 0.02) {
      camera.fov += (cam.fov - camera.fov) * fovAlpha;
      camera.near = 0.25;
      camera.updateProjectionMatrix();
    }
    camera.up.set(0, 1, 0);

    let shakeX = 0;
    let shakeY = 0;
    if (!ctx.reducedMotion && ctx.racquetCameraShake > 0.005) {
      const now = performance.now();
      const amp = ctx.racquetCameraShake * 0.26;
      shakeX = Math.sin(now * 0.072) * amp;
      shakeY = Math.cos(now * 0.089) * amp * 0.72;
    }

    const posAlpha = 1 - Math.exp(-8.5 * dt);
    const lookAlpha = 1 - Math.exp(-11.5 * dt);
    desiredTargetScratch.set(cam.camX + shakeX, cam.camY + shakeY, cam.camZ);
    camera.position.lerp(desiredTargetScratch, posAlpha);
    desiredTargetScratch.set(cam.lookX, cam.lookY, cam.lookZ);
    orbit.lookAt.lerp(desiredTargetScratch, lookAlpha);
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
    active: !ctx.activeInterior && !ctx.activeKartArena && !ctx.motoMontage,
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
