import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { softBox } from "@/lib/world/model-geometry";
import type { DistrictMaterials } from "@/lib/world/outdoors/district-shared";
import { buildKartChassisHull, getChassisWheelTuning } from "@/lib/world/outdoors/karting-chassis-kits";
import { createSoftRadialTexture, makeCanvasTexture } from "@/lib/world/three-textures";
import type { KartChassisId } from "@/lib/world/vehicles/kart-roster";

export interface BuiltGoKartRig {
  readonly group: THREE.Group;
  readonly chassisPivot: THREE.Group;
  readonly bodyPivot: THREE.Group;
  readonly shadowMesh: THREE.Mesh;
  readonly frontWheels: readonly THREE.Group[];
  readonly rearWheels: readonly THREE.Group[];
  readonly steerWheelPivot: THREE.Group;
  readonly driverHeadPivot: THREE.Group | null;
  readonly boostGlowMat: THREE.MeshStandardMaterial;
  readonly flamePair: THREE.Group;
  readonly setBoostIntensity: (t: number, stage?: 0 | 1 | 2 | 3) => void;
  readonly setStarOverdrive: (active: boolean, tSec: number) => void;
  readonly setCloakMode: (active: boolean, tSec: number) => void;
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

/**
 * Sculpted 3D racing Go-Kart rig oriented forward along `+Z` (<= 12 draw calls total!)
 * supporting all 6 distinct chassis silhouettes in `karting-chassis-kits.ts`.
 */
export function buildSculptedGoKartMesh(
  three: typeof THREE, bodyHex: string, accentHex: string, numberText: string,
  includeDriver: boolean, anisotropy: number, sharedShadowTex?: THREE.CanvasTexture,
  chassisId: KartChassisId = "apex-f1",
  driverColors?: { suitHex?: string; helmetHex?: string },
): BuiltGoKartRig {
  const group = new three.Group();
  // Grounded contact shadow stays flat on track surface even when chassisPivot hops/flips!
  const shadowTex = sharedShadowTex ?? createSoftRadialTexture(three, "rgba(10,14,22,0.58)", "rgba(10,14,22,0)");
  const shadowMesh = place(group, new three.Mesh(new three.PlaneGeometry(1.56, 2.24), new three.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })), 0, 0.038, 0, -Math.PI / 2);

  // Center-of-mass pivot (y = 0.34) holds bodyPivot + all 4 wheels so barrel-roll airtricks & pitch rotate the entire kart!
  const chassisPivot = new three.Group();
  chassisPivot.position.set(0, 0.34, 0);
  group.add(chassisPivot);
  const bodyPivot = new three.Group();
  bodyPivot.position.set(0, -0.34, 0);
  chassisPivot.add(bodyPivot);

  // Quantized PBR material tiers so optimizeStaticSubtree collapses bodyPivot into 3 opaque draws + 2 live/tex draws
  const bodyMat = new three.MeshStandardMaterial({ color: bodyHex, roughness: 0.2, metalness: 0.5 });
  const accentMat = new three.MeshStandardMaterial({ color: accentHex, roughness: 0.2, metalness: 0.5 });
  const alloyMat = new three.MeshStandardMaterial({ color: "#CBD5E1", roughness: 0.2, metalness: 0.75 });
  const goldMat = new three.MeshStandardMaterial({ color: "#F59E0B", roughness: 0.2, metalness: 0.75 });
  const darkMat = new three.MeshLambertMaterial({ color: "#18181B" });
  const gunMat = new three.MeshLambertMaterial({ color: "#334155" });
  const seatMat = new three.MeshLambertMaterial({ color: "#27272A" });
  const caliperMat = new three.MeshLambertMaterial({ color: "#DC2626" });
  const boostGlowMat = new three.MeshStandardMaterial({
    color: "#38BDF8", emissive: "#38BDF8", emissiveIntensity: 0.14, roughness: 0.2, metalness: 0.25,
  });

  // Floorpan, wrap-around safety bumpers, rear diffuser strakes, double-wishbone suspension & brake ducts
  place(bodyPivot, new three.Mesh(softBox(three, 0.8, 0.085, 1.68, 0.022), darkMat), 0, 0.135, -0.02);
  place(bodyPivot, new three.Mesh(softBox(three, 1.12, 0.1, 0.12, 0.035), darkMat), 0, 0.145, 0.87);
  place(bodyPivot, new three.Mesh(softBox(three, 1.18, 0.12, 0.13, 0.04), darkMat), 0, 0.16, -0.86);
  for (const sx of [-0.24, -0.08, 0.08, 0.24]) {
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.026, 0.11, 0.2), darkMat), sx, 0.145, -0.84);
  }
  place(bodyPivot, new three.Mesh(softBox(three, 0.065, 0.11, 0.11, 0.015), caliperMat), -0.26, 0.245, -0.54);
  for (const s of [-1, 1] as const) {
    // Sculpted front upper & lower wishbone A-arms + upright brake cooling ducts (0 extra draws!)
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.32, 0.022, 0.045), gunMat), s * 0.38, 0.22, 0.54, 0, s * -0.14);
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.34, 0.022, 0.045), gunMat), s * 0.38, 0.155, 0.52, 0, s * 0.12);
    place(bodyPivot, new three.Mesh(softBox(three, 0.055, 0.11, 0.12, 0.012), darkMat), s * 0.47, 0.19, 0.54);
    // Rear suspension link + twin side-mirror aero pods + exhaust header tips + nose aero canards
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.32, 0.026, 0.05), gunMat), s * 0.39, 0.21, -0.54);
    place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.014, 0.014, 0.1, 6), darkMat), s * 0.39, 0.43, 0.24, 0, 0, s * -0.42);
    place(bodyPivot, new three.Mesh(softBox(three, 0.095, 0.048, 0.065, 0.012), bodyMat), s * 0.44, 0.47, 0.24, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(new three.TorusGeometry(0.044, 0.01, 6, 10), gunMat), s * 0.16, 0.245, -1.01);
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.14, 0.016, 0.16), darkMat), s * 0.46, 0.24, 0.72, 0.22, 0, s * -0.18);
  }
  // Onboard broadcast T-Cam pod cleanly behind helmet clearance (0 extra draws!)
  place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.018, 0.022, 0.14, 6), gunMat), 0, 0.72, -0.41);
  place(bodyPivot, new three.Mesh(softBox(three, 0.16, 0.036, 0.05, 0.01), darkMat), 0, 0.79, -0.41);

  // Full Chassis-Specific 3D Vehicle Silhouette (6 distinct vehicles, 0 extra draw calls!)
  buildKartChassisHull(three, bodyPivot, chassisId, {
    bodyMat, accentMat, alloyMat, goldMat, darkMat, gunMat, boostGlowMat,
  });
  place(bodyPivot, new three.Mesh(new three.PlaneGeometry(0.3, 0.22), new three.MeshLambertMaterial({ map: makeNumberTex(three, numberText, accentHex, anisotropy) })), 0, 0.36, 0.56, -Math.PI * 0.42);

  // Rear rain/boost LED bar, sculpted bucket seat w/ headrest & side bolsters, and steering column
  place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.54, 0.075, 0.075), boostGlowMat), 0, 0.24, -0.92);
  place(bodyPivot, new three.Mesh(softBox(three, 0.44, 0.4, 0.12, 0.04), seatMat), 0, 0.36, -0.28, -0.22);
  place(bodyPivot, new three.Mesh(softBox(three, 0.28, 0.12, 0.1, 0.03), seatMat), 0, 0.58, -0.34, -0.18);
  for (const s of [-1, 1] as const) {
    place(bodyPivot, new three.Mesh(softBox(three, 0.07, 0.28, 0.22, 0.02), seatMat), s * 0.23, 0.34, -0.16);
  }
  place(bodyPivot, new three.Mesh(softBox(three, 0.44, 0.09, 0.4, 0.03), seatMat), 0, 0.205, -0.08);
  place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.024, 0.028, 0.36, 7), gunMat), 0, 0.36, 0.32, -0.68);

  // Live Sculpted D-Shaped F1 Steering Wheel w/ shift telemetry screen (batched to 1 draw!)
  const steerWheelPivot = new three.Group();
  steerWheelPivot.position.set(0, 0.52, 0.17);
  steerWheelPivot.rotation.x = 0.55;
  const wheelScreenMat = new three.MeshLambertMaterial({ color: "#0EA5E9" });
  const wheelShiftMat = new three.MeshLambertMaterial({ color: "#22C55E" });
  place(steerWheelPivot, new three.Mesh(new three.TorusGeometry(0.11, 0.021, 6, 12, Math.PI * 1.35), darkMat), 0, 0, 0, 0, 0, -Math.PI * 0.175);
  place(steerWheelPivot, new three.Mesh(new three.BoxGeometry(0.19, 0.032, 0.026), darkMat), 0, -0.085, 0);
  place(steerWheelPivot, new three.Mesh(new three.BoxGeometry(0.18, 0.052, 0.028), gunMat), 0, 0.005, 0);
  place(steerWheelPivot, new three.Mesh(new three.BoxGeometry(0.075, 0.034, 0.032), wheelScreenMat), 0, 0.005, 0.004);
  place(steerWheelPivot, new three.Mesh(new three.BoxGeometry(0.068, 0.012, 0.032), wheelShiftMat), 0, 0.029, 0.005);
  optimizeStaticSubtree(three, steerWheelPivot, { mergeVertexColors: true, keepRootDynamic: true, freezeMatrices: false, disposeReplaced: true });
  bodyPivot.add(steerWheelPivot);

  // Twin Exhaust Afterburner Cones (merged to 1 draw)
  const flamePair = new three.Group();
  flamePair.position.set(0, 0.245, -0.98);
  flamePair.visible = false;
  const flameGeo = new three.ConeGeometry(0.044, 0.46, 8);
  flameGeo.rotateX(-Math.PI / 2);
  const fL = new three.Mesh(flameGeo, boostGlowMat); fL.position.set(-0.16, 0, -0.23);
  const fR = new three.Mesh(flameGeo, boostGlowMat); fR.position.set(0.16, 0, -0.23);
  flamePair.add(fL, fR);
  optimizeStaticSubtree(three, flamePair, { keepRootDynamic: true, freezeMatrices: false, disposeReplaced: true });
  for (const ch of flamePair.children) ch.visible = false;
  bodyPivot.add(flamePair);

  // Unified Articulated OJT Racer Driver: torso, shoulders, harness, steering arms, gloves & aero helmet (1 draw total!)
  let driverHeadPivot: THREE.Group | null = null;
  if (includeDriver) {
    const suitPbr = new three.MeshStandardMaterial({ color: driverColors?.suitHex || bodyHex, roughness: 0.2, metalness: 0.5 });
    const helmetPbr = new three.MeshStandardMaterial({ color: driverColors?.helmetHex || accentHex, roughness: 0.2, metalness: 0.5 });
    const visorMat = new three.MeshStandardMaterial({ color: "#0F172A", roughness: 0.2, metalness: 0.5 });
    driverHeadPivot = new three.Group();
    driverHeadPivot.position.set(0, 0.325, -0.15);
    // Torso seated flush on cushion, shoulders, harness, bent steering arms & gloves (1 draw total!)
    place(driverHeadPivot, new three.Mesh(softBox(three, 0.37, 0.36, 0.24, 0.06), suitPbr), 0, 0.105, 0, -0.16);
    place(driverHeadPivot, new three.Mesh(softBox(three, 0.44, 0.12, 0.22, 0.045), suitPbr), 0, 0.23, -0.01, -0.14);
    const armGeo = new three.CylinderGeometry(0.042, 0.038, 0.34, 7);
    const gloveGeo = softBox(three, 0.065, 0.055, 0.075, 0.018);
    for (const s of [-1, 1] as const) {
      place(driverHeadPivot, new three.Mesh(new three.BoxGeometry(0.048, 0.32, 0.255), accentMat), s * 0.085, 0.115, 0.005, -0.16);
      place(driverHeadPivot, new three.Mesh(armGeo, suitPbr), s * 0.18, 0.16, 0.17, Math.PI * 0.42, 0, -s * 0.24);
      place(driverHeadPivot, new three.Mesh(gloveGeo, visorMat), s * 0.11, 0.185, 0.31);
    }
    place(driverHeadPivot, new three.Mesh(new three.BoxGeometry(0.08, 0.06, 0.05), visorMat), 0, 0.08, 0.13);
    // Aero finned helmet, racing crest, wraparound F1 visor, brow strip & neck collar (same PBR tier -> stays 1 draw!)
    const shell = new three.Mesh(new three.SphereGeometry(0.188, 13, 11), helmetPbr);
    shell.scale.set(0.96, 1.0, 1.08);
    place(driverHeadPivot, shell, 0, 0.45, 0);
    place(driverHeadPivot, new three.Mesh(softBox(three, 0.032, 0.075, 0.23, 0.01), suitPbr), 0, 0.615, -0.05, -0.18);
    place(driverHeadPivot, new three.Mesh(new three.TorusGeometry(0.182, 0.022, 6, 14, Math.PI), suitPbr), 0, 0.455, 0, 0, Math.PI / 2);
    place(driverHeadPivot, new three.Mesh(softBox(three, 0.31, 0.095, 0.15, 0.028), visorMat), 0, 0.455, 0.125);
    place(driverHeadPivot, new three.Mesh(new three.BoxGeometry(0.28, 0.022, 0.04), accentMat), 0, 0.505, 0.185);
    place(driverHeadPivot, new three.Mesh(softBox(three, 0.12, 0.045, 0.07, 0.012), visorMat), 0, 0.365, 0.17);
    place(driverHeadPivot, new three.Mesh(new three.CylinderGeometry(0.11, 0.13, 0.055, 10), visorMat), 0, 0.32, 0);
    optimizeStaticSubtree(three, driverHeadPivot, { mergeVertexColors: true, keepRootDynamic: true, freezeMatrices: false, disposeReplaced: true });
    bodyPivot.add(driverHeadPivot);
  }

  // Deep-dish racing slicks w/ 5-spoke metallic hubs, sidewall compound stripe & centerlock nuts (3 draws!)
  const rimMat = new three.MeshLambertMaterial({ color: "#E2E8F0" });
  const dishMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const nutMat = new three.MeshLambertMaterial({ color: "#F59E0B" });
  const tireStripeMat = new three.MeshLambertMaterial({ color: accentHex });
  const addF1WheelParts = (target: THREE.Group, r: number, w: number, ox: number) => {
    place(target, new three.Mesh(new three.CylinderGeometry(r, r, w, 14), darkMat), ox, 0, 0, 0, 0, Math.PI / 2);
    place(target, new three.Mesh(new three.TorusGeometry(r * 0.78, 0.011, 5, 14), tireStripeMat), ox + (ox < 0 ? -w * 0.505 : w * 0.505), 0, 0, 0, Math.PI / 2);
    place(target, new three.Mesh(new three.CylinderGeometry(r * 0.62, r * 0.62, w + 0.01, 12), rimMat), ox, 0, 0, 0, 0, Math.PI / 2);
    place(target, new three.Mesh(new three.CylinderGeometry(r * 0.51, r * 0.51, w + 0.014, 10), dishMat), ox, 0, 0, 0, 0, Math.PI / 2);
    for (let k = 0; k < 5; k += 1) {
      place(target, new three.Mesh(new three.BoxGeometry(w + 0.018, 0.022, r * 0.96), rimMat), ox, 0, 0, (k * Math.PI) / 5);
    }
    place(target, new three.Mesh(new three.CylinderGeometry(r * 0.19, r * 0.22, w + 0.03, 6), nutMat), ox, 0, 0, 0, 0, Math.PI / 2);
  };
  const wt = getChassisWheelTuning(chassisId);
  const buildFrontWheel = (x: number): THREE.Group => {
    const pivot = new three.Group();
    pivot.position.set(x, wt.frontR - 0.34, 0.54);
    addF1WheelParts(pivot, wt.frontR, wt.frontW, 0);
    optimizeStaticSubtree(three, pivot, { mergeVertexColors: true, keepRootDynamic: true, freezeMatrices: false, disposeReplaced: true });
    chassisPivot.add(pivot);
    return pivot;
  };
  const rearAxle = new three.Group();
  rearAxle.position.set(0, wt.rearR - 0.34, -0.54);
  addF1WheelParts(rearAxle, wt.rearR, wt.rearW, -wt.rearX);
  addF1WheelParts(rearAxle, wt.rearR, wt.rearW, wt.rearX);
  // Steel rear axle shaft + cross-drilled spinning brake disc
  place(rearAxle, new three.Mesh(new three.CylinderGeometry(0.024, 0.024, wt.rearX * 1.9, 8), rimMat), 0, 0, 0, 0, 0, Math.PI / 2);
  place(rearAxle, new three.Mesh(new three.CylinderGeometry(0.135, 0.135, 0.024, 14), rimMat), -0.26, 0, 0, 0, 0, Math.PI / 2);
  place(rearAxle, new three.Mesh(new three.CylinderGeometry(0.07, 0.07, 0.03, 10), gunMat), -0.26, 0, 0, 0, 0, Math.PI / 2);
  optimizeStaticSubtree(three, rearAxle, { mergeVertexColors: true, keepRootDynamic: true, freezeMatrices: false, disposeReplaced: true });
  chassisPivot.add(rearAxle);
  const frontWheels = [buildFrontWheel(-wt.frontX), buildFrontWheel(wt.frontX)];
  const rearWheels = [rearAxle];

  const liveRoots = new Set<THREE.Object3D>([steerWheelPivot, flamePair]);
  if (driverHeadPivot) liveRoots.add(driverHeadPivot);
  optimizeStaticSubtree(three, bodyPivot, {
    liveRoots,
    liveMaterials: new Set<THREE.Material>([boostGlowMat]),
    mergeVertexColors: true, keepRootDynamic: true, freezeMatrices: false, disposeReplaced: true,
  });

  const starColorScratch = new three.Color();
  const baseBodyMaterials: THREE.MeshStandardMaterial[] = [];
  bodyPivot.traverse((o) => {
    const m = (o as THREE.Mesh).material;
    if (m && !Array.isArray(m) && (m as THREE.MeshStandardMaterial).isMeshStandardMaterial && m !== boostGlowMat) {
      baseBodyMaterials.push(m as THREE.MeshStandardMaterial);
    }
  });
  let wasStarActive = false;
  let wasCloakActive = false;

  const setBoostIntensity = (t: number, stage?: 0 | 1 | 2 | 3) => {
    const c = Math.max(0, Math.min(1, t));
    const hex = stage === 3 ? 0xc084fc : stage === 2 || (stage === undefined && c > 0.72) ? 0xf97316 : 0x38bdf8;
    boostGlowMat.color.setHex(hex);
    boostGlowMat.emissive.setHex(hex);
    boostGlowMat.emissiveIntensity = 0.14 + c * 2.6;
    const showFlames = c > 0.22;
    flamePair.visible = showFlames;
    for (let i = 0; i < flamePair.children.length; i += 1) flamePair.children[i]!.visible = showFlames;
    if (showFlames) {
      flamePair.scale.set(0.82 + c * 0.35, 0.82 + c * 0.35, 0.55 + c * 1.15);
    }
  };

  const setStarOverdrive = (active: boolean, tSec: number) => {
    if (!active) {
      if (wasStarActive) {
        wasStarActive = false;
        for (let i = 0; i < baseBodyMaterials.length; i += 1) {
          baseBodyMaterials[i]!.emissive.setHex(0x000000);
          baseBodyMaterials[i]!.emissiveIntensity = 0;
        }
      }
      return;
    }
    wasStarActive = true;
    starColorScratch.setHSL((tSec * 2.6) % 1, 0.98, 0.56);
    for (let i = 0; i < baseBodyMaterials.length; i += 1) {
      baseBodyMaterials[i]!.emissive.copy(starColorScratch);
      baseBodyMaterials[i]!.emissiveIntensity = 0.95;
    }
    boostGlowMat.color.copy(starColorScratch);
    boostGlowMat.emissive.copy(starColorScratch);
    boostGlowMat.emissiveIntensity = 2.8;
  };

  const setCloakMode = (active: boolean, tSec: number) => {
    if (!active) {
      if (wasCloakActive) {
        wasCloakActive = false;
        for (let i = 0; i < baseBodyMaterials.length; i += 1) {
          baseBodyMaterials[i]!.transparent = false;
          baseBodyMaterials[i]!.opacity = 1;
          if (!wasStarActive) {
            baseBodyMaterials[i]!.emissive.setHex(0x000000);
            baseBodyMaterials[i]!.emissiveIntensity = 0;
          }
        }
      }
      return;
    }
    wasCloakActive = true;
    const pulse = 0.42 + Math.sin(tSec * 12) * 0.12;
    for (let i = 0; i < baseBodyMaterials.length; i += 1) {
      baseBodyMaterials[i]!.transparent = true;
      baseBodyMaterials[i]!.opacity = pulse;
      if (!wasStarActive) {
        baseBodyMaterials[i]!.emissive.setHex(0x38bdf8);
        baseBodyMaterials[i]!.emissiveIntensity = 0.55;
      }
    }
  };

  return { group, chassisPivot, bodyPivot, shadowMesh, frontWheels, rearWheels, steerWheelPivot, driverHeadPivot, boostGlowMat, flamePair, setBoostIntensity, setStarOverdrive, setCloakMode };
}

