import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import {
  createMiniSignTexture,
  type DistrictMaterials,
} from "@/lib/world/outdoors/district-shared";
import type { RoamingJeepRig } from "@/lib/world/outdoors/traffic-fleet";
import { createSoftRadialTexture, makeCanvasTexture } from "@/lib/world/three-textures";
import { makeFrontSignBox } from "@/lib/world/three-utils";

export type JeepneyLiveryId =
  | "bayan-blue"
  | "patok-chrome"
  | "sarao-classic"
  | "fiesta-gold";

export interface JeepneyLiverySpec {
  readonly id: JeepneyLiveryId;
  readonly label: string;
  readonly placardText: string;
  readonly routeTitle: string;
  readonly routeSubtitle: string;
  readonly bodyHex: string;
  readonly hoodHex: string;
  readonly stripeHex: string;
  readonly placardBg: string;
  readonly placardFg: string;
  readonly routeBg: string;
  readonly routeFg: string;
}

export const JEEPNEY_LIVERIES: readonly JeepneyLiverySpec[] = [
  {
    id: "bayan-blue",
    label: "Bayan Blue",
    placardText: "BAYAN",
    routeTitle: "BAYAN",
    routeSubtitle: "STUDIO · JABILI · 7-EVELYN · STARSBAK",
    bodyHex: "#1D4ED8",
    hoodHex: "#DC2626",
    stripeHex: "#FACC15",
    placardBg: "#FACC15",
    placardFg: "#DC2626",
    routeBg: "#1E293B",
    routeFg: "#FACC15",
  },
  {
    id: "patok-chrome",
    label: "Patok Chrome",
    placardText: "PATOK",
    routeTitle: "CUBAO · PATOK",
    routeSubtitle: "MONTALBAN · MARIKINA · EXPRESS",
    bodyHex: "#CBD5E1",
    hoodHex: "#DB2777",
    stripeHex: "#06B6D4",
    placardBg: "#06B6D4",
    placardFg: "#0F172A",
    routeBg: "#1E1B4B",
    routeFg: "#38BDF8",
  },
  {
    id: "sarao-classic",
    label: "Sarao Classic",
    placardText: "QUIAPO",
    routeTitle: "QUIAPO · TAFT",
    routeSubtitle: "DIVISORIA · RECTO · ESCOLTA",
    bodyHex: "#047857",
    hoodHex: "#FEF3C7",
    stripeHex: "#EA580C",
    placardBg: "#FEF3C7",
    placardFg: "#065F46",
    routeBg: "#064E3B",
    routeFg: "#FDE047",
  },
  {
    id: "fiesta-gold",
    label: "Fiesta Manila",
    placardText: "FAIRVIEW",
    routeTitle: "FAIRVIEW · ESPAÑA",
    routeSubtitle: "COMMONWEALTH · QC · LUNETA",
    bodyHex: "#B91C1C",
    hoodHex: "#1E3A8A",
    stripeHex: "#F59E0B",
    placardBg: "#F59E0B",
    placardFg: "#7F1D1D",
    routeBg: "#450A0A",
    routeFg: "#FDE047",
  },
];

export function getJeepneyLiverySpec(id: JeepneyLiveryId): JeepneyLiverySpec {
  return JEEPNEY_LIVERIES.find((l) => l.id === id) ?? JEEPNEY_LIVERIES[0]!;
}

function createPlacardTexture(
  three: typeof THREE,
  spec: JeepneyLiverySpec,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    96,
    (ctx) => {
      ctx.fillStyle = spec.placardBg;
      ctx.fillRect(0, 0, 256, 96);
      ctx.strokeStyle = spec.placardFg;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, 246, 86);
      ctx.fillStyle = spec.placardFg;
      ctx.font = "900 46px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(spec.placardText, 128, 52);
    },
    { anisotropy },
  );
}

/**
 * Builds an open-interior Philippine Sarao/Patok Jeepney with twin side passenger benches,
 * chrome bullbar, hood horses, illuminated signboard, and optional live 0ms livery swapping!
 */
