/**
 * 4 Additional Sculpted 3D Vehicle Body Silhouettes for Karting Grand Prix (0 extra draw calls!):
 * - `rally-evo`: WRC Rally Lancer w/ hood scoop, quad rally fog-lights, roof vent, mudflaps & boxed wing
 * - `toda-trike`: Pinoy TODA Turbo Sidecar w/ stainless sidecar pod, overhead canopy & grab rail
 * - `muscle-v8`: Retro V8 Muscle w/ exposed chrome supercharger blower, side pipes & ducktail spoiler
 * - `hover-glider`: Twin-pod Aero Hover-Glider w/ swept delta wings, glowing thruster rings & tail fins
 */
import type * as THREE from "three";
import { softBox } from "@/lib/world/model-geometry";
import type { KartChassisMats } from "@/lib/world/outdoors/karting-chassis-kits";
import type { KartChassisId } from "@/lib/world/vehicles/kart-roster";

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

export type ExtraKartChassisId = Extract<
  KartChassisId,
  "rally-evo" | "toda-trike" | "muscle-v8" | "hover-glider" | "formula-e" | "monster-rig" | "samurai-bike" | "sari-cart"
>;

export function buildExtraKartChassisHull(
  three: typeof THREE,
  bodyPivot: THREE.Group,
  chassisId: ExtraKartChassisId,
  m: KartChassisMats,
): void {
  const { bodyMat, accentMat, alloyMat, darkMat, gunMat, boostGlowMat } = m;

  if (chassisId === "rally-evo") {
    // WRC Rally Lancer: wide boxed hood, turbo intercooler scoop, quad rally fog-lights, roof air-scoop & tall boxed rally wing
    place(bodyPivot, new three.Mesh(softBox(three, 1.18, 0.25, 0.78, 0.045), bodyMat), 0, 0.27, 0.44, 0.04, 0, 0, true);
    place(bodyPivot, new three.Mesh(softBox(three, 0.42, 0.09, 0.34, 0.02), accentMat), 0, 0.42, 0.46, 0.04, 0, 0, true);
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.32, 0.05, 0.04), darkMat), 0, 0.43, 0.63);
    place(bodyPivot, new three.Mesh(softBox(three, 1.22, 0.3, 0.62, 0.045), bodyMat), 0, 0.34, -0.58, 0, 0, 0, true);
    // Quad rally lamp pod on nose
    place(bodyPivot, new three.Mesh(softBox(three, 0.88, 0.11, 0.14, 0.02), darkMat), 0, 0.36, 0.85);
    for (const lx of [-0.3, -0.1, 0.1, 0.3]) {
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.058, 0.058, 0.07, 8), boostGlowMat), lx, 0.37, 0.91, Math.PI / 2);
    }
    // Boxed WRC rally rear wing + roof vent canopy
    place(bodyPivot, new three.Mesh(softBox(three, 1.24, 0.055, 0.28, 0.012), accentMat), 0, 0.8, -0.78, -0.1, 0, 0, true);
    place(bodyPivot, new three.Mesh(softBox(three, 0.86, 0.055, 0.48, 0.02), bodyMat), 0, 1.04, -0.22, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(softBox(three, 0.22, 0.08, 0.2, 0.015), accentMat), 0, 1.1, -0.1, 0, 0, 0, true);
    for (const s of [-1, 1] as const) {
      place(bodyPivot, new three.Mesh(softBox(three, 0.22, 0.28, 1.56, 0.04), bodyMat), s * 0.56, 0.28, -0.02, 0, 0, 0, true);
      place(bodyPivot, new three.Mesh(softBox(three, 0.05, 0.34, 0.3, 0.01), bodyMat), s * 0.58, 0.64, -0.78, 0, 0, 0, true);
      // Rally mudflaps behind rear wheels + tubular A-pillars
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.24, 0.16, 0.03), darkMat), s * 0.58, 0.16, -0.84, 0.18);
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.024, 0.024, 0.72, 6), alloyMat), s * 0.41, 0.7, 0.14, 0.38);
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.024, 0.024, 0.68, 6), alloyMat), s * 0.41, 0.7, -0.52, -0.28);
    }
    return;
  }

  if (chassisId === "toda-trike") {
    // Pinoy TODA Turbo Sidecar: motorcycle nose cowl + asymmetrical stainless passenger sidecar on right + full canopy roof!
    place(bodyPivot, new three.Mesh(softBox(three, 0.56, 0.32, 0.82, 0.045), bodyMat), -0.18, 0.32, 0.42, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(softBox(three, 0.62, 0.32, 0.72, 0.045), bodyMat), -0.18, 0.34, -0.44, 0, 0, 0, true);
    // Iconic right-hand stainless sidecar passenger cabin!
    place(bodyPivot, new three.Mesh(softBox(three, 0.56, 0.38, 1.24, 0.045), bodyMat), 0.44, 0.36, -0.04, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(softBox(three, 0.58, 0.16, 0.24, 0.03), alloyMat), 0.44, 0.34, 0.64);
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.52, 0.1, 1.18), accentMat), 0.44, 0.56, -0.04, 0, 0, 0, true);
    // Full TODA galvanized canopy roof + slanted front sun-visor
    place(bodyPivot, new three.Mesh(softBox(three, 1.24, 0.08, 1.18, 0.025), accentMat), 0.12, 1.14, -0.14, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(softBox(three, 1.26, 0.06, 0.26, 0.015), bodyMat), 0.12, 1.09, 0.52, 0.28, 0, 0, true);
    // Headlights + stainless roof stanchions + rear exhaust
    place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.085, 0.085, 0.07, 10), boostGlowMat), -0.18, 0.42, 0.85, Math.PI / 2);
    place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.065, 0.065, 0.07, 10), boostGlowMat), 0.44, 0.38, 0.78, Math.PI / 2);
    for (const [px, pz] of [[-0.44, 0.22], [-0.44, -0.66], [0.68, 0.22], [0.68, -0.66]] as const) {
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.026, 0.026, 0.68, 6), alloyMat), px, 0.8, pz);
    }
    place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.046, 0.054, 0.52, 8), alloyMat), -0.52, 0.24, -0.64, Math.PI / 2);
    return;
  }

  if (chassisId === "muscle-v8") {
    // Retro V8 Drag Muscle: long sculpted hood, towering exposed chrome V8 supercharger blower, side pipes & ducktail spoiler!
    place(bodyPivot, new three.Mesh(softBox(three, 1.22, 0.28, 0.88, 0.04), bodyMat), 0, 0.29, 0.42, 0.02, 0, 0, true);
    place(bodyPivot, new three.Mesh(softBox(three, 1.26, 0.16, 0.16, 0.03), alloyMat), 0, 0.22, 0.88);
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.92, 0.12, 0.06), darkMat), 0, 0.26, 0.94);
    // Towering chrome V8 supercharger blower scoop rising out of the hood!
    place(bodyPivot, new three.Mesh(softBox(three, 0.34, 0.24, 0.4, 0.025), alloyMat), 0, 0.52, 0.46);
    place(bodyPivot, new three.Mesh(softBox(three, 0.38, 0.1, 0.46, 0.02), gunMat), 0, 0.66, 0.48);
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.3, 0.06, 0.04), boostGlowMat), 0, 0.66, 0.72);
    // Rear fastback trunk + aggressive ducktail spoiler + quad taillights
    place(bodyPivot, new three.Mesh(softBox(three, 1.26, 0.32, 0.64, 0.045), bodyMat), 0, 0.35, -0.58, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(softBox(three, 1.24, 0.14, 0.14, 0.02), accentMat), 0, 0.56, -0.84, -0.45, 0, 0, true);
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(1.06, 0.08, 0.05), boostGlowMat), 0, 0.36, -0.92);
    for (const s of [-1, 1] as const) {
      place(bodyPivot, new three.Mesh(softBox(three, 0.24, 0.28, 1.62, 0.045), bodyMat), s * 0.56, 0.29, -0.02, 0, 0, 0, true);
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.14, 0.04, 1.56), accentMat), s * 0.22, 0.44, -0.02, 0, 0, 0, true);
      // Chrome twin side-exhaust pipes along rocker panels
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.042, 0.042, 0.96, 8), alloyMat), s * 0.68, 0.16, -0.08, Math.PI / 2);
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.065, 0.065, 0.06, 10), boostGlowMat), s * 0.44, 0.28, 0.94, Math.PI / 2);
    }
    return;
  }

  if (chassisId === "hover-glider") {
    // `hover-glider`: Sleek twin-pod Aero Hover-Glider w/ swept delta wings, glowing thruster pods & twin tail fins!
    place(bodyPivot, new three.Mesh(softBox(three, 0.58, 0.22, 1.58, 0.06), bodyMat), 0, 0.25, 0.06, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(softBox(three, 0.36, 0.12, 0.48, 0.03), accentMat), 0, 0.38, 0.58, 0.12, 0, 0, true);
    place(bodyPivot, new three.Mesh(new three.TorusGeometry(0.18, 0.035, 8, 16), boostGlowMat), 0, 0.28, -0.88);
    for (const s of [-1, 1] as const) {
      place(bodyPivot, new three.Mesh(softBox(three, 0.58, 0.06, 0.92, 0.015), bodyMat), s * 0.56, 0.26, -0.12, 0, s * -0.22, s * 0.1, true);
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.56, 0.035, 0.06), boostGlowMat), s * 0.58, 0.29, -0.56, 0, s * -0.22, s * 0.1);
      place(bodyPivot, new three.Mesh(softBox(three, 0.04, 0.36, 0.42, 0.01), accentMat), s * 0.84, 0.46, -0.34, -0.18, 0, s * -0.18, true);
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.11, 0.13, 0.68, 10), gunMat), s * 0.54, 0.24, -0.46, Math.PI / 2);
      place(bodyPivot, new three.Mesh(new three.TorusGeometry(0.11, 0.022, 6, 12), boostGlowMat), s * 0.54, 0.24, -0.82);
    }
    return;
  }

  if (chassisId === "formula-e") {
    // Gen3 Formula-E Volt: razor delta nose, glowing electric cockpit halo, sculpted wheel fairings & split rear wing
    place(bodyPivot, new three.Mesh(softBox(three, 0.64, 0.22, 1.56, 0.05), bodyMat), 0, 0.24, 0.08, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(softBox(three, 1.18, 0.05, 0.24, 0.015), accentMat), 0, 0.15, 0.84, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(new three.TorusGeometry(0.24, 0.024, 6, 14, Math.PI), boostGlowMat), 0, 0.56, 0.04, 0.22);
    place(bodyPivot, new three.Mesh(softBox(three, 0.06, 0.32, 0.72, 0.015), accentMat), 0, 0.54, -0.52, -0.08, 0, 0, true);
    for (const s of [-1, 1] as const) {
      place(bodyPivot, new three.Mesh(softBox(three, 0.28, 0.24, 1.38, 0.05), bodyMat), s * 0.5, 0.25, -0.02, 0, 0, 0, true);
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.045, 0.05, 1.2), boostGlowMat), s * 0.64, 0.28, -0.02);
      place(bodyPivot, new three.Mesh(softBox(three, 0.32, 0.045, 0.22, 0.01), accentMat), s * 0.44, 0.56, -0.82, -0.18, 0, s * 0.24, true);
    }
    return;
  }

  if (chassisId === "monster-rig") {
    // Pinoy Monster Rig: lifted pickup cab, high roll-bar w/ roof lamps, chrome bullbar & twin upright smokestacks
    place(bodyPivot, new three.Mesh(softBox(three, 1.16, 0.34, 1.66, 0.05), bodyMat), 0, 0.42, -0.02, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(softBox(three, 1.24, 0.16, 0.16, 0.03), alloyMat), 0, 0.34, 0.9);
    place(bodyPivot, new three.Mesh(softBox(three, 1.04, 0.07, 0.54, 0.02), accentMat), 0, 1.14, -0.18, 0, 0, 0, true);
    for (const lx of [-0.28, 0, 0.28]) {
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.068, 0.068, 0.08, 8), boostGlowMat), lx, 1.22, 0.06, Math.PI / 2);
    }
    for (const s of [-1, 1] as const) {
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.032, 0.032, 0.72, 6), alloyMat), s * 0.48, 0.8, 0.12, 0.28);
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.032, 0.032, 0.72, 6), alloyMat), s * 0.48, 0.8, -0.5, -0.22);
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.05, 0.058, 0.74, 8), alloyMat), s * 0.56, 0.74, -0.78, -0.08);
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.06, 0.1, 1.44), accentMat), s * 0.6, 0.44, -0.02, 0, 0, 0, true);
    }
    return;
  }

  if (chassisId === "samurai-bike") {
    // Akira Cyber-Trike: sleek forward-leaning interceptor cowl, twin neon wheel shrouds & swept turbine fins
    place(bodyPivot, new three.Mesh(softBox(three, 0.68, 0.28, 1.62, 0.06), bodyMat), 0, 0.28, 0.04, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(softBox(three, 0.58, 0.18, 0.52, 0.04), accentMat), 0, 0.46, 0.46, 0.28, 0, 0, true);
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.46, 0.05, 0.05), boostGlowMat), 0, 0.36, 0.86);
    for (const s of [-1, 1] as const) {
      place(bodyPivot, new three.Mesh(softBox(three, 0.22, 0.24, 1.02, 0.04), bodyMat), s * 0.48, 0.26, 0.26, 0, s * -0.08, 0, true);
      place(bodyPivot, new three.Mesh(softBox(three, 0.1, 0.34, 0.74, 0.02), accentMat), s * 0.42, 0.54, -0.56, -0.14, 0, s * 0.22, true);
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.045, 0.05, 0.68), boostGlowMat), s * 0.46, 0.66, -0.58, -0.14, 0, s * 0.22);
    }
    return;
  }

  // `sari-cart`: Royal Pinoy Kalesa Turbo GT w/ ornate golden side arches, curved fiesta canopy & glowing brass carriage lamps!
  place(bodyPivot, new three.Mesh(softBox(three, 1.06, 0.3, 1.48, 0.05), bodyMat), 0, 0.3, -0.02, 0, 0, 0, true);
  place(bodyPivot, new three.Mesh(softBox(three, 1.14, 0.08, 0.96, 0.03), accentMat), 0, 1.14, -0.26, -0.06, 0, 0, true);
  place(bodyPivot, new three.Mesh(softBox(three, 0.96, 0.16, 0.12, 0.02), accentMat), 0, 0.48, 0.72, 0, 0, 0, true);
  for (const s of [-1, 1] as const) {
    place(bodyPivot, new three.Mesh(new three.TorusGeometry(0.38, 0.038, 6, 12, Math.PI), accentMat), s * 0.54, 0.44, -0.2, 0, Math.PI / 2, 0, true);
    place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.026, 0.026, 0.7, 6), alloyMat), s * 0.5, 0.8, 0.08);
    place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.026, 0.026, 0.7, 6), alloyMat), s * 0.5, 0.8, -0.66);
    place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.065, 0.055, 0.14, 8), boostGlowMat), s * 0.56, 0.64, 0.54);
  }
}
