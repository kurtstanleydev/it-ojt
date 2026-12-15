import type * as THREE from "three";
import { OFFICE_FLOOR_Y, TTT_TABLE_POS } from "@/lib/world/layout";
import { softBox, turnedProfile } from "@/lib/world/model-geometry";
import {
  PLAYROOM_ARCADE_POS,
  PLAYROOM_ARCADE_SIZE,
  PLAYROOM_BEANBAG_POS,
  PLAYROOM_BEANBAG_RADIUS,
  PLAYROOM_TTT_CHAIR_OFFSET_Y,
  PLAYROOM_TTT_CHAIR_SIZE,
  PLAYROOM_TTT_TABLE_SIZE,
} from "@/lib/world/studio/playroom-layout";
import { SCALE_3D, to3dX, to3dZ } from "@/lib/world/studio/room-types";
import type { StudioZoneSharedMaterials } from "@/lib/world/studio/studio-zones";
import {
  createArcadeMarqueeTexture,
  createArcadeScreenTexture,
} from "@/lib/world/studio/zone-playroom-textures";
import type { HitProxyKit } from "@/lib/world/three-utils";

/**
 * Builds the South Playroom Tic-Tac-Toe Lounge Table (beveled walnut top, maple inlay,
 * 3D X/O pieces, sculpted upholstered chairs) plus the East retro Arcade Cabinet & stitched Beanbag.
 */
