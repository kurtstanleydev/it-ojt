import * as three from "three";
import { afterEach, describe, expect, it } from "vitest";
import { computePandesalAudioMix } from "@/lib/world/audio/pandesal-audio";
import { computeSpatialAmbienceMix } from "@/lib/world/audio/spatial-ambience";
import { detectWorldSurface } from "@/lib/world/audio/surface-audio";
import {
  buildPickleballGlamOverlay,
  isMaleAvatarStyle,
} from "@/lib/world/avatar/avatar-pickleball-glam";
import { evaluateRacquetSwingCurve } from "@/lib/world/avatar/avatar-pose-racquet";
import {
  computeRacquetCameraPoseInto,
  createRacquetCameraPoseOut,
} from "@/lib/world/games/racquet-camera";
import { createAvatarSharedKit, createThreeAvatarRig } from "@/lib/world/three-avatar";
import {
  createBasketballMatchState,
  stepBasketballMatch,
  triggerBasketballCrossover,
} from "@/lib/world/basketball/kuroko-engine";
import {
  beginWarmupRender,
  createBootWarmupState,
  stepBootWarmup,
} from "@/lib/world/engine/boot-warmup";
import {
  computeBasePixelRatio,
  computeEffectivePixelRatio,
  createDrsState,
  getDrsScale,
  stepDrsController,
} from "@/lib/world/engine/dynamic-resolution";
import {
  attachFoliageWindShader,
  attachGroundMacroShader,
  attachLagoonWaterShader,
  createWorldShaderUniforms,
  syncWorldShaderSkyUniforms,
} from "@/lib/world/engine/world-shaders";
import { createInputBuffer, triggerWorldHaptic } from "@/lib/world/game-feel";
import {
  createBoxingSim,
  stepBoxingSim,
  triggerBoxingSimMove,
} from "@/lib/world/games/boxing-sim";
import {
  BASKETBALL_COURT_POS,
  CAMPFIRE_POS,
  findNearestInteractable,
  getGroundElevation,
  OFFICE_LEFT,
  OFFICE_TOP,
  ROAD_LANES,
  sampleSpeedHumpAt,
  SPEED_HUMP_PEAK_M,
  SPEED_HUMP_SPECS,
  TTT_TABLE_POS,
  UNO_TABLE_POS,
  WISHING_POND_POS,
} from "@/lib/world/layout";
import { buildMobyGymLayoutData } from "@/lib/world/interiors/moby-gym/gym-layout";
import { getInteriorStationDistance } from "@/lib/world/three-shop-interiors";
import {
  createRacquetMatch,
  snapshotRacquetFrame,
  stepRacquetMatch,
  triggerRacquetAwaken,
  triggerRacquetBubble,
  triggerRacquetDash,
  triggerRacquetEmote,
  triggerRacquetJump,
  triggerRacquetShot,
  triggerRacquetSpirit,
} from "@/lib/world/games/racquet-sim";
import { createRacquetMatchVisuals } from "@/lib/world/outdoors/racquet-vfx";
import { createDistrictMaterials } from "@/lib/world/outdoors/district-shared";
import { buildFullScaleKartGpArena } from "@/lib/world/outdoors/karting-gp-arena";
import {
  buildKartingCircuit,
  buildSculptedGoKartMesh,
  KARTING_PIT_POS,
  KARTING_SPLINE_WAYPOINTS,
  KARTING_TRACK_HALF_WIDTH,
} from "@/lib/world/outdoors/karting-track";
import { buildPandesalVendor } from "@/lib/world/outdoors/pandesal-vendor";
import {
  BADMINTON_COURT_POS,
  buildOutdoorSportsCourts,
  isInsidePickleballCourt,
  PICKLEBALL_COURT_POS,
} from "@/lib/world/outdoors/sports-courts";
import { buildShowcaseProp } from "@/lib/world/three-showcase-props";
import { createHitProxyKit } from "@/lib/world/three-utils";
import {
  GP_GRAVEL_TRAPS,
  GP_ITEM_BOX_SLOTS,
  GP_JUMP_RAMPS,
  GP_OIL_SLICKS,
  GP_PRECOMPUTED_LOOP,
  GP_START_FINISH_POS,
  isInsideGpGravelTrap,
} from "@/lib/world/vehicles/kart-gp-layout";
import { KART_TRACK_CATALOG, KART_TRACK_IDS } from "@/lib/world/vehicles/kart-gp-tracks";
import {
  activatePlayerKartItem,
  createKartRaceState,
  snapshotKartRaceFrame,
  stepKartRace,
} from "@/lib/world/vehicles/kart-physics";
import {
  createHumpSuspensionState,
  stepVehicleHumpSuspension,
} from "@/lib/world/vehicles/speed-hump-physics";
import {
  JEEP_OBB_BACK_LEN,
  JEEP_OBB_FRONT_LEN,
  JEEP_OBB_HALF_WIDTH,
  pushCircleOutOfOrientedBox,
  resolveRidingMotorcycleCollisions,
  resolveWalkingVehicleCollisions,
  TRICYCLE_SIDECAR_OFFSET_X,
} from "@/lib/world/vehicles/vehicle-hitboxes";
import {
  computeMontageCameraPoseInto,
  createMotoMontageCameraOut,
  createMotoMontageState,
  evaluateMontageVelocityScale,
  MOTO_MONTAGE_BEAT_SEC,
  MOTO_MONTAGE_SHOTS,
  skipMotoMontageShot,
  stepMotoMontage,
} from "@/lib/world/vehicles/moto-montage";
import { buildWorldHitboxGrid } from "@/lib/world/layout";
import { createShowcaseMotorcycleSpec } from "@/lib/world/outdoors/street-motorcycles";
import { buildTricycleMesh } from "@/lib/world/outdoors/street-tricycles";
import { buildOutdoorContactAo } from "@/lib/world/outdoors/contact-ao-decals";
import { buildWeatherSystem } from "@/lib/world/outdoors/weather-system";
import {
  applyRainSkyModulation,
  getSkyPalette,
  lerpHexColor,
  resolveContinuousLiveSkyPalette,
} from "@/lib/world/sky";
import { SCALE_3D, to3dX, to3dZ } from "@/lib/world/three-room";
import { disposeObject3DTree } from "@/lib/world/three-utils";

