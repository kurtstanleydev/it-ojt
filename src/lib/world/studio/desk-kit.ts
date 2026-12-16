import type * as THREE from "three";
import type {
  SavedWorldDeskWallpaper,
  SavedWorldDeskWood,
} from "@/lib/preferences/constants";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { softBox } from "@/lib/world/model-geometry";
import { DESK_WOOD_OPTIONS } from "@/lib/world/studio/desk-catalog";
import { createDeskWallpaperTexture } from "@/lib/world/studio/desk-custom-props";
import {
  createCodeScreenTexture,
  createDeskWoodGrainTexture,
  createKeyboardTexture,
} from "@/lib/world/three-textures";
import { createHitProxyKit, type HitProxyKit } from "@/lib/world/three-utils";
import type { WorldShiftStatus } from "@/lib/world/types";

export interface DeskWoodMatSet {
  top: THREE.MeshStandardMaterial;
  trim: THREE.MeshStandardMaterial;
  leg: THREE.MeshStandardMaterial;
}

export interface DeskSharedKit {
  oakMat: THREE.MeshStandardMaterial;
  oakTrimMat: THREE.MeshStandardMaterial;
  legMat: THREE.MeshStandardMaterial;
  woodMatsByFinish: Record<SavedWorldDeskWood, DeskWoodMatSet>;
  wallpaperMats: Record<SavedWorldDeskWallpaper, THREE.MeshBasicMaterial>;
  steelMat: THREE.MeshStandardMaterial;
  bezelMat: THREE.MeshStandardMaterial;
  chairMat: THREE.MeshStandardMaterial;
  chairTrimMat: THREE.MeshStandardMaterial;
  silverMat: THREE.MeshStandardMaterial;
  mugMat: THREE.MeshLambertMaterial;
  potMat: THREE.MeshLambertMaterial;
  plantMat: THREE.MeshLambertMaterial;
  plantDarkMat: THREE.MeshLambertMaterial;
  rgbMat: THREE.MeshBasicMaterial;
  keycapMat: THREE.MeshLambertMaterial;
  padMat: THREE.MeshLambertMaterial;
  mouseMat: THREE.MeshLambertMaterial;
  goldMat: THREE.MeshStandardMaterial;
  lampShadeMat: THREE.MeshStandardMaterial;
  screenClockedInMat: THREE.MeshBasicMaterial;
  screenDoneMat: THREE.MeshBasicMaterial;
  screenOffMat: THREE.MeshLambertMaterial;
  acousticFeltMat: THREE.MeshLambertMaterial;
  clipBrassMat: THREE.MeshStandardMaterial;
  statusActiveMat: THREE.MeshBasicMaterial;
  statusDoneMat: THREE.MeshBasicMaterial;
  statusOffMat: THREE.MeshLambertMaterial;
  topGeo: THREE.BoxGeometry;
  apronGeo: THREE.BoxGeometry;
  privacyPanelGeo: THREE.BoxGeometry;
  privacyClipGeo: THREE.BoxGeometry;
  statusBarGeo: THREE.BoxGeometry;
  legGeo: THREE.CylinderGeometry;
  legCrossGeo: THREE.BoxGeometry;
  mergedLegsGeo: THREE.BufferGeometry;
  chairCushionGeo: THREE.BufferGeometry;
  chairTrimGeo: THREE.BufferGeometry;
  chairTrimTallGeo: THREE.BufferGeometry;
  nameplateBoxGeo: THREE.BoxGeometry;
  nameplateFaceGeo: THREE.PlaneGeometry;
  cableTrayGeo: THREE.BoxGeometry;
  padGeo: THREE.BoxGeometry;
  mouseGeo: THREE.SphereGeometry;
  kbBaseGeo: THREE.BoxGeometry;
  kbKeysGeo: THREE.BoxGeometry;
  stemGeo: THREE.CylinderGeometry;
  starArmGeo: THREE.BoxGeometry;
  wheelGeo: THREE.CylinderGeometry;
  seatGeo: THREE.CylinderGeometry;
  backGeo: THREE.BoxGeometry;
  headrestGeo: THREE.BoxGeometry;
  lumbarGeo: THREE.BoxGeometry;
  chairArmPostGeo: THREE.BoxGeometry;
  chairArmPadGeo: THREE.BoxGeometry;
  lapBaseGeo: THREE.BoxGeometry;
  lapLidGeo: THREE.BoxGeometry;
  lapScrGeo: THREE.PlaneGeometry;
  standBaseGeo: THREE.CylinderGeometry;
  standNeckGeo: THREE.CylinderGeometry;
  mon1Geo: THREE.BoxGeometry;
  scr1Geo: THREE.PlaneGeometry;
  mon2Geo: THREE.BoxGeometry;
  scr2Geo: THREE.PlaneGeometry;
  uwCenterGeo: THREE.BoxGeometry;
  uwCenterScrGeo: THREE.PlaneGeometry;
  uwWingGeo: THREE.BoxGeometry;
  uwWingScrGeo: THREE.PlaneGeometry;
  vertMonGeo: THREE.BoxGeometry;
  vertScrGeo: THREE.PlaneGeometry;
  underGlowGeo: THREE.BoxGeometry;
  pcTowerGeo: THREE.BoxGeometry;
  pcRgbGeo: THREE.BoxGeometry;
  mugGeo: THREE.CylinderGeometry;
  mugHandleGeo: THREE.TorusGeometry;
  lampBaseGeo: THREE.CylinderGeometry;
  lampStemGeo: THREE.CylinderGeometry;
  lampArmGeo: THREE.CylinderGeometry;
  lampShadeGeo: THREE.ConeGeometry;
  potGeo: THREE.CylinderGeometry;
  leafGeo: THREE.SphereGeometry;
  trophyBaseGeo: THREE.CylinderGeometry;
  trophyCupGeo: THREE.CylinderGeometry;
  trophyStarGeo: THREE.OctahedronGeometry;
  ringGeo: THREE.RingGeometry;
  proxyKit: HitProxyKit;
  legOffsets: ReadonlyArray<[number, number, number]>;
}

