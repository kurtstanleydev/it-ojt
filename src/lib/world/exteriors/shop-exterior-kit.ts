import type * as THREE from "three";
import { softBox } from "@/lib/world/model-geometry";
import {
  createCorrugatedMetalTexture,
  createStoneCladdingTexture,
  createStorefrontWindowTexture,
} from "@/lib/world/exteriors/exterior-textures";
import {
  createCedarSlatTexture,
  createPlasterWallTexture,
  createRoofShingleTexture,
  createSoftRadialTexture,
  createSoftRectShadowTexture,
} from "@/lib/world/three-textures";
import type { HitProxyKit } from "@/lib/world/three-utils";

export interface ShopBuildContext {
  three: typeof THREE;
  parent: THREE.Object3D;
  anisotropy: number;
  kit: ShopExteriorKit;
  proxyKit: HitProxyKit;
  balancedDetailGroup: THREE.Group;
  highDetailGroup: THREE.Group;
  interactables: THREE.Object3D[];
  shopWindowMats: THREE.MeshStandardMaterial[];
  shopGlowPoolMats: THREE.MeshBasicMaterial[];
  mascotBees: THREE.Object3D[];
  gymFanBlades: THREE.Object3D[];
  makeGlowWindow: (
    shop: "jabili" | "seven-evelyn" | "starsbak" | "moby-gym",
    emissiveHex: string,
  ) => THREE.MeshStandardMaterial;
  addShopGroundAo: (group: THREE.Group, w: number, d: number) => void;
  addPorchGlowPool: (group: THREE.Group, zFront: number, coolTint?: boolean) => void;
}

export interface ShopExteriorKit {
  bushMainGeo: THREE.SphereGeometry;
  bushSideGeo: THREE.SphereGeometry;
  berryGeo: THREE.SphereGeometry;
  tableTopGeo: THREE.CylinderGeometry;
  tableBaseGeo: THREE.CylinderGeometry;
  tableLegGeo: THREE.CylinderGeometry;
  umbrellaPoleGeo: THREE.CylinderGeometry;
  umbrellaCanopyGeo: THREE.ConeGeometry;
  umbrellaValanceGeo: THREE.CylinderGeometry;
  umbrellaFinialGeo: THREE.SphereGeometry;
  chairSeatGeo: THREE.CylinderGeometry;
  chairLegGeo: THREE.CylinderGeometry;
  chairBackGeo: THREE.BufferGeometry;
  cupGeo: THREE.CylinderGeometry;
  glowPoolGeo: THREE.PlaneGeometry;
  matGeo: THREE.BoxGeometry;
  leafMat: THREE.MeshLambertMaterial;
  leafDarkMat: THREE.MeshLambertMaterial;
  whiteMat: THREE.MeshLambertMaterial;
  woodMat: THREE.MeshLambertMaterial;
  darkTrimMat: THREE.MeshLambertMaterial;
  coirMat: THREE.MeshLambertMaterial;
  whitePlasterMat: THREE.MeshLambertMaterial;
  warmPlasterMat: THREE.MeshLambertMaterial;
  cedarSlatMat: THREE.MeshLambertMaterial;
  slateShingleMat: THREE.MeshLambertMaterial;
  corrugatedSteelMat: THREE.MeshLambertMaterial;
  warmStoneMat: THREE.MeshLambertMaterial;
  darkStoneMat: THREE.MeshLambertMaterial;
  chromeMat: THREE.MeshStandardMaterial;
  brassMat: THREE.MeshStandardMaterial;
  shopAoMat: THREE.MeshBasicMaterial;
  warmPoolTex: THREE.CanvasTexture;
  coolPoolTex: THREE.CanvasTexture;
}

