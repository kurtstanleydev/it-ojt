import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import type { BuiltMotorcycle, MotorcycleSpawnSpec } from "@/lib/world/outdoors/street-motorcycles";
import { createPhPlateTexture } from "@/lib/world/outdoors/motorcycle-specs";
import { createSoftRadialTexture, makeCanvasTexture } from "@/lib/world/three-textures";
import { makeFrontSignBox } from "@/lib/world/three-utils";

function createTodaSidecarDecalTexture(
  three: typeof THREE,
  todaCode: string,
  bodyHex: string,
  accentHex: string,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    112,
    (ctx) => {
      ctx.fillStyle = bodyHex;
      ctx.fillRect(0, 0, 256, 112);
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 0, 256, 18);
      ctx.fillRect(0, 94, 256, 18);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 32px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(todaCode, 128, 46);
      ctx.fillStyle = "#FEF08A";
      ctx.font = "800 15px monospace";
      ctx.fillText("GOD BLESS OUR TRIP", 128, 78);
    },
    { anisotropy },
  );
}

/**
 * Builds an unmistakable, sculpted 3D Philippine TODA Tricycle (TMX/Barako 125cc motorcycle
 * bolted to a painted stainless passenger sidecar with canopy roof, curved windshield, 3rd wheel,
 * and OJT-TODA decals). Conforms to `BuiltMotorcycle` so players can drive it directly AND AI
 * tricycles can cruise the boulevards seamlessly!
 */
