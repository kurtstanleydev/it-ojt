import type * as THREE from "three";
import { softBox } from "@/lib/world/model-geometry";
import { buildCampusParkedSedan } from "@/lib/world/outdoors/campus-parked-sedan";
import { createDistrictMaterials } from "@/lib/world/outdoors/district-shared";
import {
  addPatioTable,
  type ShopBuildContext,
} from "@/lib/world/exteriors/shop-exterior-kit";
import type {
  CompoundParkingBaySpec,
  CompoundPlanterSpec,
  CompoundPylonSpec,
  CompoundScooterSpec,
  CompoundSedanSpec,
} from "@/lib/world/exteriors/shop-compound-anchors";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { createShopSignTexture } from "@/lib/world/three-textures";
import { makeBatchableSignBox } from "@/lib/world/three-utils";

/**
 * Adds crisp painted parking stall stripes + concrete wheel stops on the shop lot.
 * All meshes merge cleanly into `shopsRoot` via `optimizeStaticSubtree` (0 extra draws!).
 */
export function addCompoundParkingBays(
  three: typeof THREE,
  parent: THREE.Object3D,
  bays: readonly CompoundParkingBaySpec[],
): void {
  const lineMat = new three.MeshLambertMaterial({
    color: "#F8FAFC",
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const stopMat = new three.MeshLambertMaterial({ color: "#CBD5E1" });
  const stopStripeMat = new three.MeshLambertMaterial({ color: "#FACC15" });

  for (const bay of bays) {
    const cx = to3dX(bay.wx);
    const cz = to3dZ(bay.wy);
    const w = bay.wPx * 0.025;
    const d = bay.dPx * 0.025;

    if (bay.vertical) {
      for (const sx of [-w * 0.5, w * 0.5]) {
        const line = new three.Mesh(new three.BoxGeometry(0.11, 0.016, d), lineMat);
        line.position.set(cx + sx, 0.044, cz);
        parent.add(line);
      }
      const backZ = cz + bay.wheelStopDir * (d * 0.5 - 0.06);
      const backLine = new three.Mesh(new three.BoxGeometry(w, 0.016, 0.11), lineMat);
      backLine.position.set(cx, 0.044, backZ);
      parent.add(backLine);

      const stopZ = cz + bay.wheelStopDir * (d * 0.5 - 0.62);
      const stop = new three.Mesh(softBox(three, w * 0.66, 0.12, 0.18, 0.025), stopMat);
      stop.position.set(cx, 0.06, stopZ);
      parent.add(stop);
      const band = new three.Mesh(new three.BoxGeometry(w * 0.22, 0.126, 0.19), stopStripeMat);
      band.position.set(cx, 0.06, stopZ);
      parent.add(band);
    } else {
      for (const sz of [-d * 0.5, d * 0.5]) {
        const line = new three.Mesh(new three.BoxGeometry(w, 0.016, 0.11), lineMat);
        line.position.set(cx, 0.044, cz + sz);
        parent.add(line);
      }
      const backX = cx + bay.wheelStopDir * (w * 0.5 - 0.06);
      const backLine = new three.Mesh(new three.BoxGeometry(0.11, 0.016, d), lineMat);
      backLine.position.set(backX, 0.044, cz);
      parent.add(backLine);

      const stopX = cx + bay.wheelStopDir * (w * 0.5 - 0.62);
      const stop = new three.Mesh(softBox(three, 0.18, 0.12, d * 0.66, 0.025), stopMat);
      stop.position.set(stopX, 0.06, cz);
      parent.add(stop);
      const band = new three.Mesh(new three.BoxGeometry(0.19, 0.126, d * 0.22), stopStripeMat);
      band.position.set(stopX, 0.06, cz);
      parent.add(band);
    }
  }
}

/**
 * Adds sculpted modern PH compact sedans to shop parking bays (reuses `buildCampusParkedSedan`
 * and tints body panels to the requested paint color). Ground-flush at y = 0.
 */
export function addCompoundParkedSedans(
  three: typeof THREE,
  parent: THREE.Object3D,
  sedans: readonly CompoundSedanSpec[],
): void {
  const mats = createDistrictMaterials(three);
  const customPaintByHex = new Map<string, THREE.MeshStandardMaterial>();
  for (const s of sedans) {
    const car = buildCampusParkedSedan(three, mats, to3dX(s.wx), to3dZ(s.wy));
    car.rotation.y = s.rotY;
    let customPaint = customPaintByHex.get(s.paintHex);
    if (!customPaint) {
      customPaint = new three.MeshStandardMaterial({
        color: s.paintHex,
        roughness: 0.2,
        metalness: 0.5,
      });
      customPaintByHex.set(s.paintHex, customPaint);
    }
    car.traverse((obj) => {
      if (obj instanceof three.Mesh && obj.material instanceof three.MeshStandardMaterial) {
        if (obj.material.color.getHexString().toLowerCase() === "cbd5e1") {
          obj.material = customPaint;
        }
      }
    });
    parent.add(car);
  }
}

/**
 * Adds sculpted parked PH delivery / customer scooters (with optional thermal top-box)
 * flush at y = 0. Merges into `shopsRoot` for 0 extra draw calls!
 */
export function addCompoundScooters(
  three: typeof THREE,
  parent: THREE.Object3D,
  kit: ShopBuildContext["kit"],
  scooters: readonly CompoundScooterSpec[],
): void {
  const tireMat = new three.MeshLambertMaterial({ color: "#1E252C" });
  const seatMat = new three.MeshLambertMaterial({ color: "#111827" });
  const headMat = new three.MeshBasicMaterial({ color: "#FFFBEB" });
  const tailMat = new three.MeshBasicMaterial({ color: "#EF4444" });
  const tireGeo = new three.TorusGeometry(0.18, 0.055, 7, 14);

  for (const sc of scooters) {
    const g = new three.Group();
    g.position.set(to3dX(sc.wx), 0, to3dZ(sc.wy));
    g.rotation.y = sc.rotY;
    const bodyMat = new three.MeshLambertMaterial({ color: sc.bodyHex });

    for (const wz of [-0.48, 0.48]) {
      const wheel = new three.Mesh(tireGeo, tireMat);
      wheel.rotation.y = Math.PI / 2;
      wheel.position.set(0, 0.235, wz);
      g.add(wheel);
      const hub = new three.Mesh(new three.CylinderGeometry(0.11, 0.11, 0.08, 10), kit.chromeMat);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(0, 0.235, wz);
      g.add(hub);
    }

    const deck = new three.Mesh(softBox(three, 0.34, 0.14, 0.88, 0.03), bodyMat);
    deck.position.set(0, 0.34, 0);
    deck.castShadow = true;
    const apron = new three.Mesh(softBox(three, 0.36, 0.56, 0.22, 0.04), bodyMat);
    apron.position.set(0, 0.62, 0.42);
    apron.rotation.x = -0.22;
    apron.castShadow = true;
    const seat = new three.Mesh(softBox(three, 0.3, 0.12, 0.56, 0.04), seatMat);
    seat.position.set(0, 0.62, -0.14);
    const bar = new three.Mesh(new three.CylinderGeometry(0.022, 0.022, 0.56, 8), kit.chromeMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.94, 0.34);
    const lamp = new three.Mesh(new three.BoxGeometry(0.16, 0.1, 0.06), headMat);
    lamp.position.set(0, 0.78, 0.53);
    const tail = new three.Mesh(new three.BoxGeometry(0.16, 0.07, 0.05), tailMat);
    tail.position.set(0, 0.56, -0.52);
    g.add(deck, apron, seat, bar, lamp, tail);

    if (sc.boxHex) {
      const boxMat = new three.MeshLambertMaterial({ color: sc.boxHex });
      const rack = new three.Mesh(new three.BoxGeometry(0.28, 0.05, 0.34), tireMat);
      rack.position.set(0, 0.68, -0.46);
      const box = new three.Mesh(softBox(three, 0.44, 0.42, 0.44, 0.04), boxMat);
      box.position.set(0, 0.92, -0.48);
      box.castShadow = true;
      const lid = new three.Mesh(softBox(three, 0.46, 0.07, 0.46, 0.02), bodyMat);
      lid.position.set(0, 1.14, -0.48);
      g.add(rack, box, lid);
    }
    parent.add(g);
  }
}

/**
 * Adds a full Drive-Thru architectural kit: overhead clearance gantry arch,
 * backlit dual-screen drive-thru menu board + speaker post, and directional lane arrows.
 */
export function addDriveThruCompoundKit(
  ctx: ShopBuildContext,
  opts: {
    archWx: number;
    archWy: number;
    menuWx: number;
    menuWy: number;
    primaryHex: string;
    accentHex: string;
    menuTitle: string;
    menuSubtitle: string;
    faceEast?: boolean;
  },
): void {
  const { three, parent, anisotropy, kit, balancedDetailGroup } = ctx;
  const primMat = new three.MeshLambertMaterial({ color: opts.primaryHex });
  const accMat = new three.MeshLambertMaterial({ color: opts.accentHex });
  const darkMat = kit.darkTrimMat;

  // 1. Clearance Height Arch Gantry (2.6m clear height, 3.4m wide)
  const archX = to3dX(opts.archWx);
  const archZ = to3dZ(opts.archWy);
  const archGroup = new three.Group();
  archGroup.position.set(archX, 0, archZ);
  for (const px of [-1.7, 1.7]) {
    const post = new three.Mesh(new three.BoxGeometry(0.22, 2.72, 0.22), darkMat);
    post.position.set(px, 1.36, 0);
    post.castShadow = true;
    const base = new three.Mesh(new three.BoxGeometry(0.38, 0.24, 0.38), primMat);
    base.position.set(px, 0.12, 0);
    archGroup.add(post, base);
  }
  const beam = new three.Mesh(softBox(three, 3.84, 0.38, 0.34, 0.04), primMat);
  beam.position.set(0, 2.74, 0);
  beam.castShadow = true;
  const trim = new three.Mesh(new three.BoxGeometry(3.88, 0.09, 0.38), accMat);
  trim.position.set(0, 2.94, 0);
  const bar = new three.Mesh(new three.CylinderGeometry(0.045, 0.045, 2.6, 8), accMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 2.38, 0);
  archGroup.add(beam, trim, bar);

  const archTex = createShopSignTexture(three, {
    title: "DRIVE-THRU",
    subtitle: "MAX CLEARANCE 2.6M",
    bg: opts.primaryHex,
    border: opts.accentHex,
    textColor: "#FFFFFF",
    anisotropy,
  });
  const archSign = makeBatchableSignBox(three, 2.8, 0.32, 0.08, archTex, primMat, 0.45);
  archSign.position.set(0, 2.74, 0.18);
  archGroup.add(archSign);
  parent.add(archGroup);

  // 2. Backlit Dual-Screen Menu Board + Canopy + Speaker Post
  const mx = to3dX(opts.menuWx);
  const mz = to3dZ(opts.menuWy);
  const menuGroup = new three.Group();
  menuGroup.position.set(mx, 0, mz);
  menuGroup.rotation.y = opts.faceEast ? Math.PI / 2 : -Math.PI / 2;

  const plinth = new three.Mesh(softBox(three, 1.85, 0.22, 0.62, 0.03), darkMat);
  plinth.position.y = 0.11;
  const housing = new three.Mesh(softBox(three, 1.72, 1.48, 0.28, 0.04), primMat);
  housing.position.y = 1.05;
  housing.castShadow = true;
  const canopy = new three.Mesh(softBox(three, 1.98, 0.12, 0.96, 0.03), accMat);
  canopy.position.set(0, 1.92, 0.24);
  canopy.castShadow = true;
  menuGroup.add(plinth, housing, canopy);

  const menuTex = createShopSignTexture(three, {
    title: opts.menuTitle,
    subtitle: opts.menuSubtitle,
    bg: "#111827",
    border: opts.accentHex,
    textColor: "#FFFFFF",
    anisotropy,
  });
  const screen = makeBatchableSignBox(three, 1.54, 1.24, 0.06, menuTex, darkMat, 0.56);
  screen.position.set(0, 1.06, 0.15);
  menuGroup.add(screen);

  // Speaker intercom pedestal beside menu board
  const speakerPost = new three.Mesh(new three.BoxGeometry(0.24, 1.18, 0.22), darkMat);
  speakerPost.position.set(-1.12, 0.59, 0.12);
  const speakerGrille = new three.Mesh(new three.BoxGeometry(0.16, 0.24, 0.04), accMat);
  speakerGrille.position.set(-1.12, 0.96, 0.24);
  menuGroup.add(speakerPost, speakerGrille);
  parent.add(menuGroup);

  // 3. Painted Lane Arrows along Drive-Thru
  const arrowMat = new three.MeshLambertMaterial({
    color: "#FACC15",
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  for (const dz of [-1.2, 4.2, 9.6]) {
    const shaft = new three.Mesh(new three.BoxGeometry(0.18, 0.016, 0.9), arrowMat);
    shaft.position.set(archX, 0.044, archZ + dz);
    const head = new three.Mesh(new three.ConeGeometry(0.32, 0.46, 3), arrowMat);
    head.rotation.x = Math.PI / 2;
    head.position.set(archX, 0.044, archZ + dz + 0.58);
    balancedDetailGroup.add(shaft, head);
  }
}

/**
 * Adds a raised timber/stone pergola outdoor hangout deck with slatted shade roof,
 * communal bench table, and high-tier warm Edison string lights.
 */
export function addCompoundPergolaDeck(
  ctx: ShopBuildContext,
  opts: {
    wx: number;
    wy: number;
    w: number;
    d: number;
    postHex: string;
    slatMat: THREE.Material;
    deckMat: THREE.Material;
    accentMat: THREE.Material;
  },
): void {
  const { three, parent, kit, highDetailGroup } = ctx;
  const cx = to3dX(opts.wx);
  const cz = to3dZ(opts.wy);
  const g = new three.Group();
  g.position.set(cx, 0, cz);
  const postMat = new three.MeshLambertMaterial({ color: opts.postHex });

  const deck = new three.Mesh(softBox(three, opts.w, 0.14, opts.d, 0.025), opts.deckMat);
  deck.position.y = 0.07;
  deck.receiveShadow = true;
  g.add(deck);

  const hx = opts.w * 0.5 - 0.2;
  const hz = opts.d * 0.5 - 0.2;
  for (const [px, pz] of [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]] as const) {
    const post = new three.Mesh(new three.BoxGeometry(0.16, 2.55, 0.16), postMat);
    post.position.set(px, 1.38, pz);
    post.castShadow = true;
    g.add(post);
  }
  for (const sz of [-hz, hz]) {
    const beam = new three.Mesh(new three.BoxGeometry(opts.w, 0.14, 0.16), postMat);
    beam.position.set(0, 2.66, sz);
    g.add(beam);
  }
  const slatCount = Math.max(4, Math.floor(opts.w / 0.52));
  for (let i = 0; i < slatCount; i += 1) {
    const sx = -hx + (i / (slatCount - 1)) * (hx * 2);
    const slat = new three.Mesh(new three.BoxGeometry(0.09, 0.1, opts.d + 0.16), opts.slatMat);
    slat.position.set(sx, 2.76, 0);
    g.add(slat);
  }

  // Communal table + dual benches inside pergola
  const tbl = new three.Mesh(softBox(three, opts.w * 0.52, 0.08, opts.d * 0.42, 0.02), opts.slatMat);
  tbl.position.set(0, 0.78, 0);
  tbl.castShadow = true;
  const leg = new three.Mesh(new three.BoxGeometry(opts.w * 0.36, 0.64, 0.16), postMat);
  leg.position.set(0, 0.42, 0);
  g.add(tbl, leg);

  for (const dir of [-1, 1] as const) {
    const bench = new three.Mesh(softBox(three, opts.w * 0.5, 0.07, 0.34, 0.02), opts.accentMat);
    bench.position.set(0, 0.46, dir * (opts.d * 0.32));
    bench.castShadow = true;
    g.add(bench);
  }

  // High-tier warm Edison bulbs under pergola
  const bulbMat = new three.MeshBasicMaterial({ color: "#FFE8A3" });
  const bulbGeo = new three.SphereGeometry(0.072, 6, 5);
  for (let i = 0; i < 4; i += 1) {
    const bx = cx - hx * 0.75 + (i / 3) * (hx * 1.5);
    const bulb = new three.Mesh(bulbGeo, bulbMat);
    bulb.position.set(bx, 2.54, cz);
    highDetailGroup.add(bulb);
  }
  parent.add(g);
  void kit;
}

/**
 * Adds stone-curbed landscaped planter beds with multi-lobe tropical shrubs + accent blooms.
 */
export function addCompoundPlanters(
  three: typeof THREE,
  parent: THREE.Object3D,
  kit: ShopBuildContext["kit"],
  planters: readonly CompoundPlanterSpec[],
): void {
  const curbMat = new three.MeshLambertMaterial({ color: "#D6CFC2" });
  const soilMat = new three.MeshLambertMaterial({ color: "#4A3525" });
  const puffGeo = new three.IcosahedronGeometry(0.32, 1);

  for (const p of planters) {
    const cx = to3dX(p.wx);
    const cz = to3dZ(p.wy);
    const w = p.wPx * 0.025;
    const d = p.dPx * 0.025;
    const bloomMat = new three.MeshLambertMaterial({ color: p.accentHex });

    const curb = new three.Mesh(softBox(three, w, 0.28, d, 0.03), curbMat);
    curb.position.set(cx, 0.14, cz);
    curb.castShadow = true;
    const soil = new three.Mesh(new three.BoxGeometry(w - 0.16, 0.06, d - 0.16), soilMat);
    soil.position.set(cx, 0.26, cz);
    parent.add(curb, soil);

    const lobes = Math.max(2, Math.round(w / 0.65));
    for (let i = 0; i < lobes; i += 1) {
      const ox = lobes === 1 ? 0 : -w * 0.28 + (i / (lobes - 1)) * w * 0.56;
      const shrub = new three.Mesh(puffGeo, i % 2 === 0 ? kit.leafMat : kit.leafDarkMat);
      shrub.scale.set(1.05, 0.92 + (i % 2) * 0.15, 0.95);
      shrub.position.set(cx + ox, 0.54, cz);
      shrub.castShadow = i === 0;
      parent.add(shrub);

      const bloom = new three.Mesh(kit.berryGeo, bloomMat);
      bloom.position.set(cx + ox + 0.1, 0.78, cz + 0.16);
      parent.add(bloom);
    }
  }
}

/**
 * Adds a tall, highway-visible illuminated shop pylon totem sign at the street corner.
 */
export function addCompoundPylonTotem(
  ctx: ShopBuildContext,
  spec: CompoundPylonSpec,
): void {
  const { three, parent, anisotropy, kit } = ctx;
  const g = new three.Group();
  g.position.set(to3dX(spec.wx), 0, to3dZ(spec.wy));
  if (spec.rotY) g.rotation.y = spec.rotY;

  const bgMat = new three.MeshLambertMaterial({ color: spec.bgHex });
  const accMat = new three.MeshLambertMaterial({ color: spec.accentHex });
  const base = new three.Mesh(softBox(three, 0.92, 0.34, 0.72, 0.04), kit.warmStoneMat);
  base.position.y = 0.17;
  const pole = new three.Mesh(new three.BoxGeometry(0.32, 4.6, 0.24), kit.darkTrimMat);
  pole.position.y = 2.45;
  pole.castShadow = true;
  const accentStrip = new three.Mesh(new three.BoxGeometry(0.36, 4.4, 0.08), accMat);
  accentStrip.position.set(0, 2.45, 0.11);
  g.add(base, pole, accentStrip);

  const tex = createShopSignTexture(three, {
    title: spec.title,
    subtitle: spec.subtitle,
    bg: spec.bgHex,
    border: spec.accentHex,
    textColor: spec.textHex ?? "#FFFFFF",
    anisotropy,
  });
  const signBox = makeBatchableSignBox(three, 1.92, 0.96, 0.28, tex, bgMat, 0.54);
  signBox.position.set(0, 4.45, 0);
  const cap = new three.Mesh(softBox(three, 2.02, 0.12, 0.34, 0.025), accMat);
  cap.position.set(0, 4.98, 0);
  g.add(signBox, cap);
  parent.add(g);
}

/**
 * Adds sleek architectural pathway bollard lamps (balanced/high detail group).
 */
export function addCompoundBollards(
  ctx: ShopBuildContext,
  coords: ReadonlyArray<readonly [number, number]>,
  glowHex = "#FEF08A",
): void {
  const { three, balancedDetailGroup, kit } = ctx;
  const glowMat = new three.MeshBasicMaterial({ color: glowHex });
  const postGeo = new three.CylinderGeometry(0.065, 0.075, 0.72, 8);
  const lampGeo = new three.CylinderGeometry(0.068, 0.068, 0.16, 8);
  const capGeo = new three.CylinderGeometry(0.082, 0.082, 0.05, 8);

  for (const [wx, wy] of coords) {
    const x = to3dX(wx);
    const z = to3dZ(wy);
    const post = new three.Mesh(postGeo, kit.darkTrimMat);
    post.position.set(x, 0.36, z);
    const lamp = new three.Mesh(lampGeo, glowMat);
    lamp.position.set(x, 0.64, z);
    const cap = new three.Mesh(capGeo, kit.darkTrimMat);
    cap.position.set(x, 0.74, z);
    balancedDetailGroup.add(post, lamp, cap);
  }
}

/** Convenience wrapper to place world-coordinate patio umbrella tables cleanly on the lot. */
export function addWorldPatioTables(
  ctx: ShopBuildContext,
  tables: ReadonlyArray<readonly [number, number]>,
  canopyMat: THREE.Material,
  cupMat: THREE.Material,
  options?: Parameters<typeof addPatioTable>[7],
): void {
  const grp = new ctx.three.Group();
  for (const [wx, wy] of tables) {
    addPatioTable(ctx.three, grp, ctx.kit, to3dX(wx), to3dZ(wy), canopyMat, cupMat, options);
  }
  ctx.parent.add(grp);
}
