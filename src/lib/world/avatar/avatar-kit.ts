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
  const headGeo = new three.SphereGeometry(0.325, 20, 14);
  const headGeos = createAllSculptedHeadGeos(headGeo);

  // Sculpted sneaker outsole/midsole profile & contoured sneaker upper (preserves exact CylinderGeometry/SphereGeometry types!)
  const soleGeo = new three.CylinderGeometry(0.094, 0.1, 0.038, 10, 1);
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
  const shoeGeo = new three.SphereGeometry(0.098, 10, 7);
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
    legGeo: new three.CapsuleGeometry(0.086, 0.15, 4, 10),
    cuffGeo: new three.CylinderGeometry(0.096, 0.092, 0.048, 10),
    shoeGeo,
    soleGeo,
    toeCapGeo: new three.SphereGeometry(0.068, 8, 6),
    laceGeo: softBox(three, 0.072, 0.018, 0.036, 0.006),
    torsoGeo,
    slouchTorsoGeo,
    kubaTorsoGeo,
    neckGeo: new three.CylinderGeometry(0.092, 0.115, 0.14, 10),
    hemGeo: new three.TorusGeometry(0.278, 0.036, 6, 14),
    collarGeo: new three.TorusGeometry(0.184, 0.044, 7, 14),
    pocketGeo: softBox(three, 0.22, 0.108, 0.042, 0.02),
    lanyardStrapGeo: new three.TorusGeometry(0.16, 0.016, 5, 12, Math.PI),
    lanyardClipGeo: new three.TorusGeometry(0.022, 0.007, 5, 8),
    lanyardCardGeo: new three.BoxGeometry(0.1, 0.145, 0.022),
    lanyardPhotoGeo: new three.BoxGeometry(0.072, 0.045, 0.026),
    packGeo: softBox(three, 0.334, 0.398, 0.174, 0.067),
    packTopGeo: new three.TorusGeometry(0.05, 0.014, 5, 10, Math.PI),
    packPocketGeo: softBox(three, 0.267, 0.145, 0.082, 0.032),
    packZipGeo: softBox(three, 0.224, 0.018, 0.024, 0.006),
    packPinGeo: new three.SphereGeometry(0.028, 6, 5),
    packStrapGeo: new three.TorusGeometry(0.142, 0.028, 5, 12, Math.PI),
    armGeo: new three.CapsuleGeometry(0.076, 0.17, 4, 10),
    armCuffGeo: new three.CylinderGeometry(0.086, 0.074, 0.052, 10),
    handGeo: new three.SphereGeometry(0.078, 8, 6),
    headGeo,
    headGeos,
    earGeo: new three.SphereGeometry(0.07, 8, 6),
    eyeGeo: new three.SphereGeometry(0.046, 9, 7),
    catchlightGeo: new three.SphereGeometry(0.016, 6, 5),
    subCatchGeo: new three.SphereGeometry(0.009, 5, 4),
    browGeo: new three.CapsuleGeometry(0.0095, 0.061, 3, 6).rotateZ(Math.PI / 2),
    smileGeo: new three.TorusGeometry(0.05, 0.012, 5, 10, Math.PI),
    openMouthGeo: new three.SphereGeometry(0.042, 8, 6),
    focusMouthGeo: new three.CapsuleGeometry(0.0095, 0.056, 3, 6).rotateZ(Math.PI / 2),
    cheekGeo: new three.SphereGeometry(0.056, 7, 5),
    noseGeo: new three.SphereGeometry(0.032, 7, 6),
    coffeeCupGeo: new three.CylinderGeometry(0.075, 0.054, 0.17, 10),
    coffeeLidGeo: new three.SphereGeometry(0.074, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5),
    coffeeStrawGeo: new three.CylinderGeometry(0.011, 0.011, 0.14, 6),
    focusHaloGeo: new three.TorusGeometry(0.36, 0.018, 6, 18),
    zoneStreakGeo: new three.ConeGeometry(0.024, 0.34, 4),
    zoneAuraRingGeo: new three.TorusGeometry(0.56, 0.024, 6, 20),
    zoneAuraWallGeo: new three.CylinderGeometry(0.5, 0.56, 0.72, 14, 1, true),
    shadowGeo: new three.PlaneGeometry(0.84, 0.84),
    shadowTex,
    clothTex,
    pantsMat: new three.MeshLambertMaterial({ color: "#364152" }),
    pantsCuffMat: new three.MeshLambertMaterial({ color: "#475569" }),
    shoeMat: new three.MeshLambertMaterial({ color: "#334362" }),
    soleMat: new three.MeshLambertMaterial({ color: "#FFFDF7" }),
    collarMat: new three.MeshLambertMaterial({ color: "#FFFDF7" }),
    lanyardStrapMat: new three.MeshLambertMaterial({ color: "#2563EB" }),
    lanyardMat: new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    lanyardAccentMat: new three.MeshLambertMaterial({ color: "#38BDF8" }),
    packMat: new three.MeshLambertMaterial({ color: "#B96B3E" }),
    packTrimMat: new three.MeshLambertMaterial({ color: "#703F32" }),
    zipMat: new three.MeshLambertMaterial({ color: "#FACC15" }),
    pinMat: new three.MeshLambertMaterial({ color: "#FB7185" }),
    eyeMat: new three.MeshLambertMaterial({ color: "#231929" }),
    browMat: new three.MeshLambertMaterial({ color: "#3B2F2F" }),
    catchlightMat: new three.MeshBasicMaterial({ color: "#FFFFFF" }),
    blushMat: new three.MeshLambertMaterial({ color: "#EDA495" }),
    openMouthMat: new three.MeshLambertMaterial({ color: "#C84B61" }),
    coffeeLiquidMat: new three.MeshLambertMaterial({ color: "#B47B49" }),
    coffeeStrawMat: new three.MeshLambertMaterial({ color: "#00704A" }),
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
