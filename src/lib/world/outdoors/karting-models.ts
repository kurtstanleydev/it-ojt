import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { softBox } from "@/lib/world/model-geometry";
import type { DistrictMaterials } from "@/lib/world/outdoors/district-shared";
import { createSoftRadialTexture, makeCanvasTexture } from "@/lib/world/three-textures";

export interface BuiltGoKartRig {
  readonly group: THREE.Group;
  readonly bodyPivot: THREE.Group;
  readonly frontWheels: readonly THREE.Group[];
  readonly rearWheels: readonly THREE.Group[];
  readonly steerWheelPivot: THREE.Group;
  readonly driverHeadPivot: THREE.Group | null;
  readonly boostGlowMat: THREE.MeshStandardMaterial;
  readonly flamePair: THREE.Group;
  readonly setBoostIntensity: (t: number, stage?: 0 | 1 | 2 | 3) => void;
}

function place(
  parent: THREE.Object3D, mesh: THREE.Mesh, x: number, y: number, z: number,
  rx = 0, ry = 0, rz = 0, cast = false,
): THREE.Mesh {
  mesh.position.set(x, y, z);
  if (rx) mesh.rotation.x = rx;
  if (ry) mesh.rotation.y = ry;
  if (rz) mesh.rotation.z = rz;
  if (cast) mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function makeNumberTex(three: typeof THREE, num: string, accent: string, anisotropy: number) {
  return makeCanvasTexture(three, 128, 96, (ctx) => {
    ctx.fillStyle = "#F8FAFC"; ctx.fillRect(0, 0, 128, 96);
    ctx.strokeStyle = accent; ctx.lineWidth = 10; ctx.strokeRect(5, 5, 118, 86);
    ctx.fillStyle = "#0F172A"; ctx.font = "900 58px ui-monospace, SFMono-Regular, monospace";
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(num, 64, 52, 108);
  }, { anisotropy });
}

export function makeBoostPadTexture(three: typeof THREE, anisotropy: number) {
  return makeCanvasTexture(three, 128, 256, (ctx) => {
    ctx.fillStyle = "#0F172A"; ctx.fillRect(0, 0, 128, 256);
    ctx.strokeStyle = "#38BDF8"; ctx.lineWidth = 6; ctx.strokeRect(6, 6, 116, 244);
    const colors = ["#38BDF8", "#22D3EE", "#FACC15"];
    for (let i = 0; i < 3; i += 1) {
      const y = 196 - i * 68;
      ctx.fillStyle = colors[i]!;
      ctx.beginPath();
      ctx.moveTo(64, y - 34); ctx.lineTo(106, y + 10); ctx.lineTo(106, y + 30);
      ctx.lineTo(64, y - 12); ctx.lineTo(22, y + 30); ctx.lineTo(22, y + 10);
      ctx.closePath(); ctx.fill();
    }
  }, { anisotropy });
}

/** Next-gen sculpted F1 racing Go-Kart rig oriented forward along `+Z` with live steering, leaning helmet & twin afterburner cones. */
export function buildSculptedGoKartMesh(
  three: typeof THREE, bodyHex: string, accentHex: string, numberText: string,
  includeDriver: boolean, anisotropy: number, sharedShadowTex?: THREE.CanvasTexture,
): BuiltGoKartRig {
  const group = new three.Group();
  const bodyPivot = new three.Group();
  group.add(bodyPivot);

  const shadowTex = sharedShadowTex ?? createSoftRadialTexture(three, "rgba(10,14,22,0.58)", "rgba(10,14,22,0)");
  place(group, new three.Mesh(new three.PlaneGeometry(1.52, 2.15), new three.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })), 0, 0.038, 0, -Math.PI / 2);

  const bodyMat = new three.MeshStandardMaterial({ color: bodyHex, roughness: 0.2, metalness: 0.5 });
  const accentMat = new three.MeshStandardMaterial({ color: accentHex, roughness: 0.2, metalness: 0.5 });
  const alloyMat = new three.MeshStandardMaterial({ color: "#CBD5E1", roughness: 0.2, metalness: 0.75 });
  const goldMat = new three.MeshStandardMaterial({ color: "#F59E0B", roughness: 0.2, metalness: 0.75 });
  const darkMat = new three.MeshLambertMaterial({ color: "#18181B" });
  const gunMat = new three.MeshLambertMaterial({ color: "#334155" });
  const seatMat = new three.MeshLambertMaterial({ color: "#27272A" });
  const boostGlowMat = new three.MeshStandardMaterial({
    color: "#38BDF8", emissive: "#38BDF8", emissiveIntensity: 0.14, roughness: 0.2, metalness: 0.25,
  });

  // Floorpan, wrap-around bumpers, aero sidepods w/ radiator vents, sculpted nose cone & front wing
  place(bodyPivot, new three.Mesh(softBox(three, 0.78, 0.09, 1.62, 0.025), darkMat), 0, 0.145, 0);
  place(bodyPivot, new three.Mesh(softBox(three, 1.12, 0.12, 0.15, 0.045), darkMat), 0, 0.16, 0.82);
  place(bodyPivot, new three.Mesh(softBox(three, 1.18, 0.14, 0.14, 0.045), darkMat), 0, 0.17, -0.84);
  const podGeo = softBox(three, 0.24, 0.22, 0.94, 0.06);
  const stripeGeo = new three.BoxGeometry(0.036, 0.065, 0.8);
  const ventGeo = new three.BoxGeometry(0.18, 0.12, 0.05);
  for (const sx of [-0.45, 0.45]) {
    place(bodyPivot, new three.Mesh(podGeo, bodyMat), sx, 0.23, -0.02, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(stripeGeo, accentMat), sx + Math.sign(sx) * 0.11, 0.25, -0.02, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(ventGeo, darkMat), sx, 0.23, 0.44);
  }
  place(bodyPivot, new three.Mesh(softBox(three, 0.5, 0.24, 0.66, 0.065), bodyMat), 0, 0.26, 0.5, 0.24, 0, 0, true);
  place(bodyPivot, new three.Mesh(softBox(three, 1.02, 0.055, 0.2, 0.02), accentMat), 0, 0.19, 0.74, 0, 0, 0, true);
  for (const s of [-1, 1]) {
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.032, 0.12, 0.22), bodyMat), s * 0.51, 0.21, 0.74, 0, 0, 0, true);
  }
  place(bodyPivot, new three.Mesh(new three.PlaneGeometry(0.32, 0.24), new three.MeshLambertMaterial({ map: makeNumberTex(three, numberText, accentHex, anisotropy) })), 0, 0.382, 0.58, -Math.PI * 0.34);

  // Exposed rear engine block, gold airbox, twin chrome headers, rear diffuser, bi-plane wing & bucket seat
  place(bodyPivot, new three.Mesh(softBox(three, 0.36, 0.26, 0.34, 0.04), alloyMat), 0.22, 0.29, -0.46);
  place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.075, 0.09, 0.2, 8), goldMat), 0.22, 0.45, -0.46);
  place(bodyPivot, new three.Mesh(softBox(three, 0.66, 0.19, 0.38, 0.045), bodyMat), 0, 0.29, -0.6, 0, 0, 0, true);
  const strutGeo = new three.BoxGeometry(0.05, 0.28, 0.12);
  const endplateGeo = new three.BoxGeometry(0.038, 0.22, 0.3);
  const pipeGeo = new three.CylinderGeometry(0.038, 0.046, 0.28, 8);
  for (const s of [-1, 1]) {
    place(bodyPivot, new three.Mesh(strutGeo, gunMat), s * 0.3, 0.46, -0.72);
    place(bodyPivot, new three.Mesh(endplateGeo, bodyMat), s * 0.53, 0.6, -0.74, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(pipeGeo, alloyMat), s * 0.16, 0.25, -0.84, Math.PI / 2);
  }
  place(bodyPivot, new three.Mesh(softBox(three, 1.06, 0.05, 0.24, 0.018), accentMat), 0, 0.58, -0.74, -0.15, 0, 0, true);
  place(bodyPivot, new three.Mesh(softBox(three, 1.02, 0.038, 0.13, 0.014), bodyMat), 0, 0.67, -0.78, -0.22, 0, 0, true);
  place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.54, 0.08, 0.08), boostGlowMat), 0, 0.24, -0.9);
  place(bodyPivot, new three.Mesh(softBox(three, 0.44, 0.4, 0.12, 0.04), seatMat), 0, 0.36, -0.28, -0.22);
  place(bodyPivot, new three.Mesh(softBox(three, 0.44, 0.09, 0.4, 0.03), seatMat), 0, 0.21, -0.08);
  place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.025, 0.03, 0.48, 7), gunMat), 0, 0.37, 0.3, -0.68);

  // Live Rotating F1 Steering Wheel (batched to 1 draw!)
  const steerWheelPivot = new three.Group();
  steerWheelPivot.position.set(0, 0.52, 0.17);
  steerWheelPivot.rotation.x = 0.55;
  const wheelRim = new three.Mesh(new three.TorusGeometry(0.115, 0.022, 6, 12), darkMat);
  const wheelBar = new three.Mesh(new three.BoxGeometry(0.2, 0.04, 0.025), gunMat);
  steerWheelPivot.add(wheelRim, wheelBar);
  optimizeStaticSubtree(three, steerWheelPivot, { mergeVertexColors: true, keepRootDynamic: true, freezeMatrices: false, disposeReplaced: true });
  bodyPivot.add(steerWheelPivot);

  // Twin Exhaust Afterburner Cones (merged to 1 draw, scales & shifts color on Turbo/Boost!)
  const flamePair = new three.Group();
  flamePair.position.set(0, 0.25, -0.96);
  flamePair.visible = false;
  const flameGeo = new three.ConeGeometry(0.044, 0.44, 8);
  flameGeo.rotateX(-Math.PI / 2);
  const fL = new three.Mesh(flameGeo, boostGlowMat); fL.position.set(-0.16, 0, -0.22);
  const fR = new three.Mesh(flameGeo, boostGlowMat); fR.position.set(0.16, 0, -0.22);
  flamePair.add(fL, fR);
  optimizeStaticSubtree(three, flamePair, { keepRootDynamic: true, freezeMatrices: false, disposeReplaced: true });
  bodyPivot.add(flamePair);

  // Articulated Seated Driver (static torso + live corner-leaning helmet batched to 1 draw!)
  let driverHeadPivot: THREE.Group | null = null;
  if (includeDriver) {
    const suitMat = new three.MeshLambertMaterial({ color: bodyHex });
    const stripeMat = new three.MeshLambertMaterial({ color: accentHex });
    const visorMat = new three.MeshStandardMaterial({ color: "#0F172A", roughness: 0.2, metalness: 0.5 });
    place(bodyPivot, new three.Mesh(softBox(three, 0.38, 0.38, 0.25, 0.06), suitMat), 0, 0.47, -0.15, -0.16);
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.085, 0.36, 0.265), stripeMat), 0, 0.47, -0.15, -0.16);
    const armGeo = new three.CylinderGeometry(0.044, 0.04, 0.34, 7);
    for (const s of [-1, 1]) place(bodyPivot, new three.Mesh(armGeo, suitMat), s * 0.19, 0.5, 0.02, Math.PI * 0.42, 0, -s * 0.24);

    driverHeadPivot = new three.Group();
    driverHeadPivot.position.set(0, 0.69, -0.15);
    place(driverHeadPivot, new three.Mesh(new three.SphereGeometry(0.19, 12, 10), accentMat), 0, 0.12, 0, 0, 0, 0, true);
    place(driverHeadPivot, new three.Mesh(new three.TorusGeometry(0.182, 0.024, 6, 14, Math.PI), bodyMat), 0, 0.125, 0, 0, Math.PI / 2, 0, true);
    place(driverHeadPivot, new three.Mesh(softBox(three, 0.27, 0.1, 0.13, 0.026), visorMat), 0, 0.12, 0.14, 0, 0, 0, true);
    optimizeStaticSubtree(three, driverHeadPivot, { mergeVertexColors: true, keepRootDynamic: true, freezeMatrices: false, disposeReplaced: true });
    bodyPivot.add(driverHeadPivot);
  }

  // Batched racing slick wheels (2 steering fronts + 1 paired rear axle -> 3 draws total!)
  const rimMat = new three.MeshLambertMaterial({ color: "#CBD5E1" });
  const hubMat = new three.MeshLambertMaterial({ color: "#334155" });
  const addWheelParts = (target: THREE.Group, r: number, w: number, ox: number) => {
    place(target, new three.Mesh(new three.CylinderGeometry(r, r, w, 12), darkMat), ox, 0, 0, 0, 0, Math.PI / 2);
    place(target, new three.Mesh(new three.CylinderGeometry(r * 0.56, r * 0.56, w + 0.016, 10), rimMat), ox, 0, 0, 0, 0, Math.PI / 2);
    place(target, new three.Mesh(new three.CylinderGeometry(r * 0.24, r * 0.24, w + 0.026, 8), hubMat), ox, 0, 0, 0, 0, Math.PI / 2);
  };
  const buildFrontWheel = (x: number): THREE.Group => {
    const pivot = new three.Group();
    pivot.position.set(x, 0.16, 0.52);
    addWheelParts(pivot, 0.16, 0.17, 0);
    optimizeStaticSubtree(three, pivot, { mergeVertexColors: true, keepRootDynamic: true, freezeMatrices: false, disposeReplaced: true });
    group.add(pivot);
    return pivot;
  };
  const rearAxle = new three.Group();
  rearAxle.position.set(0, 0.185, -0.52);
  addWheelParts(rearAxle, 0.185, 0.24, -0.61);
  addWheelParts(rearAxle, 0.185, 0.24, 0.61);
  optimizeStaticSubtree(three, rearAxle, { mergeVertexColors: true, keepRootDynamic: true, freezeMatrices: false, disposeReplaced: true });
  group.add(rearAxle);
  const frontWheels = [buildFrontWheel(-0.57), buildFrontWheel(0.57)];
  const rearWheels = [rearAxle];

  const liveRoots = new Set<THREE.Object3D>([steerWheelPivot, flamePair]);
  if (driverHeadPivot) liveRoots.add(driverHeadPivot);
  optimizeStaticSubtree(three, bodyPivot, {
    liveRoots,
    liveMaterials: new Set<THREE.Material>([boostGlowMat]),
    mergeVertexColors: true, keepRootDynamic: true, freezeMatrices: false, disposeReplaced: true,
  });

  const setBoostIntensity = (t: number, stage?: 0 | 1 | 2 | 3) => {
    const c = Math.max(0, Math.min(1, t));
    const hex = stage === 3 ? 0xc084fc : stage === 2 || (stage === undefined && c > 0.72) ? 0xf97316 : 0x38bdf8;
    boostGlowMat.color.setHex(hex);
    boostGlowMat.emissive.setHex(hex);
    boostGlowMat.emissiveIntensity = 0.14 + c * 2.6;
    const showFlames = c > 0.22;
    flamePair.visible = showFlames;
    if (showFlames) {
      flamePair.scale.set(0.82 + c * 0.35, 0.82 + c * 0.35, 0.55 + c * 1.15);
    }
  };

  return { group, bodyPivot, frontWheels, rearWheels, steerWheelPivot, driverHeadPivot, boostGlowMat, flamePair, setBoostIntensity };
}

