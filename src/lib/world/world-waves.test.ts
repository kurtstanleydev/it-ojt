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
  OFFICE_LEFT,
  OFFICE_TOP,
  ROAD_LANES,
  WISHING_POND_POS,
} from "@/lib/world/layout";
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
});
