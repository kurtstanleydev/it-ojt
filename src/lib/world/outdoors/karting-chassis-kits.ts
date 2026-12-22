/**
 * 6 Unmistakably Distinct 3D Vehicle Body Silhouettes for Karting Grand Prix:
 * - `apex-f1`: Open-wheel F1 racer w/ tapered nose, sidepods & bi-plane wing
 * - `drift-gt`: Widebody JDM coupe w/ enclosed hood, flared arches, taillight bar & tall GT wing
 * - `jeepney-turbo`: Pinoy mini-jeepney cab w/ overhead canopy roof, chrome bullbar, hood horses & smokestacks
 * - `cyber-blade`: Futuristic stealth wedge w/ split fangs, glowing dorsal spine & swept gull-wing blades
 * - `baja-buggy`: High-clearance off-road dune buggy w/ full tubular roll-cage, roof lightbar & rear spare tire
 * - `neon-hypercar`: Low-slung Le Mans LMP1 prototype w/ enclosed arches, shark fin & full-width neon tail-blade
 *
 * All meshes reuse the caller's quantized PBR materials so `optimizeStaticSubtree` merges each vehicle
 * into the exact same <= 12 draw-call budget with zero extra draws!
 */
import type * as THREE from "three";
import { softBox } from "@/lib/world/model-geometry";
import { buildExtraKartChassisHull } from "@/lib/world/outdoors/karting-chassis-kits-extra";
import type { KartChassisId } from "@/lib/world/vehicles/kart-roster";

