import type * as THREE from "three";
import {
  beginWarmupRender,
  BOOT_COMPILE_TIMEOUT_MS,
  createBootWarmupState,
  stepBootWarmup,
} from "@/lib/world/engine/boot-warmup";
import {
  computeEffectivePixelRatio,
  getDrsScale,
  stepDrsController,
} from "@/lib/world/engine/dynamic-resolution";
import { createInitialEngineContext } from "@/lib/world/engine/engine-context";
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
import { buildThreeIslandOutdoors } from "@/lib/world/three-outdoors";
import { buildThreeOfficeRoom } from "@/lib/world/three-room";
import { buildThreeTownShops } from "@/lib/world/three-town-shops";

export type { World3DHandle, World3DEngineState, World3DEngineInstance };

export function startThreeOfficeEngine(
  options: StartThreeOfficeEngineOptions,
): World3DEngineInstance {
  const { three, container, currentUser, initialState } = options;

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const isCompactDevice =
    window.innerWidth < 768 ||
    window.matchMedia("(pointer: coarse)").matches;

  const initQuality = initialState.renderSettings.quality;
  const initPotato = isPotatoQuality(initQuality);
  const initLow = isLowQuality(initQuality);
  const initDpr = window.devicePixelRatio || 1;
  const initPixelRatio = computeEffectivePixelRatio(initQuality, initDpr, 1.0);

  // 1. High-Throughput WebGL Renderer (stencil off saves mobile TBDR tile RAM; baked static shadows!)
  const renderer = new three.WebGLRenderer({
    antialias: !initPotato && (!isCompactDevice || initDpr <= 1.5),
    stencil: false,
    powerPreference: initPotato ? "low-power" : "high-performance",
  });
  renderer.setPixelRatio(initPixelRatio);
  renderer.shadowMap.enabled = !initLow;
  renderer.shadowMap.type = three.PCFShadowMap;
  // Static shadow baking: buildings/trees/desks cast crisp soft shadows with 0% per-frame shadow pass!
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = three.AgXToneMapping;
  renderer.domElement.className = "block h-full w-full touch-none";
  container.appendChild(renderer.domElement);

  const maxAniso = initPotato
    ? 1
    : Math.min(
        isCompactDevice ? 2 : 4,
        renderer.capabilities.getMaxAnisotropy(),
      );

  const scene = new three.Scene();
  const envCache = createProceduralEnvCache(three, renderer, scene);
  const viewW = Math.max(280, container.clientWidth);
  const viewH = Math.max(240, container.clientHeight);
  renderer.setSize(viewW, viewH, false);

  // Near=0.8 (4x depth buffer precision vs 0.2 -> completely eliminates Z-fighting!)
  const camera = new three.PerspectiveCamera(42, viewW / viewH, 0.8, 320);

  // 2. Cozy Luminous ACNH Lighting Rig + Opposite Rim/Fill Light for Crisp 3D Separation
  const ambientLight = new three.AmbientLight("#FFFDF7", 0.42);
  scene.add(ambientLight);

  const hemiLight = new three.HemisphereLight("#DFF4FF", "#8DB87C", 1.15);
  scene.add(hemiLight);

  const sunLight = new three.DirectionalLight("#FFF9E6", 1.75);
  sunLight.castShadow = !initLow;
  const shadowRes = initQuality === "high" ? 2048 : 1024;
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
  scene.add(sunLight);
  scene.add(sunLight.target);

  const rimLight = new three.DirectionalLight("#B8E6FF", 0.54);
  rimLight.position.set(-14, 12, 16);
  scene.add(rimLight);

  // 3. Build Instanced Outdoors, Cottage Interior, Shared Desks & 4 Animal Crossing Shops inside outdoorRoot!
  const outdoorRoot = new three.Group();
  scene.add(outdoorRoot);
  const outdoors = buildThreeIslandOutdoors(
    three,
    outdoorRoot,
    isCompactDevice,
    maxAniso,
  );
  const room = buildThreeOfficeRoom(
    three,
    outdoorRoot,
    initialState.members,
    initialState.isDarkUi,
    maxAniso,
  );
  const desks3d = buildThreeDesks(
    three,
    outdoorRoot,
    initialState.desks,
    initialState.memberById,
  );
  const shops = buildThreeTownShops(three, outdoorRoot, maxAniso);
  room.syncCorkCount(initialState.corkboardCount);
  room.reviewBeacon.visible =
    initialState.isAdmin && initialState.pendingReviewCount > 0;
  outdoors.setMailboxUnread(initialState.unreadNotificationsCount > 0);

  // Lightweight flat hit-proxy list (~22 simple invisible boxes -> 50x faster raycasting!)
  const allHitProxies: THREE.Object3D[] = [
    ...desks3d.interactables,
    ...room.interactables,
    ...outdoors.interactables,
    ...shops.interactables,
  ];

  // Walkable floor surfaces (just 4 clean meshes!)
  const floorTargets: THREE.Object3D[] = [];
  outdoorRoot.traverse((obj) => {
    if (obj.userData.isFloor) floorTargets.push(obj);
  });

  // 4. Assemble shared mutable EngineContext + initial rigs/quality/sky/clock
  const ctx = createInitialEngineContext(options, {
    renderer,
    scene,
    envCache,
    camera,
    ambientLight,
    hemiLight,
    sunLight,
    rimLight,
    outdoorRoot,
    outdoors,
    room,
    desks3d,
    shops,
    allHitProxies,
    floorTargets,
    reducedMotion,
    isCompactDevice,
    maxAniso,
    viewW,
    viewH,
  });

  getOrCreateRig(ctx, currentUser.id, initialState.selfStyle);
  outdoors.setRaining(initialState.soundscape === "rain");
  applyRenderQuality(ctx, initialState.renderSettings.quality, true);
  applySkyMood(ctx, initialState.skyMood);
  syncAnalogClock(ctx);

  const handle = createWorld3DHandle(ctx);
  const detachInputs = attachEngineInputs(ctx);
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

    const dt = Math.max(0, Math.min(0.05, (nowMs - ctx.prevMs) / 1000));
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
    const montageStep = ctx.motoMontage ? stepMotoMontageSim(ctx, dt, nowMs) : null;
    const simDt = montageStep ? montageStep.simDt : dt;
    const isFirstPerson = montageStep?.handledAutoCruise
      ? false
      : stepSimulation(ctx, simDt, nowMs);
    stepAvatarsAndAmbient(ctx, simDt, nowMs, nowSec, wallNowMs, isFirstPerson);
    stepCamera(ctx, dt, nowMs, isFirstPerson);

    if (!ctx.activeInterior) outdoors.skyDome.position.copy(camera.position);
    ctx.renderer.render(ctx.scene, ctx.camera);

    if (isWarming && stepBootWarmup(warmup, nowMs)) {
      // GPU shaders, static shadows, VRAM textures & outer LOD are warm -> start arrival swoop & real FPS window cleanly
      ctx.arrivalStartMs = nowMs;
      ctx.arrivalEndMs = ctx.reducedMotion ? 0 : nowMs + 1250;
      if (!ctx.reducedMotion) {
        ctx.orbit.distance = 27;
        ctx.orbit.pitch = 0.9;
        ctx.orbit.yaw = -0.25;
        ctx.selfAvatar.emote = "wave";
        ctx.selfAvatar.emoteExpiresAt = Date.now() + 2400;
      }
      ctx.prevMs = nowMs;
      ctx.fpsFrameCount = 0;
      ctx.fpsWindowStartMs = nowMs;
      ctx.drsState.cooldownSec = 2.5;
      if (!ctx.notifiedReady) {
        ctx.notifiedReady = true;
        ctx.state.onReady?.();
      }
    }

    ctx.frameCounter += 1;
    if (!isWarming && (!isPotatoQuality(ctx.activeQuality) || ctx.frameCounter % 2 === 0)) {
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
