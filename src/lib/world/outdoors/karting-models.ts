import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { softBox } from "@/lib/world/model-geometry";
import type { DistrictMaterials } from "@/lib/world/outdoors/district-shared";
import { createSoftRadialTexture, makeCanvasTexture } from "@/lib/world/three-textures";
import type { KartChassisId } from "@/lib/world/vehicles/kart-roster";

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
  readonly setStarOverdrive: (active: boolean, tSec: number) => void;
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

/** Tapered angled F1 nose cone extruded cleanly along local `+Z` with beveled top ridge. */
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

/**
 * F1-inspired sculpted racing Go-Kart rig oriented forward along `+Z` (<= 12 draw calls total!):
 * tapered nose cone, split front wing + flaps, sidepods w/ recessed louvers & bargeboards,
 * chrome roll-hoop, swan-neck bi-plane rear wing, diffuser strakes, 5-spoke deep-dish slicks,
 * cross-drilled rear brake disc + red caliper, front steering tie-rods & sculpted F1 driver.
 */
export function buildSculptedGoKartMesh(
  three: typeof THREE, bodyHex: string, accentHex: string, numberText: string,
  includeDriver: boolean, anisotropy: number, sharedShadowTex?: THREE.CanvasTexture,
  chassisId: KartChassisId = "apex-f1",
): BuiltGoKartRig {
  const group = new three.Group();
  const bodyPivot = new three.Group();
  group.add(bodyPivot);

  const shadowTex = sharedShadowTex ?? createSoftRadialTexture(three, "rgba(10,14,22,0.58)", "rgba(10,14,22,0)");
  place(group, new three.Mesh(new three.PlaneGeometry(1.56, 2.24), new three.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })), 0, 0.038, 0, -Math.PI / 2);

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

  // Floorpan, wrap-around safety bumpers, bargeboards, recessed louvers, rear diffuser strakes & red brake caliper
  place(bodyPivot, new three.Mesh(softBox(three, 0.8, 0.085, 1.68, 0.022), darkMat), 0, 0.135, -0.02);
  place(bodyPivot, new three.Mesh(softBox(three, 1.12, 0.1, 0.12, 0.035), darkMat), 0, 0.145, 0.87);
  place(bodyPivot, new three.Mesh(softBox(three, 1.18, 0.12, 0.13, 0.04), darkMat), 0, 0.16, -0.86);
  for (const sx of [-0.24, -0.08, 0.08, 0.24]) {
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.026, 0.11, 0.2), darkMat), sx, 0.145, -0.84);
  }
  // Fixed red brake caliper straddling the spinning rear brake disc
  place(bodyPivot, new three.Mesh(softBox(three, 0.065, 0.11, 0.11, 0.015), caliperMat), -0.26, 0.245, -0.54);

  // Main Sculpted Body Hull (`castShadow = true` on primary hull shells -> merges into 1 PBR draw!)
  const podGeo = softBox(three, 0.26, 0.22, 0.96, 0.062);
  const stripeGeo = new three.BoxGeometry(0.034, 0.058, 0.84);
  const louverGeo = new three.BoxGeometry(0.18, 0.13, 0.055);
  const bargeGeo = new three.BoxGeometry(0.032, 0.16, 0.28);
  for (const s of [-1, 1] as const) {
    place(bodyPivot, new three.Mesh(podGeo, bodyMat), s * 0.45, 0.23, -0.04, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(stripeGeo, accentMat), s * 0.575, 0.25, -0.04, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(louverGeo, darkMat), s * 0.45, 0.23, 0.43);
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.16, 0.022, 0.06), gunMat), s * 0.45, 0.26, 0.44);
    place(bodyPivot, new three.Mesh(bargeGeo, darkMat), s * 0.34, 0.21, 0.48, 0, s * 0.34, 0);
  }
  // Tapered angled F1 nose cone + split front wing + upper flaps + endplates
  place(bodyPivot, new three.Mesh(createF1NoseGeometry(three), bodyMat), 0, 0.01, 0, 0, 0, 0, true);
  place(bodyPivot, new three.Mesh(softBox(three, 1.12, 0.042, 0.2, 0.014), accentMat), 0, 0.15, 0.8, 0, 0, 0, true);
  for (const s of [-1, 1] as const) {
    place(bodyPivot, new three.Mesh(softBox(three, 0.38, 0.032, 0.12, 0.01), bodyMat), s * 0.33, 0.195, 0.77, 0.22, 0, 0, true);
    place(bodyPivot, new three.Mesh(softBox(three, 0.034, 0.145, 0.25, 0.01), bodyMat), s * 0.56, 0.205, 0.78, 0, 0, 0, true);
  }
  place(bodyPivot, new three.Mesh(new three.PlaneGeometry(0.3, 0.22), new three.MeshLambertMaterial({ map: makeNumberTex(three, numberText, accentHex, anisotropy) })), 0, 0.32, 0.52, -Math.PI * 0.4);

  // Rear engine cowling, swan-neck bi-plane rear spoiler, tubular chrome roll-hoop, dual chrome exhausts & front tie-rods
  place(bodyPivot, new three.Mesh(softBox(three, 0.68, 0.21, 0.44, 0.05), bodyMat), 0, 0.295, -0.58, 0, 0, 0, true);
  place(bodyPivot, new three.Mesh(softBox(three, 1.1, 0.048, 0.24, 0.016), accentMat), 0, 0.6, -0.78, -0.14, 0, 0, true);
  place(bodyPivot, new three.Mesh(softBox(three, 1.06, 0.036, 0.13, 0.012), bodyMat), 0, 0.695, -0.83, -0.22, 0, 0, true);
  const endplateGeo = softBox(three, 0.036, 0.24, 0.32, 0.01);
  const swanGeo = new three.BoxGeometry(0.036, 0.3, 0.1);
  const pipeGeo = new three.CylinderGeometry(0.038, 0.046, 0.3, 8);
  const tieRodGeo = new three.CylinderGeometry(0.014, 0.014, 0.44, 6);
  for (const s of [-1, 1] as const) {
    place(bodyPivot, new three.Mesh(endplateGeo, bodyMat), s * 0.55, 0.625, -0.79, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(swanGeo, alloyMat), s * 0.22, 0.48, -0.7, 0.22);
    place(bodyPivot, new three.Mesh(pipeGeo, alloyMat), s * 0.16, 0.245, -0.86, Math.PI / 2);
    place(bodyPivot, new three.Mesh(tieRodGeo, alloyMat), s * 0.34, 0.168, 0.52, 0, 0, Math.PI / 2);
    place(bodyPivot, new three.Mesh(tieRodGeo, alloyMat), s * 0.34, 0.21, 0.55, 0, s * 0.14, Math.PI / 2);
  }
  // Engine cylinder cooling fins, rear DRS actuator pod & twin exhaust heat shields (0 extra draws!)
  place(bodyPivot, new three.Mesh(softBox(three, 0.34, 0.24, 0.32, 0.04), alloyMat), 0.22, 0.29, -0.44);
  for (let f = 0; f < 3; f += 1) {
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.37, 0.022, 0.28), gunMat), 0.22, 0.24 + f * 0.052, -0.44);
  }
  place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.072, 0.088, 0.2, 8), goldMat), 0.22, 0.45, -0.44);
  place(bodyPivot, new three.Mesh(softBox(three, 0.06, 0.16, 0.14, 0.01), darkMat), 0, 0.64, -0.82);
  // Tubular chrome F1 roll-hoop + rear diagonal brace behind headrest
  place(bodyPivot, new three.Mesh(new three.TorusGeometry(0.185, 0.023, 7, 14, Math.PI), alloyMat), 0, 0.54, -0.34);
  place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.018, 0.02, 0.34, 6), alloyMat), 0, 0.56, -0.47, 0.72);

  // Chassis-Specific Sculpted Aero & Pinoy Custom Body Kits (merges into existing PBR buckets -> 0 extra draws!)
  if (chassisId === "drift-gt") {
    // Widebody JDM overfenders, twin hood vents, low ducktail lip & glowing drift underbody bars
    for (const s of [-1, 1] as const) {
      place(bodyPivot, new three.Mesh(softBox(three, 0.14, 0.24, 0.48, 0.04), bodyMat), s * 0.58, 0.24, 0.52, 0, 0, 0, true);
      place(bodyPivot, new three.Mesh(softBox(three, 0.15, 0.26, 0.54, 0.04), bodyMat), s * 0.62, 0.26, -0.52, 0, 0, 0, true);
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.08, 0.03, 0.22), darkMat), s * 0.13, 0.33, 0.44, -0.18);
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.04, 0.035, 0.92), boostGlowMat), s * 0.56, 0.11, -0.02);
    }
    place(bodyPivot, new three.Mesh(softBox(three, 1.16, 0.09, 0.18, 0.02), accentMat), 0, 0.42, -0.82, -0.32, 0, 0, true);
  } else if (chassisId === "jeepney-turbo") {
    // Chromed Pinoy bullbar grille, twin hood horse ornaments, dual upright chrome smokestacks & front brow visor
    place(bodyPivot, new three.Mesh(softBox(three, 1.24, 0.22, 0.14, 0.03), alloyMat), 0, 0.24, 0.92, 0, 0, 0, true);
    for (const gx of [-0.42, -0.21, 0, 0.21, 0.42]) {
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.045, 0.18, 0.16), darkMat), gx, 0.24, 0.93);
    }
    for (const s of [-1, 1] as const) {
      // Twin chrome horse hood ornaments + upright turbo smokestacks
      place(bodyPivot, new three.Mesh(softBox(three, 0.06, 0.16, 0.14, 0.02), goldMat), s * 0.22, 0.38, 0.66, -0.2);
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.044, 0.052, 0.64, 8), alloyMat), s * 0.42, 0.58, -0.72, -0.12);
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.06, 0.044, 0.08, 8), goldMat), s * 0.42, 0.9, -0.76, -0.12);
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.065, 0.065, 0.06, 10), goldMat), s * 0.44, 0.26, 0.96, Math.PI / 2);
    }
    place(bodyPivot, new three.Mesh(softBox(three, 0.86, 0.06, 0.24, 0.02), accentMat), 0, 0.98, -0.3, 0.16, 0, 0, true);
  } else if (chassisId === "cyber-blade") {
    // Futuristic twin-fang front prongs, glowing aero spine, angled blade winglets & plasma intake halo
    for (const s of [-1, 1] as const) {
      place(bodyPivot, new three.Mesh(softBox(three, 0.12, 0.12, 0.56, 0.025), accentMat), s * 0.36, 0.22, 0.82, 0.06, s * -0.14, 0, true);
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.03, 0.04, 0.52), boostGlowMat), s * 0.36, 0.29, 0.8, 0.06, s * -0.14);
      place(bodyPivot, new three.Mesh(softBox(three, 0.04, 0.32, 0.44, 0.012), bodyMat), s * 0.58, 0.48, -0.68, -0.22, 0, s * 0.24, true);
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.03, 0.26, 0.04), boostGlowMat), s * 0.62, 0.5, -0.86, -0.22, 0, s * 0.24);
    }
    place(bodyPivot, new three.Mesh(softBox(three, 0.06, 0.24, 0.62, 0.015), accentMat), 0, 0.56, -0.56, -0.12);
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.035, 0.05, 0.58), boostGlowMat), 0, 0.69, -0.58, -0.12);
  } else if (chassisId === "baja-buggy") {
    // Beach Buggy tubular roll-cage, roof rally lightbar, dual rear coilover shocks & rear spare tire
    for (const s of [-1, 1] as const) {
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.022, 0.024, 0.72, 6), alloyMat), s * 0.34, 0.66, -0.04, 0.44);
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.022, 0.024, 0.66, 6), alloyMat), s * 0.34, 0.66, -0.46, -0.34);
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.032, 0.032, 0.34, 6), goldMat), s * 0.44, 0.36, -0.54, 0.22);
      place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.055, 0.055, 0.06, 8), boostGlowMat), s * 0.16, 0.98, -0.16, Math.PI / 2);
    }
    place(bodyPivot, new three.Mesh(softBox(three, 0.72, 0.055, 0.28, 0.02), accentMat), 0, 0.94, -0.26);
    place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.22, 0.22, 0.14, 12), darkMat), 0, 0.44, -0.84, 0.35);
  } else if (chassisId === "neon-hypercar") {
    // Low-slung Le Mans front splitter, sculpted rear diffuser tunnel, shark fin & neon tail-blade
    place(bodyPivot, new three.Mesh(softBox(three, 1.24, 0.045, 0.28, 0.014), darkMat), 0, 0.125, 0.84, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(1.22, 0.035, 0.05), boostGlowMat), 0, 0.155, 0.96);
    place(bodyPivot, new three.Mesh(softBox(three, 0.045, 0.28, 0.68, 0.012), bodyMat), 0, 0.56, -0.58, -0.08, 0, 0, true);
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(1.14, 0.045, 0.05), boostGlowMat), 0, 0.62, -0.86);
    for (const s of [-1, 1] as const) {
      place(bodyPivot, new three.Mesh(softBox(three, 0.18, 0.22, 1.06, 0.05), bodyMat), s * 0.56, 0.24, -0.06, 0, 0, 0, true);
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.03, 0.04, 0.88), boostGlowMat), s * 0.65, 0.24, -0.06);
    }
  }

  // Rear rain/boost LED bar, bucket seat & steering column
  place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.54, 0.075, 0.075), boostGlowMat), 0, 0.24, -0.92);
  place(bodyPivot, new three.Mesh(softBox(three, 0.44, 0.4, 0.12, 0.04), seatMat), 0, 0.36, -0.28, -0.22);
  place(bodyPivot, new three.Mesh(softBox(three, 0.44, 0.09, 0.4, 0.03), seatMat), 0, 0.205, -0.08);
  place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.024, 0.028, 0.46, 7), gunMat), 0, 0.365, 0.29, -0.68);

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

  // Articulated F1 Driver: contoured shoulders, harness stripes, gloved hands + aero finned helmet (1 draw!)
  let driverHeadPivot: THREE.Group | null = null;
  if (includeDriver) {
    const suitMat = new three.MeshLambertMaterial({ color: bodyHex });
    const harnessMat = new three.MeshLambertMaterial({ color: accentHex });
    const visorMat = new three.MeshStandardMaterial({ color: "#0F172A", roughness: 0.2, metalness: 0.5 });
    place(bodyPivot, new three.Mesh(softBox(three, 0.37, 0.36, 0.24, 0.06), suitMat), 0, 0.465, -0.15, -0.16);
    place(bodyPivot, new three.Mesh(softBox(three, 0.46, 0.12, 0.22, 0.045), suitMat), 0, 0.59, -0.16, -0.14);
    const armGeo = new three.CylinderGeometry(0.042, 0.038, 0.34, 7);
    const gloveGeo = softBox(three, 0.065, 0.055, 0.075, 0.018);
    for (const s of [-1, 1] as const) {
      place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.048, 0.32, 0.255), harnessMat), s * 0.085, 0.475, -0.145, -0.16);
      place(bodyPivot, new three.Mesh(armGeo, suitMat), s * 0.19, 0.5, 0.02, Math.PI * 0.42, 0, -s * 0.24);
      place(bodyPivot, new three.Mesh(gloveGeo, darkMat), s * 0.115, 0.515, 0.165);
    }
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.08, 0.06, 0.05), gunMat), 0, 0.44, -0.02);

    driverHeadPivot = new three.Group();
    driverHeadPivot.position.set(0, 0.69, -0.15);
    const shell = new three.Mesh(new three.SphereGeometry(0.188, 13, 11), accentMat);
    shell.scale.set(0.96, 1.0, 1.08);
    place(driverHeadPivot, shell, 0, 0.12, 0);
    // Aerodynamic top helmet fin + center racing crest
    place(driverHeadPivot, new three.Mesh(softBox(three, 0.032, 0.075, 0.23, 0.01), bodyMat), 0, 0.285, -0.05, -0.18);
    place(driverHeadPivot, new three.Mesh(new three.TorusGeometry(0.182, 0.022, 6, 14, Math.PI), bodyMat), 0, 0.125, 0, 0, Math.PI / 2);
    // Dark wraparound F1 visor + chin spoiler vent
    place(driverHeadPivot, new three.Mesh(softBox(three, 0.31, 0.095, 0.15, 0.028), visorMat), 0, 0.125, 0.125);
    place(driverHeadPivot, new three.Mesh(softBox(three, 0.12, 0.045, 0.07, 0.012), visorMat), 0, 0.035, 0.17);
    optimizeStaticSubtree(three, driverHeadPivot, { mergeVertexColors: true, keepRootDynamic: true, freezeMatrices: false, disposeReplaced: true });
    bodyPivot.add(driverHeadPivot);
  }

  // Deep-dish racing slicks w/ 5-spoke metallic hubs & centerlock nuts (2 fronts + 1 rear axle = 3 draws!)
  const rimMat = new three.MeshLambertMaterial({ color: "#E2E8F0" });
  const dishMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const nutMat = new three.MeshLambertMaterial({ color: "#F59E0B" });
  const addF1WheelParts = (target: THREE.Group, r: number, w: number, ox: number) => {
    place(target, new three.Mesh(new three.CylinderGeometry(r, r, w, 14), darkMat), ox, 0, 0, 0, 0, Math.PI / 2);
    place(target, new three.Mesh(new three.CylinderGeometry(r * 0.62, r * 0.62, w + 0.01, 12), rimMat), ox, 0, 0, 0, 0, Math.PI / 2);
    place(target, new three.Mesh(new three.CylinderGeometry(r * 0.51, r * 0.51, w + 0.014, 10), dishMat), ox, 0, 0, 0, 0, Math.PI / 2);
    for (let k = 0; k < 5; k += 1) {
      place(target, new three.Mesh(new three.BoxGeometry(w + 0.018, 0.022, r * 0.96), rimMat), ox, 0, 0, (k * Math.PI) / 5);
    }
    place(target, new three.Mesh(new three.CylinderGeometry(r * 0.19, r * 0.22, w + 0.03, 6), nutMat), ox, 0, 0, 0, 0, Math.PI / 2);
  };
  const buildFrontWheel = (x: number): THREE.Group => {
    const pivot = new three.Group();
    pivot.position.set(x, 0.16, 0.54);
    addF1WheelParts(pivot, 0.16, 0.17, 0);
    optimizeStaticSubtree(three, pivot, { mergeVertexColors: true, keepRootDynamic: true, freezeMatrices: false, disposeReplaced: true });
    group.add(pivot);
    return pivot;
  };
  const rearAxle = new three.Group();
  rearAxle.position.set(0, 0.185, -0.54);
  addF1WheelParts(rearAxle, 0.185, 0.25, -0.62);
  addF1WheelParts(rearAxle, 0.185, 0.25, 0.62);
  // Steel rear axle shaft + cross-drilled spinning brake disc
  place(rearAxle, new three.Mesh(new three.CylinderGeometry(0.024, 0.024, 1.18, 8), rimMat), 0, 0, 0, 0, 0, Math.PI / 2);
  place(rearAxle, new three.Mesh(new three.CylinderGeometry(0.135, 0.135, 0.024, 14), rimMat), -0.26, 0, 0, 0, 0, Math.PI / 2);
  place(rearAxle, new three.Mesh(new three.CylinderGeometry(0.07, 0.07, 0.03, 10), gunMat), -0.26, 0, 0, 0, 0, Math.PI / 2);
  optimizeStaticSubtree(three, rearAxle, { mergeVertexColors: true, keepRootDynamic: true, freezeMatrices: false, disposeReplaced: true });
  group.add(rearAxle);
  const frontWheels = [buildFrontWheel(-0.58), buildFrontWheel(0.58)];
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

  return { group, bodyPivot, frontWheels, rearWheels, steerWheelPivot, driverHeadPivot, boostGlowMat, flamePair, setBoostIntensity, setStarOverdrive };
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