export function buildTricycleMesh(
  three: typeof THREE,
  spec: MotorcycleSpawnSpec,
  includeRider: boolean,
  anisotropy: number,
): BuiltMotorcycle {
  const group = new three.Group();
  const bodyPivot = new three.Group();
  group.add(bodyPivot);

  const bodyMat = new three.MeshStandardMaterial({
    color: spec.bodyColor,
    roughness: 0.24,
    metalness: 0.35,
  });
  const stainlessMat = new three.MeshStandardMaterial({
    color: "#E2E8F0",
    roughness: 0.2,
    metalness: 0.8,
  });
  const darkMetalMat = new three.MeshStandardMaterial({
    color: "#1E293B",
    roughness: 0.55,
    metalness: 0.45,
  });
  const tireMat = new three.MeshLambertMaterial({ color: "#18181B" });
  const seatMat = new three.MeshLambertMaterial({ color: "#27272A" });
  const tarpMat = new three.MeshLambertMaterial({ color: spec.accentColor });
  const glassMat = new three.MeshStandardMaterial({
    color: "#BAE6FD",
    roughness: 0.14,
    metalness: 0.25,
    transparent: true,
    opacity: 0.72,
  });

  const headlightMat = new three.MeshStandardMaterial({
    color: "#FFFBEB",
    emissive: "#FEF08A",
    emissiveIntensity: 0.45,
    roughness: 0.18,
  });
  const taillightMat = new three.MeshStandardMaterial({
    color: "#EF4444",
    emissive: "#DC2626",
    emissiveIntensity: 0.45,
    roughness: 0.22,
  });
  const leftSignalMat = new three.MeshStandardMaterial({
    color: "#F59E0B",
    emissive: "#F59E0B",
    emissiveIntensity: 0.12,
    roughness: 0.24,
  });
  const rightSignalMat = new three.MeshStandardMaterial({
    color: "#F59E0B",
    emissive: "#F59E0B",
    emissiveIntensity: 0.12,
    roughness: 0.24,
  });

  // Ground contact shadow covering both bike + right-side passenger sidecar!
  const shadow = new three.Mesh(
    new three.PlaneGeometry(2.15, 2.55),
    new three.MeshBasicMaterial({
      map: createSoftRadialTexture(three, "rgba(10, 14, 22, 0.52)", "rgba(10, 14, 22, 0)"),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0.36, 0.032, 0);
  group.add(shadow);

  // Soft headlight ground beam cone (visible at night / high beam)
  const headlightBeamMat = new three.MeshBasicMaterial({
    map: createSoftRadialTexture(three, "rgba(255, 245, 196, 0.45)", "rgba(255, 245, 196, 0)"),
    transparent: true,
    opacity: 0.45,
    blending: three.AdditiveBlending,
    depthWrite: false,
  });
  const headlightBeamMesh = new three.Mesh(new three.PlaneGeometry(2.4, 5.2), headlightBeamMat);
  headlightBeamMesh.rotation.x = -Math.PI / 2;
  headlightBeamMesh.position.set(0.15, 0.045, 3.2);
  headlightBeamMesh.visible = false;
  bodyPivot.add(headlightBeamMesh);

  // 1. MOTORCYCLE LEFT CHASSIS (x = 0 so driver sits centered on the bike seat!)
  const makeWheel = () => {
    const pivot = new three.Group();
    const tire = new three.Mesh(new three.TorusGeometry(0.24, 0.068, 8, 16), tireMat);
    tire.rotation.y = Math.PI / 2;
    const hub = new three.Mesh(new three.CylinderGeometry(0.14, 0.14, 0.09, 10), stainlessMat);
    hub.rotation.z = Math.PI / 2;
    pivot.add(tire, hub);
    return pivot;
  };

  const frontForkPivot = new three.Group();
  frontForkPivot.position.set(0, 0.68, 0.58);
  const frontWheel = makeWheel();
  frontWheel.position.set(0, -0.44, 0.06);
  frontForkPivot.add(frontWheel);
  for (const fx of [-0.09, 0.09]) {
    const forkTube = new three.Mesh(new three.CylinderGeometry(0.022, 0.022, 0.62, 6), stainlessMat);
    forkTube.position.set(fx, -0.14, 0.02);
    forkTube.rotation.x = -0.16;
    frontForkPivot.add(forkTube);
  }
  const bar = new three.Mesh(new three.CylinderGeometry(0.018, 0.018, 0.62, 7), stainlessMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 0.3, -0.06);
  const roundHeadlight = new three.Mesh(new three.CylinderGeometry(0.11, 0.1, 0.12, 12), headlightMat);
  roundHeadlight.rotation.x = Math.PI / 2;
  roundHeadlight.position.set(0, 0.18, 0.14);
  const headHousing = new three.Mesh(new three.SphereGeometry(0.115, 10, 8), darkMetalMat);
  headHousing.position.set(0, 0.18, 0.08);
  frontForkPivot.add(bar, roundHeadlight, headHousing);
  bodyPivot.add(frontForkPivot);

  const rearWheel = makeWheel();
  rearWheel.position.set(0, 0.24, -0.62);
  bodyPivot.add(rearWheel);

  // TMX/Barako fuel tank, engine block, long bench seat, chrome exhaust & rear fender
  const frameBar = new three.Mesh(new three.BoxGeometry(0.24, 0.26, 0.92), darkMetalMat);
  frameBar.position.set(0, 0.44, -0.04);
  const tank = new three.Mesh(new three.BoxGeometry(0.28, 0.24, 0.52), bodyMat);
  tank.position.set(0, 0.72, 0.18);
  tank.castShadow = true;
  const bikeSeat = new three.Mesh(new three.BoxGeometry(0.3, 0.14, 0.66), seatMat);
  bikeSeat.position.set(0, 0.74, -0.34);
  const exhaust = new three.Mesh(new three.CylinderGeometry(0.045, 0.055, 0.76, 8), stainlessMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(-0.2, 0.32, -0.44);
  const rearTail = new three.Mesh(new three.BoxGeometry(0.18, 0.1, 0.08), taillightMat);
  rearTail.position.set(0, 0.66, -0.82);
  const leftSig = new three.Mesh(new three.BoxGeometry(0.06, 0.06, 0.06), leftSignalMat);
  leftSig.position.set(-0.18, 0.66, -0.8);
  const rightSig = new three.Mesh(new three.BoxGeometry(0.06, 0.06, 0.06), rightSignalMat);
  rightSig.position.set(1.06, 0.66, -0.8);
  bodyPivot.add(frameBar, tank, bikeSeat, exhaust, rearTail, leftSig, rightSig);

  // 2. BOLTED STAINLESS STEEL PHILIPPINE SIDECAR (Right side: x = +0.42 .. +1.22!)
  const scX = 0.82;
  // Steel cross-bars bolting sidecar to motorcycle
  for (const cz of [-0.46, 0.36]) {
    const strut = new three.Mesh(new three.CylinderGeometry(0.028, 0.028, 0.8, 6), stainlessMat);
    strut.rotation.z = Math.PI / 2;
    strut.position.set(0.42, 0.32, cz);
    bodyPivot.add(strut);
  }
  const sideWheel = makeWheel();
  rearWheel.add(sideWheel); // Coaxial with rear axle so 3rd wheel spins cleanly in place!
  sideWheel.position.set(1.24, 0, 0);

  // Sidecar floorboard, rounded painted nose, right wall, rear backrest & padded bench
  const scFloor = new three.Mesh(new three.BoxGeometry(0.76, 0.1, 1.48), darkMetalMat);
  scFloor.position.set(scX, 0.3, -0.02);
  scFloor.castShadow = true;
  const scNose = new three.Mesh(new three.BoxGeometry(0.76, 0.54, 0.62), bodyMat);
  scNose.position.set(scX, 0.58, 0.56);
  scNose.castShadow = true;
  const scNoseTrim = new three.Mesh(new three.BoxGeometry(0.78, 0.14, 0.26), stainlessMat);
  scNoseTrim.position.set(scX, 0.56, 0.78);
  const scBack = new three.Mesh(new three.BoxGeometry(0.76, 0.82, 0.14), bodyMat);
  scBack.position.set(scX, 0.72, -0.72);
  scBack.castShadow = true;
  const scOuterWall = new three.Mesh(new three.BoxGeometry(0.08, 0.62, 1.42), bodyMat);
  scOuterWall.position.set(1.18, 0.62, -0.02);
  scOuterWall.castShadow = true;
  const scBench = new three.Mesh(new three.BoxGeometry(0.66, 0.14, 0.52), seatMat);
  scBench.position.set(scX, 0.52, -0.34);
  const scWindshield = new three.Mesh(new three.BoxGeometry(0.68, 0.5, 0.05), glassMat);
  scWindshield.position.set(scX, 1.08, 0.32);
  scWindshield.rotation.x = -0.18;
  // Sidecar headlight + stainless front bumper
  const scLight = new three.Mesh(new three.CylinderGeometry(0.075, 0.075, 0.08, 10), headlightMat);
  scLight.rotation.x = Math.PI / 2;
  scLight.position.set(scX + 0.12, 0.66, 0.9);
  const scBumper = new three.Mesh(new three.CylinderGeometry(0.028, 0.028, 0.82, 7), stainlessMat);
  scBumper.rotation.z = Math.PI / 2;
  scBumper.position.set(scX, 0.36, 0.92);

  // Iconic TODA Tubular Steel Roof Frame + Painted Tarpaulin Canopy covering bike + sidecar!
  for (const [rx, rz] of [[0.46, 0.32], [1.16, 0.32], [0.46, -0.72], [1.16, -0.72], [-0.14, -0.72]] as const) {
    const post = new three.Mesh(new three.CylinderGeometry(0.022, 0.022, 1.15, 6), stainlessMat);
    post.position.set(rx, 1.12, rz);
    bodyPivot.add(post);
  }
  const canopyRoof = new three.Mesh(new three.BoxGeometry(1.44, 0.08, 1.24), tarpMat);
  canopyRoof.position.set(0.56, 1.72, -0.2);
  canopyRoof.castShadow = true;
  const canopyFrontRim = new three.Mesh(new three.BoxGeometry(1.46, 0.14, 0.08), bodyMat);
  canopyFrontRim.position.set(0.56, 1.68, 0.42);
  // TODA Side Decal + Rear License Plate
  const decalTex = createTodaSidecarDecalTexture(three, spec.plateCode, spec.bodyColor, spec.accentColor, anisotropy);
  const sideDecal = makeFrontSignBox(three, 1.18, 0.46, 0.04, decalTex, stainlessMat, 0.18);
  sideDecal.rotation.y = Math.PI / 2;
  sideDecal.position.set(1.23, 0.64, -0.02);
  const rearPlate = makeFrontSignBox(three, 0.28, 0.16, 0.03, createPhPlateTexture(three, spec.plateCode, anisotropy), darkMetalMat, 0.1);
  rearPlate.rotation.y = Math.PI;
  rearPlate.position.set(scX, 0.48, -0.8);
  bodyPivot.add(
    scFloor, scNose, scNoseTrim, scBack, scOuterWall, scBench,
    scWindshield, scLight, scBumper, canopyRoof, canopyFrontRim, sideDecal, rearPlate,
  );

  // 3. Optional AI TODA Driver seated on the motorcycle saddle
  if (includeRider) {
    const skinMat = new three.MeshLambertMaterial({ color: "#D29B74" });
    const shirtMat = new three.MeshLambertMaterial({ color: spec.accentColor });
    const capMat = new three.MeshLambertMaterial({ color: "#1E293B" });
    const torso = new three.Mesh(new three.BoxGeometry(0.32, 0.44, 0.24), shirtMat);
    torso.position.set(0, 1.06, -0.22);
    torso.rotation.x = 0.14;
    const head = new three.Mesh(new three.SphereGeometry(0.15, 9, 8), skinMat);
    head.position.set(0, 1.38, -0.18);
    const cap = new three.Mesh(new three.CylinderGeometry(0.155, 0.155, 0.08, 10), capMat);
    cap.position.set(0, 1.46, -0.18);
    bodyPivot.add(torso, head, cap);
  }

  optimizeStaticSubtree(three, bodyPivot, {
    liveRoots: new Set<THREE.Object3D>([frontForkPivot, rearWheel, headlightBeamMesh]),
    liveMaterials: new Set<THREE.Material>([headlightMat, taillightMat, leftSignalMat, rightSignalMat, headlightBeamMat]),
    keepRootDynamic: true,
    disposeReplaced: false,
  });

  return {
    group,
    bodyPivot,
    frontForkPivot,
    frontWheel,
    rearWheel,
    headlightMat,
    taillightMat,
    leftSignalMat,
    rightSignalMat,
    headlightBeamMat,
    headlightBeamMesh,
    spec,
  };
}