/** Infield grandstand bleacher + winner's podium + cohesive Pit Lane & Paddock concrete apron. */
export function addKartCircuitGrandstandAndPitProps(
  three: typeof THREE, staticGroup: THREE.Group, mats: DistrictMaterials,
  infieldX: number, infieldZ: number, pitCx: number, pitCz: number,
): void {
  // Cohesive Pit Lane & Paddock Concrete Apron seamlessly bridging Pit Bay, Start Straight & Boulevard
  const apronMat = new three.MeshLambertMaterial({
    color: "#3F4652", polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  const pitApron = new three.Mesh(new three.PlaneGeometry(6.8, 15.6), apronMat);
  pitApron.rotation.x = -Math.PI / 2;
  pitApron.position.set(pitCx - 1.4, 0.022, pitCz);
  pitApron.receiveShadow = true;
  pitApron.userData.isFloor = true;
  const pitStripeMat = new three.MeshLambertMaterial({ color: "#FACC15", polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const pitLine = new three.Mesh(new three.PlaneGeometry(0.14, 14.2), pitStripeMat);
  pitLine.rotation.x = -Math.PI / 2;
  pitLine.position.set(pitCx - 2.3, 0.026, pitCz);
  const pitCurb = new three.Mesh(softBox(three, 0.22, 0.14, 15.6, 0.02), mats.whiteMat);
  pitCurb.position.set(pitCx + 1.92, 0.07, pitCz);
  staticGroup.add(pitApron, pitLine, pitCurb);

  // 3-Tier Spectator Bleacher facing the East Start/Finish Straight
  const stand = new three.Group();
  stand.position.set(infieldX, 0, infieldZ);
  const tierColors = ["#1E293B", "#DC2626", "#F8FAFC"];
  for (let t = 0; t < 3; t += 1) {
    const bench = new three.Mesh(softBox(three, 0.64, 0.34, 6.2, 0.02), new three.MeshLambertMaterial({ color: tierColors[t]! }));
    bench.position.set(-t * 0.62, 0.2 + t * 0.38, 0); bench.castShadow = true;
    stand.add(bench);
  }
  for (const pz of [-2.85, 2.85]) {
    const post = new three.Mesh(new three.CylinderGeometry(0.055, 0.065, 2.95, 7), mats.darkIronMat);
    post.position.set(-1.35, 1.48, pz);
    stand.add(post);
  }
  const awning = new three.Mesh(softBox(three, 2.35, 0.1, 6.5, 0.02), mats.jeepRedMat);
  awning.position.set(-0.65, 2.92, 0); awning.rotation.z = -0.14; awning.castShadow = true;
  stand.add(awning);

  // Infield GP Winner's Podium (1st / 2nd / 3rd stepped blocks beside the grandstand)
  const podMat = new three.MeshLambertMaterial({ color: "#F8FAFC" });
  const goldMat = new three.MeshLambertMaterial({ color: "#F59E0B" });
  const p1 = new three.Mesh(softBox(three, 0.88, 0.66, 0.92, 0.02), goldMat); p1.position.set(0.35, 0.33, -4.45);
  const p2 = new three.Mesh(softBox(three, 0.84, 0.46, 0.84, 0.02), podMat); p2.position.set(0.35, 0.23, -5.36);
  const p3 = new three.Mesh(softBox(three, 0.84, 0.32, 0.84, 0.02), podMat); p3.position.set(0.35, 0.16, -3.54);
  stand.add(p1, p2, p3);
  staticGroup.add(stand);

  // Pit Bay Red Tool Chest & Spare Slick Tire Stack
  const toolChest = new three.Mesh(softBox(three, 0.54, 0.86, 0.72, 0.025), mats.jeepRedMat);
  toolChest.position.set(pitCx + 0.65, 0.45, pitCz - 3.05);
  const spareTireMat = new three.MeshLambertMaterial({ color: "#18181B" });
  for (let i = 0; i < 3; i += 1) {
    const tMesh = new three.Mesh(new three.CylinderGeometry(0.2, 0.2, 0.18, 10), spareTireMat);
    tMesh.position.set(pitCx + 0.68, 0.12 + i * 0.19, pitCz + 3.05);
    staticGroup.add(tMesh);
  }
  staticGroup.add(toolChest);
}
