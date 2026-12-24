import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { softBox } from "@/lib/world/model-geometry";
import type { VehicleSharedTextureCache } from "@/lib/world/outdoors/jeepney-textures";
import { createCurvedWindscreenGeometry } from "@/lib/world/outdoors/motorcycle-parts";
import { createSculptedProfileGeometry } from "@/lib/world/outdoors/motorcycle-profiles";
import { createPhPlateTexture } from "@/lib/world/outdoors/motorcycle-specs";
import type { BuiltMotorcycle, MotorcycleSpawnSpec } from "@/lib/world/outdoors/street-motorcycles";
import { createSoftRadialTexture, makeCanvasTexture } from "@/lib/world/three-textures";

function createTodaSidecarDecalTexture(
  three: typeof THREE,
  todaCode: string,
  bodyHex: string,
  accentHex: string,
  anisotropy: number,
  texCache?: VehicleSharedTextureCache,
): THREE.CanvasTexture {
  const key = `${todaCode}:${bodyHex}:${accentHex}`;
  const cached = texCache?.todaDecalByKey.get(key);
  if (cached) return cached;
  const tex = makeCanvasTexture(
    three,
    192,
    80,
    (ctx) => {
      ctx.fillStyle = bodyHex;
      ctx.fillRect(0, 0, 192, 80);
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 0, 192, 11);
      ctx.fillRect(0, 69, 192, 11);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 11, 192, 3);
      ctx.fillRect(0, 66, 192, 3);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 24px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(todaCode, 96, 33, 176);
      ctx.fillStyle = "#FEF08A";
      ctx.font = "800 11px ui-monospace, monospace";
      ctx.fillText("GOD BLESS OUR TRIP", 96, 55, 178);
    },
    { anisotropy },
  );
  texCache?.todaDecalByKey.set(key, tex);
  return tex;
}

/**
 * Builds an unmistakable, sculpted 3D Philippine TODA Tricycle (Honda TMX / Barako 125
 * with teardrop tank, finned cylinder engine, spoked wheels, sculpted bullet-nose stainless
 * passenger sidecar, flared 3rd-wheel mudguard, arched trapal canopy roof & OJT-TODA decals).
 * Optimizes frontForkPivot, frontWheel, rearWheel & bodyPivot for ultra-low draw calls!
 */