export function buildPhilippineJeepneyRig(
  three: typeof THREE,
  mats: DistrictMaterials,
  initialLivery: JeepneyLiveryId,
  anisotropy: number,
  allowSkinSwitch = false,
): RoamingJeepRig {
  const { darkIronMat, chromeMat, tireMat, glassMat } = mats;
  let currentLivery = getJeepneyLiverySpec(initialLivery);

  const jeep = new three.Group();
  const bodyPivot = new three.Group();
  bodyPivot.rotation.y = Math.PI / 2;
  jeep.add(bodyPivot);

  const jeepShadow = new three.Mesh(
    new three.PlaneGeometry(2.35, 5.15),
    new three.MeshBasicMaterial({
      map: createSoftRadialTexture(three, "rgba(10, 14, 22, 0.58)", "rgba(10, 14, 22, 0)"),
      transparent: true,
      depthWrite: false,
    }),
  );
  jeepShadow.rotation.x = -Math.PI / 2;
  jeepShadow.position.y = 0.039;
  jeep.add(jeepShadow);

  const bodyMat = new three.MeshStandardMaterial({
    color: currentLivery.bodyHex,
    roughness: currentLivery.id === "patok-chrome" ? 0.16 : 0.34,
    metalness: currentLivery.id === "patok-chrome" ? 0.78 : 0.25,
  });
  const hoodMat = new three.MeshStandardMaterial({
    color: currentLivery.hoodHex,
    roughness: 0.28,
    metalness: 0.35,
  });
  const stripeMat = new three.MeshStandardMaterial({
    color: currentLivery.stripeHex,
    roughness: 0.25,
    metalness: 0.45,
  });
  const jeepHeadlightMat = new three.MeshStandardMaterial({
    color: "#FFFBEB",
    emissive: "#FDE047",
    emissiveIntensity: 0.4,
    roughness: 0.18,
  });
  const jeepTaillightMat = new three.MeshStandardMaterial({
    color: "#EF4444",
    emissive: "#DC2626",
    emissiveIntensity: 0.4,
    roughness: 0.2,
  });
  const vinylBenchMat = new three.MeshLambertMaterial({ color: "#7F1D1D" });
  const floorMat = new three.MeshLambertMaterial({ color: "#334155" });

  // Open passenger bay floor + rear boarding steel step plate
  const jFloor = new three.Mesh(new three.BoxGeometry(2.85, 0.14, 1.56), floorMat);
  jFloor.position.set(0.5, 0.42, 0);
  jFloor.castShadow = true;
  bodyPivot.add(jFloor);
  const jRearStep = new three.Mesh(new three.BoxGeometry(0.32, 0.07, 1.06), chromeMat);
  jRearStep.position.set(2.04, 0.34, 0);
  bodyPivot.add(jRearStep);

  for (const sz of [-0.74, 0.74]) {
    const sideWall = new three.Mesh(new three.BoxGeometry(2.86, 0.68, 0.1), bodyMat);
    sideWall.position.set(0.5, 0.8, sz);
    sideWall.castShadow = true;
    bodyPivot.add(sideWall);

    const sideStripe = new three.Mesh(new three.BoxGeometry(2.88, 0.14, 0.12), stripeMat);
    sideStripe.position.set(0.5, 0.82, sz);
    bodyPivot.add(sideStripe);

    const bench = new three.Mesh(new three.BoxGeometry(2.35, 0.14, 0.36), vinylBenchMat);
    bench.position.set(0.68, 0.66, sz * 0.66);
    bodyPivot.add(bench);
    const backRest = new three.Mesh(new three.BoxGeometry(2.35, 0.28, 0.08), vinylBenchMat);
    backRest.position.set(0.68, 0.86, sz * 0.88);
    bodyPivot.add(backRest);
  }

  const cabBulkhead = new three.Mesh(new three.BoxGeometry(0.14, 0.74, 1.54), bodyMat);
  cabBulkhead.position.set(-0.92, 0.82, 0);
  bodyPivot.add(cabBulkhead);

  const jHood = new three.Mesh(new three.BoxGeometry(1.18, 0.72, 1.38), hoodMat);
  jHood.position.set(-1.54, 0.76, 0);
  jHood.castShadow = true;
  bodyPivot.add(jHood);
  const jHoodStripe = new three.Mesh(new three.BoxGeometry(1.2, 0.14, 1.42), stripeMat);
  jHoodStripe.position.set(-1.54, 0.82, 0);
  bodyPivot.add(jHoodStripe);

  // Stainless Roof + Overhead Chrome Grab Rails ("Kapitan") + Roof Luggage Rack
  const jRoof = new three.Mesh(new three.BoxGeometry(3.04, 0.12, 1.62), chromeMat);
  jRoof.position.set(0.46, 1.94, 0);
  jRoof.castShadow = true;
  bodyPivot.add(jRoof);
  const jRack = new three.Mesh(new three.BoxGeometry(2.45, 0.1, 1.28), chromeMat);
  jRack.position.set(0.52, 2.04, 0);
  bodyPivot.add(jRack);
  for (const rz of [-0.32, 0.32]) {
    const grabBar = new three.Mesh(new three.CylinderGeometry(0.02, 0.02, 2.3, 6), chromeMat);
    grabBar.rotation.z = Math.PI / 2;
    grabBar.position.set(0.65, 1.82, rz);
    bodyPivot.add(grabBar);
  }
  const cabinLightStrip = new three.Mesh(new three.BoxGeometry(2.05, 0.04, 0.14), jeepHeadlightMat);
  cabinLightStrip.position.set(0.65, 1.86, 0);
  bodyPivot.add(cabinLightStrip);

  for (const [px, pz] of [
    [-0.94, -0.72], [-0.94, 0.72], [-0.12, -0.72], [-0.12, 0.72],
    [0.86, -0.72], [0.86, 0.72], [1.86, -0.72], [1.86, 0.72],
  ] as const) {
    const p = new three.Mesh(new three.CylinderGeometry(0.036, 0.036, 0.78, 6), chromeMat);
    p.position.set(px, 1.52, pz);
    bodyPivot.add(p);
  }

  // Windshield + Steering Wheel + Driver Silhouette
  const jWindshield = new three.Mesh(new three.BoxGeometry(0.06, 0.62, 1.38), glassMat);
  jWindshield.position.set(-0.92, 1.54, 0);
  jWindshield.rotation.z = 0.12;
  bodyPivot.add(jWindshield);
  const steeringWheel = new three.Mesh(new three.TorusGeometry(0.16, 0.022, 6, 12), darkIronMat);
  steeringWheel.rotation.y = Math.PI / 2;
  steeringWheel.rotation.x = 0.45;
  steeringWheel.position.set(-0.74, 1.18, -0.34);
  bodyPivot.add(steeringWheel);
  const driverHead = new three.Mesh(new three.SphereGeometry(0.16, 9, 8), new three.MeshLambertMaterial({ color: "#E6B89C" }));
  driverHead.position.set(-0.48, 1.54, -0.34);
  bodyPivot.add(driverHead);
  const driverTorso = new three.Mesh(new three.BoxGeometry(0.28, 0.42, 0.36), new three.MeshLambertMaterial({ color: "#F8FAFC" }));
  driverTorso.position.set(-0.48, 1.24, -0.34);
  bodyPivot.add(driverTorso);

  // Illuminated Front Windshield Placard, Roof Lightbox & Flank Route Boards
  const placardTexCache = new Map<JeepneyLiveryId, THREE.CanvasTexture>();
  const routeTexCache = new Map<JeepneyLiveryId, THREE.CanvasTexture>();
  const getPlacardTex = (spec: JeepneyLiverySpec) => {
    let t = placardTexCache.get(spec.id);
    if (!t) {
      t = createPlacardTexture(three, spec, anisotropy);
      placardTexCache.set(spec.id, t);
    }
    return t;
  };
  const getRouteTex = (spec: JeepneyLiverySpec) => {
    let t = routeTexCache.get(spec.id);
    if (!t) {
      t = createMiniSignTexture(three, spec.routeTitle, spec.routeSubtitle, spec.routeBg, spec.routeFg, anisotropy);
      routeTexCache.set(spec.id, t);
    }
    return t;
  };

  const frontPlacard = makeFrontSignBox(three, 0.94, 0.32, 0.06, getPlacardTex(currentLivery), chromeMat, 0.44);
  frontPlacard.rotation.y = -Math.PI / 2;
  frontPlacard.position.set(-0.98, 1.36, 0.18);
  bodyPivot.add(frontPlacard);

  const roofPlacard = makeFrontSignBox(three, 1.24, 0.32, 0.12, getPlacardTex(currentLivery), hoodMat, 0.52);
  roofPlacard.rotation.y = -Math.PI / 2;
  roofPlacard.position.set(-1.04, 2.1, 0);
  bodyPivot.add(roofPlacard);

  const jRouteRight = makeFrontSignBox(three, 2.2, 0.32, 0.05, getRouteTex(currentLivery), chromeMat, 0.28);
  jRouteRight.position.set(0.5, 1.12, 0.78);
  bodyPivot.add(jRouteRight);
  const jRouteLeft = makeFrontSignBox(three, 2.2, 0.32, 0.05, getRouteTex(currentLivery), chromeMat, 0.28);
  jRouteLeft.rotation.y = Math.PI;
  jRouteLeft.position.set(0.5, 1.12, -0.78);
  bodyPivot.add(jRouteLeft);

  // Chrome Bullbar, Slatted Grille, Twin Hood Horses, Quad Headlights & Brake Lights
  const jGrille = new three.Mesh(new three.BoxGeometry(0.08, 0.48, 1.08), chromeMat);
  jGrille.position.set(-2.13, 0.72, 0);
  bodyPivot.add(jGrille);
  const jBumper = new three.Mesh(new three.BoxGeometry(0.22, 0.18, 1.56), chromeMat);
  jBumper.position.set(-2.18, 0.4, 0);
  bodyPivot.add(jBumper);
  for (const hz of [-0.18, 0.18]) {
    const pedestal = new three.Mesh(new three.BoxGeometry(0.24, 0.06, 0.08), stripeMat);
    pedestal.position.set(-1.78, 1.13, hz);
    bodyPivot.add(pedestal);
    const horse = new three.Mesh(new three.BoxGeometry(0.2, 0.22, 0.055), chromeMat);
    horse.position.set(-1.78, 1.24, hz);
    bodyPivot.add(horse);
  }
  for (const fz of [-0.62, 0.62]) {
    const fog = new three.Mesh(new three.CylinderGeometry(0.06, 0.06, 0.07, 8), stripeMat);
    fog.rotation.z = Math.PI / 2;
    fog.position.set(-2.26, 0.44, fz);
    bodyPivot.add(fog);
  }
  for (const hz of [-0.5, -0.34, 0.34, 0.5]) {
    const hl = new three.Mesh(new three.CylinderGeometry(0.082, 0.082, 0.08, 10), jeepHeadlightMat);
    hl.rotation.z = Math.PI / 2;
    hl.position.set(-2.14, 0.74, hz);
    bodyPivot.add(hl);
  }
  for (const hz of [-0.56, 0.56]) {
    const tl = new three.Mesh(new three.BoxGeometry(0.07, 0.16, 0.24), jeepTaillightMat);
    tl.position.set(1.94, 0.72, hz);
    bodyPivot.add(tl);
  }

  // 4 Spinning Heavy-Duty Rubber Tires + Deep Chrome Hubcaps
  const wheelGeo = new three.CylinderGeometry(0.34, 0.34, 0.24, 16);
  const hubGeo = new three.CylinderGeometry(0.18, 0.18, 0.26, 10);
  const wheels: THREE.Group[] = [];
  for (const [wx, wz] of [[-1.44, -0.76], [-1.44, 0.76], [1.18, -0.76], [1.18, 0.76]] as const) {
    const wPivot = new three.Group();
    wPivot.position.set(wx, 0.34, wz);
    const w = new three.Mesh(wheelGeo, tireMat);
    w.rotation.x = Math.PI / 2;
    wPivot.add(w);
    const hub = new three.Mesh(hubGeo, chromeMat);
    hub.rotation.x = Math.PI / 2;
    wPivot.add(hub);
    bodyPivot.add(wPivot);
    wheels.push(wPivot);
  }

  const liveMaterials = new Set<THREE.Material>([jeepHeadlightMat, jeepTaillightMat]);
  const liveRoots = new Set<THREE.Object3D>(wheels);
  if (allowSkinSwitch) {
    liveMaterials.add(bodyMat);
    liveMaterials.add(hoodMat);
    liveMaterials.add(stripeMat);
    liveRoots.add(frontPlacard);
    liveRoots.add(roofPlacard);
    liveRoots.add(jRouteRight);
    liveRoots.add(jRouteLeft);
  }

  optimizeStaticSubtree(three, bodyPivot, {
    liveRoots,
    liveMaterials,
    keepRootDynamic: true,
    disposeReplaced: false,
  });

  const swapSignFace = (box: THREE.Mesh, tex: THREE.CanvasTexture) => {
    const m = box.material;
    const faceMat = Array.isArray(m) ? m[0] : m;
    if (faceMat && "map" in faceMat) {
      const std = faceMat as THREE.MeshStandardMaterial;
      std.map = tex;
      std.emissiveMap = tex;
      std.needsUpdate = true;
    }
  };

  return {
    group: jeep,
    bodyPivot,
    wheels,
    headlightMat: jeepHeadlightMat,
    taillightMat: jeepTaillightMat,
    getLiveryId: () => currentLivery.id,
    getLiveryLabel: () => currentLivery.label,
    applyLivery(nextId: JeepneyLiveryId) {
      currentLivery = getJeepneyLiverySpec(nextId);
      bodyMat.color.set(currentLivery.bodyHex);
      bodyMat.roughness = currentLivery.id === "patok-chrome" ? 0.16 : 0.34;
      bodyMat.metalness = currentLivery.id === "patok-chrome" ? 0.78 : 0.25;
      hoodMat.color.set(currentLivery.hoodHex);
      stripeMat.color.set(currentLivery.stripeHex);
      const pTex = getPlacardTex(currentLivery);
      const rTex = getRouteTex(currentLivery);
      swapSignFace(frontPlacard, pTex);
      swapSignFace(roofPlacard, pTex);
      swapSignFace(jRouteRight, rTex);
      swapSignFace(jRouteLeft, rTex);
    },
  };
}