export function buildPlayroomTttAndArcade(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedDetailGroup: THREE.Group,
  mats: StudioZoneSharedMaterials,
  pedGeo: THREE.BufferGeometry,
  proxyKit: HitProxyKit,
  anisotropy: number,
): THREE.Object3D {
  const fY = OFFICE_FLOOR_Y;
  const tx = to3dX(TTT_TABLE_POS.x);
  const tz = to3dZ(TTT_TABLE_POS.y);

  // Sculpted Tic-Tac-Toe Lounge Table (beveled walnut top + maple inlay + glossy 3D X/O pieces)
  const tttSize3d = Math.min(1.44, PLAYROOM_TTT_TABLE_SIZE * SCALE_3D);
  const tttPed = new three.Mesh(pedGeo, mats.darkWoodMat);
  tttPed.scale.set(0.95, 0.98, 0.95);
  tttPed.position.set(tx, fY, tz);
  tttPed.castShadow = true;
  parent.add(tttPed);
  const tttTop = new three.Mesh(
    softBox(three, tttSize3d, 0.095, tttSize3d, 0.035),
    mats.woodTrimMat,
  );
  tttTop.position.set(tx, fY + 0.735, tz);
  tttTop.castShadow = true;
  tttTop.receiveShadow = true;
  parent.add(tttTop);
  const tttInlay = new three.Mesh(
    softBox(three, 1.18, 0.022, 1.18, 0.01),
    new three.MeshStandardMaterial({ color: "#F5E6CE", roughness: 0.58 }),
  );
  tttInlay.position.set(tx, fY + 0.785, tz);
  tttInlay.receiveShadow = true;
  parent.add(tttInlay);

  const gridMat = new three.MeshStandardMaterial({ color: "#1E293B", roughness: 0.42 });
  for (const offset of [-0.195, 0.195]) {
    const barX = new three.Mesh(new three.BoxGeometry(1.06, 0.022, 0.032), gridMat);
    barX.position.set(tx, fY + 0.798, tz + offset);
    const barZ = new three.Mesh(new three.BoxGeometry(0.032, 0.022, 1.06), gridMat);
    barZ.position.set(tx + offset, fY + 0.798, tz);
    parent.add(barX, barZ);
  }
  const xMat = new three.MeshStandardMaterial({ color: "#EF4444", roughness: 0.28, metalness: 0.08 });
  const oMat = new three.MeshStandardMaterial({ color: "#2563EB", roughness: 0.28, metalness: 0.08 });
  const xBarGeo = softBox(three, 0.23, 0.055, 0.058, 0.018);
  for (const [ox, oz] of [[-0.36, -0.36], [0, 0]] as const) {
    for (const rot of [Math.PI / 4, -Math.PI / 4]) {
      const bar = new three.Mesh(xBarGeo, xMat);
      bar.position.set(tx + ox, fY + 0.822, tz + oz);
      bar.rotation.y = rot;
      bar.castShadow = true;
      parent.add(bar);
    }
  }
  const oGeo = new three.TorusGeometry(0.095, 0.03, 9, 18);
  for (const [ox, oz] of [[0.36, -0.36], [-0.36, 0.36]] as const) {
    const ring = new three.Mesh(oGeo, oMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(tx + ox, fY + 0.822, tz + oz);
    ring.castShadow = true;
    parent.add(ring);
  }

  // Sculpted Modern Lounge Chairs (tapered legs + beveled seat cushion + angled plush backrest)
  const chairW = PLAYROOM_TTT_CHAIR_SIZE.w * SCALE_3D;
  const chairD = PLAYROOM_TTT_CHAIR_SIZE.h * SCALE_3D;
  const cLegGeo = new three.CylinderGeometry(0.028, 0.02, 0.36, 7);
  const cSeatGeo = softBox(three, chairW, 0.12, chairD, 0.045);
  const cBackGeo = softBox(three, chairW, 0.42, 0.1, 0.04);
  const cArmGeo = softBox(three, 0.06, 0.06, chairD * 0.82, 0.022);
  const cFabricMat = new three.MeshStandardMaterial({ color: "#475569", roughness: 0.78 });
  for (const dir of [-1, 1] as const) {
    const czChair = to3dZ(TTT_TABLE_POS.y + dir * PLAYROOM_TTT_CHAIR_OFFSET_Y);
    for (const lx of [-chairW * 0.4, chairW * 0.4]) {
      for (const lz of [-chairD * 0.38, chairD * 0.38]) {
        const leg = new three.Mesh(cLegGeo, mats.darkWoodMat);
        leg.position.set(tx + lx, fY + 0.18, czChair + lz);
        parent.add(leg);
      }
      const arm = new three.Mesh(cArmGeo, mats.woodTrimMat);
      arm.position.set(tx + lx * 1.15, fY + 0.54, czChair);
      balancedDetailGroup.add(arm);
    }
    const cSeat = new three.Mesh(cSeatGeo, cFabricMat);
    cSeat.position.set(tx, fY + 0.4, czChair);
    cSeat.castShadow = true;
    const cBack = new three.Mesh(cBackGeo, cFabricMat);
    cBack.position.set(tx, fY + 0.65, czChair + dir * (chairD * 0.45));
    cBack.rotation.x = dir * -0.14;
    cBack.castShadow = true;
    parent.add(cSeat, cBack);
  }

  const tttProxy = proxyKit.create(
    "interactKind", "zone", "interactId", "playroom-ttt",
    2.2, 1.4, 2.2, tx, fY + 0.75, tz,
  );
  parent.add(tttProxy);

  // Sculpted Retro Arcade Cabinet & Cozy Stitched Beanbag (1:1 with playroom-layout.ts)
  const arcX = to3dX(PLAYROOM_ARCADE_POS.x);
  const arcZ = to3dZ(PLAYROOM_ARCADE_POS.y);
  const arcW = PLAYROOM_ARCADE_SIZE.w * SCALE_3D;
  const arcD = PLAYROOM_ARCADE_SIZE.h * SCALE_3D;
  const cabMat = new three.MeshStandardMaterial({ color: "#1E1B4B", roughness: 0.45, metalness: 0.15 });
  const trimNeonMat = new three.MeshBasicMaterial({ color: "#F43F5E" });
  const arcBase = new three.Mesh(softBox(three, arcW, 0.92, arcD, 0.03), cabMat);
  arcBase.position.set(arcX, fY + 0.46, arcZ);
  arcBase.castShadow = true;
  const arcUpper = new three.Mesh(softBox(three, arcW * 0.84, 0.96, arcD, 0.03), cabMat);
  arcUpper.position.set(arcX + arcW * 0.08, fY + 1.38, arcZ);
  arcUpper.castShadow = true;
  const arcDeck = new three.Mesh(
    softBox(three, arcW * 0.46, 0.1, arcD - 0.04, 0.025),
    new three.MeshStandardMaterial({ color: "#312E81", roughness: 0.4 }),
  );
  arcDeck.position.set(arcX - arcW * 0.34, fY + 0.94, arcZ);
  arcDeck.rotation.z = 0.12;
  const arcScreenTex = createArcadeScreenTexture(three, anisotropy);
  const arcScreen = new three.Mesh(
    new three.PlaneGeometry(arcD * 0.74, 0.48),
    new three.MeshStandardMaterial({
      map: arcScreenTex, emissive: "#FFFFFF", emissiveMap: arcScreenTex, emissiveIntensity: 0.52, roughness: 0.22,
    }),
  );
  arcScreen.rotation.set(0, -Math.PI * 0.5, 0);
  arcScreen.position.set(arcX - arcW * 0.355, fY + 1.32, arcZ);
  const arcMarqueeTex = createArcadeMarqueeTexture(three, anisotropy);
  const arcMarquee = new three.Mesh(
    new three.PlaneGeometry(arcD * 0.82, 0.2),
    new three.MeshStandardMaterial({
      map: arcMarqueeTex, emissive: "#FFFFFF", emissiveMap: arcMarqueeTex, emissiveIntensity: 0.65, roughness: 0.25,
    }),
  );
  arcMarquee.rotation.y = -Math.PI * 0.5;
  arcMarquee.position.set(arcX - arcW * 0.36, fY + 1.72, arcZ);
  const coinDoor = new three.Mesh(new three.BoxGeometry(0.03, 0.32, 0.28), gridMat);
  coinDoor.position.set(arcX - arcW * 0.505, fY + 0.52, arcZ);
  const coinSlot = new three.Mesh(new three.BoxGeometry(0.04, 0.05, 0.08), trimNeonMat);
  coinSlot.position.set(arcX - arcW * 0.51, fY + 0.56, arcZ);
  balancedDetailGroup.add(arcBase, arcUpper, arcDeck, arcScreen, arcMarquee, coinDoor, coinSlot);

  for (const jz of [-0.14, 0.14]) {
    const stick = new three.Mesh(new three.CylinderGeometry(0.012, 0.012, 0.09, 6), mats.chromeMat);
    stick.position.set(arcX - arcW * 0.38, fY + 1.03, arcZ + jz);
    const ball = new three.Mesh(new three.SphereGeometry(0.028, 8, 6), jz < 0 ? xMat : oMat);
    ball.position.set(arcX - arcW * 0.38, fY + 1.08, arcZ + jz);
    balancedDetailGroup.add(stick, ball);
  }

  const beanR = PLAYROOM_BEANBAG_RADIUS * SCALE_3D;
  const beanX = to3dX(PLAYROOM_BEANBAG_POS.x);
  const beanZ = to3dZ(PLAYROOM_BEANBAG_POS.y);
  const beanGeo = turnedProfile(three, [
    [beanR * 0.86, 0], [beanR, 0.14], [beanR * 0.94, 0.34], [beanR * 0.66, 0.5], [beanR * 0.3, 0.54], [0, 0.48],
  ], 16);
  const bean = new three.Mesh(
    beanGeo,
    new three.MeshStandardMaterial({ color: "#E08E2B", roughness: 0.82 }),
  );
  bean.position.set(beanX, fY, beanZ);
  bean.castShadow = true;
  const beanBack = new three.Mesh(
    new three.SphereGeometry(beanR * 0.58, 12, 9),
    new three.MeshStandardMaterial({ color: "#D97706", roughness: 0.82 }),
  );
  beanBack.scale.set(0.95, 1.05, 0.72);
  beanBack.position.set(beanX + 0.14, fY + 0.44, beanZ);
  beanBack.castShadow = true;
  balancedDetailGroup.add(bean, beanBack);

  return tttProxy;
}