export interface KartChassisMats {
  readonly bodyMat: THREE.MeshStandardMaterial;
  readonly accentMat: THREE.MeshStandardMaterial;
  readonly alloyMat: THREE.MeshStandardMaterial;
  readonly goldMat: THREE.MeshStandardMaterial;
  readonly darkMat: THREE.MeshLambertMaterial;
  readonly gunMat: THREE.MeshLambertMaterial;
  readonly boostGlowMat: THREE.MeshStandardMaterial;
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

function createF1NoseGeometry(three: typeof THREE): THREE.BufferGeometry {
  const s = new three.Shape();
  s.moveTo(0.14, 0.14);
  s.lineTo(0.84, 0.14);
  s.lineTo(0.84, 0.195);
  s.lineTo(0.46, 0.305);
  s.lineTo(0.14, 0.365);
  s.closePath();
  const geo = new three.ExtrudeGeometry(s, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.032,
    bevelSegments: 1,
    curveSegments: 2,
  });
  geo.translate(0, 0, -0.17);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Wheel scale & track-width multipliers per chassis so Baja Buggy stands tall & Hypercar sits wide. */
export function getChassisWheelTuning(chassisId: KartChassisId): {
  frontR: number; frontW: number; rearR: number; rearW: number; frontX: number; rearX: number;
} {
  if (chassisId === "monster-rig") {
    return { frontR: 0.255, frontW: 0.25, rearR: 0.285, rearW: 0.31, frontX: 0.68, rearX: 0.72 };
  }
  if (chassisId === "baja-buggy") {
    return { frontR: 0.215, frontW: 0.21, rearR: 0.245, rearW: 0.28, frontX: 0.64, rearX: 0.68 };
  }
  if (chassisId === "jeepney-turbo" || chassisId === "toda-trike" || chassisId === "sari-cart") {
    return { frontR: 0.185, frontW: 0.19, rearR: 0.21, rearW: 0.26, frontX: 0.6, rearX: 0.64 };
  }
  if (chassisId === "rally-evo" || chassisId === "muscle-v8") {
    return { frontR: 0.18, frontW: 0.2, rearR: 0.205, rearW: 0.27, frontX: 0.61, rearX: 0.65 };
  }
  if (chassisId === "neon-hypercar" || chassisId === "drift-gt" || chassisId === "hover-glider" || chassisId === "formula-e" || chassisId === "samurai-bike") {
    return { frontR: 0.165, frontW: 0.19, rearR: 0.19, rearW: 0.27, frontX: 0.6, rearX: 0.64 };
  }
  return { frontR: 0.16, frontW: 0.17, rearR: 0.185, rearW: 0.25, frontX: 0.58, rearX: 0.62 };
}

/** Populates `bodyPivot` with the full sculpted 3D hull unique to `chassisId`. */
export function buildKartChassisHull(
  three: typeof THREE,
  bodyPivot: THREE.Group,
  chassisId: KartChassisId,
  m: KartChassisMats,
): void {
  if (
    chassisId === "rally-evo" || chassisId === "toda-trike" || chassisId === "muscle-v8" ||
    chassisId === "hover-glider" || chassisId === "formula-e" || chassisId === "monster-rig" ||
    chassisId === "samurai-bike" || chassisId === "sari-cart"
  ) {
    buildExtraKartChassisHull(three, bodyPivot, chassisId, m);
    return;
  }
  const { bodyMat, accentMat, alloyMat, goldMat, darkMat, boostGlowMat } = m;

  if (chassisId === "apex-f1") {
    // Open-wheel F1 racer: sculpted sidepods, tapered F1 nose, split front wing, swan-neck bi-plane rear wing
    const podGeo = softBox(three, 0.26, 0.22, 0.96, 0.062);
    for (const s of [-1, 1] as const) {
      place(bodyPivot, new three.Mesh(podGeo, bodyMat), s * 0.45, 0.23, -0.04, 0, 0, 0, true);
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.034, 0.058, 0.84), accentMat), s * 0.575, 0.25, -0.04, 0, 0, 0, true);
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.18, 0.13, 0.055), darkMat), s * 0.45, 0.23, 0.43);
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.038, 0.046, 0.3, 8), alloyMat), s * 0.16, 0.245, -0.86, Math.PI / 2);
      place(bodyPivot, new three.Mesh(softBox(three, 0.036, 0.24, 0.32, 0.01), bodyMat), s * 0.55, 0.625, -0.79, 0, 0, 0, true);
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.036, 0.3, 0.1), alloyMat), s * 0.22, 0.48, -0.7, 0.22);
      // Front-wing endplates + sculpted F1 bargeboards (0 extra draws!)
      place(bodyPivot, new three.Mesh(softBox(three, 0.034, 0.14, 0.24, 0.01), bodyMat), s * 0.57, 0.18, 0.79, 0, 0, 0, true);
      place(bodyPivot, new three.Mesh(softBox(three, 0.03, 0.16, 0.34, 0.01), darkMat), s * 0.36, 0.21, 0.36, 0, s * 0.16);
    }
    place(bodyPivot, new three.Mesh(createF1NoseGeometry(three), bodyMat), 0, 0.01, 0, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(softBox(three, 1.12, 0.042, 0.2, 0.014), accentMat), 0, 0.15, 0.8, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(softBox(three, 0.68, 0.21, 0.44, 0.05), bodyMat), 0, 0.295, -0.58, 0, 0, 0, true);
    // Airbox roll-hoop intake scoop behind driver
    place(bodyPivot, new three.Mesh(softBox(three, 0.18, 0.22, 0.36, 0.04), bodyMat), 0, 0.62, -0.44, -0.1, 0, 0, true);
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.11, 0.1, 0.05), darkMat), 0, 0.66, -0.27);
    place(bodyPivot, new three.Mesh(softBox(three, 1.1, 0.048, 0.24, 0.016), accentMat), 0, 0.6, -0.78, -0.14, 0, 0, true);
    place(bodyPivot, new three.Mesh(softBox(three, 1.06, 0.036, 0.13, 0.012), bodyMat), 0, 0.695, -0.83, -0.22, 0, 0, true);
    place(bodyPivot, new three.Mesh(new three.TorusGeometry(0.185, 0.023, 7, 14, Math.PI), alloyMat), 0, 0.54, -0.34);
    return;
  }

  if (chassisId === "drift-gt") {
    // Widebody JDM Touge Coupe: full-width sculpted hood, wide box fenders, rear trunk deck, tall GT carbon wing & LED tailbar
    place(bodyPivot, new three.Mesh(softBox(three, 1.18, 0.24, 0.72, 0.05), bodyMat), 0, 0.26, 0.46, 0.06, 0, 0, true);
    place(bodyPivot, new three.Mesh(softBox(three, 1.24, 0.14, 0.18, 0.03), accentMat), 0, 0.18, 0.84, 0, 0, 0, true);
    // Exposed front-mount intercooler core + hood extractor scoop
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.68, 0.12, 0.06), alloyMat), 0, 0.19, 0.91);
    place(bodyPivot, new three.Mesh(softBox(three, 0.38, 0.06, 0.28, 0.015), darkMat), 0, 0.39, 0.46, 0.06);
    place(bodyPivot, new three.Mesh(softBox(three, 1.24, 0.3, 0.56, 0.05), bodyMat), 0, 0.34, -0.62, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(1.12, 0.08, 0.06), boostGlowMat), 0, 0.38, -0.9);
    // Tall JDM GT wing on twin aluminum uprights
    place(bodyPivot, new three.Mesh(softBox(three, 1.32, 0.045, 0.24, 0.012), darkMat), 0, 0.78, -0.8, -0.16);
    for (const s of [-1, 1] as const) {
      place(bodyPivot, new three.Mesh(softBox(three, 0.24, 0.28, 1.56, 0.05), bodyMat), s * 0.56, 0.28, -0.02, 0, 0, 0, true);
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.05, 0.04, 1.1), boostGlowMat), s * 0.67, 0.12, -0.02);
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.036, 0.36, 0.12), alloyMat), s * 0.34, 0.6, -0.76, 0.14);
      place(bodyPivot, new three.Mesh(softBox(three, 0.035, 0.24, 0.28, 0.01), accentMat), s * 0.66, 0.78, -0.8, 0, 0, 0, true);
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.052, 0.06, 0.32, 8), alloyMat), s * 0.26, 0.2, -0.92, Math.PI / 2);
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.14, 0.04, 0.24), darkMat), s * 0.22, 0.38, 0.44, 0.06);
    }
    return;
  }

  if (chassisId === "jeepney-turbo") {
    // Iconic Pinoy Mini-Jeepney: boxy stainless hood, chrome bullbar grille, twin hood horses, full canopy roof & upright smokestacks!
    place(bodyPivot, new three.Mesh(softBox(three, 1.12, 0.38, 0.78, 0.04), bodyMat), 0, 0.36, 0.44, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(softBox(three, 1.28, 0.28, 0.16, 0.03), alloyMat), 0, 0.28, 0.88);
    for (const gx of [-0.42, -0.21, 0, 0.21, 0.42]) {
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.045, 0.22, 0.18), darkMat), gx, 0.28, 0.89);
    }
    // Boxy rear passenger bay + high iconic Pinoy Jeepney overhead canopy roof!
    place(bodyPivot, new three.Mesh(softBox(three, 1.22, 0.36, 0.88, 0.04), bodyMat), 0, 0.34, -0.44, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(softBox(three, 1.26, 0.12, 0.18, 0.03), alloyMat), 0, 0.22, -0.92);
    place(bodyPivot, new three.Mesh(softBox(three, 1.18, 0.1, 1.12, 0.03), accentMat), 0, 1.16, -0.26, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(softBox(three, 1.24, 0.06, 0.28, 0.02), goldMat), 0, 1.12, 0.36, 0.24);
    for (const s of [-1, 1] as const) {
      // 4 stainless roof pillars + twin upright chrome smokestacks + hood horses + side fiesta stripes
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.03, 0.03, 0.68, 6), alloyMat), s * 0.54, 0.82, 0.14);
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.03, 0.03, 0.68, 6), alloyMat), s * 0.54, 0.82, -0.74);
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.048, 0.056, 0.82, 8), alloyMat), s * 0.58, 0.68, -0.82, -0.08);
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.068, 0.048, 0.1, 8), goldMat), s * 0.58, 1.1, -0.86, -0.08);
      place(bodyPivot, new three.Mesh(softBox(three, 0.07, 0.18, 0.16, 0.02), goldMat), s * 0.28, 0.62, 0.64, -0.2);
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.04, 0.1, 1.38), accentMat), s * 0.62, 0.36, -0.06, 0, 0, 0, true);
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.075, 0.075, 0.06, 10), goldMat), s * 0.44, 0.34, 0.94, Math.PI / 2);
      // Roof luggage rack rails + front chrome bumperettes
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.018, 0.018, 1.02, 6), alloyMat), s * 0.52, 1.24, -0.26, Math.PI / 2);
      place(bodyPivot, new three.Mesh(softBox(three, 0.09, 0.22, 0.1, 0.02), alloyMat), s * 0.34, 0.24, 0.96);
    }
    return;
  }

  if (chassisId === "cyber-blade") {
    // Futuristic Cyber Stealth Wedge: split twin-fang front prongs, glowing plasma spine & dramatic swept V-wings!
    place(bodyPivot, new three.Mesh(softBox(three, 0.72, 0.22, 1.32, 0.04), bodyMat), 0, 0.24, 0.02, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(softBox(three, 0.08, 0.34, 0.82, 0.015), accentMat), 0, 0.58, -0.52, -0.14, 0, 0, true);
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.045, 0.07, 0.78), boostGlowMat), 0, 0.76, -0.56, -0.14);
    place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.2, 0.26, 0.22, 6), boostGlowMat), 0, 0.28, -0.88, Math.PI / 2);
    for (const s of [-1, 1] as const) {
      // Twin-fang split nose blades
      place(bodyPivot, new three.Mesh(softBox(three, 0.18, 0.16, 0.76, 0.03), accentMat), s * 0.38, 0.23, 0.68, 0.06, s * -0.12, 0, true);
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.04, 0.05, 0.7), boostGlowMat), s * 0.38, 0.32, 0.66, 0.06, s * -0.12);
      // Dramatic angled swept gull-wing rear blades (unmistakable V-silhouette from chase camera!)
      place(bodyPivot, new three.Mesh(softBox(three, 0.52, 0.055, 0.44, 0.015), bodyMat), s * 0.64, 0.64, -0.62, -0.18, 0, s * 0.48, true);
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.5, 0.04, 0.06), boostGlowMat), s * 0.64, 0.64, -0.84, -0.18, 0, s * 0.48);
      place(bodyPivot, new three.Mesh(softBox(three, 0.22, 0.18, 0.96, 0.04), darkMat), s * 0.46, 0.24, -0.12);
      // Side intake nacelles + underbody plasma strakes
      place(bodyPivot, new three.Mesh(softBox(three, 0.16, 0.14, 0.42, 0.02), accentMat), s * 0.54, 0.32, -0.22, 0, 0, 0, true);
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.04, 0.035, 1.08), boostGlowMat), s * 0.57, 0.14, -0.08);
    }
    return;
  }

  if (chassisId === "baja-buggy") {
    // High-Clearance Baja Dune Buggy: sloped skid hood, exposed full tubular roll-cage, 4-lamp roof lightbar & rear spare tire!
    place(bodyPivot, new three.Mesh(softBox(three, 0.78, 0.22, 0.76, 0.05), bodyMat), 0, 0.3, 0.42, 0.16, 0, 0, true);
    place(bodyPivot, new three.Mesh(softBox(three, 0.72, 0.14, 0.26, 0.03), alloyMat), 0, 0.18, 0.84, -0.35);
    place(bodyPivot, new three.Mesh(softBox(three, 0.84, 0.26, 0.62, 0.05), bodyMat), 0, 0.32, -0.52, 0, 0, 0, true);
    // Roof panel + 4 glowing rally floodlights
    place(bodyPivot, new three.Mesh(softBox(three, 0.84, 0.06, 0.58, 0.02), accentMat), 0, 1.06, -0.22, 0, 0, 0, true);
    for (const lx of [-0.27, -0.09, 0.09, 0.27]) {
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.062, 0.062, 0.08, 8), boostGlowMat), lx, 1.13, 0.02, Math.PI / 2);
    }
    // Giant angled rear-mounted off-road spare tire (iconic Beach Buggy silhouette!)
    place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.28, 0.28, 0.2, 14), darkMat), 0, 0.56, -0.84, 0.42);
    place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.14, 0.14, 0.22, 10), alloyMat), 0, 0.56, -0.84, 0.42);
    for (const s of [-1, 1] as const) {
      // Exposed tubular steel A-pillars, B-pillars, C-pillars & bright yellow coilover shocks
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.028, 0.028, 0.82, 6), alloyMat), s * 0.4, 0.72, 0.24, 0.46);
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.028, 0.028, 0.78, 6), alloyMat), s * 0.4, 0.72, -0.58, -0.36);
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.042, 0.042, 0.42, 6), goldMat), s * 0.48, 0.42, -0.54, 0.24);
      place(bodyPivot, new three.Mesh(softBox(three, 0.16, 0.22, 0.92, 0.04), accentMat), s * 0.44, 0.28, -0.06, 0, 0, 0, true);
      // Side nerf bars + front tubular bull-bar uprights
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.024, 0.024, 0.88, 6), alloyMat), s * 0.56, 0.18, -0.04, Math.PI / 2);
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.024, 0.024, 0.24, 6), alloyMat), s * 0.28, 0.28, 0.92, 0.25);
    }
    return;
  }

  // `neon-hypercar`: Ultra-wide low-slung Le Mans LMP1 prototype w/ enclosed wheel arches, dorsal shark fin & glowing tail-blade!
  place(bodyPivot, new three.Mesh(softBox(three, 1.32, 0.06, 0.34, 0.015), darkMat), 0, 0.13, 0.82);
  place(bodyPivot, new three.Mesh(new three.BoxGeometry(1.3, 0.045, 0.06), boostGlowMat), 0, 0.165, 0.96);
  place(bodyPivot, new three.Mesh(softBox(three, 0.72, 0.24, 1.48, 0.06), bodyMat), 0, 0.24, 0.02, 0, 0, 0, true);
  // Tall LMP1 dorsal shark fin + sweeping full-width neon rear lightblade wing
  place(bodyPivot, new three.Mesh(softBox(three, 0.05, 0.38, 0.84, 0.012), bodyMat), 0, 0.62, -0.54, -0.06, 0, 0, true);
  place(bodyPivot, new three.Mesh(softBox(three, 1.36, 0.05, 0.26, 0.014), accentMat), 0, 0.66, -0.82, -0.12, 0, 0, true);
  place(bodyPivot, new three.Mesh(new three.BoxGeometry(1.34, 0.065, 0.06), boostGlowMat), 0, 0.66, -0.94);
  for (const s of [-1, 1] as const) {
    place(bodyPivot, new three.Mesh(softBox(three, 0.34, 0.28, 1.54, 0.07), bodyMat), s * 0.56, 0.27, -0.02, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.04, 0.055, 1.24), boostGlowMat), s * 0.72, 0.26, -0.02);
    place(bodyPivot, new three.Mesh(softBox(three, 0.04, 0.36, 0.36, 0.01), darkMat), s * 0.67, 0.52, -0.82);
    // LMP1 LED headlamp blades + front dive-plane canards + rear venturi tunnels
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.18, 0.036, 0.24), boostGlowMat), s * 0.52, 0.38, 0.66, 0.18);
    place(bodyPivot, new three.Mesh(softBox(three, 0.14, 0.024, 0.22, 0.006), accentMat), s * 0.72, 0.21, 0.74, 0.14, s * -0.18, 0, true);
  }
}
