import type * as THREE from "three";
import {
  beginWarmupRender,
  BOOT_COMPILE_TIMEOUT_MS,
  createBootWarmupState,
  prewarmSceneTextures,
  stepBootWarmup,
  WARMUP_SWEEP_YAW_OFFSETS,
  yieldBootSlice,
} from "@/lib/world/engine/boot-warmup";
import {
  computeEffectivePixelRatio,
  getDrsScale,
  stepDrsController,
} from "@/lib/world/engine/dynamic-resolution";
import { createInitialEngineContext } from "@/lib/world/engine/engine-context";
import { attachFpsInputs, stepActiveFpsMatch } from "@/lib/world/engine/engine-fps";
import { stepAvatarsAndAmbient } from "@/lib/world/engine/engine-frame-avatars";
import { stepCamera } from "@/lib/world/engine/engine-frame-camera";
import { stepSimulation } from "@/lib/world/engine/engine-frame-sim";
import { stepMotoMontageSim } from "@/lib/world/engine/engine-moto-montage";
import {
  createWorld3DHandle,
  destroyEngine,
  updateEngineState,
} from "@/lib/world/engine/engine-handle";
import {
  attachEngineInputs,
  clearTransientInputs,
} from "@/lib/world/engine/engine-input";
import {
  applyRenderQuality,
  applySkyMood,
  stepSkyAndWeatherLighting,
  syncAnalogClock,
} from "@/lib/world/engine/engine-lighting";
import { getOrCreateRig } from "@/lib/world/engine/engine-props";
import type {
  StartThreeOfficeEngineOptions,
  World3DEngineInstance,
  World3DEngineState,
  World3DHandle,
} from "@/lib/world/engine/engine-types";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import { buildThreeDesks } from "@/lib/world/three-desks";
import { createProceduralEnvCache } from "@/lib/world/three-graphics";
import { buildThreeIslandOutdoors, buildThreeIslandOutdoorsAsync } from "@/lib/world/three-outdoors";
import { buildThreeOfficeRoom, to3dX, to3dZ } from "@/lib/world/three-room";
import { buildThreeTownShops } from "@/lib/world/three-town-shops";
import { disposeObject3DTree } from "@/lib/world/three-utils";

export type { World3DHandle, World3DEngineState, World3DEngineInstance };

function initEngineShell(options: StartThreeOfficeEngineOptions) {
  const { three, container, initialState } = options;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isCompactDevice =
    window.innerWidth < 768 || window.matchMedia("(pointer: coarse)").matches;
  const initQuality = initialState.renderSettings.quality;
  const initPotato = isPotatoQuality(initQuality);
  const initLow = isLowQuality(initQuality);
  const initDpr = window.devicePixelRatio || 1;
  const initPixelRatio = computeEffectivePixelRatio(initQuality, initDpr, 1.0);

  // Keep hardware 4x MSAA on dedicated-GPU High tier only; Balanced/Eco/Potato render crisp native res without 4x fill-rate stalls on iGPUs.
  const renderer = new three.WebGLRenderer({
    antialias: initQuality === "high" && !isCompactDevice,
    stencil: false,
    powerPreference: initPotato ? "low-power" : "high-performance",
  });
  renderer.setPixelRatio(initPixelRatio);
  renderer.shadowMap.enabled = !initLow;
  renderer.shadowMap.type = three.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = three.AgXToneMapping;
  renderer.domElement.className = "block h-full w-full touch-none";
  container.appendChild(renderer.domElement);

  const maxAniso = initPotato
    ? 1
    : Math.min(isCompactDevice ? 2 : 4, renderer.capabilities.getMaxAnisotropy());
  const scene = new three.Scene();
  const envCache = createProceduralEnvCache(three, renderer, scene);
  const viewW = Math.max(280, container.clientWidth);
  const viewH = Math.max(240, container.clientHeight);
  renderer.setSize(viewW, viewH, false);

  const camera = new three.PerspectiveCamera(42, viewW / viewH, 0.8, 320);
  const ambientLight = new three.AmbientLight("#FFFDF7", 0.42);
  const hemiLight = new three.HemisphereLight("#DFF4FF", "#8DB87C", 1.15);
  const sunLight = new three.DirectionalLight("#FFF9E6", 1.75);
  sunLight.castShadow = !initLow;
  const shadowRes = initQuality === "high" ? 1536 : 1024;
  sunLight.shadow.mapSize.set(shadowRes, shadowRes);
  sunLight.shadow.radius = 2.4;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 156;
  sunLight.shadow.camera.left = -52;
  sunLight.shadow.camera.right = 52;
  sunLight.shadow.camera.top = 52;
  sunLight.shadow.camera.bottom = -52;
  sunLight.shadow.bias = -0.0012;
  sunLight.shadow.normalBias = 0.02;
  const rimLight = new three.DirectionalLight("#B8E6FF", 0.54);
  rimLight.position.set(-14, 12, 16);
  scene.add(ambientLight, hemiLight, sunLight, sunLight.target, rimLight);

  const outdoorRoot = new three.Group();
  scene.add(outdoorRoot);
  return {
    reducedMotion, isCompactDevice, initQuality, initPotato, maxAniso, viewW, viewH,
    renderer, scene, envCache, camera, ambientLight, hemiLight, sunLight, rimLight, outdoorRoot,
  };
}

