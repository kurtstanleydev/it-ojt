import type * as THREE from "three";
import type { FlagshipShellResult } from "@/lib/world/interiors/shop-shell";
import {
  createCedarSlatTexture,
  createPlasterWallTexture,
} from "@/lib/world/three-textures";

export interface SevenEvelynMaterials {
  wallMat: THREE.MeshLambertMaterial;
  cedarMat: THREE.MeshLambertMaterial;
  wainscotMat: THREE.MeshLambertMaterial;
  sevOrange: THREE.MeshLambertMaterial;
  sevGreen: THREE.MeshLambertMaterial;
  sevRed: THREE.MeshLambertMaterial;
  whiteMat: THREE.MeshLambertMaterial;
  creamMat: THREE.MeshLambertMaterial;
  oakMat: THREE.MeshLambertMaterial;
  darkMat: THREE.MeshLambertMaterial;
  slateMat: THREE.MeshLambertMaterial;
  blueMat: THREE.MeshLambertMaterial;
  cyanGlowMat: THREE.MeshBasicMaterial;
  redGlowMat: THREE.MeshBasicMaterial;
  greenGlowMat: THREE.MeshBasicMaterial;
  amberGlowMat: THREE.MeshBasicMaterial;
  ledCoolMat: THREE.MeshBasicMaterial;
  chillerFloorGlowMat: THREE.MeshBasicMaterial;
  chromeMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshBasicMaterial;
}

export interface SevenEvelynBuildContext {
  three: typeof THREE;
  anisotropy: number;
  roomW: number;
  roomD: number;
  wallH: number;
  halfW: number;
  halfD: number;
  root: THREE.Group;
  balancedGroup: THREE.Group;
  highGroup: THREE.Group;
  interactables: THREE.Object3D[];
  makeProxy: FlagshipShellResult["makeProxy"];
  mats: SevenEvelynMaterials;
  dummy: THREE.Object3D;
}

