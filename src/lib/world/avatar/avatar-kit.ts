import type * as THREE from "three";
import { createCurvedTorsoGeometry } from "@/lib/world/avatar/avatar-body-meshes";
import { createAllSculptedHeadGeos } from "@/lib/world/avatar/avatar-head-sculpt";
import type { AvatarSharedKit } from "@/lib/world/avatar/avatar-types";
import { softBox, turnedProfile } from "@/lib/world/model-geometry";
import { createSoftRadialTexture } from "@/lib/world/three-textures";

export function createAvatarSharedKit(three: typeof THREE): AvatarSharedKit {
  const shadowTex = createSoftRadialTexture(
    three,
    "rgba(18, 36, 20, 0.4)",
    "rgba(18, 36, 20, 0)",
  );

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

  const kit: AvatarSharedKit = {
    legGeo: new three.CapsuleGeometry(0.086, 0.15, 6, 12),
    cuffGeo: new three.CylinderGeometry(0.095, 0.095, 0.045, 12),
    shoeGeo: new three.SphereGeometry(0.098, 12, 9),
    soleGeo: new three.CylinderGeometry(0.092, 0.096, 0.03, 12),
    toeCapGeo: new three.SphereGeometry(0.068, 9, 7),
    laceGeo: new three.BoxGeometry(0.068, 0.014, 0.022),
    torsoGeo,
    slouchTorsoGeo,
    kubaTorsoGeo,
    neckGeo: new three.CylinderGeometry(0.092, 0.115, 0.14, 12),
    hemGeo: new three.TorusGeometry(0.278, 0.036, 8, 18),
    collarGeo: new three.TorusGeometry(0.185, 0.042, 8, 18),
    pocketGeo: softBox(three, 0.22, 0.108, 0.042, 0.02),
    lanyardStrapGeo: new three.TorusGeometry(0.16, 0.016, 6, 14, Math.PI),
    lanyardClipGeo: new three.TorusGeometry(0.022, 0.007, 6, 10),
    lanyardCardGeo: new three.BoxGeometry(0.1, 0.145, 0.022),
    lanyardPhotoGeo: new three.BoxGeometry(0.072, 0.045, 0.026),
    packGeo: softBox(three, 0.334, 0.398, 0.174, 0.067),
    packTopGeo: new three.TorusGeometry(0.05, 0.013, 5, 10, Math.PI),
    packPocketGeo: softBox(three, 0.267, 0.145, 0.082, 0.032),
    packZipGeo: new three.BoxGeometry(0.22, 0.016, 0.02),
    packPinGeo: new three.SphereGeometry(0.028, 7, 6),
    packStrapGeo: new three.TorusGeometry(0.14, 0.022, 6, 12, Math.PI),
    armGeo: new three.CapsuleGeometry(0.076, 0.17, 6, 12),
    armCuffGeo: new three.CylinderGeometry(0.084, 0.082, 0.045, 12),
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
    pantsMat: new three.MeshStandardMaterial({ color: "#364152", roughness: 0.82 }),
    pantsCuffMat: new three.MeshStandardMaterial({ color: "#475569", roughness: 0.78 }),
    shoeMat: new three.MeshStandardMaterial({ color: "#334362", roughness: 0.55 }),
    soleMat: new three.MeshStandardMaterial({ color: "#FFFDF7", roughness: 0.65 }),
    collarMat: new three.MeshStandardMaterial({ color: "#FFFDF7", roughness: 0.76 }),
    lanyardStrapMat: new three.MeshStandardMaterial({ color: "#2563EB", roughness: 0.6 }),
    lanyardMat: new three.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.35 }),
    lanyardAccentMat: new three.MeshStandardMaterial({ color: "#38BDF8", roughness: 0.4 }),
    packMat: new three.MeshStandardMaterial({ color: "#B96B3E", roughness: 0.78 }),
    packTrimMat: new three.MeshStandardMaterial({ color: "#703F32", roughness: 0.72 }),
    zipMat: new three.MeshStandardMaterial({
      color: "#FDE047",
      metalness: 0.72,
      roughness: 0.25,
    }),
    pinMat: new three.MeshStandardMaterial({ color: "#FB7185", roughness: 0.35 }),
    eyeMat: new three.MeshStandardMaterial({ color: "#231929", roughness: 0.31 }),
    browMat: new three.MeshStandardMaterial({ color: "#3B2F2F", roughness: 0.7 }),
    catchlightMat: new three.MeshBasicMaterial({ color: "#FFFFFF" }),
    blushMat: new three.MeshStandardMaterial({ color: "#EF897C", transparent: true, opacity: 0.43, depthWrite: false, roughness: 1 }),
    openMouthMat: new three.MeshStandardMaterial({ color: "#C84B61", roughness: 0.55 }),
    coffeeLiquidMat: new three.MeshStandardMaterial({ color: "#B47B49", roughness: 0.32 }),
    coffeeStrawMat: new three.MeshStandardMaterial({ color: "#00704A", roughness: 0.35 }),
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