export function createShopExteriorKit(
  three: typeof THREE,
  anisotropy: number,
): ShopExteriorKit {
  return {
    bushMainGeo: new three.SphereGeometry(0.42, 10, 8),
    bushSideGeo: new three.SphereGeometry(0.28, 8, 7),
    berryGeo: new three.SphereGeometry(0.072, 6, 5),
    tableTopGeo: new three.CylinderGeometry(0.56, 0.56, 0.07, 16),
    tableBaseGeo: new three.CylinderGeometry(0.24, 0.28, 0.08, 12),
    tableLegGeo: new three.CylinderGeometry(0.046, 0.058, 0.64, 8),
    umbrellaPoleGeo: new three.CylinderGeometry(0.036, 0.036, 1.66, 10),
    umbrellaCanopyGeo: new three.ConeGeometry(1.16, 0.44, 16),
    umbrellaValanceGeo: new three.CylinderGeometry(1.15, 1.15, 0.11, 16, 1, true),
    umbrellaFinialGeo: new three.SphereGeometry(0.068, 9, 8),
    chairSeatGeo: new three.CylinderGeometry(0.22, 0.2, 0.07, 14),
    chairLegGeo: new three.CylinderGeometry(0.04, 0.14, 0.38, 10),
    chairBackGeo: softBox(three, 0.06, 0.42, 0.36, 0.024),
    cupGeo: new three.CylinderGeometry(0.095, 0.075, 0.18, 10),
    glowPoolGeo: new three.PlaneGeometry(5.8, 3.6),
    matGeo: new three.BoxGeometry(1.4, 0.032, 0.68),
    leafMat: new three.MeshLambertMaterial({ color: "#4CAE5B" }),
    leafDarkMat: new three.MeshLambertMaterial({ color: "#398847" }),
    whiteMat: new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    woodMat: new three.MeshLambertMaterial({ color: "#9E6B47" }),
    darkTrimMat: new three.MeshLambertMaterial({ color: "#1E252C" }),
    coirMat: new three.MeshLambertMaterial({ color: "#C68B59" }),
    whitePlasterMat: new three.MeshLambertMaterial({
      map: createPlasterWallTexture(three, "#F8FAFC", anisotropy),
    }),
    warmPlasterMat: new three.MeshLambertMaterial({
      map: createPlasterWallTexture(three, "#FBF6EC", anisotropy),
    }),
    cedarSlatMat: new three.MeshLambertMaterial({
      map: createCedarSlatTexture(three, anisotropy),
    }),
    slateShingleMat: new three.MeshLambertMaterial({
      map: createRoofShingleTexture(three, "#2B3648", "#1E293B", anisotropy),
    }),
    corrugatedSteelMat: new three.MeshLambertMaterial({
      map: createCorrugatedMetalTexture(three, "#293445", "#1A2230", anisotropy),
    }),
    warmStoneMat: new three.MeshLambertMaterial({
      map: createStoneCladdingTexture(three, "#DFD5C6", "#ADA18E", anisotropy),
    }),
    darkStoneMat: new three.MeshLambertMaterial({
      map: createStoneCladdingTexture(three, "#3E4547", "#23282A", anisotropy),
    }),
    chromeMat: new three.MeshStandardMaterial({
      color: "#E2E8F0",
      metalness: 0.72,
      roughness: 0.24,
    }),
    brassMat: new three.MeshStandardMaterial({
      color: "#EAB308",
      metalness: 0.68,
      roughness: 0.28,
    }),
    shopAoMat: new three.MeshBasicMaterial({
      map: createSoftRectShadowTexture(three),
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    }),
    warmPoolTex: createSoftRadialTexture(
      three,
      "rgba(255, 224, 150, 0.52)",
      "rgba(255, 224, 150, 0)",
    ),
    coolPoolTex: createSoftRadialTexture(
      three,
      "rgba(204, 248, 255, 0.54)",
      "rgba(204, 248, 255, 0)",
    ),
  };
}

export function createStorefrontGlowMaterial(
  three: typeof THREE,
  shop: "jabili" | "seven-evelyn" | "starsbak" | "moby-gym",
  emissiveHex: string,
  anisotropy: number,
  registry: THREE.MeshStandardMaterial[],
): THREE.MeshStandardMaterial {
  const tex = createStorefrontWindowTexture(three, shop, anisotropy);
  const mat = new three.MeshStandardMaterial({
    map: tex,
    emissive: emissiveHex,
    emissiveMap: tex,
    emissiveIntensity: 0.52,
    roughness: 0.2,
    metalness: 0.08,
  });
  registry.push(mat);
  return mat;
}