function finalizeThreeOfficeEngine(
  options: StartThreeOfficeEngineOptions,
  shell: ReturnType<typeof initEngineShell>,
  outdoors: ReturnType<typeof buildThreeIslandOutdoors>,
  room: ReturnType<typeof buildThreeOfficeRoom>,
  desks3d: ReturnType<typeof buildThreeDesks>,
  shops: ReturnType<typeof buildThreeTownShops>,
): World3DEngineInstance {
  const { container, currentUser, initialState } = options;
  const { renderer, scene, camera, outdoorRoot } = shell;
  room.syncCorkCount(initialState.corkboardCount);
  room.reviewBeacon.visible = initialState.isAdmin && initialState.pendingReviewCount > 0;
  outdoors.setMailboxUnread(initialState.unreadNotificationsCount > 0);

  const allHitProxies: THREE.Object3D[] = [
    ...desks3d.interactables, ...room.interactables, ...outdoors.interactables, ...shops.interactables,
  ];
  const floorTargets: THREE.Object3D[] = [];
  outdoorRoot.traverse((obj) => {
    if (obj.userData.isFloor) floorTargets.push(obj);
  });

  const ctx = createInitialEngineContext(options, {
    ...shell, outdoors, room, desks3d, shops, allHitProxies, floorTargets,
  });

  getOrCreateRig(ctx, currentUser.id, initialState.selfStyle);
  outdoors.setRaining(initialState.soundscape === "rain");
  applyRenderQuality(ctx, initialState.renderSettings.quality, true);
  applySkyMood(ctx, initialState.skyMood);
  syncAnalogClock(ctx);
  // Pre-cull far districts, parked bikes & distant NPCs BEFORE shader compile & initial shadow bake!
  const initX3 = to3dX(ctx.selfAvatar.x);
  const initZ3 = to3dZ(ctx.selfAvatar.y);
  outdoors.updateInitialLod(initX3, initZ3, initialState.renderSettings.quality);
  shops.updateDistanceLod(initX3, initZ3, initialState.renderSettings.quality);
  ctx.townNpcs.initVisibility(initX3, initZ3, initialState.renderSettings.quality);

  const handle = createWorld3DHandle(ctx);
  const detachBaseInputs = attachEngineInputs(ctx);
  const detachFpsInputs = attachFpsInputs(ctx);
  const detachInputs = () => { detachBaseInputs(); detachFpsInputs(); };
  const warmup = createBootWarmupState(performance.now());
  let compileTimerId = 0;

  function frame(nowMs: number) {
    if (document.visibilityState === "hidden" || !ctx.isViewportVisible) {
      ctx.rafId = 0;
      return;
    }

    // Track real native display refresh via 2nd-fastest rAF delta (immune to slow frames & timer jitter!)
    const rawDelta = nowMs - ctx.lastRawRafMs;
    ctx.lastRawRafMs = nowMs;
    if (rawDelta > 2.5 && rawDelta < 22) {
      if (rawDelta < ctx.rawMinTickMs) {
        ctx.rawTickSumMs = ctx.rawMinTickMs;
        ctx.rawMinTickMs = rawDelta;
      } else if (rawDelta < ctx.rawTickSumMs) {
        ctx.rawTickSumMs = rawDelta;
      }
      ctx.rawTickSamples += 1;
      if (ctx.rawTickSamples >= 12) {
        const bestMs = ctx.rawTickSumMs < 40 ? ctx.rawTickSumMs : ctx.rawMinTickMs;
        if (bestMs > 2.5 && bestMs < 22) {
          ctx.measuredRawHz = Math.max(60, Math.min(240, Math.round(1000 / bestMs)));
        }
        ctx.rawTickSamples = 0;
        ctx.rawMinTickMs = 100;
        ctx.rawTickSumMs = 100;
      }
    }

    const isWarming = warmup.phase === "warming";

    // Throttle background island GPU loop when occluded by full-page modals / secondary Avatar Studio WebGL
    const occluded = Boolean(ctx.state.isBackgroundOccluded);
    const targetFps = occluded ? 5 : ctx.state.renderSettings.fpsCap;
    if (!isWarming && (occluded || targetFps < ctx.measuredRawHz - 6)) {
      const minInterval = occluded ? 200 : (1000 / targetFps) * 0.84;
      if (nowMs - ctx.lastRenderMs < minInterval) {
        ctx.rafId = window.requestAnimationFrame(frame);
        return;
      }
    }
    ctx.lastRenderMs = nowMs;

    const maxDt = ctx.arrivalEndMs > nowMs ? 0.033 : 0.05;
    const dt = isWarming ? 0 : Math.max(0, Math.min(maxDt, (nowMs - ctx.prevMs) / 1000));
    ctx.prevMs = nowMs;
    const nowSec = nowMs / 1000;
    const wallNowMs = Date.now();

    // Only measure gameplay FPS / DRS after honest GPU warmup behind the loading curtain completes
    const trackFps =
      !isWarming &&
      !occluded &&
      (Boolean(ctx.state.onFpsSample) ||
        Boolean(ctx.state.onPerfSample) ||
        Boolean(ctx.state.renderSettings.autoQuality)) &&
      (ctx.state.renderSettings.showFps || Boolean(ctx.state.renderSettings.autoQuality));
    if (trackFps) {
      ctx.fpsFrameCount += 1;
      const elapsed = nowMs - ctx.fpsWindowStartMs;
      if (elapsed >= 500) {
        const fps = Math.round((ctx.fpsFrameCount * 1000) / elapsed);
        if (
          stepDrsController(
            ctx.drsState,
            fps,
            elapsed / 1000,
            ctx.activeQuality,
            ctx.state.renderSettings.fpsCap,
            Boolean(ctx.state.renderSettings.autoQuality),
          )
        ) {
          const nextRatio = computeEffectivePixelRatio(
            ctx.activeQuality,
            window.devicePixelRatio || 1,
            getDrsScale(ctx.drsState),
          );
          if (Math.abs(ctx.renderer.getPixelRatio() - nextRatio) > 0.01) {
            ctx.renderer.setPixelRatio(nextRatio);
            ctx.renderer.setSize(ctx.viewW, ctx.viewH, false);
          }
        }
        ctx.state.onFpsSample?.(fps);
        ctx.state.onPerfSample?.({
          fps,
          calls: ctx.renderer.info.render.calls,
          triangles: ctx.renderer.info.render.triangles,
          drsScale: getDrsScale(ctx.drsState),
        });
        ctx.fpsFrameCount = 0;
        ctx.fpsWindowStartMs = nowMs;
      }
    } else {
      ctx.fpsFrameCount = 0;
      ctx.fpsWindowStartMs = nowMs;
    }

    if (wallNowMs - ctx.lastClockSyncMs > 15000) {
      syncAnalogClock(ctx);
      ctx.lastClockSyncMs = wallNowMs;
    }

    stepSkyAndWeatherLighting(ctx, dt);
    if (ctx.fps.match) {
      stepActiveFpsMatch(ctx, nowMs, dt);
    } else {
      const montageStep = ctx.motoMontage ? stepMotoMontageSim(ctx, dt, nowMs) : null;
      const simDt = montageStep ? montageStep.simDt : dt;
      const isFirstPerson = montageStep?.handledAutoCruise
        ? false
        : stepSimulation(ctx, simDt, nowMs);
      stepAvatarsAndAmbient(ctx, simDt, nowMs, nowSec, wallNowMs, isFirstPerson);
      stepCamera(ctx, dt, nowMs, isFirstPerson);
    }

    if (isWarming) {
      // Sweep 4 cardinal yaw directions behind the opaque curtain so all 360° VBOs,
      // InstancedMeshes, shaders & textures are resident in VRAM (zero 180° swipe stutter!).
      const sweepOffset = WARMUP_SWEEP_YAW_OFFSETS[warmup.warmupFrames % WARMUP_SWEEP_YAW_OFFSETS.length]!;
      const savedYaw = ctx.orbit.yaw;
      const savedPitch = ctx.orbit.pitch;
      ctx.orbit.yaw = savedYaw + sweepOffset;
      ctx.orbit.pitch = 0.36;
      stepCamera(ctx, 0, nowMs, false);
      if (!ctx.activeInterior) outdoors.skyDome.position.copy(camera.position);
      ctx.renderer.render(ctx.scene, ctx.camera);
      ctx.orbit.yaw = savedYaw;
      ctx.orbit.pitch = savedPitch;
    } else {
      if (!ctx.activeInterior) outdoors.skyDome.position.copy(camera.position);
      ctx.renderer.render(ctx.scene, ctx.camera);
    }

    if (isWarming && stepBootWarmup(warmup, nowMs)) {
      // GPU shaders, static shadows, 360° VRAM textures & outer LOD are warm -> restore arrival vantage!
      ctx.arrivalStartMs = nowMs;
      ctx.arrivalEndMs = ctx.reducedMotion ? 0 : nowMs + 1150;
      if (!ctx.reducedMotion) {
        ctx.orbit.distance = 21.5;
        ctx.orbit.pitch = 0.82;
        ctx.orbit.yaw = -0.22;
        ctx.selfAvatar.emote = "wave";
        ctx.selfAvatar.emoteExpiresAt = Date.now() + 2400;
      }
      stepCamera(ctx, 0, nowMs, false);
      ctx.projector.sync(ctx.three, ctx.camera, ctx.viewW, ctx.viewH, ctx.labelAnchorsScratch);
      ctx.prevMs = nowMs;
      ctx.fpsFrameCount = 0;
      ctx.fpsWindowStartMs = nowMs;
      ctx.drsState.cooldownSec = 1.2;
      if (!ctx.notifiedReady) {
        ctx.notifiedReady = true;
        ctx.state.onReady?.();
      }
    }

    ctx.frameCounter += 1;
    if (!isWarming && (ctx.activeQuality === "high" || ctx.frameCounter % 2 === 0)) {
      ctx.projector.sync(
        ctx.three,
        ctx.camera,
        ctx.viewW,
        ctx.viewH,
        ctx.labelAnchorsScratch,
      );
    }

    ctx.rafId = window.requestAnimationFrame(frame);
  }

  function startWarmupLoop() {
    if (ctx.isDestroyed || warmup.phase !== "compiling") return;
    if (compileTimerId !== 0) {
      window.clearTimeout(compileTimerId);
      compileTimerId = 0;
    }
    const nowMs = performance.now();
    beginWarmupRender(warmup, nowMs);
    ctx.prevMs = nowMs;
    ctx.lastRenderMs = nowMs;
    ctx.lastRawRafMs = nowMs;
    if (document.visibilityState === "visible" && ctx.isViewportVisible && ctx.rafId === 0) {
      ctx.rafId = window.requestAnimationFrame(frame);
    }
  }

  const resizeObserver = new ResizeObserver((entries) => {
    const entry = entries[0];
    if (!entry) return;
    ctx.viewW = Math.max(260, Math.floor(entry.contentRect.width));
    ctx.viewH = Math.max(220, Math.floor(entry.contentRect.height));
    ctx.camera.aspect = ctx.viewW / ctx.viewH;
    ctx.camera.updateProjectionMatrix();
    ctx.renderer.setSize(ctx.viewW, ctx.viewH, false);
  });
  resizeObserver.observe(container);

  const intersectionObserver = new IntersectionObserver((entries) => {
    const entry = entries[0];
    if (!entry) return;
    ctx.isViewportVisible = entry.isIntersecting;
    if (
      ctx.isViewportVisible &&
      document.visibilityState === "visible" &&
      warmup.phase !== "compiling" &&
      ctx.rafId === 0
    ) {
      ctx.prevMs = performance.now();
      ctx.rafId = window.requestAnimationFrame(frame);
    }
  });
  intersectionObserver.observe(container);

  function handleVisibilityChange() {
    if (document.visibilityState === "hidden") {
      clearTransientInputs(ctx);
      return;
    }
    if (
      document.visibilityState === "visible" &&
      ctx.isViewportVisible &&
      warmup.phase !== "compiling" &&
      ctx.rafId === 0
    ) {
      ctx.prevMs = performance.now();
      ctx.rafId = window.requestAnimationFrame(frame);
    }
  }
  document.addEventListener("visibilitychange", handleVisibilityChange);

  // Eagerly upload & mipmap all scene textures behind the loading curtain (prevents 180° turn stalls)
  prewarmSceneTextures(renderer, scene);
  // Position camera at initial arrival vantage, then use off-thread WebGL shader compile when supported
  stepCamera(ctx, 0, performance.now(), false);
  const canParallelCompile =
    typeof renderer.compileAsync === "function" &&
    renderer.extensions.has("KHR_parallel_shader_compile");
  if (canParallelCompile) {
    compileTimerId = window.setTimeout(startWarmupLoop, BOOT_COMPILE_TIMEOUT_MS);
    void renderer.compileAsync(scene, camera).then(startWarmupLoop, startWarmupLoop);
  } else {
    startWarmupLoop();
  }

  return {
    handle,
    updateState(next) {
      updateEngineState(ctx, next);
    },
    destroy() {
      if (compileTimerId !== 0) {
        window.clearTimeout(compileTimerId);
        compileTimerId = 0;
      }
      destroyEngine(ctx, {
        detachInputs,
        resizeObserver,
        intersectionObserver,
        handleVisibilityChange,
      });
    },
  };
}