/** Zero-GC per-frame pose & expressive driver animation for a `BuiltGoKartRig`. */
export function poseSculptedGoKartRig(
  rig: BuiltGoKartRig, x: number, elevY: number, hopY: number, z: number, yaw: number, steer: number,
  spin: number, roll: number, pitch: number, trickRoll: number, boost: number, stage: 0 | 1 | 2 | 3,
  starActive: boolean, megaActive: boolean, cloakActive: boolean, celebrate: boolean,
  dizzy: number, nowSec: number, idx: number,
): void {
  // Keep root & contact shadow firmly grounded at track elevation while chassisPivot lifts & barrel-rolls with ALL 4 wheels!
  rig.group.position.set(x, 0.03 + elevY, z);
  rig.group.rotation.y = yaw;
  const targetScale = megaActive ? 1.42 : 1.0;
  const curScale = rig.group.scale.x + (targetScale - rig.group.scale.x) * 0.18;
  rig.group.scale.setScalar(Math.abs(curScale - targetScale) < 0.005 ? targetScale : curScale);
  const shadowScale = Math.max(0.42, 1 - hopY * 0.1);
  rig.shadowMesh.scale.setScalar(shadowScale);
  rig.chassisPivot.position.y = 0.34 + hopY;
  rig.chassisPivot.rotation.z = roll + trickRoll;
  rig.chassisPivot.rotation.x = pitch;
  rig.steerWheelPivot.rotation.z = -steer * 1.45;
  if (rig.driverHeadPivot) {
    const normalY = steer * 0.24;
    const normalZ = -steer * 0.22 - roll * 0.32;
    const boostTuck = boost > 0.65 ? 0.1 : 0;
    if (dizzy > 0.005) {
      rig.driverHeadPivot.position.y = 0.325;
      rig.driverHeadPivot.rotation.y = normalY * (1 - dizzy) + Math.sin(nowSec * 10.5 + idx) * 0.38 * dizzy;
      rig.driverHeadPivot.rotation.z = normalZ * (1 - dizzy) + Math.sin(nowSec * 14.2 + idx * 1.7) * 0.28 * dizzy;
      rig.driverHeadPivot.rotation.x = Math.cos(nowSec * 11.4 + idx) * 0.16 * dizzy;
    } else if (celebrate) {
      rig.driverHeadPivot.position.y = 0.325 + Math.abs(Math.sin(nowSec * 7.5)) * 0.045;
      rig.driverHeadPivot.rotation.y = Math.sin(nowSec * 3.8) * 0.26;
      rig.driverHeadPivot.rotation.z = Math.sin(nowSec * 7.5) * 0.1;
      rig.driverHeadPivot.rotation.x = -0.05;
    } else {
      rig.driverHeadPivot.position.y = 0.325;
      rig.driverHeadPivot.rotation.y = normalY;
      rig.driverHeadPivot.rotation.z = normalZ;
      rig.driverHeadPivot.rotation.x = boostTuck;
    }
  }
  const wheelSpinFinal = trickRoll > 0.01 ? spin + trickRoll * 2.5 : spin;
  for (let i = 0; i < rig.frontWheels.length; i += 1) { rig.frontWheels[i]!.rotation.y = steer; rig.frontWheels[i]!.rotation.x = wheelSpinFinal; }
  for (let i = 0; i < rig.rearWheels.length; i += 1) rig.rearWheels[i]!.rotation.x = wheelSpinFinal;
  rig.setBoostIntensity(boost, stage);
  rig.setStarOverdrive(starActive, nowSec);
  rig.setCloakMode(cloakActive, nowSec);
}

/** Infield grandstand bleacher + winner's podium + cohesive Pit Lane & Paddock concrete apron (West Meadow). */
export function addKartCircuitGrandstandAndPitProps(
  three: typeof THREE, staticGroup: THREE.Group, mats: DistrictMaterials,
  infieldX: number, infieldZ: number, pitCx: number, pitCz: number,
): void {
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

  const podMat = new three.MeshLambertMaterial({ color: "#F8FAFC" });
  const goldMat = new three.MeshLambertMaterial({ color: "#F59E0B" });
  const p1 = new three.Mesh(softBox(three, 0.88, 0.66, 0.92, 0.02), goldMat); p1.position.set(0.35, 0.33, -4.45);
  const p2 = new three.Mesh(softBox(three, 0.84, 0.46, 0.84, 0.02), podMat); p2.position.set(0.35, 0.23, -5.36);
  const p3 = new three.Mesh(softBox(three, 0.84, 0.32, 0.84, 0.02), podMat); p3.position.set(0.35, 0.16, -3.54);
  stand.add(p1, p2, p3);
  staticGroup.add(stand);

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