export function addBush(
  three: typeof THREE,
  parent: THREE.Group,
  kit: ShopExteriorKit,
  x: number,
  z: number,
  berryMat: THREE.Material,
): void {
  // Low stone planter border ring grounding the garden shrub
  const ring = new three.Mesh(new three.TorusGeometry(0.46, 0.06, 6, 12), kit.whiteMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(x, 0.06, z);
  parent.add(ring);

  const main = new three.Mesh(kit.bushMainGeo, kit.leafMat);
  main.scale.set(1.06, 0.92, 1.04);
  main.position.set(x, 0.36, z);
  main.castShadow = true;
  parent.add(main);
  const side = new three.Mesh(kit.bushSideGeo, kit.leafDarkMat);
  side.position.set(x + 0.28, 0.26, z + 0.14);
  parent.add(side);
  const side2 = new three.Mesh(kit.bushSideGeo, kit.leafMat);
  side2.position.set(x - 0.25, 0.26, z - 0.1);
  parent.add(side2);
  const side3 = new three.Mesh(kit.bushSideGeo, kit.leafDarkMat);
  side3.position.set(x - 0.16, 0.24, z + 0.24);
  parent.add(side3);
  const crown = new three.Mesh(kit.bushSideGeo, kit.leafMat);
  crown.scale.set(0.88, 0.72, 0.88);
  crown.position.set(x + 0.04, 0.62, z - 0.02);
  parent.add(crown);
  for (const [bx, by, bz] of [
    [x - 0.15, 0.52, z + 0.34],
    [x + 0.18, 0.44, z + 0.36],
    [x + 0.02, 0.66, z + 0.18],
    [x - 0.24, 0.38, z + 0.14],
  ] as const) {
    const b = new three.Mesh(kit.berryGeo, berryMat);
    b.position.set(bx, by, bz);
    parent.add(b);
  }
}

export function addPatioTable(
  three: typeof THREE,
  parent: THREE.Group,
  kit: ShopExteriorKit,
  x: number,
  z: number,
  canopyMat: THREE.Material,
  cupMat: THREE.Material,
  options?: {
    cupAccentMat?: THREE.Material;
    tableTopMat?: THREE.Material;
    chairMat?: THREE.Material;
    valanceMat?: THREE.Material;
  },
): void {
  const base = new three.Mesh(kit.tableBaseGeo, kit.darkTrimMat);
  base.position.set(x, 0.05, z);
  const baseCollar = new three.Mesh(new three.TorusGeometry(0.14, 0.028, 5, 12), kit.darkTrimMat);
  baseCollar.rotation.x = Math.PI / 2;
  baseCollar.position.set(x, 0.1, z);
  const leg = new three.Mesh(kit.tableLegGeo, kit.darkTrimMat);
  leg.position.set(x, 0.36, z);
  const top = new three.Mesh(kit.tableTopGeo, options?.tableTopMat ?? kit.whiteMat);
  top.position.set(x, 0.7, z);
  top.castShadow = true;
  const topRim = new three.Mesh(new three.TorusGeometry(0.56, 0.024, 5, 16), kit.darkTrimMat);
  topRim.rotation.x = Math.PI / 2;
  topRim.position.set(x, 0.7, z);
  const pole = new three.Mesh(kit.umbrellaPoleGeo, kit.whiteMat);
  pole.position.set(x, 1.46, z);
  parent.add(base, baseCollar, leg, top, topRim, pole);

  // Sculpted 8-Gore Striped Patio Umbrella Canopy + Underside Steel Ribs (merges cleanly into 0 extra draws!)
  const gores = 8;
  const goreArc = (Math.PI * 2) / gores;
  const altGoreMat = options?.valanceMat ?? kit.whiteMat;
  for (let g = 0; g < gores; g += 1) {
    const gore = new three.Mesh(
      new three.ConeGeometry(1.16, 0.44, 2, 1, false, g * goreArc, goreArc),
      g % 2 === 0 ? canopyMat : altGoreMat,
    );
    gore.position.set(x, 2.28, z);
    if (g % 2 === 0) gore.castShadow = true;
    parent.add(gore);
    const ribA = g * goreArc;
    const rib = new three.Mesh(new three.BoxGeometry(0.024, 0.024, 1.12), kit.darkTrimMat);
    rib.position.set(x + Math.sin(ribA) * 0.55, 2.13, z + Math.cos(ribA) * 0.55);
    rib.rotation.set(0, ribA, 0);
    rib.rotateX(0.32);
    parent.add(rib);
  }
  if (options?.valanceMat) {
    const valance = new three.Mesh(kit.umbrellaValanceGeo, options.valanceMat);
    valance.position.set(x, 2.02, z);
    parent.add(valance);
  }
  const finial = new three.Mesh(kit.umbrellaFinialGeo, kit.whiteMat);
  finial.position.set(x, 2.53, z);
  parent.add(finial);

  // Iced drink cup w/ sleeve band, dome lid & straw
  const cup = new three.Mesh(kit.cupGeo, cupMat);
  cup.position.set(x + 0.2, 0.82, z + 0.12);
  const lid = new three.Mesh(new three.CylinderGeometry(0.1, 0.1, 0.022, 10), kit.whiteMat);
  lid.position.set(x + 0.2, 0.915, z + 0.12);
  const straw = new three.Mesh(new three.CylinderGeometry(0.011, 0.011, 0.14, 6), options?.cupAccentMat ?? canopyMat);
  straw.position.set(x + 0.21, 0.97, z + 0.12);
  straw.rotation.z = -0.18;
  parent.add(cup, lid, straw);
  if (options?.cupAccentMat) {
    const band = new three.Mesh(
      new three.CylinderGeometry(0.085, 0.076, 0.055, 10),
      options.cupAccentMat,
    );
    band.position.set(x + 0.2, 0.83, z + 0.12);
    parent.add(band);
  }

  const seatMat = options?.chairMat ?? canopyMat;
  for (const dir of [-1, 1] as const) {
    const cx = x + dir * 0.78;
    const seat = new three.Mesh(kit.chairSeatGeo, seatMat);
    seat.position.set(cx, 0.4, z);
    seat.castShadow = true;
    const cLeg = new three.Mesh(kit.chairLegGeo, kit.darkTrimMat);
    cLeg.position.set(cx, 0.2, z);
    const back = new three.Mesh(kit.chairBackGeo, seatMat);
    back.position.set(cx + dir * 0.18, 0.64, z);
    back.rotation.z = -dir * 0.1;
    back.castShadow = true;
    parent.add(seat, cLeg, back);
  }
}

/**
 * Commercial recessed architectural storefront window bay with mullion frame,
 * sill ledge, upper transom divider, and textured interior depth pane.
 */
export function addStorefrontBay(
  three: typeof THREE,
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  glassMat: THREE.Material,
  frameMat: THREE.Material,
  options?: { mullions?: 1 | 2; transomRatio?: number },
): void {
  const frame = new three.Mesh(new three.BoxGeometry(w + 0.18, h + 0.18, 0.13), frameMat);
  frame.position.set(x, y, z);
  parent.add(frame);

  const sill = new three.Mesh(new three.BoxGeometry(w + 0.26, 0.08, 0.22), frameMat);
  sill.position.set(x, y - h * 0.5 - 0.06, z + 0.045);
  parent.add(sill);

  const pane = new three.Mesh(new three.PlaneGeometry(w, h), glassMat);
  pane.position.set(x, y, z + 0.074);
  parent.add(pane);

  const mullions = options?.mullions ?? 1;
  if (mullions === 1) {
    const vBar = new three.Mesh(new three.BoxGeometry(0.056, h, 0.052), frameMat);
    vBar.position.set(x, y, z + 0.098);
    parent.add(vBar);
  } else {
    for (const dir of [-1, 1]) {
      const vBar = new three.Mesh(new three.BoxGeometry(0.052, h, 0.052), frameMat);
      vBar.position.set(x + dir * (w / 6), y, z + 0.098);
      parent.add(vBar);
    }
  }

  const transomY = y + h * (options?.transomRatio ?? 0.24);
  const hBar = new three.Mesh(new three.BoxGeometry(w, 0.058, 0.04), frameMat);
  hBar.position.set(x, transomY, z + 0.092);
  parent.add(hBar);
}

/** Commercial double glass entrance doors with vertical handles & sensor header. */
export function addCommercialDoubleDoor(
  three: typeof THREE,
  parent: THREE.Group,
  zFront: number,
  w: number,
  h: number,
  frameMat: THREE.Material,
  glassMat: THREE.Material,
  handleMat: THREE.Material,
  withSensorBar = false,
): void {
  const doorCenterY = 0.16 + h * 0.5;
  const frame = new three.Mesh(new three.BoxGeometry(w, h, 0.15), frameMat);
  frame.position.set(0, doorCenterY, zFront);
  parent.add(frame);

  const glass = new three.Mesh(new three.PlaneGeometry(w - 0.22, h - 0.24), glassMat);
  glass.position.set(0, doorCenterY + 0.03, zFront + 0.084);
  parent.add(glass);

  const centerSplit = new three.Mesh(new three.BoxGeometry(0.055, h - 0.22, 0.045), frameMat);
  centerSplit.position.set(0, doorCenterY + 0.02, zFront + 0.105);
  parent.add(centerSplit);

  // Mid horizontal push-rail across glass doors
  const pushRail = new three.Mesh(new three.BoxGeometry(w - 0.2, 0.055, 0.035), frameMat);
  pushRail.position.set(0, 0.96, zFront + 0.1);
  parent.add(pushRail);

  for (const hx of [-0.14, 0.14]) {
    const handle = new three.Mesh(new three.BoxGeometry(0.045, 0.44, 0.07), handleMat);
    handle.position.set(hx, 1.12, zFront + 0.13);
    parent.add(handle);
  }

  if (withSensorBar) {
    const sensor = new three.Mesh(
      new three.BoxGeometry(0.46, 0.07, 0.09),
      new three.MeshLambertMaterial({ color: "#111827" }),
    );
    sensor.position.set(0, 0.16 + h + 0.06, zFront + 0.1);
    parent.add(sensor);
  }
}