export function createDeskSharedKit(three: typeof THREE): DeskSharedKit {
  const deskWoodGrainTex = createDeskWoodGrainTexture(three, 4);
  const keyboardTex = createKeyboardTexture(three, 4);
  const oakMat = new three.MeshStandardMaterial({
    color: "#DBA976",
    map: deskWoodGrainTex,
    bumpMap: deskWoodGrainTex,
    bumpScale: 0.01,
    roughness: 0.58,
    metalness: 0.04,
  });
  const oakTrimMat = new three.MeshStandardMaterial({
    color: "#C28B59",
    roughness: 0.68,
    metalness: 0.04,
  });
  const legMat = new three.MeshStandardMaterial({ color: "#8C5D3C", roughness: 0.7 });

  const woodMatsByFinish = {} as Record<SavedWorldDeskWood, DeskWoodMatSet>;
  for (const wood of DESK_WOOD_OPTIONS) {
    woodMatsByFinish[wood.id] =
      wood.id === "oak"
        ? { top: oakMat, trim: oakTrimMat, leg: legMat }
        : {
            top: new three.MeshStandardMaterial({
              color: wood.topHex,
              map: deskWoodGrainTex,
              bumpMap: deskWoodGrainTex,
              bumpScale: wood.id === "slate" ? 0.005 : 0.01,
              roughness: wood.id === "slate" ? 0.48 : 0.58,
              metalness: wood.id === "slate" ? 0.16 : 0.04,
            }),
            trim: new three.MeshStandardMaterial({
              color: wood.trimHex,
              roughness: 0.68,
              metalness: 0.05,
            }),
            leg: new three.MeshStandardMaterial({
              color: wood.legHex,
              roughness: 0.66,
            }),
          };
  }

  const screenClockedInMat = new three.MeshBasicMaterial({
    map: createCodeScreenTexture(three, "active"),
  });
  const wallpaperMats: Record<SavedWorldDeskWallpaper, THREE.MeshBasicMaterial> = {
    code: screenClockedInMat,
    terminal: new three.MeshBasicMaterial({ map: createDeskWallpaperTexture(three, "terminal") }),
    ocean: new three.MeshBasicMaterial({ map: createDeskWallpaperTexture(three, "ocean") }),
    sunset: new three.MeshBasicMaterial({ map: createDeskWallpaperTexture(three, "sunset") }),
    lofi: new three.MeshBasicMaterial({ map: createDeskWallpaperTexture(three, "lofi") }),
  };

  const legGeo = new three.CylinderGeometry(0.052, 0.038, 0.73, 10);
  const legCrossGeo = new three.BoxGeometry(0.05, 0.05, 1.0);
  const seatGeo = new three.CylinderGeometry(0.36, 0.34, 0.1, 16);
  const backGeo = softBox(three, 0.62, 0.56, 0.1, 0.041);
  const headrestGeo = softBox(three, 0.4, 0.17, 0.09, 0.041);
  const lumbarGeo = softBox(three, 0.54, 0.16, 0.12, 0.041);
  const legOffsets: ReadonlyArray<[number, number, number]> = [
    [-1.2, -0.48, 0.06],
    [1.2, -0.48, -0.06],
    [-1.2, 0.48, 0.06],
    [1.2, 0.48, -0.06],
  ];

  // Pre-merge repeated sub-parts ONCE into shared kit geometries (6 leg draws -> 1; 4 chair draws -> 2!)
  const mergeKitPart = (build: (g: THREE.Group, m: THREE.Material) => void): THREE.BufferGeometry => {
    const tmp = new three.Group();
    const dummyMat = new three.MeshLambertMaterial({ color: "#FFFFFF" });
    build(tmp, dummyMat);
    optimizeStaticSubtree(three, tmp, {
      mergeVertexColors: false,
      keepRootDynamic: true,
      freezeMatrices: false,
      disposeReplaced: false,
    });
    const merged = tmp.children.find((c): c is THREE.Mesh => c instanceof three.Mesh);
    dummyMat.dispose();
    return merged ? merged.geometry : new three.BoxGeometry(0.01, 0.01, 0.01);
  };

  const mergedLegsGeo = mergeKitPart((g, m) => {
    for (const [lx, lz, tilt] of legOffsets) {
      const leg = new three.Mesh(legGeo, m);
      leg.position.set(lx, 0.365, lz);
      leg.rotation.z = tilt;
      g.add(leg);
    }
    for (const sx of [-1.2, 1.2]) {
      const brace = new three.Mesh(legCrossGeo, m);
      brace.position.set(sx, 0.2, 0);
      g.add(brace);
    }
  });
  const chairCushionGeo = mergeKitPart((g, m) => {
    const seat = new three.Mesh(seatGeo, m);
    seat.position.y = 0.45;
    const back = new three.Mesh(backGeo, m);
    back.position.set(0, 0.77, 0.28);
    back.rotation.x = 0.08;
    g.add(seat, back);
  });
  const chairArmPostGeo = new three.BoxGeometry(0.055, 0.18, 0.055);
  const chairArmPadGeo = new three.BoxGeometry(0.085, 0.04, 0.38);
  const addChairArms = (g: THREE.Group, m: THREE.Material) => {
    for (const ax of [-0.34, 0.34]) {
      const post = new three.Mesh(chairArmPostGeo, m);
      post.position.set(ax, 0.54, 0.06);
      const arm = new three.Mesh(chairArmPadGeo, m);
      arm.position.set(ax, 0.64, 0.04);
      g.add(post, arm);
    }
  };
  const chairTrimGeo = mergeKitPart((g, m) => {
    const lumbar = new three.Mesh(lumbarGeo, m);
    lumbar.position.set(0, 0.68, 0.24);
    g.add(lumbar);
    addChairArms(g, m);
  });
  const chairTrimTallGeo = mergeKitPart((g, m) => {
    const lumbar = new three.Mesh(lumbarGeo, m);
    lumbar.position.set(0, 0.68, 0.24);
    const headrest = new three.Mesh(headrestGeo, m);
    headrest.position.set(0, 1.15, 0.3);
    g.add(lumbar, headrest);
    addChairArms(g, m);
  });

  return {
    oakMat,
    oakTrimMat,
    legMat,
    woodMatsByFinish,
    wallpaperMats,
    steelMat: new three.MeshStandardMaterial({
      color: "#334155",
      metalness: 0.55,
      roughness: 0.36,
    }),
    bezelMat: new three.MeshStandardMaterial({
      color: "#1E293B",
      roughness: 0.36,
      metalness: 0.28,
    }),
    chairMat: new three.MeshStandardMaterial({ color: "#5E8B7E", roughness: 0.8 }),
    chairTrimMat: new three.MeshStandardMaterial({ color: "#4A7267", roughness: 0.75 }),
    silverMat: new three.MeshStandardMaterial({
      color: "#E2E8F0",
      metalness: 0.55,
      roughness: 0.28,
    }),
    mugMat: new three.MeshLambertMaterial({ color: "#FB7185" }),
    potMat: new three.MeshLambertMaterial({ color: "#D97757" }),
    plantMat: new three.MeshLambertMaterial({ color: "#4ADE80" }),
    plantDarkMat: new three.MeshLambertMaterial({ color: "#22C55E" }),
    rgbMat: new three.MeshBasicMaterial({ color: "#38BDF8" }),
    keycapMat: new three.MeshLambertMaterial({ map: keyboardTex }),
    padMat: new three.MeshLambertMaterial({ color: "#273345" }),
    mouseMat: new three.MeshLambertMaterial({ color: "#F8FAFC" }),
    goldMat: new three.MeshStandardMaterial({
      color: "#FACC15",
      emissive: "#EAB308",
      emissiveIntensity: 0.52,
      metalness: 0.72,
      roughness: 0.24,
    }),
    lampShadeMat: new three.MeshStandardMaterial({
      color: "#FFF3C4",
      emissive: "#FFD073",
      emissiveIntensity: 0.7,
      roughness: 0.38,
    }),
    screenClockedInMat,
    screenDoneMat: new three.MeshBasicMaterial({
      map: createCodeScreenTexture(three, "done"),
    }),
    screenOffMat: new three.MeshLambertMaterial({ color: "#1E293B" }),
    acousticFeltMat: new three.MeshLambertMaterial({ color: "#52796F" }),
    clipBrassMat: new three.MeshStandardMaterial({
      color: "#EAB308",
      metalness: 0.65,
      roughness: 0.3,
    }),
    statusActiveMat: new three.MeshBasicMaterial({ color: "#22C55E" }),
    statusDoneMat: new three.MeshBasicMaterial({ color: "#38BDF8" }),
    statusOffMat: new three.MeshLambertMaterial({ color: "#64748B" }),
    topGeo: softBox(three, 2.76, 0.085, 1.26, 0.041),
    apronGeo: new three.BoxGeometry(2.58, 0.06, 1.08),
    privacyPanelGeo: new three.BoxGeometry(2.68, 0.38, 0.048),
    privacyClipGeo: new three.BoxGeometry(0.08, 0.09, 0.09),
    statusBarGeo: new three.BoxGeometry(0.68, 0.028, 0.022),
    legGeo,
    legCrossGeo,
    mergedLegsGeo,
    chairCushionGeo,
    chairTrimGeo,
    chairTrimTallGeo,
    nameplateBoxGeo: new three.BoxGeometry(0.52, 0.16, 0.05),
    nameplateFaceGeo: new three.PlaneGeometry(0.5, 0.145),
    cableTrayGeo: new three.BoxGeometry(2.1, 0.1, 0.14),
    padGeo: new three.BoxGeometry(1.26, 0.016, 0.48),
    mouseGeo: new three.SphereGeometry(0.052, 9, 7),
    kbBaseGeo: new three.BoxGeometry(0.84, 0.036, 0.28),
    kbKeysGeo: new three.BoxGeometry(0.76, 0.022, 0.21),
    stemGeo: new three.CylinderGeometry(0.045, 0.055, 0.34, 10),
    starArmGeo: new three.BoxGeometry(0.56, 0.045, 0.065),
    wheelGeo: new three.CylinderGeometry(0.036, 0.036, 0.035, 8),
    seatGeo,
    backGeo,
    headrestGeo,
    lumbarGeo,
    chairArmPostGeo,
    chairArmPadGeo,
    lapBaseGeo: new three.BoxGeometry(0.76, 0.035, 0.52),
    lapLidGeo: softBox(three, 0.76, 0.48, 0.032, 0.041),
    lapScrGeo: new three.PlaneGeometry(0.68, 0.4),
    standBaseGeo: new three.CylinderGeometry(0.22, 0.25, 0.03, 12),
    standNeckGeo: new three.CylinderGeometry(0.04, 0.05, 0.34, 8),
    mon1Geo: softBox(three, 1.22, 0.68, 0.055, 0.041),
    scr1Geo: new three.PlaneGeometry(1.12, 0.6),
    mon2Geo: softBox(three, 1.06, 0.64, 0.052, 0.041),
    scr2Geo: new three.PlaneGeometry(0.98, 0.56),
    uwCenterGeo: new three.BoxGeometry(0.86, 0.62, 0.052),
    uwCenterScrGeo: new three.PlaneGeometry(0.8, 0.55),
    uwWingGeo: new three.BoxGeometry(0.56, 0.62, 0.052),
    uwWingScrGeo: new three.PlaneGeometry(0.52, 0.55),
    vertMonGeo: new three.BoxGeometry(0.46, 0.78, 0.05),
    vertScrGeo: new three.PlaneGeometry(0.4, 0.7),
    underGlowGeo: new three.BoxGeometry(2.2, 0.025, 0.04),
    pcTowerGeo: new three.BoxGeometry(0.38, 0.64, 0.62),
    pcRgbGeo: new three.BoxGeometry(0.035, 0.54, 0.03),
    mugGeo: new three.CylinderGeometry(0.085, 0.072, 0.17, 10),
    mugHandleGeo: new three.TorusGeometry(0.048, 0.014, 6, 10, Math.PI),
    lampBaseGeo: new three.CylinderGeometry(0.12, 0.14, 0.035, 10),
    lampStemGeo: new three.CylinderGeometry(0.02, 0.025, 0.32, 7),
    lampArmGeo: new three.CylinderGeometry(0.018, 0.018, 0.24, 7),
    lampShadeGeo: new three.ConeGeometry(0.16, 0.18, 12),
    potGeo: new three.CylinderGeometry(0.11, 0.085, 0.16, 10),
    leafGeo: new three.SphereGeometry(0.085, 8, 7),
    trophyBaseGeo: new three.CylinderGeometry(0.11, 0.14, 0.08, 10),
    trophyCupGeo: new three.CylinderGeometry(0.13, 0.06, 0.2, 12),
    trophyStarGeo: new three.OctahedronGeometry(0.09, 0),
    ringGeo: new three.RingGeometry(1.45, 1.6, 24),
    proxyKit: createHitProxyKit(three),
    legOffsets,
  };
}

export function getDeskScreenMaterial(
  kit: DeskSharedKit,
  shiftStatus: WorldShiftStatus | undefined,
  wallpaper?: SavedWorldDeskWallpaper,
  hasCustomStyle = false,
): THREE.Material {
  if (shiftStatus === "clocked_in") {
    return wallpaper ? kit.wallpaperMats[wallpaper] : kit.screenClockedInMat;
  }
  if (shiftStatus === "completed") {
    if (wallpaper && wallpaper !== "code") return kit.wallpaperMats[wallpaper];
    return kit.screenDoneMat;
  }
  if (hasCustomStyle && wallpaper) {
    return kit.wallpaperMats[wallpaper];
  }
  return kit.screenOffMat;
}

export function getDeskStatusMaterial(
  kit: DeskSharedKit,
  shiftStatus: WorldShiftStatus | undefined,
): THREE.Material {
  if (shiftStatus === "clocked_in") return kit.statusActiveMat;
  if (shiftStatus === "completed") return kit.statusDoneMat;
  return kit.statusOffMat;
}
