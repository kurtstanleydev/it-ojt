import type * as THREE from "three";
import { PETRO_STATION_POS } from "@/lib/world/layout";
import { softBox } from "@/lib/world/model-geometry";
import {
  createMiniSignTexture,
  type DistrictMaterials,
} from "@/lib/world/outdoors/district-shared";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { makeBatchableSignBox } from "@/lib/world/three-utils";

export interface PetroStationBuildResult {
  group: THREE.Group;
  cx: number;
  cz: number;
  canopyGlowMat: THREE.MeshStandardMaterial;
}

/**
 * Builds the 360°-detailed Petro-OJT 24/7 Gas & Pit Stop Station (North Expressway):
 * canopy w/ corporate fascia & structural ribs, dual fuel islands w/ nozzles & hose loops,
 * 24/7 convenience store kiosk (detailed on BOTH North forecourt & South Studio-facing wall),
 * rooftop HVAC condenser, illuminated signs & LED price totem.
 */
export function buildPetroStationChunk(
  three: typeof THREE,
  mats: DistrictMaterials,
  anisotropy: number,
): PetroStationBuildResult {
  const petroGroup = new three.Group();
  const px3 = to3dX(PETRO_STATION_POS.x);
  const pz3 = to3dZ(PETRO_STATION_POS.y);
  const petroRed = new three.MeshStandardMaterial({ color: "#DC2626", roughness: 0.4, metalness: 0.25 });
  const petroBlue = new three.MeshStandardMaterial({ color: "#1D4ED8", roughness: 0.4, metalness: 0.25 });
  const hoseMat = new three.MeshLambertMaterial({ color: "#18181B" });
  const screenGlowMat = new three.MeshLambertMaterial({ color: "#38BDF8" });
  const canopyGlowMat = new three.MeshStandardMaterial({
    color: "#FFFFFF",
    emissive: "#F8FAFC",
    emissiveIntensity: 0.55,
    roughness: 0.2,
  });

  // Main fuel canopy + red/blue corporate fascia + underside structural steel ribs
  const canopy = new three.Mesh(new three.BoxGeometry(10.2, 0.42, 4.6), mats.whiteMat);
  canopy.position.set(px3, 3.35, pz3 - 1.1);
  canopy.castShadow = true;
  const fasciaRed = new three.Mesh(new three.BoxGeometry(10.32, 0.18, 4.72), petroRed);
  fasciaRed.position.set(px3, 3.55, pz3 - 1.1);
  const fasciaBlue = new three.Mesh(new three.BoxGeometry(10.32, 0.14, 4.72), petroBlue);
  fasciaBlue.position.set(px3, 3.35, pz3 - 1.1);
  const canopyUnder = new three.Mesh(new three.BoxGeometry(9.6, 0.05, 4.0), canopyGlowMat);
  canopyUnder.position.set(px3, 3.12, pz3 - 1.1);
  petroGroup.add(canopy, fasciaRed, fasciaBlue, canopyUnder);
  for (let rx = -4.2; rx <= 4.25; rx += 1.4) {
    const rib = new three.Mesh(new three.BoxGeometry(0.1, 0.08, 4.2), mats.steelMat);
    rib.position.set(px3 + rx, 3.09, pz3 - 1.1);
    petroGroup.add(rib);
  }
  for (const [cxOff, czOff] of [[-172, -98], [172, -98], [-172, 10], [172, 10]] as const) {
    const cx = to3dX(PETRO_STATION_POS.x + cxOff);
    const cz = to3dZ(PETRO_STATION_POS.y + czOff);
    const col = new three.Mesh(new three.CylinderGeometry(0.18, 0.22, 3.25, 8), mats.whiteMat);
    col.position.set(cx, 1.62, cz);
    col.castShadow = true;
    const baseGuard = new three.Mesh(new three.CylinderGeometry(0.25, 0.27, 0.42, 8), petroRed);
    baseGuard.position.set(cx, 0.21, cz);
    petroGroup.add(col, baseGuard);
  }

  // Sculpted fuel pump dispensers (nozzle holsters, curved hose loops, digital price screens & bollards)
  for (const ixOff of [-105, 105]) {
    const ix = to3dX(PETRO_STATION_POS.x + ixOff);
    const iz = to3dZ(PETRO_STATION_POS.y - 45);
    const island = new three.Mesh(softBox(three, 1.88, 0.18, 0.68, 0.04), mats.concreteMat);
    island.position.set(ix, 0.09, iz);
    const pump = new three.Mesh(softBox(three, 0.68, 1.4, 0.44, 0.03), petroRed);
    pump.position.set(ix, 0.88, iz);
    pump.castShadow = true;
    const pumpCap = new three.Mesh(softBox(three, 0.74, 0.14, 0.48, 0.02), petroBlue);
    pumpCap.position.set(ix, 1.62, iz);
    const pumpBezel = new three.Mesh(new three.BoxGeometry(0.5, 0.34, 0.46), hoseMat);
    pumpBezel.position.set(ix, 1.24, iz);
    const pumpLcd = new three.Mesh(new three.BoxGeometry(0.42, 0.22, 0.472), screenGlowMat);
    pumpLcd.position.set(ix, 1.26, iz);
    petroGroup.add(island, pump, pumpCap, pumpBezel, pumpLcd);
    for (const side of [-1, 1] as const) {
      const holster = new three.Mesh(new three.BoxGeometry(0.08, 0.28, 0.16), hoseMat);
      holster.position.set(ix + side * 0.36, 1.05, iz);
      const nozzle = new three.Mesh(new three.CylinderGeometry(0.02, 0.024, 0.16, 6), mats.steelMat);
      nozzle.position.set(ix + side * 0.39, 1.08, iz);
      nozzle.rotation.z = side * -0.4;
      const hoseLoop = new three.Mesh(new three.TorusGeometry(0.24, 0.022, 5, 10, Math.PI), hoseMat);
      hoseLoop.position.set(ix + side * 0.38, 0.94, iz);
      hoseLoop.rotation.z = Math.PI;
      const bollard = new three.Mesh(new three.CylinderGeometry(0.055, 0.06, 0.62, 7), mats.jeepGoldMat);
      bollard.position.set(ix + side * 0.82, 0.38, iz);
      petroGroup.add(holster, nozzle, hoseLoop, bollard);
    }
  }

  // 360° Convenience store kiosk behind pumps (detailed on BOTH North forecourt & South Studio-facing wall!)
  const storeZ = to3dZ(PETRO_STATION_POS.y + 115);
  const storeBody = new three.Mesh(softBox(three, 5.4, 2.35, 2.15, 0.03), mats.whiteMat);
  storeBody.position.set(px3, 1.18, storeZ);
  storeBody.castShadow = true;
  const storePlinth = new three.Mesh(new three.BoxGeometry(5.52, 0.38, 2.24), mats.darkIronMat);
  storePlinth.position.set(px3, 0.19, storeZ);
  const storeTrim = new three.Mesh(new three.BoxGeometry(5.56, 0.26, 2.28), petroBlue);
  storeTrim.position.set(px3, 2.28, storeZ);
  const storeRedStripe = new three.Mesh(new three.BoxGeometry(5.6, 0.1, 2.3), petroRed);
  storeRedStripe.position.set(px3, 2.09, storeZ);
  const storeWinMat = new three.MeshStandardMaterial({
    color: "#E0F2FE",
    emissive: "#BAE6FD",
    emissiveIntensity: 0.28,
    roughness: 0.18,
    metalness: 0.12,
  });
  for (const dir of [-1, 1] as const) {
    const faceZ = storeZ + dir * 1.05;
    const canopyShelf = new three.Mesh(softBox(three, 5.2, 0.075, 0.52, 0.014), petroRed);
    canopyShelf.position.set(px3, 1.97, faceZ + dir * 0.24);
    canopyShelf.rotation.x = dir * 0.14;
    petroGroup.add(canopyShelf);
    for (const wx of [-1.56, 1.56] as const) {
      const wFrame = new three.Mesh(new three.BoxGeometry(1.58, 1.12, 0.1), mats.darkIronMat);
      wFrame.position.set(px3 + wx, 1.24, faceZ);
      const wGlass = new three.Mesh(new three.BoxGeometry(1.44, 0.98, 0.12), storeWinMat);
      wGlass.position.set(px3 + wx, 1.24, faceZ + dir * 0.01);
      const mullion = new three.Mesh(new three.BoxGeometry(0.05, 1.04, 0.14), mats.darkIronMat);
      mullion.position.set(px3 + wx, 1.24, faceZ + dir * 0.02);
      petroGroup.add(wFrame, wGlass, mullion);
    }
  }
  // North double entry glass doors + South service door & wall AC condenser visible from Studio windows
  const northDoorFrame = new three.Mesh(new three.BoxGeometry(1.18, 1.82, 0.12), mats.darkIronMat);
  northDoorFrame.position.set(px3, 0.94, storeZ - 1.05);
  const northDoorGlass = new three.Mesh(new three.BoxGeometry(1.02, 1.66, 0.14), storeWinMat);
  northDoorGlass.position.set(px3, 0.94, storeZ - 1.06);
  const southServiceDoor = new three.Mesh(new three.BoxGeometry(0.92, 1.72, 0.1), mats.steelMat);
  southServiceDoor.position.set(px3, 0.9, storeZ + 1.06);
  const storeAc = new three.Mesh(softBox(three, 0.96, 0.44, 0.68, 0.02), mats.concreteMat);
  storeAc.position.set(px3 + 1.65, 2.6, storeZ + 0.18);
  const acVentGrille = new three.Mesh(new three.CylinderGeometry(0.24, 0.24, 0.04, 10), mats.darkIronMat);
  acVentGrille.position.set(px3 + 1.65, 2.83, storeZ + 0.18);
  const storeRoofSign = makeBatchableSignBox(
    three,
    2.9,
    0.42,
    0.09,
    createMiniSignTexture(three, "PETRO TREATS 24/7", "COFFEE · SNACKS · AIR & WATER", "#DC2626", "#FEF08A", anisotropy),
    mats.darkIronMat,
    0.34,
  );
  storeRoofSign.position.set(px3 - 0.55, 2.6, storeZ + 0.98);

  const petroSign = makeBatchableSignBox(
    three,
    4.6,
    0.72,
    0.1,
    createMiniSignTexture(three, "PETRO-OJT 24/7", "RIDE IN TO REFUEL · 100 OCTANE", "#1E3A8A", "#FACC15", anisotropy),
    mats.darkIronMat,
    0.45,
  );
  petroSign.position.set(px3, 3.92, pz3 - 3.4);
  petroSign.rotation.y = Math.PI;
  const totemX = to3dX(PETRO_STATION_POS.x - 245);
  const totemZ = to3dZ(PETRO_STATION_POS.y - 125);
  const priceTotem = makeBatchableSignBox(
    three,
    0.96,
    2.7,
    0.34,
    createMiniSignTexture(three, "PETRO 24/7", "XCS 68.50 · BLAZE 72.90", "#991B1B", "#FEF08A", anisotropy),
    mats.darkIronMat,
    0.4,
  );
  priceTotem.position.set(totemX, 1.95, totemZ);
  const totemCap = new three.Mesh(softBox(three, 1.04, 0.2, 0.4, 0.025), petroBlue);
  totemCap.position.set(totemX, 3.38, totemZ);
  for (const lx of [-0.3, 0.3]) {
    const leg = new three.Mesh(new three.CylinderGeometry(0.06, 0.075, 0.7, 7), mats.steelMat);
    leg.position.set(totemX + lx, 0.35, totemZ);
    petroGroup.add(leg);
  }
  petroGroup.add(
    storeBody,
    storePlinth,
    storeTrim,
    storeRedStripe,
    northDoorFrame,
    northDoorGlass,
    southServiceDoor,
    storeAc,
    acVentGrille,
    storeRoofSign,
    petroSign,
    priceTotem,
    totemCap,
  );

  return { group: petroGroup, cx: px3, cz: pz3, canopyGlowMat };
}
