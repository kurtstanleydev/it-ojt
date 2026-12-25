import type * as THREE from "three";
import { OFFICE_FLOOR_Y, OFFICE_LEFT, OFFICE_TOP, STUDIO_OX, STUDIO_OY } from "@/lib/world/layout/layout-anchors";
import {
  to3dX as worldTo3dX,
  to3dZ as worldTo3dZ,
  type SteamPuffSlot,
} from "@/lib/world/studio/room-types";
import { buildPantryZone, type ZoneLayoutHelpers } from "@/lib/world/studio/zone-pantry";
import { buildPlayroomWing } from "@/lib/world/studio/zone-playroom";
import {
  buildCredenzaAndLoungeZone,
  buildServerRoomZone,
} from "@/lib/world/studio/zone-server-lounge";
import { createStudioCarpetTexture } from "@/lib/world/three-textures";
import { createHitProxyKit } from "@/lib/world/three-utils";

export interface StudioZonesHandles {
  serverLeds: Array<{ mesh: THREE.Mesh; phase: number; speed: number }>;
  reviewBeacon: THREE.Mesh;
  steamPool: SteamPuffSlot[];
  playroomLight: THREE.PointLight;
  interactables: THREE.Object3D[];
  spawnSteam: (count: number) => void;
}

export interface StudioZoneSharedMaterials {
  woodTrimMat: THREE.MeshLambertMaterial;
  darkWoodMat: THREE.MeshLambertMaterial;
  terracottaMat: THREE.MeshLambertMaterial;
  creamWallMat: THREE.MeshLambertMaterial;
  sageTrimMat: THREE.MeshLambertMaterial;
  woodBumpTex: THREE.CanvasTexture;
  brassMat: THREE.MeshStandardMaterial;
  chromeMat: THREE.MeshStandardMaterial;
  pendantBulbMat: THREE.MeshStandardMaterial;
}

/**
 * Builds the organized interior zones of the OJT Studio:
 * - Architectural floor zoning carpets (North Row, West/East Squad Pods, Entrance Runner, Standup Mat)
 * - NE L-shaped glass-partitioned Server & IT Ops Room with solid rear accent wall
 * - Built-in L-shaped SW Office Pantry & 2-Group Espresso Bar (flush with corner walls)
 * - Mid-East IT Print & Supply Credenza
 * - SE Plush Break & Huddle Lounge (exact 1:1 hitbox alignment)
 */
export function buildStudioZones(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedDetailGroup: THREE.Group,
  mats: StudioZoneSharedMaterials,
  anisotropy: number,
): StudioZonesHandles {
  const fY = OFFICE_FLOOR_Y;
  const to3dX = (wx: number) => worldTo3dX(wx + STUDIO_OX);
  const to3dZ = (wy: number) => worldTo3dZ(wy + STUDIO_OY);
  const proxyKit = createHitProxyKit(three);
  const ctx: ZoneLayoutHelpers = {
    fY,
    northZ: worldTo3dZ(OFFICE_TOP),
    westX: worldTo3dX(OFFICE_LEFT),
    to3dX,
    to3dZ,
    makeZoneProxy: (zoneId, w, h, d, x, y, z) =>
      proxyKit.create("interactKind", "zone", "interactId", zoneId, w, h, d, x, y, z),
    counterTopMat: new three.MeshLambertMaterial({ color: "#C69060" }),
    darkTrimMat: new three.MeshLambertMaterial({ color: "#1E293B" }),
    mugGeo: new three.CylinderGeometry(0.08, 0.07, 0.16, 10),
  };

  // 1. Architectural Floor Zoning Carpets (batchable 1-material base + 1-draw textured top -> 30 draws down to 4!)
  const addFlatCarpet = (
    cx: number, cz: number, w: number, d: number,
    edgeMat: THREE.MeshLambertMaterial, topMat: THREE.MeshLambertMaterial,
  ) => {
    const base = new three.Mesh(new three.BoxGeometry(w, 0.02, d), edgeMat);
    base.position.set(cx, fY + 0.01, cz);
    base.receiveShadow = true;
    const top = new three.Mesh(new three.PlaneGeometry(w, d), topMat);
    top.rotation.x = -Math.PI / 2;
    top.position.set(cx, fY + 0.021, cz);
    top.receiveShadow = true;
    parent.add(base, top);
  };
  const workCarpetTex = createStudioCarpetTexture(
    three, "#DCE3DF", "#8DA69B", "rgba(94, 139, 126, 0.08)", anisotropy,
  );
  const workCarpetEdgeMat = new three.MeshLambertMaterial({ color: "#8DA69B" });
  const workCarpetTopMat = new three.MeshLambertMaterial({ map: workCarpetTex });
  for (const [cx, cz, w, d] of [
    [to3dX(876), to3dZ(218), 15.6, 2.85],
    [to3dX(624), to3dZ(396), 8.2, 2.85],
    [to3dX(1128), to3dZ(396), 8.2, 2.85],
  ] as const) {
    addFlatCarpet(cx, cz, w, d, workCarpetEdgeMat, workCarpetTopMat);
  }

  // Central Entrance Welcome Runner guiding straight from Wide South Doorway into the Central Aisle
  const runnerTex = createStudioCarpetTexture(
    three, "#EFE4D4", "#C88561", "rgba(200, 133, 97, 0.12)", anisotropy,
  );
  addFlatCarpet(
    to3dX(876), to3dZ(560), 2.3, 3.2,
    new three.MeshLambertMaterial({ color: "#C88561" }),
    new three.MeshLambertMaterial({ map: runnerTex }),
  );

  // NW Standup Huddle Mat right in front of the Sprint Whiteboard
  const standupTex = createStudioCarpetTexture(
    three, "#E7EFEA", "#7EA695", "rgba(126, 166, 149, 0.1)", anisotropy,
  );
  addFlatCarpet(
    to3dX(354), to3dZ(238), 3.1, 3.15,
    new three.MeshLambertMaterial({ color: "#7EA695" }),
    new three.MeshLambertMaterial({ map: standupTex }),
  );

  // 2. NE Server Room, 3. SW Pantry & Espresso Bar, 4-5. Credenza, SE Lounge & Attached East Playroom Wing
  const server = buildServerRoomZone(three, parent, balancedDetailGroup, mats, ctx, anisotropy);
  const pantry = buildPantryZone(three, parent, balancedDetailGroup, mats, ctx);
  const lounge = buildCredenzaAndLoungeZone(
    three,
    parent,
    balancedDetailGroup,
    mats,
    ctx,
    anisotropy,
  );
  const playroom = buildPlayroomWing(three, parent, balancedDetailGroup, mats, anisotropy);

  return {
    serverLeds: [...server.serverLeds, ...lounge.serverLeds],
    reviewBeacon: server.reviewBeacon,
    steamPool: pantry.steamPool,
    playroomLight: playroom.playroomLight,
    interactables: [
      ...server.interactables,
      ...pantry.interactables,
      ...lounge.interactables,
      ...playroom.interactables,
    ],
    spawnSteam: pantry.spawnSteam,
  };
}