/** Shared crisp flagship Seven Evelyn material palette. */
export function createSevenEvelynMaterials(
  three: typeof THREE,
  anisotropy: number,
): SevenEvelynMaterials {
  return {
    wallMat: new three.MeshLambertMaterial({
      map: createPlasterWallTexture(three, "#F8FAFC", anisotropy),
    }),
    cedarMat: new three.MeshLambertMaterial({
      map: createCedarSlatTexture(three, anisotropy),
    }),
    wainscotMat: new three.MeshLambertMaterial({ color: "#E2E8F0" }),
    sevOrange: new three.MeshLambertMaterial({ color: "#F97316" }),
    sevGreen: new three.MeshLambertMaterial({ color: "#008163" }),
    sevRed: new three.MeshLambertMaterial({ color: "#EE2526" }),
    whiteMat: new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    creamMat: new three.MeshLambertMaterial({ color: "#FFFBEB" }),
    oakMat: new three.MeshLambertMaterial({ color: "#C69060" }),
    darkMat: new three.MeshLambertMaterial({ color: "#1E293B" }),
    slateMat: new three.MeshLambertMaterial({ color: "#334155" }),
    blueMat: new three.MeshLambertMaterial({ color: "#0284C7" }),
    cyanGlowMat: new three.MeshBasicMaterial({ color: "#38BDF8" }),
    redGlowMat: new three.MeshBasicMaterial({ color: "#EF4444" }),
    greenGlowMat: new three.MeshBasicMaterial({ color: "#4ADE80" }),
    amberGlowMat: new three.MeshBasicMaterial({ color: "#FDBA74" }),
    ledCoolMat: new three.MeshBasicMaterial({ color: "#F0FDFF" }),
    chillerFloorGlowMat: new three.MeshBasicMaterial({
      color: "#7DD3FC",
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
    chromeMat: new three.MeshStandardMaterial({
      color: "#E2E8F0",
      metalness: 0.72,
      roughness: 0.22,
    }),
    glassMat: new three.MeshBasicMaterial({
      color: "#E0F7FF",
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    }),
  };
}

/**
 * Lounge oak floor inlay, upper O-G-R crown stripes, portal bands,
 * EAS security gates, and twin 24/7 convenience store ceiling lights.
 */
export function buildSevenEvelynShellDecor(ctx: SevenEvelynBuildContext): void {
  const { three, roomW, roomD, halfW, halfD, root, mats } = ctx;

  // Subtle warm oak floor inlay defining the SE Dining & Study Lounge!
  const loungeInlay = new three.Mesh(new three.PlaneGeometry(5.6, 4.6), mats.oakMat);
  loungeInlay.rotation.x = -Math.PI / 2;
  loungeInlay.position.set(5.9, 0.012, 3.8);
  loungeInlay.receiveShadow = true;
  root.add(loungeInlay);

  // Iconic Upper O-G-R Tri-Band Crown Stripes + Portal Bands + EAS Security Gates (shared geometries!)
  const nBandGeo = new three.BoxGeometry(roomW, 0.16, 0.06);
  const sBandGeo = new three.BoxGeometry(0.06, 0.16, roomD);
  for (const [sy, mat] of [
    [3.78, mats.sevOrange],
    [3.58, mats.sevGreen],
    [3.38, mats.sevRed],
  ] as const) {
    const nBand = new three.Mesh(nBandGeo, mat);
    nBand.position.set(0, sy, -halfD + 0.04);
    root.add(nBand);
    for (const side of [-1, 1] as const) {
      const sBand = new three.Mesh(sBandGeo, mat);
      sBand.position.set(side * (halfW - 0.04), sy, 0);
      root.add(sBand);
    }
  }
  const pBandGeo = new three.BoxGeometry(0.36, 0.22, 0.36);
  const easFrameGeo = new three.BoxGeometry(0.14, 1.48, 0.48);
  const easLedGeo = new three.BoxGeometry(0.16, 0.08, 0.42);
  for (const side of [-1, 1] as const) {
    const pBand = new three.Mesh(pBandGeo, mats.sevOrange);
    pBand.position.set(side * 1.78, 2.24, halfD + 0.06);
    root.add(pBand);
    const easFrame = new three.Mesh(easFrameGeo, mats.whiteMat);
    easFrame.position.set(side * 1.85, 0.74, 5.45);
    easFrame.castShadow = true;
    root.add(easFrame);
    const easLed = new three.Mesh(easLedGeo, mats.greenGlowMat);
    easLed.position.set(side * 1.85, 1.44, 5.45);
    root.add(easLed);
  }

  // Twin Crisp Balanced 24/7 Convenience Store Ceiling Lights (prevents floor washout!)
  const keyLightL = new three.PointLight("#F0FBFF", 0.78, 28, 1.15);
  keyLightL.position.set(-4.4, 3.75, -0.3);
  const keyLightR = new three.PointLight("#F0FBFF", 0.78, 28, 1.15);
  keyLightR.position.set(4.4, 3.75, -0.3);
  root.add(keyLightL, keyLightR);
}

/** Overhead flagship architecture: sightline-clear perimeter oak soffits + recessed wall-wash LEDs. */
export function buildSevenEvelynCeiling(ctx: SevenEvelynBuildContext): void {
  const { three, roomW, roomD, halfW, halfD, balancedGroup, highGroup, mats } = ctx;

  const soffitN = new three.Mesh(new three.BoxGeometry(roomW, 0.2, 0.42), mats.oakMat);
  soffitN.position.set(0, 3.98, -halfD + 0.21);
  const soffitW = new three.Mesh(new three.BoxGeometry(0.42, 0.2, roomD - 0.2), mats.oakMat);
  soffitW.position.set(-halfW + 0.21, 3.98, 0);
  const soffitE = new three.Mesh(new three.BoxGeometry(0.42, 0.2, roomD - 0.2), mats.oakMat);
  soffitE.position.set(halfW - 0.21, 3.98, 0);
  balancedGroup.add(soffitN, soffitW, soffitE);

  // Recessed cool-white perimeter LED coves flush along walls (zero mid-room sign obstruction)
  const ledN = new three.Mesh(new three.BoxGeometry(14.8, 0.06, 0.14), mats.ledCoolMat);
  ledN.position.set(0, 3.84, -halfD + 0.34);
  const ledW = new three.Mesh(new three.BoxGeometry(0.14, 0.06, 9.6), mats.ledCoolMat);
  ledW.position.set(-halfW + 0.34, 3.84, 0.2);
  const ledE = new three.Mesh(new three.BoxGeometry(0.14, 0.06, 9.6), mats.ledCoolMat);
  ledE.position.set(halfW - 0.34, 3.84, 0.2);
  highGroup.add(ledN, ledW, ledE);
}
