import type * as THREE from "three";
import { createCurvedTorsoGeometry } from "@/lib/world/avatar/avatar-body-meshes";
import { createAllSculptedHeadGeos } from "@/lib/world/avatar/avatar-head-sculpt";
import type { AvatarSharedKit } from "@/lib/world/avatar/avatar-types";
import { softBox, turnedProfile } from "@/lib/world/model-geometry";
import { createClothWeaveTexture, createSoftRadialTexture } from "@/lib/world/three-textures";

export function createAvatarSharedKit(three: typeof THREE): AvatarSharedKit {
  const shadowTex = createSoftRadialTexture(
    three,
    "rgba(18, 36, 20, 0.4)",
    "rgba(18, 36, 20, 0)",
  );
  const clothTex = createClothWeaveTexture(three, 2);

  // Smooth 19-ring lathe profile (identical Tuwid silhouette, clean vertex density for Yuko/Kuba curve!)
  const torsoGeo = turnedProfile(three, [
    [0, -0.24], [0.254, -0.24], [0.293, -0.213], [0.289, -0.178],
    [0.279, -0.14], [0.269, -0.098], [0.258, -0.055], [0.248, -0.012],
    [0.239, 0.03], [0.237, 0.064], [0.236, 0.095], [0.234, 0.125],
    [0.232, 0.154], [0.226, 0.18], [0.217, 0.202], [0.197, 0.221],
    [0.166, 0.236], [0.095, 0.239], [0, 0.24],
  ]);
  const slouchTorsoGeo = createCurvedTorsoGeometry(torsoGeo, 0.44);
  const kubaTorsoGeo = createCurvedTorsoGeometry(torsoGeo, 1.0);
  const headGeo = new three.SphereGeometry(0.325, 30, 22);
  const headGeos = createAllSculptedHeadGeos(headGeo);

  // Sculpted sneaker outsole/midsole profile & contoured sneaker upper (preserves exact CylinderGeometry/SphereGeometry types!)
  const soleGeo = new three.CylinderGeometry(0.094, 0.1, 0.038, 12, 2);
  const solePos = soleGeo.attributes.position;
  if (solePos) {
    for (let i = 0; i < solePos.count; i += 1) {
      const x = solePos.getX(i);
      const y = solePos.getY(i);
      const z = solePos.getZ(i);
      // Slightly wider flared outsole tread at bottom + beveled midsole lip at top
      const flare = y < -0.005 ? 1.07 : y > 0.005 ? 0.96 : 1.02;
      const toeLift = z > 0.04 && y < 0 ? 0.005 : 0;
      solePos.setXYZ(i, x * flare, y + toeLift, z * flare);
    }
    solePos.needsUpdate = true;
    soleGeo.computeVertexNormals();
  }
  const shoeGeo = new three.SphereGeometry(0.098, 12, 9);
  const shoePos = shoeGeo.attributes.position;
  if (shoePos) {
    for (let i = 0; i < shoePos.count; i += 1) {
      const x = shoePos.getX(i);
      const y = shoePos.getY(i);
      const z = shoePos.getZ(i);
      // Flatten sneaker sole contact & gently lift front tongue/collar vamp
      const flatY = y < -0.045 ? -0.045 + (y + 0.045) * 0.35 : y;
      const vampBump = z > 0.01 && y > 0.02 ? 0.012 * Math.max(0, 1 - Math.abs(x) * 14) : 0;
      shoePos.setXYZ(i, x, flatY + vampBump, z);
    }
    shoePos.needsUpdate = true;
    shoeGeo.computeVertexNormals();
  }

  const kit: AvatarSharedKit = {
    legGeo: new three.CapsuleGeometry(0.086, 0.15, 6, 12),
    cuffGeo: new three.CylinderGeometry(0.096, 0.092, 0.048, 12),
    shoeGeo,
    soleGeo,
    toeCapGeo: new three.SphereGeometry(0.068, 9, 7),
    laceGeo: softBox(three, 0.072, 0.018, 0.036, 0.006),
    torsoGeo,
    slouchTorsoGeo,
    kubaTorsoGeo,
    neckGeo: new three.CylinderGeometry(0.092, 0.115, 0.14, 12),
    hemGeo: new three.TorusGeometry(0.278, 0.036, 8, 18),
    collarGeo: new three.TorusGeometry(0.184, 0.044, 10, 20),
    pocketGeo: softBox(three, 0.22, 0.108, 0.042, 0.02),
    lanyardStrapGeo: new three.TorusGeometry(0.16, 0.016, 6, 14, Math.PI),
    lanyardClipGeo: new three.TorusGeometry(0.022, 0.007, 6, 10),
    lanyardCardGeo: new three.BoxGeometry(0.1, 0.145, 0.022),
    lanyardPhotoGeo: new three.BoxGeometry(0.072, 0.045, 0.026),
    packGeo: softBox(three, 0.334, 0.398, 0.174, 0.067),
    packTopGeo: new three.TorusGeometry(0.05, 0.014, 5, 10, Math.PI),
    packPocketGeo: softBox(three, 0.267, 0.145, 0.082, 0.032),
    packZipGeo: softBox(three, 0.224, 0.018, 0.024, 0.006),
    packPinGeo: new three.SphereGeometry(0.028, 7, 6),
    packStrapGeo: new three.TorusGeometry(0.142, 0.028, 7, 14, Math.PI),
    armGeo: new three.CapsuleGeometry(0.076, 0.17, 6, 12),
    armCuffGeo: new three.CylinderGeometry(0.086, 0.074, 0.052, 12),
    handGeo: new three.SphereGeometry(0.078, 10, 9),
    headGeo,
    headGeos,
    earGeo: new three.SphereGeometry(0.07, 12, 9),
    eyeGeo: new three.SphereGeometry(0.046, 14, 10),
    catchlightGeo: new three.SphereGeometry(0.016, 7, 6),
    subCatchGeo: new three.SphereGeometry(0.009, 6, 5),
    browGeo: new three.CapsuleGeometry(0.0095, 0.061, 3, 7).rotateZ(Math.PI / 2),
    smileGeo: new three.TorusGeometry(0.05, 0.012, 7, 14, Math.PI),
    openMouthGeo: new three.SphereGeometry(0.042, 12, 9),
    focusMouthGeo: new three.CapsuleGeometry(0.0095, 0.056, 3, 8).rotateZ(Math.PI / 2),
    cheekGeo: new three.SphereGeometry(0.056, 10, 7),
    noseGeo: new three.SphereGeometry(0.032, 10, 8),
    coffeeCupGeo: new three.CylinderGeometry(0.075, 0.054, 0.17, 12),
    coffeeLidGeo: new three.SphereGeometry(0.074, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.5),
    coffeeStrawGeo: new three.CylinderGeometry(0.011, 0.011, 0.14, 6),
    focusHaloGeo: new three.TorusGeometry(0.36, 0.018, 6, 24),
    zoneStreakGeo: new three.ConeGeometry(0.024, 0.34, 4),
    zoneAuraRingGeo: new three.TorusGeometry(0.56, 0.024, 6, 24),
    zoneAuraWallGeo: new three.CylinderGeometry(0.5, 0.56, 0.72, 16, 1, true),
    shadowGeo: new three.PlaneGeometry(0.84, 0.84),
    shadowTex,
    clothTex,
    pantsMat: new three.MeshStandardMaterial({ color: "#364152", roughness: 0.8 }),
    pantsCuffMat: new three.MeshStandardMaterial({ color: "#475569", roughness: 0.8 }),
    shoeMat: new three.MeshStandardMaterial({ color: "#334362", roughness: 0.8 }),
    soleMat: new three.MeshStandardMaterial({ color: "#FFFDF7", roughness: 0.8 }),
    collarMat: new three.MeshStandardMaterial({ color: "#FFFDF7", roughness: 0.8 }),
    lanyardStrapMat: new three.MeshStandardMaterial({ color: "#2563EB", roughness: 0.8 }),
    lanyardMat: new three.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.4 }),
    lanyardAccentMat: new three.MeshStandardMaterial({ color: "#38BDF8", roughness: 0.4 }),
    packMat: new three.MeshStandardMaterial({ color: "#B96B3E", roughness: 0.8 }),
    packTrimMat: new three.MeshStandardMaterial({ color: "#703F32", roughness: 0.8 }),
    zipMat: new three.MeshStandardMaterial({ color: "#FDE047", metalness: 0.75, roughness: 0.2 }),
    pinMat: new three.MeshStandardMaterial({ color: "#FB7185", roughness: 0.4 }),
    eyeMat: new three.MeshStandardMaterial({ color: "#231929", roughness: 0.4 }),
    browMat: new three.MeshStandardMaterial({ color: "#3B2F2F", roughness: 0.8 }),
    catchlightMat: new three.MeshBasicMaterial({ color: "#FFFFFF" }),
    blushMat: new three.MeshStandardMaterial({ color: "#EF897C", transparent: true, opacity: 0.43, depthWrite: false, roughness: 1 }),
    openMouthMat: new three.MeshStandardMaterial({ color: "#C84B61", roughness: 0.6 }),
    coffeeLiquidMat: new three.MeshStandardMaterial({ color: "#B47B49", roughness: 0.4 }),
    coffeeStrawMat: new three.MeshStandardMaterial({ color: "#00704A", roughness: 0.4 }),
    focusHaloMat: new three.MeshBasicMaterial({
      color: "#38BDF8",
      transparent: true,
      opacity: 0.85,
    }),
    dispose() {
      for (const geo of Object.values(headGeos)) {
        if (geo !== headGeo) geo.dispose();
      }
      const entries = Object.values(kit) as unknown[];
      for (const item of entries) {
        if (item && typeof item === "object" && "dispose" in item && typeof item.dispose === "function") {
          item.dispose();
        }
      }
    },
  };
  return kit;
}