export function startThreeOfficeEngine(
  options: StartThreeOfficeEngineOptions,
): World3DEngineInstance {
  const { three, initialState } = options;
  const shell = initEngineShell(options);
  const outdoors = buildThreeIslandOutdoors(
    three, shell.outdoorRoot, shell.isCompactDevice, shell.maxAniso, !shell.initPotato,
  );
  const room = buildThreeOfficeRoom(three, shell.outdoorRoot, initialState.members, initialState.isDarkUi, shell.maxAniso);
  const desks3d = buildThreeDesks(three, shell.outdoorRoot, initialState.desks, initialState.memberById);
  const shops = buildThreeTownShops(three, shell.outdoorRoot, shell.maxAniso);
  return finalizeThreeOfficeEngine(options, shell, outdoors, room, desks3d, shops);
}

/**
 * Non-blocking time-sliced 3D boot yielding between heavy subsystems so the arrival curtain
 * never freezes on cold load and aborts cleanly with zero VRAM leaks if unmounted mid-boot.
 */
export async function startThreeOfficeEngineAsync(
  options: StartThreeOfficeEngineOptions,
  isCancelled?: () => boolean,
): Promise<World3DEngineInstance | null> {
  const { three, initialState } = options;
  const shell = initEngineShell(options);
  const abortPartial = () => {
    shell.sunLight.shadow.dispose();
    shell.envCache.dispose();
    disposeObject3DTree(three, shell.scene, false);
    shell.renderer.dispose();
    shell.renderer.domElement.remove();
    return null;
  };

  try {
    const outdoors = await buildThreeIslandOutdoorsAsync(
      three, shell.outdoorRoot, shell.isCompactDevice, shell.maxAniso, !shell.initPotato, isCancelled,
    );
    if (!outdoors || isCancelled?.()) return abortPartial();
    await yieldBootSlice();
    if (isCancelled?.()) return abortPartial();

    const room = buildThreeOfficeRoom(three, shell.outdoorRoot, initialState.members, initialState.isDarkUi, shell.maxAniso);
    const desks3d = buildThreeDesks(three, shell.outdoorRoot, initialState.desks, initialState.memberById);
    await yieldBootSlice();
    if (isCancelled?.()) return abortPartial();

    const shops = buildThreeTownShops(three, shell.outdoorRoot, shell.maxAniso);
    await yieldBootSlice();
    if (isCancelled?.()) return abortPartial();

    return finalizeThreeOfficeEngine(options, shell, outdoors, room, desks3d, shops);
  } catch (err) {
    abortPartial();
    throw err;
  }
}