export function buildTricycleMesh(
  three: typeof THREE,
  spec: MotorcycleSpawnSpec,
  includeRider: boolean,
  anisotropy: number,
  texCache?: VehicleSharedTextureCache,
): BuiltMotorcycle {
  const group = new three.Group();
  const bodyPivot = new three.Group();
  group.add(bodyPivot);

  // Unified quantized PBR bucket (`r=0.2,m=0.5`) + Lambert matte dark metal/rubber/tarp/seat + emissive Lambert lenses
  const bodyMat = new three.MeshStandardMaterial({ color: spec.bodyColor, roughness: 0.2, metalness: 0.5 });
  const stainlessMat = new three.MeshStandardMaterial({ color: "#E2E8F0", roughness: 0.2, metalness: 0.5 });
  const darkMetalMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const tireMat = new three.MeshLambertMaterial({ color: "#14161B" });
  const seatMat = new three.MeshLambertMaterial({ color: "#27272A" });
  const vinylSeatMat = new three.MeshLambertMaterial({ color: "#7F1D1D" });
  const tarpMat = new three.MeshLambertMaterial({ color: spec.accentColor });
  const glassMat = new three.MeshLambertMaterial({
    color: "#BAE6FD", transparent: true, opacity: 0.72,
  });

  const headlightMat = new three.MeshLambertMaterial({
    color: "#FFFBEB", emissive: "#FEF08A", emissiveIntensity: 0.45,
  });
  const taillightMat = new three.MeshLambertMaterial({
    color: "#EF4444", emissive: "#DC2626", emissiveIntensity: 0.45,
  });
  const leftSignalMat = new three.MeshLambertMaterial({
    color: "#F59E0B",
    emissive: includeRider ? "#000000" : "#F59E0B",
    emissiveIntensity: includeRider ? 0 : 0.12,
  });
  const rightSignalMat = new three.MeshLambertMaterial({
    color: "#F59E0B",
    emissive: includeRider ? "#000000" : "#F59E0B",
    emissiveIntensity: includeRider ? 0 : 0.12,
  });

  // Ground contact shadow & headlight cone (sharing cached textures when available)
  const shadowTex =
    texCache?.shadowTex ??
    createSoftRadialTexture(three, "rgba(10, 14, 22, 0.52)", "rgba(10, 14, 22, 0)");
  const shadow = new three.Mesh(
    new three.PlaneGeometry(2.2, 2.6),
    new three.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(-0.36, 0.032, 0);
  group.add(shadow);

  const beamTex =
    texCache?.beamTex ??
    createSoftRadialTexture(three, "rgba(255, 245, 196, 0.45)", "rgba(255, 245, 196, 0)");
  const headlightBeamMat = new three.MeshBasicMaterial({
    map: beamTex,
    transparent: true,
    opacity: 0.45,
    blending: three.AdditiveBlending,
    depthWrite: false,
  });
  const headlightBeamMesh = new three.Mesh(new three.PlaneGeometry(2.4, 5.2), headlightBeamMat);
  headlightBeamMesh.rotation.x = -Math.PI / 2;
  headlightBeamMesh.position.set(-0.15, 0.045, 3.2);
  headlightBeamMesh.visible = false;
  if (!includeRider) bodyPivot.add(headlightBeamMesh);

  // 1. MOTORCYCLE LEFT CHASSIS (Honda TMX / Barako 125 at x = 0; +X = driver left, -X = driver right!)
  const makeSpokedWheel = (offsetX = 0, withBrakeHub = false) => {
    const pivot = new three.Group();
    const tire = new three.Mesh(new three.TorusGeometry(0.185, 0.058, 8, 16), tireMat);
    tire.rotation.y = Math.PI / 2;
    tire.position.x = offsetX;
    const rim = new three.Mesh(new three.TorusGeometry(0.132, 0.015, 6, 14), stainlessMat);
    rim.rotation.y = Math.PI / 2;
    rim.position.x = offsetX;
    const drumHub = new three.Mesh(new three.CylinderGeometry(0.056, 0.056, 0.095, 10), stainlessMat);
    drumHub.rotation.z = Math.PI / 2;
    drumHub.position.x = offsetX;
    pivot.add(tire, rim, drumHub);
    if (withBrakeHub) {
      // Stepped sidecar drum brake backing plate & outer cap
      const brakeDrum = new three.Mesh(new three.CylinderGeometry(0.088, 0.084, 0.042, 10), stainlessMat);
      brakeDrum.rotation.z = Math.PI / 2;
      brakeDrum.position.x = offsetX + 0.046;
      pivot.add(brakeDrum);
    }
    const spokeGeo = new three.BoxGeometry(0.013, 0.255, 0.013);
    for (let s = 0; s < 4; s += 1) {
      const sp = new three.Mesh(spokeGeo, stainlessMat);
      sp.position.x = offsetX;
      sp.rotation.x = (Math.PI * s) / 4;
      pivot.add(sp);
    }
    return pivot;
  };

  const frontForkPivot = new three.Group();
  frontForkPivot.position.set(0, 0.68, 0.58);
  const frontWheel = makeSpokedWheel();
  frontWheel.position.set(0, -0.435, 0.06);
  frontForkPivot.add(frontWheel);

  const gaiterRibGeo = new three.TorusGeometry(0.028, 0.008, 5, 8);
  for (const fx of [-0.09, 0.09]) {
    const forkTube = new three.Mesh(new three.CylinderGeometry(0.022, 0.022, 0.62, 6), stainlessMat);
    forkTube.position.set(fx, -0.14, 0.02);
    forkTube.rotation.x = -0.16;
    frontForkPivot.add(forkTube);
    // Front fork black rubber accordion gaiter boots
    for (let g = 0; g < 4; g += 1) {
      const rib = new three.Mesh(gaiterRibGeo, tireMat);
      rib.rotation.x = Math.PI / 2 - 0.16;
      rib.position.set(fx, -0.16 - g * 0.036, 0.023 + g * 0.006);
      frontForkPivot.add(rib);
    }
  }
  const frontFender = new three.Mesh(
    new three.CylinderGeometry(0.27, 0.27, 0.13, 10, 1, true, 0.35, 1.45),
    stainlessMat,
  );
  frontFender.rotation.z = Math.PI / 2;
  frontFender.position.set(0, -0.435, 0.06);
  frontForkPivot.add(frontFender);

  const bar = new three.Mesh(new three.CylinderGeometry(0.018, 0.018, 0.64, 7), stainlessMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 0.3, -0.06);
  for (const dir of [-1, 1]) {
    const grip = new three.Mesh(new three.CylinderGeometry(0.025, 0.025, 0.12, 6), seatMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(dir * 0.28, 0.3, -0.06);
    frontForkPivot.add(grip);
    const stalk = new three.Mesh(new three.CylinderGeometry(0.008, 0.008, 0.16, 5), stainlessMat);
    stalk.position.set(dir * 0.22, 0.38, -0.04);
    stalk.rotation.z = -dir * 0.32;
    frontForkPivot.add(stalk);
    const mirror = new three.Mesh(new three.CylinderGeometry(0.048, 0.048, 0.02, 8), stainlessMat);
    mirror.rotation.x = Math.PI / 2;
    mirror.position.set(dir * 0.27, 0.45, -0.04);
    frontForkPivot.add(mirror);
  }
  // Classic TMX chrome speedometer pod + round chrome-bezeled headlamp
  const speedo = new three.Mesh(new three.CylinderGeometry(0.048, 0.042, 0.055, 8), stainlessMat);
  speedo.position.set(0, 0.31, 0.03);
  speedo.rotation.x = 0.45;
  const roundHeadlight = new three.Mesh(new three.CylinderGeometry(0.105, 0.095, 0.11, 12), headlightMat);
  roundHeadlight.rotation.x = Math.PI / 2;
  roundHeadlight.position.set(0, 0.18, 0.145);
  const headBezel = new three.Mesh(new three.TorusGeometry(0.108, 0.016, 6, 12), stainlessMat);
  headBezel.position.set(0, 0.18, 0.19);
  const headHousing = new three.Mesh(new three.SphereGeometry(0.116, 10, 8), darkMetalMat);
  headHousing.position.set(0, 0.18, 0.08);
  frontForkPivot.add(bar, speedo, roundHeadlight, headBezel, headHousing);
  bodyPivot.add(frontForkPivot);

  // Rear axle pivot (coaxial left bike wheel at x = 0 + right sidecar 3rd wheel w/ brake hub at x = -1.24!)
  const rearWheel = makeSpokedWheel(0, false);
  rearWheel.position.set(0, 0.245, -0.62);
  const sideWheel = makeSpokedWheel(-1.24, true);
  for (let i = sideWheel.children.length - 1; i >= 0; i -= 1) {
    rearWheel.add(sideWheel.children[i]!);
  }
  bodyPivot.add(rearWheel);

  // Sculpted TMX/Barako teardrop fuel tank, finned 125cc cylinder engine, bench seat & chrome exhaust
  const crankcase = new three.Mesh(softBox(three, 0.24, 0.2, 0.42, 0.035), darkMetalMat);
  crankcase.position.set(0, 0.38, 0.02);
  bodyPivot.add(crankcase);
  for (let fin = 0; fin < 3; fin += 1) {
    const finPlate = new three.Mesh(new three.BoxGeometry(0.22, 0.022, 0.24), stainlessMat);
    finPlate.position.set(0, 0.5 + fin * 0.045, 0.12);
    bodyPivot.add(finPlate);
  }
  const frameBack = new three.Mesh(softBox(three, 0.2, 0.2, 0.56, 0.024), darkMetalMat);
  frameBack.position.set(0, 0.46, -0.32);
  bodyPivot.add(frameBack);

  const teardropTank = new three.Mesh(
    createSculptedProfileGeometry(
      three,
      [[-0.08, 0.62], [-0.04, 0.78], [0.16, 0.88], [0.42, 0.84], [0.48, 0.7], [0.36, 0.62]],
      0.3,
      0.036,
    ),
    bodyMat,
  );
  teardropTank.castShadow = true;
  const tankCap = new three.Mesh(new three.CylinderGeometry(0.04, 0.04, 0.022, 8), stainlessMat);
  tankCap.position.set(0, 0.89, 0.24);
  const bikeSeat = new three.Mesh(softBox(three, 0.31, 0.14, 0.68, 0.034), seatMat);
  bikeSeat.position.set(0, 0.74, -0.36);

  // Twin chrome rear shocks + classic megaphone exhaust
  for (const sx of [-0.14, 0.14]) {
    const shock = new three.Mesh(new three.CylinderGeometry(0.024, 0.024, 0.36, 7), stainlessMat);
    shock.position.set(sx, 0.46, -0.54);
    shock.rotation.x = 0.26;
    bodyPivot.add(shock);
  }
  const exhaustPipe = new three.Mesh(new three.CylinderGeometry(0.026, 0.056, 0.84, 8), stainlessMat);
  exhaustPipe.rotation.x = Math.PI / 2;
  exhaustPipe.position.set(0.21, 0.32, -0.38);

  const rearTail = new three.Mesh(softBox(three, 0.18, 0.1, 0.075, 0.015), taillightMat);
  rearTail.position.set(0, 0.66, -0.82);
  const leftSig = new three.Mesh(softBox(three, 0.06, 0.06, 0.06, 0.012), leftSignalMat);
  leftSig.position.set(0.18, 0.66, -0.8);
  const rightSig = new three.Mesh(softBox(three, 0.06, 0.06, 0.06, 0.012), rightSignalMat);
  rightSig.position.set(-1.08, 0.66, -0.8);
  // Rear footrest bar spanning bike/sidecar gap + rubberized foot grips
  const rearFootrest = new three.Mesh(new three.CylinderGeometry(0.018, 0.018, 0.62, 6), stainlessMat);
  rearFootrest.rotation.z = Math.PI / 2;
  rearFootrest.position.set(-0.04, 0.28, -0.18);
  const leftFootGrip = new three.Mesh(new three.CylinderGeometry(0.024, 0.024, 0.12, 6), tireMat);
  leftFootGrip.rotation.z = Math.PI / 2;
  leftFootGrip.position.set(0.24, 0.28, -0.18);
  bodyPivot.add(teardropTank, tankCap, bikeSeat, exhaustPipe, rearTail, leftSig, rightSig, rearFootrest, leftFootGrip);

  // 2. SCULPTED BULLET-NOSE STAINLESS PHILIPPINE SIDECAR ON DRIVER'S RIGHT (x = -0.44 .. -1.24!)
  const scX = -0.82;
  for (const cz of [-0.46, 0.36]) {
    const strut = new three.Mesh(new three.CylinderGeometry(0.028, 0.028, 0.82, 6), stainlessMat);
    strut.rotation.z = Math.PI / 2;
    strut.position.set(-0.42, 0.32, cz);
    bodyPivot.add(strut);
  }

  // Sculpted torpedo/bullet front cowl + rear trunk hump + floor pan (non-shadow floor merges w/ Lambert!)
  const scFloor = new three.Mesh(softBox(three, 0.78, 0.095, 1.54, 0.02), darkMetalMat);
  scFloor.position.set(scX, 0.29, -0.02);

  const scBulletNose = new three.Mesh(
    createSculptedProfileGeometry(
      three,
      [[0.22, 0.3], [0.22, 0.86], [0.58, 0.82], [0.92, 0.62], [0.88, 0.32]],
      0.76,
      0.036,
    ),
    bodyMat,
  );
  scBulletNose.position.x = scX;
  scBulletNose.castShadow = true;

  const scStainlessTrim = new three.Mesh(softBox(three, 0.79, 0.13, 0.3, 0.024), stainlessMat);
  scStainlessTrim.position.set(scX, 0.56, 0.78);

  const scOuterWall = new three.Mesh(
    createSculptedProfileGeometry(
      three,
      [[-0.78, 0.3], [-0.78, 1.12], [-0.42, 1.06], [0.24, 0.84], [0.24, 0.3]],
      0.09,
      0.018,
    ),
    bodyMat,
  );
  scOuterWall.position.x = -1.18;
  scOuterWall.castShadow = true;

  // Rear passenger bulkhead + rounded trunk hump ("compartment")
  const scRearHull = new three.Mesh(
    createSculptedProfileGeometry(
      three,
      [[-0.86, 0.32], [-0.88, 0.74], [-0.74, 1.12], [-0.6, 1.12], [-0.6, 0.32]],
      0.76,
      0.028,
    ),
    bodyMat,
  );
  scRearHull.position.x = scX;
  scRearHull.castShadow = true;

  // Flared stainless mudguard over 3rd wheel + rubber mudflap w/ red reflector + step-in running board + entry grab-rail
  const thirdFender = new three.Mesh(
    new three.CylinderGeometry(0.28, 0.28, 0.16, 10, 1, true, 0.45, 2.2),
    stainlessMat,
  );
  thirdFender.rotation.z = Math.PI / 2;
  thirdFender.position.set(-1.24, 0.245, -0.62);
  const sideMudflap = new three.Mesh(new three.BoxGeometry(0.15, 0.19, 0.022), tireMat);
  sideMudflap.position.set(-1.24, 0.15, -0.89);
  sideMudflap.rotation.x = 0.14;
  const sideReflector = new three.Mesh(new three.BoxGeometry(0.09, 0.036, 0.018), taillightMat);
  sideReflector.position.set(-1.24, 0.17, -0.905);
  const stepPlate = new three.Mesh(softBox(three, 0.22, 0.04, 0.56, 0.01), stainlessMat);
  stepPlate.position.set(-0.42, 0.27, -0.02);
  // Stainless sidecar entry grab-rail along inner boarding edge
  const grabRailVert = new three.Mesh(new three.CylinderGeometry(0.016, 0.016, 0.54, 6), stainlessMat);
  grabRailVert.position.set(-0.45, 0.78, 0.22);
  const grabRailTop = new three.Mesh(new three.CylinderGeometry(0.016, 0.016, 0.28, 6), stainlessMat);
  grabRailTop.rotation.x = Math.PI / 2;
  grabRailTop.position.set(-0.45, 1.05, 0.12);
  bodyPivot.add(sideMudflap, sideReflector, grabRailVert, grabRailTop);

  // Cushioned red-vinyl passenger bench + padded backrest inside sidecar
  const scBench = new three.Mesh(softBox(three, 0.66, 0.14, 0.52, 0.032), vinylSeatMat);
  scBench.position.set(scX, 0.51, -0.34);
  const scBackrest = new three.Mesh(softBox(three, 0.66, 0.42, 0.11, 0.028), vinylSeatMat);
  scBackrest.position.set(scX, 0.78, -0.56);

  // Curved acrylic sidecar windshield + stainless sidecar headlamp & tubular front bumper
  const scWindshield = new three.Mesh(createCurvedWindscreenGeometry(three, 0.68, 0.52, 0.09), glassMat);
  scWindshield.position.set(scX, 1.1, 0.33);
  scWindshield.rotation.x = -0.18;
  const scLightBezel = new three.Mesh(new three.CylinderGeometry(0.088, 0.088, 0.075, 10), stainlessMat);
  scLightBezel.rotation.x = Math.PI / 2;
  scLightBezel.position.set(scX - 0.12, 0.66, 0.89);
  const scLight = new three.Mesh(new three.CylinderGeometry(0.072, 0.072, 0.09, 10), headlightMat);
  scLight.rotation.x = Math.PI / 2;
  scLight.position.set(scX - 0.12, 0.66, 0.91);
  const scBumper = new three.Mesh(new three.CylinderGeometry(0.028, 0.028, 0.84, 7), stainlessMat);
  scBumper.rotation.z = Math.PI / 2;
  scBumper.position.set(scX, 0.36, 0.95);
  // Front stainless bumper overriders + lower brush guard bar
  for (const ox of [-0.24, 0.24]) {
    const overrider = new three.Mesh(softBox(three, 0.042, 0.17, 0.055, 0.012), stainlessMat);
    overrider.position.set(scX + ox, 0.41, 0.965);
    bodyPivot.add(overrider);
  }
  const scLowerBumper = new three.Mesh(new three.CylinderGeometry(0.018, 0.018, 0.72, 6), stainlessMat);
  scLowerBumper.rotation.z = Math.PI / 2;
  scLowerBumper.position.set(scX, 0.27, 0.94);
  bodyPivot.add(scLowerBumper);

  // 3. ARCHED DOMED TODA TRAPAL CANOPY ROOF + ROOF-RACK CARGO RAILS + CEILING DOME LIGHT
  for (const [rx, rz] of [[-0.46, 0.32], [-1.16, 0.32], [-0.46, -0.72], [-1.16, -0.72], [0.14, -0.72]] as const) {
    const post = new three.Mesh(new three.CylinderGeometry(0.022, 0.022, 1.15, 6), stainlessMat);
    post.position.set(rx, 1.12, rz);
    bodyPivot.add(post);
  }
  const canopyArchGeo = createSculptedProfileGeometry(
    three,
    [[-0.84, 1.68], [-0.74, 1.78], [0.34, 1.78], [0.46, 1.68], [0.42, 1.65], [-0.8, 1.65]],
    1.46,
    0.02,
  );
  const canopyRoof = new three.Mesh(canopyArchGeo, tarpMat);
  canopyRoof.position.x = -0.56;
  canopyRoof.castShadow = true;
  // Tubular stainless roof-rack cargo rails + interior ceiling dome lamp (shares live headlightMat!)
  for (const rrx of [-1.16, 0.04]) {
    const sideRail = new three.Mesh(new three.CylinderGeometry(0.014, 0.014, 0.96, 5), stainlessMat);
    sideRail.rotation.x = Math.PI / 2;
    sideRail.position.set(rrx, 1.85, -0.2);
    bodyPivot.add(sideRail);
  }
  for (const rrz of [-0.66, 0.26]) {
    const crossRail = new three.Mesh(new three.CylinderGeometry(0.014, 0.014, 1.22, 5), stainlessMat);
    crossRail.rotation.z = Math.PI / 2;
    crossRail.position.set(-0.56, 1.85, rrz);
    bodyPivot.add(crossRail);
  }
  const domeLight = new three.Mesh(new three.SphereGeometry(0.048, 7, 5), headlightMat);
  domeLight.scale.set(1, 0.55, 1);
  domeLight.position.set(scX, 1.64, -0.14);
  bodyPivot.add(domeLight);
  const canopyVisor = new three.Mesh(softBox(three, 1.48, 0.14, 0.12, 0.02), bodyMat);
  canopyVisor.position.set(-0.56, 1.68, 0.44);
  canopyVisor.rotation.x = 0.16;
  canopyVisor.castShadow = true;
  // Rolled-up side rain trapal curtain tucked cleanly along right roof eaves
  const rolledCurtain = new three.Mesh(new three.CylinderGeometry(0.042, 0.042, 1.14, 7), tarpMat);
  rolledCurtain.rotation.x = Math.PI / 2;
  rolledCurtain.position.set(-1.26, 1.63, -0.2);

  // Single-draw OJT-TODA Sidecar Decal + Rear License Plate (cached in VehicleSharedTextureCache!)
  const decalTex = createTodaSidecarDecalTexture(three, spec.plateCode, spec.bodyColor, spec.accentColor, anisotropy, texCache);
  const sideDecal = new three.Mesh(
    new three.PlaneGeometry(1.12, 0.38),
    new three.MeshLambertMaterial({ map: decalTex }),
  );
  sideDecal.rotation.y = -Math.PI / 2;
  sideDecal.position.set(-1.236, 0.58, -0.02);

  const rearPlate = new three.Mesh(
    new three.PlaneGeometry(0.28, 0.16),
    new three.MeshBasicMaterial({ map: createPhPlateTexture(three, spec.plateCode, anisotropy, texCache) }),
  );
  rearPlate.rotation.y = Math.PI;
  rearPlate.position.set(scX, 0.5, -0.918);

  bodyPivot.add(
    scFloor, scBulletNose, scStainlessTrim, scOuterWall, scRearHull, thirdFender, stepPlate,
    scBench, scBackrest, scWindshield, scLightBezel, scLight, scBumper,
    canopyRoof, canopyVisor, rolledCurtain, sideDecal, rearPlate,
  );

  // 4. Optional AI TODA Driver seated on motorcycle saddle
  if (includeRider) {
    const skinMat = new three.MeshLambertMaterial({ color: "#D29B74" });
    const shirtMat = new three.MeshLambertMaterial({ color: spec.accentColor });
    const capMat = new three.MeshLambertMaterial({ color: "#1E293B" });
    const torso = new three.Mesh(softBox(three, 0.34, 0.44, 0.24, 0.045), shirtMat);
    torso.position.set(0, 1.06, -0.22);
    torso.rotation.x = 0.14;
    const head = new three.Mesh(new three.SphereGeometry(0.15, 9, 8), skinMat);
    head.position.set(0, 1.38, -0.18);
    const cap = new three.Mesh(new three.CylinderGeometry(0.155, 0.155, 0.075, 10), capMat);
    cap.position.set(0, 1.46, -0.18);
    const brim = new three.Mesh(new three.BoxGeometry(0.16, 0.022, 0.12), capMat);
    brim.position.set(0, 1.43, -0.06);
    bodyPivot.add(torso, head, cap, brim);
  }

  const liveMats = includeRider
    ? new Set<THREE.Material>([headlightMat, taillightMat])
    : new Set<THREE.Material>([headlightMat, taillightMat, leftSignalMat, rightSignalMat, headlightBeamMat]);
  const optCfg = { liveMaterials: liveMats, keepRootDynamic: true, disposeReplaced: true, ownerRootForDispose: group };
  optimizeStaticSubtree(three, frontWheel, optCfg);
  optimizeStaticSubtree(three, rearWheel, optCfg);
  if (includeRider) {
    optimizeStaticSubtree(three, bodyPivot, { ...optCfg, liveRoots: new Set<THREE.Object3D>([frontWheel, rearWheel, headlightBeamMesh]) });
  } else {
    optimizeStaticSubtree(three, frontForkPivot, { ...optCfg, liveRoots: new Set<THREE.Object3D>([frontWheel]) });
    optimizeStaticSubtree(three, bodyPivot, { ...optCfg, liveRoots: new Set<THREE.Object3D>([frontForkPivot, rearWheel, headlightBeamMesh]) });
  }

  return {
    group, bodyPivot, frontForkPivot, frontWheel, rearWheel,
    headlightMat, taillightMat, leftSignalMat, rightSignalMat,
    headlightBeamMat, headlightBeamMesh, spec,
  };
}