describe("world waves 1-3 (shaders, weather, AO, AgX/ToD, DRS, audio & game feel)", () => {
  const originalDoc = globalThis.document;

  afterEach(() => {
    (globalThis as unknown as { document: unknown }).document = originalDoc;
  });

  function stubCanvasDoc() {
    (globalThis as unknown as { document: unknown }).document = {
      createElement: () => ({ width: 0, height: 0, getContext: () => null }),
    };
  }

  it("injects foliage wind, ground macro anti-tiling, and lagoon water shaders cleanly into Three.js ShaderLib", () => {
    const uniforms = createWorldShaderUniforms(three);
    syncWorldShaderSkyUniforms(uniforms, getSkyPalette("uwian"));
    expect(uniforms.uOjtSunDir.value.length()).toBeCloseTo(1, 4);

    const runCompile = (
      mat: three.MeshLambertMaterial | three.MeshStandardMaterial,
      base: { vertexShader: string; fragmentShader: string },
    ) => {
      const mockShader = {
        uniforms: {} as Record<string, unknown>,
        vertexShader: base.vertexShader,
        fragmentShader: base.fragmentShader,
      };
      mat.onBeforeCompile(mockShader as unknown as three.WebGLProgramParametersWithUniforms, {} as three.WebGLRenderer);
      return mockShader;
    };

    const foliageMat = new three.MeshLambertMaterial({ color: "#49A858" });
    const foliageMatB = new three.MeshLambertMaterial({ color: "#3E9950" });
    const palmMat = new three.MeshLambertMaterial({ color: "#2D8A4E" });
    attachFoliageWindShader(foliageMat, uniforms, { amp: 0.08, freq: 1.4, keySuffix: "test-leaf" });
    attachFoliageWindShader(foliageMatB, uniforms, { amp: 0.12, freq: 1.9, keySuffix: "test-shrub" });
    attachFoliageWindShader(palmMat, uniforms, { amp: 0.14, freq: 1.55, radialAxis: "z", keySuffix: "palm" });
    // Distinct vertical foliage materials share 1 compiled WebGL program key; radial palm shares its own key
    expect(foliageMat.customProgramCacheKey()).toBe("ojt-foliage-wind-v2:y");
    expect(foliageMatB.customProgramCacheKey()).toBe(foliageMat.customProgramCacheKey());
    expect(palmMat.customProgramCacheKey()).toBe("ojt-foliage-wind-v2:z");
    const folOut = runCompile(foliageMat, three.ShaderLib.lambert);
    expect(folOut.vertexShader).toContain("uOjtTime");
    expect(folOut.vertexShader).toContain("uOjtWind");
    expect(folOut.vertexShader).toContain("uOjtAmp");
    expect(folOut.fragmentShader).toContain("uOjtSunDir");

    // Disabled (Potato boot) shader uniforms attach zero custom shaders (matches stock Lambert key)
    const potatoUniforms = createWorldShaderUniforms(three, false);
    const potatoMat = new three.MeshLambertMaterial({ color: "#49A858" });
    const stockKey = potatoMat.customProgramCacheKey();
    attachFoliageWindShader(potatoMat, potatoUniforms, { amp: 0.08, freq: 1.4, keySuffix: "potato-skip" });
    expect(potatoMat.customProgramCacheKey()).toBe(stockKey);
    expect(potatoMat.customProgramCacheKey()).not.toContain("ojt-foliage");
    foliageMatB.dispose();
    palmMat.dispose();
    potatoMat.dispose();

    const roadMat = new three.MeshStandardMaterial({ roughness: 0.88 });
    attachGroundMacroShader(roadMat, uniforms, { kind: "asphalt", wetDarken: 0.24, cloudStrength: 0.06, puddleBoost: 0.5 });
    const roadOut = runCompile(roadMat, three.ShaderLib.standard);
    expect(roadOut.vertexShader).toContain("vOjtWorldPos");
    expect(roadOut.fragmentShader).toContain("ojtCloudMask");
    expect(roadOut.fragmentShader).toContain("ojtPuddle");

    const waterMat = new three.MeshStandardMaterial({ roughness: 0.32 });
    attachLagoonWaterShader(waterMat, uniforms);
    const waterOut = runCompile(waterMat, three.ShaderLib.standard);
    expect(waterOut.vertexShader).toContain("ojtSwell");
    expect(waterOut.fragmentShader).toContain("ojtCaustic");
    expect(waterOut.fragmentShader).toContain("ojtGlint");
    expect(waterOut.fragmentShader).toContain("ojtFresnel");

    foliageMat.dispose();
    roadMat.dispose();
    waterMat.dispose();
  });

  it("scales tropical rain, wet asphalt roughness & baked Contact AO cleanly across all 4 tiers", () => {
    stubCanvasDoc();
    const parent = new three.Group();
    const dummy = new three.Object3D();
    const uniforms = createWorldShaderUniforms(three);

    const ao = buildOutdoorContactAo(three, parent, dummy);
    expect(ao.mesh.count).toBeGreaterThanOrEqual(18);
    ao.setQuality("potato");
    expect((ao.mesh.material as three.MeshBasicMaterial).opacity).toBeGreaterThan(0.7);
    ao.setQuality("high");
    expect((ao.mesh.material as three.MeshBasicMaterial).opacity).toBeLessThan(0.6);

    const asphaltMat = new three.MeshStandardMaterial({ roughness: 0.88 });
    const weather = buildWeatherSystem(three, parent, uniforms);
    weather.registerWetMaterial({ material: asphaltMat, dryRoughness: 0.88, wetRoughness: 0.28 });
    weather.setQuality("high");
    weather.setRaining(true);

    for (let i = 0; i < 60; i += 1) {
      weather.animate(i * 0.05, 0.05, 0, 0, 0, "high", false, false);
    }
    expect(weather.getWetness()).toBeCloseTo(1, 2);
    expect(asphaltMat.roughness).toBeCloseTo(0.28, 2);
    expect(uniforms.uOjtWind.value).toBeGreaterThan(1.5);

    // Potato mode disables GPU wind & rain streaks completely
    weather.setQuality("potato");
    weather.animate(4, 0.05, 0, 0, 0, "potato", false, false);
    expect(uniforms.uOjtWind.value).toBe(0);

    // Interior hides rain particles cleanly
    weather.setQuality("high");
    weather.animate(4.1, 0.05, 0, 0, 0, "high", false, true);
    const visibleRainMeshes = parent.children.filter(
      (c) => c instanceof three.InstancedMesh && c !== ao.mesh && c.visible,
    );
    expect(visibleRainMeshes.length).toBe(0);

    asphaltMat.dispose();
    disposeObject3DTree(three, parent);
  });

  it("continuously interpolates Manila solar sky palettes & modulates overcast rain cleanly", () => {
    expect(lerpHexColor("#000000", "#FFFFFF", 0.5)).toBe("#808080");
    const dawnToDay = resolveContinuousLiveSkyPalette(7.75);
    const noon = resolveContinuousLiveSkyPalette(12.0);
    const sunset = resolveContinuousLiveSkyPalette(17.25);
    const midnight = resolveContinuousLiveSkyPalette(1.0);

    expect(dawnToDay.skyTop).toMatch(/^#[0-9A-F]{6}$/);
    expect(noon.sunPos[1]).toBeGreaterThan(dawnToDay.sunPos[1]);
    expect(sunset.phase).toBe("uwian");
    expect(midnight.isNight).toBe(true);

    const dryDay = getSkyPalette("day");
    const wetDay = applyRainSkyModulation(dryDay, 1);
    expect(wetDay.sunIntensity).toBeLessThan(dryDay.sunIntensity);
    expect(wetDay.fogColor).not.toBe(dryDay.fogColor);
  });

  it("steps Dynamic Resolution Scaling down and recovers cleanly with hysteresis", () => {
    const drs = createDrsState();
    expect(getDrsScale(drs)).toBe(1.0);

    // 2 low samples do not thrash immediately; 3rd steps down to 0.88
    expect(stepDrsController(drs, 30, 0.5, "high", 60, true)).toBe(false);
    expect(stepDrsController(drs, 29, 0.5, "high", 60, true)).toBe(false);
    expect(stepDrsController(drs, 28, 0.5, "high", 60, true)).toBe(true);
    expect(getDrsScale(drs)).toBe(0.88);
    expect(computeEffectivePixelRatio("high", 2, getDrsScale(drs))).toBeLessThan(1.5);

    // Cooldown prevents instant re-trigger, then sustained high FPS recovers back to 1.0
    for (let i = 0; i < 6; i += 1) stepDrsController(drs, 60, 0.5, "high", 60, true);
    let recovered = false;
    for (let i = 0; i < 10; i += 1) {
      if (stepDrsController(drs, 60, 0.5, "high", 60, true)) recovered = true;
    }
    expect(recovered).toBe(true);
    expect(getDrsScale(drs)).toBe(1.0);

    // High tier never supersamples a 1.0 DPR desktop monitor above native resolution
    expect(computeBasePixelRatio("high", 1)).toBe(1);
    expect(computeBasePixelRatio("high", 2)).toBe(1.5);

    // Severe FPS drop (<24 FPS) accelerates DRS step-down to 2 samples instead of 3
    const severeDrs = createDrsState();
    expect(stepDrsController(severeDrs, 18, 0.5, "balanced", 60, true)).toBe(false);
    expect(stepDrsController(severeDrs, 17, 0.5, "balanced", 60, true)).toBe(true);
    expect(getDrsScale(severeDrs)).toBe(0.88);

    // Potato stays fixed at 1.0 multiplier
    expect(stepDrsController(drs, 18, 0.5, "potato", 30, true)).toBe(false);
  });

  it("classifies world ground surfaces and computes spatial audio attenuation & Doppler shift accurately", () => {
    expect(detectWorldSurface(OFFICE_LEFT + 80, OFFICE_TOP + 80, null)).toBe("wood");
    expect(detectWorldSurface(1600, (ROAD_LANES.northRingTop + ROAD_LANES.northRingBottom) * 0.5, null)).toBe("asphalt");
    expect(detectWorldSurface(WISHING_POND_POS.x, WISHING_POND_POS.y, null)).toBe("cobble");
    expect(detectWorldSurface(CAMPFIRE_POS.x, CAMPFIRE_POS.y, null)).toBe("grass");
    expect(detectWorldSurface(-2400, 1200, null)).toBe("sand");
    expect(detectWorldSurface(0, 0, "jabili")).toBe("tile");
    expect(detectWorldSurface(0, 0, "starsbak")).toBe("wood");

    const nearFountain = computeSpatialAmbienceMix({
      listenerX3d: to3dX(WISHING_POND_POS.x) - 3,
      listenerZ3d: to3dZ(WISHING_POND_POS.y),
      listenerYaw: 0,
      isInterior: false,
      isRidingVehicle: false,
    });
    expect(nearFountain.fountainGain).toBeGreaterThan(0.01);
    expect(nearFountain.fountainPan).toBeGreaterThan(0);

    const approaching = computeSpatialAmbienceMix({
      listenerX3d: 0,
      listenerZ3d: 0,
      listenerYaw: 0,
      isInterior: false,
      isRidingVehicle: false,
      traffic: { x3d: 8, z3d: 0, vx3d: -10, vz3d: 0, moving: true },
    });
    const receding = computeSpatialAmbienceMix({
      listenerX3d: 0,
      listenerZ3d: 0,
      listenerYaw: 0,
      isInterior: false,
      isRidingVehicle: false,
      traffic: { x3d: 8, z3d: 0, vx3d: 10, vz3d: 0, moving: true },
    });
    expect(approaching.trafficDoppler).toBeGreaterThan(1.05);
    expect(receding.trafficDoppler).toBeLessThan(0.95);

    const indoors = computeSpatialAmbienceMix({
      listenerX3d: to3dX(CAMPFIRE_POS.x),
      listenerZ3d: to3dZ(CAMPFIRE_POS.y),
      listenerYaw: 0,
      isInterior: true,
      isRidingVehicle: false,
    });
    expect(indoors.campfireGain + indoors.fountainGain + indoors.oceanGain).toBe(0);
  });

  it("buffers Boxing & Basketball inputs across recovery windows and guards mobile haptics safely", () => {
    // Generic input buffer expiry & consumption
    const buf = createInputBuffer<"dash">(140);
    buf.queue("dash", 1000);
    expect(buf.peek(1100)).toBe("dash");
    expect(buf.consume(1120)).toBe("dash");
    expect(buf.consume(1125)).toBeNull();
    buf.queue("dash", 2000);
    expect(buf.consume(2200)).toBeNull();
    expect(triggerWorldHaptic("hit", true)).toBe(false);

    // Boxing: pressing cross while finishing jab recovery queues and auto-fires on idle frame
    let box = createBoxingSim({ hostId: "u1", hostName: "Kurt", mode: "bot" });
    box = triggerBoxingSimMove(box, "blue", "jab");
    expect(box.blue.phase).toBe("windup");
    // Advance into late recover phase (windup 0.08 + strike 0.09 + 0.08 recover)
    for (let i = 0; i < 12; i += 1) box = stepBoxingSim(box, 0.02);
    expect(box.blue.phase).toBe("recover");
    box = triggerBoxingSimMove(box, "blue", "cross");
    expect(box.blue.bufferedMove).toBe("cross");
    // Step remaining recovery (~0.08s) -> buffered cross auto-launches immediately
    for (let i = 0; i < 6; i += 1) box = stepBoxingSim(box, 0.02);
    expect(box.blue.activeMove).toBe("cross");
    expect(box.blue.phase).toBe("windup");

    // Basketball: pressing crossover slightly before cooldown clears buffers & fires on frame 1
    const court = createBasketballMatchState("kuroko");
    court.crossoverCooldown = 0.08;
    triggerBasketballCrossover(court);
    expect(court.bufferedAction).toBe("crossover");
    const out = stepBasketballMatch(court, 0.05);
    expect(out.sfx).toBeUndefined();
    const out2 = stepBasketballMatch(court, 0.05);
    expect(out2.sfx === "crossover" || out2.sfx === "ankle-break").toBe(true);
    expect(court.bufferedAction).toBeNull();
  });

  it("samples parabolic speed humps 1:1 with ground elevation and simulates 2-axle suspension & speed calming", () => {
    const horizHump = SPEED_HUMP_SPECS[0]!;
    const vertHump = SPEED_HUMP_SPECS[4]!;

    // Exact parabolic crown at center, 0 outside bounds, mirrored by walking ground elevation
    expect(sampleSpeedHumpAt(horizHump.x, horizHump.y)).toEqual({ heightM: SPEED_HUMP_PEAK_M, humpIndex: 0 });
    expect(sampleSpeedHumpAt(vertHump.x, vertHump.y)).toEqual({ heightM: SPEED_HUMP_PEAK_M, humpIndex: 4 });
    expect(getGroundElevation(horizHump.x, horizHump.y)).toBeCloseTo(SPEED_HUMP_PEAK_M, 4);
    expect(sampleSpeedHumpAt(horizHump.x, horizHump.y + 80).humpIndex).toBe(-1);

    // Slow crossing (18 kph): lifts & pitches cleanly with zero harsh speed scrub
    const slowState = createHumpSuspensionState();
    const slowFront = stepVehicleHumpSuspension(slowState, horizHump.x, horizHump.y - 22, 0, 18, 0.016, 100, 22);
    expect(slowFront.frontHit).toBe(true);
    expect(slowFront.rearHit).toBe(false);
    expect(slowFront.elevationY).toBeGreaterThan(0.04);
    expect(slowFront.pitchRad).toBeGreaterThan(0);
    expect(slowFront.speedScrubMult).toBe(1);

    // Fast crossing (70 kph): front axle hits -> scrubs excess speed & kicks spring hop; rear axle dips nose
    const fastState = createHumpSuspensionState();
    const fastFront = stepVehicleHumpSuspension(fastState, horizHump.x, horizHump.y - 22, 0, 70, 0.016, 200, 22);
    expect(fastFront.frontHit).toBe(true);
    expect(fastFront.speedScrubMult).toBeLessThan(0.9);
    expect(fastState.bounceVy).toBeGreaterThan(0.5);

    const fastRear = stepVehicleHumpSuspension(fastState, horizHump.x, horizHump.y + 22, 0, 60, 0.016, 232, 22);
    expect(fastRear.rearHit).toBe(true);
    expect(fastRear.frontHit).toBe(false);
    expect(fastRear.pitchRad).toBeLessThan(0.05);
  });

  it("gates honest boot GPU warmup behind compile + consecutive smooth frames with slow-hardware ceiling", () => {
    const fast = createBootWarmupState(100);
    expect(fast.phase).toBe("compiling");
    expect(stepBootWarmup(fast, 120)).toBe(false);

    beginWarmupRender(fast, 300);
    // Frame 1 (shadow bake) & slow Frame 2 (180ms GPU flush stall) stay warming
    expect(stepBootWarmup(fast, 316)).toBe(false);
    expect(stepBootWarmup(fast, 496)).toBe(false);
    expect(fast.smoothStreak).toBe(0);
    // Frame 3 (16ms smooth) -> streak 1; Frame 4 (17ms smooth) -> streak 2 -> ready!
    expect(stepBootWarmup(fast, 512)).toBe(false);
    expect(fast.smoothStreak).toBe(1);
    expect(stepBootWarmup(fast, 529)).toBe(true);
    expect(fast.phase).toBe("ready");
    expect(stepBootWarmup(fast, 545)).toBe(false);

    // Slow GPU / SwiftShader (~90ms/frame) never hangs: transitions cleanly at hard ceiling
    const slow = createBootWarmupState(0);
    beginWarmupRender(slow, 100);
    expect(stepBootWarmup(slow, 200)).toBe(false);
    expect(stepBootWarmup(slow, 600)).toBe(false);
    expect(stepBootWarmup(slow, 1300)).toBe(true);
    expect(slow.phase).toBe("ready");
  });

  it("places PH TODA tricycle motor on driver left (+X) with right-hand sidecar (-X) & resolves full moving hitboxes", () => {
    stubCanvasDoc();
    const trike = buildTricycleMesh(three, createShowcaseMotorcycleSpec("tricycle", 0), false, 1);
    trike.group.updateMatrixWorld(true);
    // Measure solid chassis + wheels (excluding additive ground headlight cone plane)
    const wheelBox = new three.Box3().setFromObject(trike.rearWheel);
    expect(wheelBox.min.x).toBeLessThan(-1.2);
    expect(wheelBox.max.x).toBeLessThan(0.15);
    const chassisBox = new three.Box3();
    trike.bodyPivot.traverse((o) => {
      if (o instanceof three.Mesh && o !== trike.headlightBeamMesh) chassisBox.expandByObject(o);
    });
    expect(chassisBox.min.x).toBeLessThan(-1.2);
    expect(chassisBox.max.x).toBeLessThan(0.42);
    disposeObject3DTree(three, trike.group);

    // Walking into a northbound TODA tricycle's right-hand sidecar (yaw=PI -> sidecar at +X = wx + 33) ejects cleanly
    const idleJeep = { wx: -9999, wy: -9999, yaw: 0 };
    const roamingTrike = [{ id: "trike-12", wx: 1600, wy: 1500, yaw: Math.PI, isTricycle: true }];
    const hitSidecar = resolveWalkingVehicleCollisions(1600 - TRICYCLE_SIDECAR_OFFSET_X, 1500, 15, [], roamingTrike, idleJeep);
    expect(hitSidecar.bumped).toBe(true);
    expect(Math.hypot(hitSidecar.x - (1600 - TRICYCLE_SIDECAR_OFFSET_X), hitSidecar.y - 1500)).toBeGreaterThan(25);

    // Extra roaming multi-skin Jeepney & moving Town NPC both have solid walking hitboxes
    const hitExtraJeep = resolveWalkingVehicleCollisions(
      1600, 1500, 15, [], [], idleJeep, [{ wx: 1600, wy: 1500, yaw: 0 }], [],
    );
    expect(hitExtraJeep.bumped).toBe(true);

    const hitNpc = resolveWalkingVehicleCollisions(
      1600, 1500, 15, [], [], idleJeep, [], [{ wx: 1605, wy: 1500 }],
    );
    expect(hitNpc.bumped).toBe(true);

    // Riding a tricycle also collides with extra Jeepneys & protects its right-hand sidecar
    const grid = buildWorldHitboxGrid([]);
    const rideHit = resolveRidingMotorcycleCollisions(
      1600, 1500, 0, -20, Math.PI, "toda-trike-1", grid, [], [], idleJeep,
      [{ wx: 1645, wy: 1480, yaw: 0 }], [], true,
    );
    expect(rideHit.hitVehicle).toBe(true);
  });

  it("enforces exact oriented bounding box (OBB) hitboxes across full Jeepney footprint & stopped riders", () => {
    const pos = { x: 1600, y: 1500 };
    // Center of a Jeepney facing east (yaw = PI/2) must eject completely outside half-width + avatar radius
    const hit = pushCircleOutOfOrientedBox(pos, 15, 1600, 1500, Math.PI / 2, JEEP_OBB_HALF_WIDTH, JEEP_OBB_BACK_LEN, JEEP_OBB_FRONT_LEN);
    expect(hit).toBe(true);
    expect(Math.abs(pos.y - 1500)).toBeGreaterThanOrEqual(JEEP_OBB_HALF_WIDTH + 14.5);

    // Front bullbar corner & rear passenger step of extra patok-chrome Jeepney both block walking avatars
    const idleJeep = { wx: -9999, wy: -9999, yaw: 0 };
    const patok = [{ wx: 1600, wy: 1500, yaw: 0 }];
    const frontCorner = resolveWalkingVehicleCollisions(1600 + 30, 1500 + 90, 15, [], [], idleJeep, patok, []);
    const rearStep = resolveWalkingVehicleCollisions(1600, 1500 - 82, 15, [], [], idleJeep, patok, []);
    expect(frontCorner.bumped).toBe(true);
    expect(rearStep.bumped).toBe(true);

    // Stationary rider (dx=0, dy=0) still gets pushed cleanly out of an approaching Jeepney OBB
    const grid = buildWorldHitboxGrid([]);
    const stoppedPush = resolveRidingMotorcycleCollisions(
      1600, 1500, 0, 0, 0, "yamaha-r15", grid, [], [], idleJeep, patok, [], false,
    );
    expect(stoppedPush.hitVehicle).toBe(true);
    expect(Math.hypot(stoppedPush.x - 1600, stoppedPush.y - 1500)).toBeGreaterThan(30);
  });

  it("sequences beat-synced Motorcycle Montage Edit shots, velocity speed ramps, and finite zero-GC camera rigs", () => {
    // Velocity ramp: fast post-cut slam -> slow-mo hero glide -> aggressive pre-cut whip ramp
    const entry = evaluateMontageVelocityScale(0.01, false);
    const mid = evaluateMontageVelocityScale(0.45, false);
    const exit = evaluateMontageVelocityScale(0.99, false);
    expect(entry).toBeGreaterThan(1.4);
    expect(mid).toBeLessThan(0.45);
    expect(exit).toBeGreaterThan(2.0);
    expect(evaluateMontageVelocityScale(0.45, true)).toBe(1);

    const pose = { x3d: 12, y3d: 0.04, z3d: -8, yaw: 0.65, lean: 0.22, speedKph: 92, maxKph: 145, isSport: true };
    const state = createMotoMontageState("Yamaha YZF-R15M", true, null, pose, 40, 96);
    const camOut = createMotoMontageCameraOut();

    // Every one of the 6 montage shots produces finite camera vectors, positive FOV & orthonormal up vector
    for (let i = 0; i < MOTO_MONTAGE_SHOTS.length; i += 1) {
      computeMontageCameraPoseInto(camOut, state, pose, false);
      expect(Number.isFinite(camOut.camX) && Number.isFinite(camOut.camY) && Number.isFinite(camOut.camZ)).toBe(true);
      expect(Number.isFinite(camOut.upX) && Number.isFinite(camOut.upY) && Number.isFinite(camOut.upZ)).toBe(true);
      expect(Math.hypot(camOut.upX, camOut.upY, camOut.upZ)).toBeCloseTo(1, 3);
      expect(camOut.fov).toBeGreaterThanOrEqual(38);
      expect(camOut.fov).toBeLessThanOrEqual(90);
      expect(camOut.hideRider).toBe(MOTO_MONTAGE_SHOTS[i]!.id === "cockpit-pov");
      skipMotoMontageShot(state, pose, false);
    }

    // Automatic cut fires cleanly after 4 beats (1 bar at 128 BPM)
    const startIdx = state.shotIndex;
    let cutFired = false;
    const totalBarSec = MOTO_MONTAGE_BEAT_SEC * 4 + 0.08;
    for (let t = 0; t < totalBarSec; t += 0.04) {
      if (stepMotoMontage(state, 0.04, pose, false).didCut) cutFired = true;
    }
    expect(cutFired).toBe(true);
    expect(state.shotIndex).toBe((startIdx + 1) % MOTO_MONTAGE_SHOTS.length);
  });

  it("computes spatial Malunggay Pandesal audio mix with distance rolloff, air lowpass, stereo pan, and indoor/mute gating", () => {
    const closeRight = computePandesalAudioMix(0, 0, 0, 5, 0, false);
    const midRight = computePandesalAudioMix(0, 0, 0, 22, 0, false);
    expect(closeRight.gain).toBeGreaterThan(0.05);
    expect(closeRight.gain).toBeGreaterThan(midRight.gain);
    expect(closeRight.cutoffHz).toBeGreaterThan(midRight.cutoffHz);
    expect(closeRight.pan).toBeGreaterThan(0.3);

    const far = computePandesalAudioMix(0, 0, 0, 40, 0, false);
    expect(far.gain).toBe(0);

    const indoors = computePandesalAudioMix(0, 0, 0, 2, 0, true);
    expect(indoors.gain).toBe(0);
  });

  it("triggers Pickleball auto-glam only for male-styled avatars inside the SE Meadow Pickleball court", () => {
    expect(isMaleAvatarStyle({ genderStyle: "masculine" })).toBe(true);
    expect(isMaleAvatarStyle({ genderStyle: "unisex" })).toBe(true);
    expect(isMaleAvatarStyle({ genderStyle: "feminine" })).toBe(false);

    expect(isInsidePickleballCourt(PICKLEBALL_COURT_POS.x, PICKLEBALL_COURT_POS.y)).toBe(true);
    expect(isInsidePickleballCourt(BADMINTON_COURT_POS.x, BADMINTON_COURT_POS.y)).toBe(false);

    const ownedGeos: three.BufferGeometry[] = [];
    const ownedMats: three.Material[] = [];
    const overlay = buildPickleballGlamOverlay(three, ownedGeos, ownedMats);
    expect(overlay.skirtGroup.visible).toBe(false);
    expect(overlay.bowGroup.visible).toBe(false);
    disposeObject3DTree(three, overlay.skirtGroup);
    disposeObject3DTree(three, overlay.bowGroup);
  });

  it("simulates Badminton shuttlecock rallies (net-clearing drops/serves), Pickleball Kitchen NVZ faults, and 1:1 spline Go-Kart races", () => {
    // Badminton: player serves & hits drops cleanly over the 1.55m net (zero false net faults!)
    const bad = createRacquetMatch("badminton", "bot", "casual");
    triggerRacquetShot(bad, "drop", 100);
    let sawNetFault = false;
    for (let i = 0; i < 45; i += 1) {
      stepRacquetMatch(bad, { moveX: 0, moveZ: 0 }, 0.025, 100 + i * 25);
      if (bad.lastCue === "net") sawNetFault = true;
    }
    expect(sawNetFault).toBe(false);
    const badSnap = snapshotRacquetFrame(bad, undefined, "opponent");
    expect(badSnap.perspective).toBe("opponent");
    expect(Math.abs(badSnap.playerX - badSnap.courtCenterX)).toBeLessThan(5.2);
    expect(Math.abs(badSnap.playerZ - badSnap.courtCenterZ)).toBeLessThan(9.5);

    // Badminton jump smash triggers vertical leap & sweet-spot timing grade
    const smashSim = createRacquetMatch("badminton", "bot", "casual");
    smashSim.phase = "rally"; smashSim.lastHitter = "opponent";
    smashSim.ballX = 0; smashSim.ballY = 1.65; smashSim.ballZ = 3.2;
    smashSim.playerX = 0; smashSim.playerZ = 3.4;
    triggerRacquetShot(smashSim, "smash", 200);
    stepRacquetMatch(smashSim, { moveX: 0, moveZ: 0 }, 0.02, 220);
    expect(smashSim.playerJumpY).toBeGreaterThan(0);
    expect(smashSim.timingGrade).toBe("perfect");

    // Pickleball: volleying inside the widened 2.75m Kitchen NVZ before bounce calls a Kitchen fault!
    const pick = createRacquetMatch("pickleball", "bot", "casual");
    pick.phase = "rally";
    pick.lastHitter = "opponent";
    pick.bouncesOnSide = 0;
    pick.ballX = 0;
    pick.ballY = 1.05;
    pick.ballZ = 1.8;
    pick.playerX = 0;
    pick.playerZ = 1.8;
    triggerRacquetShot(pick, "smash", 500);
    stepRacquetMatch(pick, { moveX: 0, moveZ: 0 }, 0.016, 516);
    expect(pick.lastCue).toBe("kitchen_fault");

    // Go-Kart: widened 96-pt spline (1:1 visual/physics) + clear pit entry + start boost + hop-drift -> 3-stage turbo!
    expect(KARTING_SPLINE_WAYPOINTS.length).toBe(96);
    const pitGrid = buildWorldHitboxGrid([]);
    const pitCheck = { x: 0, y: 0 };
    pitGrid.resolveCircleMoveInto(pitCheck, KARTING_PIT_POS.x, KARTING_PIT_POS.y, 0, 0, 15, { minX: -2600, maxX: 5800, minY: -1500, maxY: 4300 }, 2);
    expect(Math.hypot(pitCheck.x - KARTING_PIT_POS.x, pitCheck.y - KARTING_PIT_POS.y)).toBeLessThan(1);

    const kart = createKartRaceState({ mode: "gp", difficulty: "pro" });
    expect(kart.status).toBe("countdown");
    expect(kart.rivals.length).toBe(3);
    expect(kart.position).toBe(4);
    for (let i = 0; i < 190; i += 1) stepKartRace(kart, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, i * 20);
    expect(kart.status).toBe("racing");
    expect(kart.speedKph).toBeGreaterThan(50);
    expect(kart.offTrack).toBe(false);
    // Drive up the Pit Straight into sweeping left Turn 1, then hop-drift to Stage 3 Ultra Turbo & release!
    for (let i = 0; i < 65; i += 1) stepKartRace(kart, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, 3820 + i * 20);
    stepKartRace(kart, { throttle: 1, brake: 0, drift: 1, steer: 0.65 }, 0.02, 5140);
    expect(kart.isDrifting).toBe(true);
    expect(kart.hopY).toBeGreaterThan(0);
    for (let i = 0; i < 60; i += 1) stepKartRace(kart, { throttle: 1, brake: 0, drift: 1, steer: 0.25 }, 0.02, 5160 + i * 20);
    expect(kart.turboStage).toBe(3);
    stepKartRace(kart, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, 6400);
    expect(kart.boostTimer).toBeGreaterThan(1.5);
    expect(kart.boostPeakKph).toBeGreaterThanOrEqual(130);

    // Time Trial spawns solo in P1 with zero AI rivals, and gravel traps register accurately
    const tt = createKartRaceState({ mode: "time-trial" });
    expect(tt.rivals.length).toBe(0);
    expect(tt.position).toBe(1);
    const trap = GP_GRAVEL_TRAPS[0]!;
    expect(isInsideGpGravelTrap(trap.x, trap.z)).toBe(true);
    expect(isInsideGpGravelTrap(GP_START_FINISH_POS.x, GP_START_FINISH_POS.z)).toBe(false);

    // 1.1km GP Circuit: Harder Apex AI outpaces Pro & Club, obstacles (ramps/oil) & all 5 Power Items work!
    expect(GP_PRECOMPUTED_LOOP.totalLength).toBeGreaterThan(1000);
    const clubRace = createKartRaceState({ mode: "gp", difficulty: "club" });
    const apexRace = createKartRaceState({ mode: "gp", difficulty: "apex" });
    expect(apexRace.rivals[0]!.baseKph).toBeGreaterThan(clubRace.rivals[0]!.baseKph + 10);

    // Item Box pickup -> roulette -> Nitro, Banana, Shell, Shield & Storm Zap activation
    const itemRace = createKartRaceState({ mode: "gp", difficulty: "apex" });
    itemRace.status = "racing";
    const box0 = GP_ITEM_BOX_SLOTS[0]!;
    itemRace.x = box0.x; itemRace.z = box0.z;
    stepKartRace(itemRace, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, 200);
    expect(itemRace.itemBoxes[0]!.respawnTimer).toBeGreaterThan(4.5);
    expect(itemRace.rouletteTimer).toBeGreaterThan(0.5);
    for (let i = 0; i < 45; i += 1) stepKartRace(itemRace, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, 220 + i * 20);
    expect(itemRace.heldItem).not.toBeNull();

    itemRace.heldItem = "banana";
    expect(activatePlayerKartItem(itemRace)).toBe(true);
    expect(itemRace.bananas.some((b) => b.active)).toBe(true);

    itemRace.heldItem = "shell";
    expect(activatePlayerKartItem(itemRace)).toBe(true);
    expect(itemRace.shells.some((s) => s.active)).toBe(true);

    itemRace.heldItem = "shield";
    expect(activatePlayerKartItem(itemRace)).toBe(true);
    expect(itemRace.shieldTimer).toBeGreaterThan(5.0);

    itemRace.heldItem = "zap";
    expect(activatePlayerKartItem(itemRace)).toBe(true);
    expect(itemRace.rivals.some((r) => r.spinOutTimer > 0.5)).toBe(true);

    // Jump Ramp launches kart airborne & landing triggers AIR BOOST!; Oil Slick triggers spin-out unless shielded
    const ramp0 = GP_JUMP_RAMPS[0]!;
    itemRace.x = ramp0.x; itemRace.z = ramp0.z; itemRace.airY = 0; itemRace.airVy = 0; itemRace.rampCooldown = 0;
    stepKartRace(itemRace, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, 2000);
    expect(itemRace.airVy).toBeGreaterThan(5);
    for (let i = 0; i < 50; i += 1) stepKartRace(itemRace, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, 2020 + i * 20);
    expect(itemRace.airY).toBe(0);
    expect(itemRace.boostTimer).toBeGreaterThan(0.2);

    const oil0 = GP_OIL_SLICKS[0]!;
    itemRace.x = oil0.x; itemRace.z = oil0.z; itemRace.shieldTimer = 0; itemRace.boostTimer = 0; itemRace.oilCooldown = 0; itemRace.spinOutTimer = 0;
    stepKartRace(itemRace, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, 4000);
    expect(itemRace.spinOutTimer).toBeGreaterThan(0.4);
  });

  it("keeps Pandesal vendor, Sports Courts, Karting Circuit, and new food showcase props within draw-call budgets", () => {
    stubCanvasDoc();
    const parent = new three.Group();
    const mats = createDistrictMaterials(three);
    const proxyKit = createHitProxyKit(three);

    const pandesalParent = new three.Group();
    const pandesal = buildPandesalVendor(three, pandesalParent, proxyKit, 4);
    let pandesalDraws = 0;
    pandesalParent.traverse((o) => { if ((o as three.Mesh).isMesh) pandesalDraws += 1; });
    expect(pandesalDraws).toBeLessThanOrEqual(16);
    pandesal.animate(1.0, 0.016, "high", false, 0, 0, false);

    const kartMesh = buildSculptedGoKartMesh(three, "#DC2626", "#FEF08A", "01", true, 4);
    let kartDraws = 0;
    kartMesh.group.traverse((o) => { if ((o as three.Mesh).isMesh) kartDraws += 1; });
    expect(kartDraws).toBeLessThanOrEqual(12);

    const sports = buildOutdoorSportsCourts(three, parent, mats, proxyKit, 4);
    const karting = buildKartingCircuit(three, parent, mats, proxyKit, 4);
    expect(sports.interactables.length).toBeGreaterThanOrEqual(2);
    expect(karting.interactables.length).toBeGreaterThanOrEqual(1);

    // All 6 full-scale 1.55–1.80km wide-road GP biome arenas build cleanly under tighter draw-call ceiling (<= 86)
    expect(KART_TRACK_IDS.length).toBe(6);
    for (const trackId of KART_TRACK_IDS) {
      const gpArena = buildFullScaleKartGpArena(three, "high", 4, trackId);
      gpArena.syncFrame(snapshotKartRaceFrame(createKartRaceState({ mode: "gp", difficulty: "apex", trackId })));
      let gpHighDraws = 0;
      gpArena.root.traverse((o) => { if (o.visible && (o as three.Mesh).isMesh) gpHighDraws += 1; });
      expect(gpHighDraws).toBeLessThanOrEqual(86);
      gpArena.setQuality("potato");
      gpArena.syncFrame(snapshotKartRaceFrame(createKartRaceState({ mode: "time-trial", trackId })));
      gpArena.applySky(getSkyPalette("night"));
      gpArena.dispose();
    }

    // Matcha Damo meme cup, Ilocos Empanada, and Malunggay Pandesal props build cleanly
    const matcha = buildShowcaseProp(three, "matcha-frappe");
    const empanada = buildShowcaseProp(three, "ilocos-empanada");
    const pandesalBag = buildShowcaseProp(three, "malunggay-pandesal");
    expect(matcha.group.children[0]!.children.length).toBeGreaterThan(8);
    expect(empanada.group.children[0]!.children.length).toBeGreaterThan(2);
    expect(pandesalBag.group.children[0]!.children.length).toBeGreaterThan(2);

    disposeObject3DTree(three, pandesalParent);
    disposeObject3DTree(three, kartMesh.group);
    disposeObject3DTree(three, parent);
    matcha.dispose();
    empanada.dispose();
    pandesalBag.dispose();
  });

  it("triggers minigame interact prompts across full court/pit perimeters and all sides", () => {
    const emptyMap = new Map();
    // Karting: standing right outside east face of Pit Bay (facing karts from boulevard) & on track,
    // while keeping the southbound boulevard lane (-395) free of false triggers!
    expect(findNearestInteractable(-495, 1780, [], emptyMap)?.id).toBe("karting-court");
    expect(findNearestInteractable(-840, 1510, [], emptyMap)?.id).toBe("karting-court");
    expect(findNearestInteractable(ROAD_LANES.westSouthboundX, 1780, [], emptyMap)).toBeNull();

    // Badminton & Pickleball: center court and all 4 outer sides trigger immediately
    expect(findNearestInteractable(BADMINTON_COURT_POS.x, BADMINTON_COURT_POS.y, [], emptyMap)?.id).toBe("badminton-court");
    expect(findNearestInteractable(BADMINTON_COURT_POS.x + 390, BADMINTON_COURT_POS.y, [], emptyMap)?.id).toBe("badminton-court");
    expect(findNearestInteractable(PICKLEBALL_COURT_POS.x, PICKLEBALL_COURT_POS.y, [], emptyMap)?.id).toBe("pickleball-court");
    expect(findNearestInteractable(PICKLEBALL_COURT_POS.x, PICKLEBALL_COURT_POS.y - 450, [], emptyMap)?.id).toBe("pickleball-court");

    // Basketball: north hoop, center court & south baseline all trigger cleanly
    expect(findNearestInteractable(BASKETBALL_COURT_POS.x, BASKETBALL_COURT_POS.y - 190, [], emptyMap)?.id).toBe("basketball-court");
    expect(findNearestInteractable(BASKETBALL_COURT_POS.x, BASKETBALL_COURT_POS.y + 320, [], emptyMap)?.id).toBe("basketball-court");

    // Playroom UNO & Tic-Tac-Toe: approaching from opposite east side still triggers nearest table
    expect(findNearestInteractable(UNO_TABLE_POS.x + 85, UNO_TABLE_POS.y, [], emptyMap)?.id).toBe("playroom-uno");
    expect(findNearestInteractable(TTT_TABLE_POS.x + 85, TTT_TABLE_POS.y, [], emptyMap)?.id).toBe("playroom-ttt");

    // Moby Gym Boxing Ring: triggers around north, south & west ropes (distinct from Heavy Bag)
    const gymRing = buildMobyGymLayoutData().stations.find((s) => s.id === "gym-boxing-ring")!;
    const northRing = getInteriorStationDistance(12.5, -3.4, gymRing);
    const southRing = getInteriorStationDistance(12.5, 2.8, gymRing);
    expect(northRing.dist).toBeLessThanOrEqual(northRing.limit);
    expect(southRing.dist).toBeLessThanOrEqual(southRing.limit);
  });

  it("guarantees zero Karting track/curb self-intersection and verifies Racket Rivals & Pickleball Rivals mechanics", () => {
    // 1. Strict geometric non-self-intersection check across ALL 96 spline segments (track + outer curb = halfW + 0.40m)
    const ring = KARTING_SPLINE_WAYPOINTS.map((p) => ({ x: to3dX(p.wx), z: to3dZ(p.wy) }));
    const count = ring.length;
    const maxOffset = KARTING_TRACK_HALF_WIDTH * SCALE_3D + 0.4;
    const rx: number[] = [];
    const rz: number[] = [];
    for (let i = 0; i < count; i += 1) {
      const [prev, nxt] = [ring[(i - 1 + count) % count]!, ring[(i + 1) % count]!];
      const dx = nxt.x - prev.x;
      const dz = nxt.z - prev.z;
      const len = Math.hypot(dx, dz) || 1;
      rx.push(-dz / len);
      rz.push(dx / len);
    }
    for (let i = 0; i < count; i += 1) {
      const nxt = (i + 1) % count;
      const cdx = ring[nxt]!.x - ring[i]!.x;
      const cdz = ring[nxt]!.z - ring[i]!.z;
      for (const s of [-1, 1] as const) {
        const edx = (ring[nxt]!.x + rx[nxt]! * maxOffset * s) - (ring[i]!.x + rx[i]! * maxOffset * s);
        const edz = (ring[nxt]!.z + rz[nxt]! * maxOffset * s) - (ring[i]!.z + rz[i]! * maxOffset * s);
        expect(edx * cdx + edz * cdz).toBeGreaterThan(0);
      }
    }

    // 1b. Strict geometric non-self-intersection, widened >=12m road & >1.45km length check across ALL 6 GP tracks
    expect(KART_TRACK_IDS.length).toBe(6);
    for (const trackId of KART_TRACK_IDS) {
      const tr = KART_TRACK_CATALOG[trackId];
      expect(tr.loop.totalLength).toBeGreaterThan(1450);
      expect(tr.trackHalfWidth).toBeGreaterThanOrEqual(6.0);
      expect(tr.sweepers.length).toBeGreaterThanOrEqual(3);
      expect(tr.airRings.length).toBeGreaterThanOrEqual(3);
      expect(tr.pulseHazards.length).toBeGreaterThanOrEqual(2);
      const pts = tr.splinePoints;
      const gpCount = pts.length;
      expect(gpCount).toBe(176);
      const gRx: number[] = [];
      const gRz: number[] = [];
      for (let i = 0; i < gpCount; i += 1) {
        const [prev, nxt] = [pts[(i - 1 + gpCount) % gpCount]!, pts[(i + 1) % gpCount]!];
        const dx = nxt.x - prev.x;
        const dz = nxt.z - prev.z;
        const len = Math.hypot(dx, dz) || 1;
        gRx.push(-dz / len);
        gRz.push(dx / len);
      }
      for (let i = 0; i < gpCount; i += 1) {
        const nxt = (i + 1) % gpCount;
        const cdx = pts[nxt]!.x - pts[i]!.x;
        const cdz = pts[nxt]!.z - pts[i]!.z;
        for (const off of [tr.curbOuter, tr.wallHalfWidth] as const) {
          for (const s of [-1, 1] as const) {
            const edx = (pts[nxt]!.x + gRx[nxt]! * off * s) - (pts[i]!.x + gRx[i]! * off * s);
            const edz = (pts[nxt]!.z + gRz[nxt]! * off * s) - (pts[i]!.z + gRz[i]! * off * s);
            expect(edx * cdx + edz * cdz).toBeGreaterThan(0);
          }
        }
      }
    }

    // 2. Racket Rivals (Badminton): Glass side-wall bounce, Tension, Dive Dash, Frost Spirit & Awakening!
    const badm = createRacquetMatch("badminton", "bot", "casual", "frost");
    badm.phase = "rally"; badm.lastHitter = "player";
    badm.ballX = 4.9; badm.ballY = 1.6; badm.ballZ = -1.5; badm.ballVx = 8.5; badm.ballVy = 1.0; badm.ballVz = -5.0;
    stepRacquetMatch(badm, { moveX: 0, moveZ: 0 }, 0.02, 100);
    expect(badm.wallBounceSeq).toBe(1);
    expect(badm.ballVx).toBeLessThan(0);
    expect(badm.tension).toBeGreaterThan(0);

    triggerRacquetDash(badm, 1, 0, "player");
    expect(badm.playerDashT).toBeGreaterThan(0);
    expect(badm.dashCooldown).toBeGreaterThan(1.0);

    triggerRacquetSpirit(badm);
    expect(badm.spiritArmed).toBe(true);
    badm.lastHitter = "opponent"; badm.ballX = badm.playerX; badm.ballY = 1.4; badm.ballZ = badm.playerZ;
    triggerRacquetShot(badm, "drive", 200, "player", 0.8);
    stepRacquetMatch(badm, { moveX: 0, moveZ: 0 }, 0.02, 220);
    expect(badm.opponentSlowTimer).toBeGreaterThan(2.0);

    badm.awakening = 100;
    triggerRacquetAwaken(badm);
    expect(badm.awakenTimer).toBeGreaterThan(5.0);

    // 3. Pickleball Rivals: Topspin vs Backspin Slice Dink bounce & Overhead Pop-Up flag!
    const pb = createRacquetMatch("pickleball", "bot", "casual");
    pb.phase = "rally"; pb.lastHitter = "opponent"; pb.bouncesOnSide = 1;
    pb.ballX = 0; pb.ballY = 1.65; pb.ballZ = 4.2;
    expect(snapshotRacquetFrame(pb).popUpReady).toBe(true);
    pb.playerX = 0; pb.playerZ = 4.2;
    triggerRacquetShot(pb, "drop", 300, "player");
    stepRacquetMatch(pb, { moveX: 0, moveZ: 0 }, 0.02, 320);
    expect(pb.spinKind).toBe("slice");
  });

  it("drives racquet hitstop, nonlinear swing curves, articulated avatar poses, and windscreen-safe dynamic camera modes", () => {
    stubCanvasDoc();
    // 1. Nonlinear 4-phase swing curve reaches peak snap early & smoothly recovers to 0
    const earlySnap = evaluateRacquetSwingCurve(0.8);
    const lateRecovery = evaluateRacquetSwingCurve(0.05);
    expect(earlySnap.phase).toBeGreaterThan(0.8);
    expect(Math.abs(lateRecovery.phase)).toBeLessThan(0.2);

    // 2. Hitstop triggers cleanly on Smash and unfreezes on subsequent frames
    const sim = createRacquetMatch("badminton", "bot", "pro", "slam");
    sim.phase = "rally"; sim.lastHitter = "opponent";
    sim.ballX = 0; sim.ballY = 1.75; sim.ballZ = 3.2;
    sim.playerX = 0; sim.playerZ = 3.3;
    triggerRacquetShot(sim, "smash", 100);
    stepRacquetMatch(sim, { moveX: 0, moveZ: 0, charging: 0.7 }, 0.016, 116);
    expect(sim.hitstopTimer).toBeGreaterThan(0.04);
    expect(sim.timeToLand).toBeGreaterThan(0.2);
    const frozenBallZ = sim.ballZ;
    stepRacquetMatch(sim, { moveX: 0, moveZ: 0 }, 0.02, 136);
    expect(sim.ballZ).toBe(frozenBallZ); // Frozen during hitstop!
    for (let i = 0; i < 4; i += 1) stepRacquetMatch(sim, { moveX: 0, moveZ: 0 }, 0.02, 156 + i * 20);
    expect(sim.hitstopTimer).toBe(0);
    expect(sim.ballZ).toBeLessThan(frozenBallZ);

    // 3. Full-body articulated avatar racquet poses stay finite across all shot types & reactions
    const kit = createAvatarSharedKit(three);
    const rig = createThreeAvatarRig(three, kit, {
      shirtColor: "#2563EB",
      skinColor: "#F5D0B5",
      accessory: "headphones",
      genderStyle: "masculine",
    });
    for (const kind of ["drive", "drop", "lob", "smash", "set"] as const) {
      rig.updatePose({
        isMoving: true, isSprinting: false, walkPhase: 2.1, jumpY: kind === "smash" ? 0.65 : 0,
        isSittingDesk: false, isSittingSpot: null, activeEmote: null, nowSec: 1.5, dt: 0.016, reducedMotion: false,
        pickleballGlam: true,
        racquetPose: {
          isGuest: false, vx: 4.5, vz: -2.2, walkPhase: 2.1, jumpY: kind === "smash" ? 0.65 : 0,
          landingSquash: 0.2, swing: 0.78, swingKind: kind, sideHand: kind === "drop" ? -1 : 1,
          charge: 0.5, dashT: 0.1, dashDirX: 1, dashDirZ: 0, ballDx: 1.2, ballY: 2.1, ballDz: -3.4,
          awakened: true, awakenBurstT: kind === "smash" ? 0.3 : 0, diveSlideT: kind === "drive" ? 0.2 : 0,
          isSelfSet: kind === "set", tension: 75, pointReaction: "none",
        },
      });
      expect(Number.isFinite(rig.bodyGroup.rotation.y)).toBe(true);
      expect(Number.isFinite(rig.bodyGroup.scale.y)).toBe(true);
    }
    rig.dispose();
    kit.dispose();

    // 4. All 3 racquet camera presets keep clear elevation over 2.25m windscreens & track high lobs + net rushes!
    const camOut = createRacquetCameraPoseOut();
    const baseFrame = snapshotRacquetFrame(sim, undefined, "player", "dynamic");
    for (const sport of ["badminton", "pickleball"] as const) {
      const m = createRacquetMatch(sport, "bot", "casual");
      m.phase = "rally";
      for (const mode of ["dynamic", "broadcast", "court-low"] as const) {
        for (const aspect of [16 / 9, 390 / 844]) {
          // Baseline deep position -> must clear 2.25m windscreen cleanly
          m.playerZ = sport === "badminton" ? 8.6 : 7.6;
          m.ballY = 1.1;
          const deepSnap = snapshotRacquetFrame(m, baseFrame, "player", mode);
          computeRacquetCameraPoseInto(camOut, deepSnap, aspect);
          expect(Number.isFinite(camOut.camX) && Number.isFinite(camOut.camY) && Number.isFinite(camOut.camZ)).toBe(true);
          expect(camOut.camY).toBeGreaterThan(2.55);

          // High lob pitches camera lookY up cleanly
          const lowLookY = camOut.lookY;
          m.ballY = 4.2;
          const lobSnap = snapshotRacquetFrame(m, baseFrame, "player", mode);
          computeRacquetCameraPoseInto(camOut, lobSnap, aspect);
          expect(camOut.lookY).toBeGreaterThan(lowLookY + 0.4);
        }
      }
      // Dynamic cam glides closer when rushing the net/Kitchen vs baseline
      m.playerZ = sport === "badminton" ? 8.6 : 7.6;
      const zBaseline = computeRacquetCameraPoseInto(camOut, snapshotRacquetFrame(m, baseFrame, "player", "dynamic"), 16 / 9).camZ;
      m.playerZ = 2.4;
      const zNet = computeRacquetCameraPoseInto(camOut, snapshotRacquetFrame(m, baseFrame, "player", "dynamic"), 16 / 9).camZ;
      expect(zNet).toBeLessThan(zBaseline - 1.5);
    }

    // 5. Racket Rivals Badminton: Self-Set -> Jump-Spike combo, Air-Dash, Dive-Save, Spirit FX anchors & 3D VFX
    const rr = createRacquetMatch("badminton", "bot", "pro", "slam");
    rr.phase = "rally";
    rr.lastHitter = "opponent";
    rr.playerX = 0; rr.playerZ = 4.2;
    rr.ballX = 0.2; rr.ballY = 1.3; rr.ballZ = 3.9;
    // Self-Set (`E`) pops shuttle skyward on player's own side with `isSelfSet = true` & `lastHitter = null`
    triggerRacquetShot(rr, "set", 100);
    stepRacquetMatch(rr, { moveX: 0, moveZ: 0 }, 0.02, 120);
    expect(rr.isSelfSet).toBe(true);
    expect(rr.setWindowTimer).toBeGreaterThan(0.9);
    expect(rr.lastHitter).toBeNull();
    expect(rr.ballVy).toBeGreaterThan(5);

    // Jump + Air-Dash + Airborne Spike on the Self-Set triggers Thunder Slam Spirit VFX + hitstop!
    triggerRacquetSpirit(rr);
    triggerRacquetJump(rr);
    expect(rr.playerJumpVy).toBeGreaterThan(5);
    expect(rr.playerStamina).toBeLessThan(100);
    for (let i = 0; i < 6; i += 1) stepRacquetMatch(rr, { moveX: 0.4, moveZ: -0.3 }, 0.02, 140 + i * 20);
    expect(rr.playerJumpY).toBeGreaterThan(0.25);
    triggerRacquetDash(rr, 0.5, -0.5);
    expect(rr.callout).toBe("AIR DASH!");
    rr.ballX = rr.playerX; rr.ballZ = rr.playerZ - 0.3; rr.ballY = 2.2;
    triggerRacquetShot(rr, "drive", 300, "player", 0.8);
    stepRacquetMatch(rr, { moveX: 0.5, moveZ: 0 }, 0.02, 320);
    expect(rr.isSelfSet).toBe(false);
    expect(rr.spiritFxSeq).toBe(1);
    expect(rr.lastSpiritUsed).toBe("slam");
    expect(rr.hitstopTimer).toBeGreaterThan(0.05);

    // Awakening activation bursts `awakenBurstSeq`, refills stamina, and resets dash cooldown
    rr.awakening = 100;
    rr.playerStamina = 15;
    rr.dashCooldown = 1.2;
    triggerRacquetAwaken(rr);
    expect(rr.awakenBurstSeq).toBe(1);
    expect(rr.awakenBurstT).toBeGreaterThan(0.5);
    expect(rr.playerStamina).toBe(100);
    expect(rr.dashCooldown).toBe(0);

    // Grounded dive-save dash toward wide incoming shuttle triggers `diveSlideT`
    const diveSim = createRacquetMatch("badminton", "bot", "casual", "curve");
    diveSim.phase = "rally";
    diveSim.lastHitter = "opponent";
    diveSim.playerX = -2.2; diveSim.playerZ = 4.5;
    diveSim.targetX = 2.4; diveSim.targetZ = 4.5;
    triggerRacquetDash(diveSim, 1, 0);
    expect(diveSim.diveSlideT).toBeGreaterThan(0.2);

    // Roblox Racket Rivals controls: 2D depth aimZ (high=deep clear, low=tight drop), V Emote & B Bubble Guard!
    const aimSim = createRacquetMatch("badminton", "bot", "casual", "curve");
    aimSim.phase = "rally"; aimSim.lastHitter = "opponent";
    aimSim.playerX = 0; aimSim.playerZ = 4.0;
    for (let i = 0; i < 12; i += 1) {
      aimSim.ballX = 0; aimSim.ballY = 2.6; aimSim.ballZ = 3.8; aimSim.ballVy = 0;
      stepRacquetMatch(aimSim, { moveX: 0, moveZ: 0, aimX: 0, aimZ: -1 }, 0.02, 100 + i * 20);
    }
    const deepAimZ = aimSim.playerAimZ;
    for (let i = 0; i < 12; i += 1) {
      aimSim.ballX = 0; aimSim.ballY = 2.6; aimSim.ballZ = 3.8; aimSim.ballVy = 0;
      stepRacquetMatch(aimSim, { moveX: 0, moveZ: 0, aimX: 0, aimZ: 1 }, 0.02, 400 + i * 20);
    }
    const shortAimZ = aimSim.playerAimZ;
    expect(deepAimZ).toBeLessThan(shortAimZ - 3.5);

    triggerRacquetEmote(aimSim);
    expect(aimSim.playerEmoteT).toBeGreaterThan(0.7);
    expect(aimSim.emoteSeq).toBe(1);

    triggerRacquetBubble(aimSim);
    expect(aimSim.playerBubbleTimer).toBeGreaterThan(0.7);
    expect(aimSim.bubbleCooldown).toBeGreaterThan(5.0);
    // Bubble auto-save rescues a wide low incoming shuttle right before floor contact!
    aimSim.ballX = 2.2; aimSim.ballY = 0.22; aimSim.ballZ = 4.2;
    aimSim.ballVx = 0; aimSim.ballVy = -4.5; aimSim.ballVz = 0.4;
    stepRacquetMatch(aimSim, { moveX: 0, moveZ: 0 }, 0.02, 700);
    expect(aimSim.lastHitter).toBe("player");
    expect(aimSim.ballVz).toBeLessThan(-1);

    // 3D Racket Rivals VFX + Spirit VFX build & sync cleanly across high and potato tiers
    stubCanvasDoc();
    const vfxParent = new three.Group();
    const vfxMats = createDistrictMaterials(three);
    const wallMat = new three.MeshStandardMaterial({ color: "#38BDF8", emissive: "#38BDF8" });
    const visuals = createRacquetMatchVisuals(three, vfxParent, vfxMats, wallMat, 4);
    expect(visuals.root.visible).toBe(false);
    const rrFrame = snapshotRacquetFrame(rr, undefined, "player", "dynamic");
    visuals.syncFrame(rrFrame, "high");
    expect(visuals.root.visible).toBe(true);
    visuals.syncFrame(rrFrame, "potato");
    visuals.syncFrame(null, "high");
    expect(visuals.root.visible).toBe(false);
    disposeObject3DTree(three, vfxParent);
    wallMat.dispose();
  });
});
