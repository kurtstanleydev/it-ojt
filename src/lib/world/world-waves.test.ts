import * as three from "three";
import { afterEach, describe, expect, it } from "vitest";
import { computeSpatialAmbienceMix } from "@/lib/world/audio/spatial-ambience";
import { detectWorldSurface } from "@/lib/world/audio/surface-audio";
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
  CAMPFIRE_POS,
  getGroundElevation,
  OFFICE_LEFT,
  OFFICE_TOP,
  ROAD_LANES,
  sampleSpeedHumpAt,
  SPEED_HUMP_PEAK_M,
  SPEED_HUMP_SPECS,
  WISHING_POND_POS,
} from "@/lib/world/layout";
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
import { to3dX, to3dZ } from "@/lib/world/three-room";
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
    attachFoliageWindShader(foliageMat, uniforms, { amp: 0.08, freq: 1.4, keySuffix: "test-leaf" });
    expect(foliageMat.customProgramCacheKey()).toContain("test-leaf");
    const folOut = runCompile(foliageMat, three.ShaderLib.lambert);
    expect(folOut.vertexShader).toContain("uOjtTime");
    expect(folOut.vertexShader).toContain("uOjtWind");
    expect(folOut.fragmentShader).toContain("uOjtSunDir");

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
});
