import fs from "node:fs";
import path from "node:path";
import * as three from "three";
import { afterEach, describe, expect, it } from "vitest";
import { softBox, turnedProfile } from "@/lib/world/model-geometry";
import { islandRidge, lagoonGeometry, palmLeaf, palmTrunk } from "@/lib/world/outdoors/island-geometry";
import { buildInstancedFoliage } from "@/lib/world/outdoors/foliage-instanced";
import {
  buildFilipinoAcnhHitboxes,
  PH_STREET_SIGN_SPECS,
  TAHO_CART_POS,
} from "@/lib/world/outdoors/filipino-acnh-anchors";
import { buildFilipinoAcnhVillage } from "@/lib/world/outdoors/filipino-acnh-village";
import { WorldLabelProjector, type LabelAnchorData } from "@/lib/world/label-projector";
import { buildTownNpcs } from "@/lib/world/npc/town-npcs";
import { resolveCircleHitboxes } from "@/lib/world/hitboxes";
import { getSkyPalette } from "@/lib/world/sky";
import {
  BASKETBALL_COURT_POS,
  OFFICE_TOP,
  OUTDOOR_WORLD_BOUNDS,
  POSTE_COORDS,
  TRAFFIC_SIGN_SPECS,
  VINTAGE_LAMP_COORDS,
} from "@/lib/world/layout";
import { buildDeskSlots } from "@/lib/world/layout";
import {
  evalElasticPopScale,
} from "@/lib/world/studio/desk-animations";
import {
  computeDeskShowcaseCameraInto,
  createDeskShowcaseCameraOut,
  type DeskShowcasePreset,
} from "@/lib/world/studio/desk-showcase-camera";
import { buildThreeDesks } from "@/lib/world/three-desks";
import { buildThreeOfficeRoom, to3dX, to3dZ } from "@/lib/world/three-room";
import { buildThreeTownShops } from "@/lib/world/three-town-shops";
import { buildWorldHitboxes, MOTO_BAY_STALLS, WORLD_ZONES } from "@/lib/world/layout";
import { TOWN_NPC_SPECS } from "@/lib/world/npc/town-npc-dialogs";
import { batchDeskFurniture } from "@/lib/world/studio/desk-batches";
import { createAvatarSharedKit, createThreeAvatarRig } from "@/lib/world/three-avatar";
import { buildJabiliInterior } from "@/lib/world/interiors/jabili";
import { buildSevenEvelynInterior } from "@/lib/world/interiors/seven-evelyn";
import { buildStarsbakInterior } from "@/lib/world/interiors/starsbak";
import { buildMobyGymInterior } from "@/lib/world/interiors/moby-gym";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { findNonFiniteIndex, stubWorldCanvasDocument } from "@/lib/world/test-helpers";
import { buildCampusParkedSedan } from "@/lib/world/outdoors/campus-parked-sedan";
import { createDistrictMaterials } from "@/lib/world/outdoors/district-shared";
import {
  createAsphaltBumpTexture,
  createCanopyLeafTexture,
  createCobbleBumpTexture,
  createConcretePadBumpTexture,
  createWoodPlankBumpTexture,
} from "@/lib/world/three-textures";
import {
  buildPhilippineJeepneyRig,
  createVehicleSharedTextureCache,
  JEEPNEY_LIVERIES,
} from "@/lib/world/outdoors/jeepney-builder";
import { createCurvedWindscreenGeometry } from "@/lib/world/outdoors/motorcycle-parts";
import { createShowcaseMotorcycleSpec } from "@/lib/world/outdoors/motorcycle-specs";
import { buildPhUrbanRoadProps } from "@/lib/world/outdoors/ph-urban-road-props";
import { buildMotorcycleMesh } from "@/lib/world/outdoors/street-motorcycles";
import { buildStreetPostes } from "@/lib/world/outdoors/street-poste";
import { buildTricycleMesh } from "@/lib/world/outdoors/street-tricycles";
import { buildTownTraffic } from "@/lib/world/outdoors/vehicle-traffic";
import {
  createHitProxyKit,
  disposeObject3DTree,
  enableInstancedFrustumCulling,
  makeBatchableSignBox,
  makeFaceBox,
} from "@/lib/world/three-utils";

describe("island geometry", () => {
  it("keeps rounded furniture inside its original footprint and preserves flat faces", () => {
    const geo = softBox(three, 2.76, 0.085, 1.26, 0.041);
    geo.computeBoundingBox();
    const size = geo.boundingBox!.getSize(new three.Vector3());
    expect(size.x).toBeCloseTo(2.76);
    expect(size.y).toBeCloseTo(0.085);
    expect(size.z).toBeCloseTo(1.26);
    const normal = geo.getAttribute("normal");
    expect(Array.from(normal.array).every(Number.isFinite)).toBe(true);
    expect(Array.from(normal.array)).toContain(1);
  });

  it("keeps the lagoon and foam facing upward, outside the walkable island", () => {
    for (const foam of [false, true]) {
      const geo = lagoonGeometry(three, foam);
      const positions = geo.getAttribute("position");
      const normals = geo.getAttribute("normal");
      let allUp = true;
      let allOutside = true;
      for (let i = 0; i < positions.count; i++) {
        if (Math.abs(normals.getY(i) - 1) > 1e-5) allUp = false;
        if (!(Math.abs(positions.getX(i)) > 82 || Math.abs(positions.getZ(i)) > 57)) {
          allOutside = false;
        }
      }
      expect(allUp).toBe(true);
      expect(allOutside).toBe(true);
      geo.dispose();
    }
  });

  it("generates finite surfaces with a frond pivot at the palm crown", () => {
    for (const geo of [palmTrunk(three), palmLeaf(three), islandRidge(three)]) {
      for (const attr of Object.values(geo.attributes)) {
        expect(Array.from(attr.array).every(Number.isFinite)).toBe(true);
      }
    }
    const leaf = palmLeaf(three).getAttribute("position");
    expect([leaf.getX(1), leaf.getY(1), leaf.getZ(1)]).toEqual([0, 0, 0]);
  });

  it.each([0, 2, 4] as const)("retains the artwork on face %i in two draws", (face) => {
    const sign = makeFaceBox(three, 2, 1, 0.1, new three.MeshBasicMaterial(), new three.MeshBasicMaterial(), face);
    const geo = sign.geometry;
    expect(geo.groups.map((g) => g.count)).toEqual([6, 30]);
    const normals = geo.getAttribute("normal");
    const index = geo.getIndex()!;
    for (let i = 0; i < 6; i++) {
      const n = new three.Vector3().fromBufferAttribute(normals, index.getX(i));
      expect(n.getComponent(face / 2)).toEqual(1);
    }
  });
});

it("batches nested furniture while preserving live screen updates and clickable proxies", () => {
  const root = new three.Group();
  root.position.set(11, 0, 3);
  const desk = new three.Group();
  desk.position.set(1, 0.1, -4);
  desk.rotation.y = Math.PI / 2;
  root.add(desk);
  const geo = new three.BoxGeometry();
  const mat = new three.MeshLambertMaterial();
  const parts = [0, 1, 2].map((i) => {
    const mesh = new three.Mesh(geo, mat);
    mesh.position.x = i;
    mesh.castShadow = true;
    desk.add(mesh);
    return mesh;
  });
  const proxy = new three.Mesh(geo, new three.MeshBasicMaterial({ visible: false }));
  desk.add(proxy);
  const screen = parts[2]!;
  const expected = parts[1]!.getWorldPosition(new three.Vector3());
  batchDeskFurniture(three, root, new Set([screen]));
  const batch = root.children.find((child) => child instanceof three.InstancedMesh)!;
  expect(batch.count).toBe(2);
  expect(batch.castShadow).toBe(true);
  const local = new three.Matrix4();
  batch.getMatrixAt(1, local);
  expect(root.localToWorld(new three.Vector3().setFromMatrixPosition(local)).distanceTo(expected)).toBeLessThan(1e-6);
  expect(screen.parent).toBe(desk);
  expect(proxy.parent).toBe(desk);
  let disposed = false;
  batch.addEventListener("dispose", () => { disposed = true; });
  disposeObject3DTree(three, root);
  expect(disposed).toBe(true);
});

describe("phase 2 diorama sightlines, lighting & court clearance", () => {
  const originalDoc = globalThis.document;

  const stubMinimalCanvasDocument = stubWorldCanvasDocument;

  afterEach(() => {
    (globalThis as unknown as { document: unknown }).document = originalDoc;
  });

  it("keeps turned furniture profiles finite and positive-height", () => {
    const geo = turnedProfile(three, [
      [0.14, 0], [0.13, 0.03], [0.048, 0.08], [0.042, 0.4], [0.08, 0.42],
    ], 12);
    geo.computeBoundingBox();
    expect(geo.boundingBox!.min.y).toBeCloseTo(0);
    expect(geo.boundingBox!.max.y).toBeCloseTo(0.42);
    const pos = geo.getAttribute("position");
    expect(findNonFiniteIndex(pos.array)).toBe(-1);
    geo.dispose();
  });

  it("wires Playroom night lighting, 5 Studio+Playroom pendant pools, and keeps mid-room clear of ceiling beams", () => {
    stubMinimalCanvasDocument();
    const parent = new three.Group();
    const room = buildThreeOfficeRoom(three, parent, [], false, 4);
    expect(room.playroomLight).toBeInstanceOf(three.PointLight);
    expect(room.playroomLight.position.x).toBeGreaterThan(12);
    expect(room.pendantPools.count).toBe(5);

    parent.updateMatrixWorld(true);
    const box = new three.Box3();
    const size = new three.Vector3();
    const center = new three.Vector3();
    const northWallZ = to3dZ(OFFICE_TOP);
    let midRoomBeamCount = 0;
    parent.traverse((obj) => {
      if (!(obj instanceof three.Mesh) || obj.userData.isFloor) return;
      box.setFromObject(obj);
      box.getSize(size);
      box.getCenter(center);
      // Any wide horizontal beam hovering above 3.4m away from the North perimeter wall blocks camera sightlines
      if (size.x > 8 && size.y < 0.45 && center.y > 3.4 && center.z > northWallZ + 1.0) {
        midRoomBeamCount += 1;
      }
    });
    expect(midRoomBeamCount).toBe(0);
    disposeObject3DTree(three, parent);
  });

  it("keeps all 4 flagship shop interiors free of mid-room rafters and keeps 3D kiosks at human-scale proportions", () => {
    stubMinimalCanvasDocument();
    const kit = createAvatarSharedKit(three);
    const builders = [
      buildJabiliInterior,
      buildSevenEvelynInterior,
      buildStarsbakInterior,
      buildMobyGymInterior,
    ];
    const box = new three.Box3();
    const size = new three.Vector3();
    const center = new three.Vector3();
    for (const build of builders) {
      const built = build(three, kit, 4);
      built.root.updateMatrixWorld(true);
      built.root.traverse((obj) => {
        if (!(obj instanceof three.Mesh)) return;
        if (obj.userData.isFloor) return;
        box.setFromObject(obj);
        box.getSize(size);
        box.getCenter(center);
        const isWideOverheadBeam = size.x > 8 && size.y < 0.4 && center.y > 3.5;
        if (isWideOverheadBeam) {
          // Wide ceiling beams/soffits must stay pinned to the North perimeter wall, not mid-room!
          expect(center.z).toBeLessThan(-5.5);
        }
      });
      if (built.shopId === "jabili") {
        const jabKiosk = built.interactables.find((o) => o.userData.interiorId === "jabili-kiosk-station");
        expect(jabKiosk).toBeDefined();
        box.setFromObject(jabKiosk!);
        box.getSize(size);
        expect(size.y).toBeLessThanOrEqual(1.75);
      } else if (built.shopId === "seven-evelyn") {
        const cliqq = built.interactables.find((o) => o.userData.interiorId === "sev-cliqq-station");
        expect(cliqq).toBeDefined();
        box.setFromObject(cliqq!);
        box.getSize(size);
        expect(size.y).toBeLessThanOrEqual(1.75);
      } else if (built.shopId === "gym") {
        // Ensure zero vertical steel pillar slices through the center of the Fight Night banner at x=12.5
        let blocksBannerCenter = false;
        built.root.traverse((obj) => {
          if (!(obj instanceof three.Mesh)) return;
          if (Math.abs(obj.position.x - 12.5) < 0.25 && obj.position.z < -6.3) {
            box.setFromObject(obj);
            box.getSize(size);
            if (size.x < 0.5 && size.y > 3.5) blocksBannerCenter = true;
          }
        });
        expect(blocksBannerCenter).toBe(false);
      }
      built.dispose();
    }
    kit.dispose();
  });

  it("keeps outdoor flower stems outside the expanded basketball court footprint", () => {
    stubMinimalCanvasDocument();
    const parent = new three.Group();
    const dummy = new three.Object3D();
    buildInstancedFoliage(three, parent, dummy, 4);
    const mat4 = new three.Matrix4();
    const pos = new three.Vector3();
    const stemInst = parent.children.find(
      (c): c is three.InstancedMesh =>
        c instanceof three.InstancedMesh &&
        c.geometry instanceof three.CylinderGeometry &&
        c.count >= 12,
    );
    expect(stemInst).toBeDefined();
    const cx = to3dX(BASKETBALL_COURT_POS.x);
    const cz = to3dZ(BASKETBALL_COURT_POS.y);
    for (let i = 0; i < stemInst!.count; i += 1) {
      stemInst!.getMatrixAt(i, mat4);
      pos.setFromMatrixPosition(mat4);
      const insideCourt =
        pos.x >= cx - 4.3 && pos.x <= cx + 4.3 && pos.z >= cz - 4.7 && pos.z <= cz + 7.5;
      expect(insideCourt).toBe(false);
    }
    disposeObject3DTree(three, parent);
  });

  it("losslessly merges static meshes with vertex colors while protecting live, named, floor, and hidden nodes", () => {
    const root = new three.Group();
    const boxGeo = new three.BoxGeometry(1, 2, 1);
    const matA = new three.MeshLambertMaterial({ color: "#E11D2E" });
    const matB = new three.MeshLambertMaterial({ color: "#2563EB" });
    const liveMat = new three.MeshStandardMaterial({ color: "#FACC15", emissive: "#FACC15", emissiveIntensity: 0.5 });

    const m1 = new three.Mesh(boxGeo, matA);
    m1.position.set(2, 1, 0);
    m1.castShadow = true;
    const m2 = new three.Mesh(boxGeo, matB);
    m2.position.set(5, 1, 0);
    m2.castShadow = true;
    const liveNode = new three.Mesh(boxGeo, matA);
    liveNode.position.set(8, 1, 0);
    const namedMesh = new three.Mesh(boxGeo, matB);
    namedMesh.name = "avatar-dress-skirt";
    namedMesh.position.set(11, 1, 0);
    const hiddenMesh = new three.Mesh(boxGeo, matA);
    hiddenMesh.visible = false;
    const floorMesh = new three.Mesh(boxGeo, matA);
    floorMesh.userData.isFloor = true;
    const liveMatMesh = new three.Mesh(boxGeo, liveMat);
    liveMatMesh.position.set(14, 1, 0);

    root.add(m1, m2, liveNode, namedMesh, hiddenMesh, floorMesh, liveMatMesh);
    const stats = optimizeStaticSubtree(three, root, {
      liveRoots: new Set<three.Object3D>([liveNode]),
      liveMaterials: new Set<three.Material>([liveMat]),
      keepRootDynamic: true,
      disposeReplaced: false,
    });

    expect(stats.meshesMerged).toBe(2);
    expect(stats.mergedBatches).toBe(1);
    expect(root.matrixAutoUpdate).toBe(true);
    expect(liveNode.parent).toBe(root);
    expect(liveNode.matrixAutoUpdate).toBe(true);
    expect(namedMesh.parent).toBe(root);
    expect(namedMesh.matrixAutoUpdate).toBe(true);
    expect(hiddenMesh.parent).toBe(root);
    expect(hiddenMesh.matrixAutoUpdate).toBe(true);
    expect(floorMesh.parent).toBe(root);
    expect(liveMatMesh.parent).toBe(root);

    const merged = root.children.find(
      (c): c is three.Mesh =>
        c instanceof three.Mesh &&
        !Array.isArray(c.material) &&
        c.material.vertexColors === true,
    );
    expect(merged).toBeDefined();
    expect(merged!.castShadow).toBe(true);
    expect(merged!.matrixAutoUpdate).toBe(false);
    const bb = new three.Box3().setFromObject(merged!);
    expect(bb.min.x).toBeCloseTo(1.5, 4);
    expect(bb.max.x).toBeCloseTo(5.5, 4);
    expect(bb.max.y).toBeCloseTo(2.0, 4);

    disposeObject3DTree(three, root);
    boxGeo.dispose();
    matA.dispose();
    matB.dispose();
    liveMat.dispose();
  });

  it("omits hidden highOnly roaming motorcycles & TODA tricycles from collision obstacles in eco and potato modes", () => {
    stubMinimalCanvasDocument();
    const parent = new three.Group();
    const balancedGroup = new three.Group();
    const mats = createDistrictMaterials(three);
    const jeepRig = buildPhilippineJeepneyRig(three, mats, "bayan-blue", 1, true);
    parent.add(jeepRig.group);
    const traffic = buildTownTraffic(three, parent, balancedGroup, jeepRig, mats, createHitProxyKit(three), 1);

    traffic.animate(1, 0.016, "high", false, 0, 0);
    expect(traffic.getRoamingMotoObstacles().length).toBe(12);

    traffic.animate(1.1, 0.016, "eco", false, 0, 0);
    expect(traffic.getRoamingMotoObstacles().length).toBe(8);

    traffic.animate(1.2, 0.016, "potato", false, 0, 0);
    expect(traffic.getRoamingMotoObstacles().length).toBe(0);

    // Live Jeepney livery switcher cycles cleanly across all 4 PH skins without throwing
    const seen = new Set<string>([traffic.getJeepneyState().liveryLabel]);
    for (let i = 0; i < JEEPNEY_LIVERIES.length; i += 1) {
      seen.add(traffic.cycleJeepneyLivery().liveryLabel);
    }
    expect(seen.size).toBe(JEEPNEY_LIVERIES.length);

    // Sculpted PH TODA Tricycle builds cleanly with sidecar & synced 3rd wheel
    const trike = buildTricycleMesh(three, createShowcaseMotorcycleSpec("tricycle", 0), true, 1);
    expect(trike.rearWheel.children.length).toBeGreaterThanOrEqual(2);
    disposeObject3DTree(three, trike.group);

    disposeObject3DTree(three, parent);
    disposeObject3DTree(three, balancedGroup);
    jeepRig.headlightMat.dispose();
    jeepRig.taillightMat.dispose();
  });

  it("omits the green online presence dot on NPC nameplates while preserving it for real teammates", () => {
    const createMockEl = (tag: string) => {
      const el = {
        tagName: tag.toUpperCase(),
        className: "",
        textContent: "",
        style: {} as Record<string, string>,
        children: [] as unknown[],
        appendChild(child: unknown) {
          this.children.push(child);
          return child;
        },
        remove() {},
      };
      return el;
    };
    const mockHost = createMockEl("div");
    (globalThis as unknown as { document: unknown }).document = {
      createElement: (tag: string) =>
        tag === "canvas" ? { width: 0, height: 0, getContext: () => null } : createMockEl(tag),
    };

    const kit = createAvatarSharedKit(three);
    const parent = new three.Group();
    const townNpcs = buildTownNpcs(three, parent, kit);
    const npcLabels: LabelAnchorData[] = [];
    // Query near Officer Marco's home position so at least one NPC label is emitted
    townNpcs.appendLabels(npcLabels, Date.now(), to3dX(1600), to3dZ(1480));
    expect(npcLabels.length).toBeGreaterThan(0);
    expect(npcLabels.every((l) => l.isNpc === true && l.isOnline === false)).toBe(true);

    const projector = new WorldLabelProjector(mockHost as unknown as HTMLDivElement);
    const camera = new three.PerspectiveCamera(45, 16 / 9, 0.1, 200);
    camera.position.set(0, 10, 14);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);
    camera.updateProjectionMatrix();

    projector.sync(three, camera, 1280, 720, [
      {
        id: "npc-test",
        worldX: 0,
        worldY: 2,
        worldZ: 0,
        firstName: "Officer Marco",
        avatarUrl: null,
        isSelf: false,
        isOnline: false,
        isClockedIn: false,
        isNpc: true,
        chatText: null,
        emote: null,
      },
      {
        id: "human-test",
        worldX: 2,
        worldY: 2,
        worldZ: 0,
        firstName: "Kurt",
        avatarUrl: null,
        isSelf: false,
        isOnline: true,
        isClockedIn: false,
        chatText: null,
        emote: null,
      },
    ]);

    const npcNode = mockHost.children[0] as { children: Array<{ children: Array<{ style: Record<string, string> }> }> };
    const humanNode = mockHost.children[1] as { children: Array<{ children: Array<{ style: Record<string, string> }> }> };
    const npcDot = npcNode.children[2]!.children[0]!;
    const humanDot = humanNode.children[2]!.children[0]!;
    expect(npcDot.style.display).toBe("none");
    expect(humanDot.style.display).not.toBe("none");
    expect(humanDot.style.backgroundColor).toBe("#22C55E");

    projector.dispose();
    townNpcs.dispose();
    kit.dispose();
    disposeObject3DTree(three, parent);
  });

  it("builds the organized Philippine Urban Streetscape with unobstructed Studio promenade, 5 street vendors, readable signs, and valid 1:1 hitboxes", () => {
    stubMinimalCanvasDocument();
    const parent = new three.Group();
    const balancedGroup = new three.Group();
    const dummy = new three.Object3D();
    const village = buildFilipinoAcnhVillage(three, parent, balancedGroup, dummy, createHitProxyKit(three), 4);

    const vendorIds = new Set(village.interactables.map((o) => String(o.userData.interactId)));
    expect(vendorIds).toEqual(
      new Set(["sari-sari", "fishball-cart", "taho-cart", "sorbetes-cart", "empanada-cart"]),
    );

    village.applySky(getSkyPalette("day"));
    village.applySky(getSkyPalette("night"));
    village.setQuality("high");
    village.animate(1.5, "high", false);
    village.setQuality("potato");
    village.animate(2.0, "potato", false);

    const boxes = buildFilipinoAcnhHitboxes();
    expect(boxes.length).toBeGreaterThanOrEqual(24);
    // Studio Front Entry Walk (x=1600, y=720..880) stays 100% unobstructed (Barangay Arch removed!)
    const walk = resolveCircleHitboxes(
      1600,
      730,
      0,
      140,
      15,
      boxes,
      OUTDOOR_WORLD_BOUNDS,
    );
    expect(walk.x).toBeCloseTo(1600, 1);
    expect(walk.y).toBeCloseTo(870, 1);

    // Every single-sided PH street sign faces cleanly toward camera/street (never backwards rotY ~ PI) & stays outside Staff Parking
    for (const sign of PH_STREET_SIGN_SPECS) {
      expect(Math.abs(sign.rotY)).toBeLessThanOrEqual(Math.PI * 0.55);
      const insideParking = sign.x >= 630 && sign.x <= 930 && sign.y >= 430 && sign.y <= 730;
      expect(insideParking).toBe(false);
    }

    // Manong's Taho sits strictly inside the Bayan Terminal concrete pad (940..1320, 1320..2200)
    expect(TAHO_CART_POS.x).toBeGreaterThan(970);
    expect(TAHO_CART_POS.x).toBeLessThan(1290);
    expect(TAHO_CART_POS.y).toBeGreaterThan(1340);
    expect(TAHO_CART_POS.y).toBeLessThan(2180);

    // Reorganized lights & signs never crowd each other (< 60px apart)
    const streetPoles = [
      ...POSTE_COORDS.map((p) => ({ x: p.x, y: p.y })),
      ...VINTAGE_LAMP_COORDS.map((l) => ({ x: l.x, y: l.y })),
      ...TRAFFIC_SIGN_SPECS.map((s) => ({ x: s.x, y: s.y })),
      ...PH_STREET_SIGN_SPECS.map((s) => ({ x: s.x, y: s.y })),
    ];
    for (let i = 0; i < streetPoles.length; i += 1) {
      for (let j = i + 1; j < streetPoles.length; j += 1) {
        const d = Math.hypot(
          streetPoles[i]!.x - streetPoles[j]!.x,
          streetPoles[i]!.y - streetPoles[j]!.y,
        );
        expect(d).toBeGreaterThanOrEqual(60);
      }
    }

    disposeObject3DTree(three, parent);
    disposeObject3DTree(three, balancedGroup);
  });

  it("detaches avatar rigs before shop disposal so shared AvatarSharedKit GPU buffers survive shop exits", () => {
    stubMinimalCanvasDocument();
    const kit = createAvatarSharedKit(three);
    let headGeoDisposed = false;
    kit.headGeo.addEventListener("dispose", () => { headGeoDisposed = true; });

    const shopRoot = new three.Group();
    const rig = createThreeAvatarRig(three, kit, {
      shirtColor: "#2563EB",
      skinColor: "#F1C27D",
      accessory: "none",
    });
    shopRoot.add(rig.root);

    // Exiting a shop disposes NPC rigs first, then disposes the shop tree
    rig.dispose();
    expect(rig.root.parent).toBeNull();
    disposeObject3DTree(three, shopRoot);
    expect(headGeoDisposed).toBe(false);

    // disposeObject3DTree also cleans up LineSegments and Sprite resources
    const vfxGroup = new three.Group();
    const lineGeo = new three.BufferGeometry();
    const lineMat = new three.LineBasicMaterial();
    let lineGeoDisposed = false;
    let spriteMatDisposed = false;
    lineGeo.addEventListener("dispose", () => { lineGeoDisposed = true; });
    const spriteMat = new three.SpriteMaterial();
    spriteMat.addEventListener("dispose", () => { spriteMatDisposed = true; });
    vfxGroup.add(new three.LineSegments(lineGeo, lineMat), new three.Sprite(spriteMat));
    disposeObject3DTree(three, vfxGroup);
    expect(lineGeoDisposed).toBe(true);
    expect(spriteMatDisposed).toBe(true);

    kit.dispose();
  });

  it("keeps sculpted Jeepney, Motorcycles, Tricycle, Postes & Road Props within strict draw-call and geometry invariants", () => {
    stubMinimalCanvasDocument();
    const countDrawCalls = (root: three.Object3D): number => {
      let draws = 0;
      root.traverse((obj) => {
        if (!obj.visible) return;
        if (obj instanceof three.Mesh || obj instanceof three.LineSegments) {
          if (Array.isArray(obj.material)) draws += obj.material.length;
          else if (obj.material.visible) draws += 1;
        }
      });
      return draws;
    };

    // 1. Curved motorcycle windscreen bulges cleanly forward (+Z) with finite vertices
    const screenGeo = createCurvedWindscreenGeometry(three, 0.36, 0.42, 0.09);
    screenGeo.computeBoundingBox();
    expect(screenGeo.boundingBox!.max.z).toBeGreaterThan(0.06);
    expect(Array.from(screenGeo.getAttribute("position").array).every(Number.isFinite)).toBe(true);
    screenGeo.dispose();

    // 2. Shared vehicle texture cache + sculpted Jeepney draw-call budget (tightened after sculpting & batching!)
    const mats = createDistrictMaterials(three);
    const texCache = createVehicleSharedTextureCache(three, 4);
    const liveJeep = buildPhilippineJeepneyRig(three, mats, "bayan-blue", 4, true, texCache);
    const aiJeep = buildPhilippineJeepneyRig(three, mats, "patok-chrome", 4, false, texCache);
    expect(countDrawCalls(liveJeep.group)).toBeLessThanOrEqual(17);
    expect(countDrawCalls(aiJeep.group)).toBeLessThanOrEqual(16);
    // Live skin switch updates cache and livery without error
    liveJeep.applyLivery?.("fiesta-gold");
    expect(liveJeep.getLiveryId?.()).toBe("fiesta-gold");
    expect(texCache.sideArtByLivery.has("fiesta-gold")).toBe(true);

    // 3. Sculpted PH Motorcycles + TODA Tricycle draw-call budgets (tightened after sculpting & batching!)
    const pcx = buildMotorcycleMesh(three, createShowcaseMotorcycleSpec("pcx", 0), false, 4, texCache);
    const sport = buildMotorcycleMesh(three, createShowcaseMotorcycleSpec("sportsbike", 0), true, 4, texCache);
    const trike = buildTricycleMesh(three, createShowcaseMotorcycleSpec("tricycle", 0), true, 4, texCache);
    expect(countDrawCalls(pcx.group)).toBeLessThanOrEqual(18);
    expect(countDrawCalls(sport.group)).toBeLessThanOrEqual(16);
    expect(countDrawCalls(trike.group)).toBeLessThanOrEqual(17);
    expect(trike.rearWheel.children.length).toBeGreaterThanOrEqual(2);

    // 3b. polygonOffset vertex-color batching, makeBatchableSignBox, and enableInstancedFrustumCulling
    const poRoot = new three.Group();
    const poMatA = new three.MeshLambertMaterial({ color: "#EF4444", polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const poMatB = new three.MeshLambertMaterial({ color: "#FACC15", polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    poRoot.add(new three.Mesh(new three.PlaneGeometry(2, 1), poMatA), new three.Mesh(new three.PlaneGeometry(2, 1), poMatB));
    const signBox = makeBatchableSignBox(three, 2, 1, 0.2, new three.CanvasTexture(document.createElement("canvas")), new three.MeshLambertMaterial({ color: "#1E293B" }));
    const signHost = new three.Group();
    signHost.add(signBox, new three.Mesh(new three.BoxGeometry(1, 1, 1), new three.MeshLambertMaterial({ color: "#334155" })));
    const poStats = optimizeStaticSubtree(three, poRoot, { disposeReplaced: true });
    expect(poStats.meshesMerged).toBe(2);
    expect(poStats.mergedBatches).toBe(1);
    const signStats = optimizeStaticSubtree(three, signHost, { disposeReplaced: true });
    expect(signStats.meshesMerged).toBe(2);
    expect(countDrawCalls(signHost)).toBe(2); // 1 merged housing + 1 textured face (not 3!)
    const instTest = new three.InstancedMesh(new three.BoxGeometry(1, 1, 1), new three.MeshLambertMaterial(), 2);
    instTest.setMatrixAt(0, new three.Matrix4().makeTranslation(0, 0, 0));
    instTest.setMatrixAt(1, new three.Matrix4().makeTranslation(10, 0, 0));
    instTest.instanceMatrix.needsUpdate = true;
    instTest.frustumCulled = false;
    enableInstancedFrustumCulling(instTest);
    expect(instTest.frustumCulled).toBe(true);
    expect(instTest.boundingSphere).not.toBeNull();
    expect(instTest.boundingSphere!.radius).toBeGreaterThan(4.5);
    disposeObject3DTree(three, poRoot);
    disposeObject3DTree(three, signHost);
    instTest.geometry.dispose();
    (instTest.material as three.Material).dispose();
    instTest.dispose();

    // 4. Road props (parabolic 1-draw humps + 3-draw atlased signs) & Postes (1-draw atlased flyers)
    const roadParent = new three.Group();
    const roadBalanced = new three.Group();
    const dummy = new three.Object3D();
    buildPhUrbanRoadProps(three, roadParent, roadBalanced, dummy, 4);
    // Curbs (2) + Parabolic humps (1) + Footed poles (1) + Sign backplates (1) + Atlased sign faces (1) = 6 draws!
    expect(countDrawCalls(roadParent)).toBe(6);
    // Storm-drain grates = 1 draw on balancedGroup
    expect(countDrawCalls(roadBalanced)).toBe(1);

    const posteParent = new three.Group();
    const posteBalanced = new three.Group();
    buildStreetPostes(three, posteParent, posteBalanced, dummy, 4);
    // Balanced poste details: transformer (1) + napBox (1) + cableCoils (1) + 1-draw atlased flyers (1) + wires (1) = 5 draws!
    expect(countDrawCalls(posteBalanced)).toBe(5);

    disposeObject3DTree(three, liveJeep.group);
    disposeObject3DTree(three, aiJeep.group);
    disposeObject3DTree(three, pcx.group);
    disposeObject3DTree(three, sport.group);
    disposeObject3DTree(three, trike.group);
    disposeObject3DTree(three, roadParent);
    disposeObject3DTree(three, roadBalanced);
    disposeObject3DTree(three, posteParent);
    disposeObject3DTree(three, posteBalanced);
  });

  it("supports live per-user 3D desk customization across all finishes, companions, lamps, and wallpapers within draw budget", () => {
    stubMinimalCanvasDocument();
    const members = [
      {
        id: "u1",
        fullName: "Kurt Acosta",
        firstName: "Kurt",
        avatarUrl: null,
        headline: "Fullstack Intern",
        role: "admin" as const,
        totalRenderedHours: 320,
        requiredHours: 486,
        percentComplete: 65.8,
        deskTier: 3 as const,
        shiftStatus: "clocked_in" as const,
        todayTimeIn: "08:00",
        todayTimeOut: null,
        todayBreakMinutes: 60,
        todayDayStatus: "regular" as const,
        todayRenderedHours: 0,
        todaySummary: "",
        loggedDaysCount: 40,
        preferredDeskIndex: 0,
        deskStyle: {
          woodFinish: "walnut" as const,
          chairColor: "#C26D53",
          matColor: "#4A362C",
          rgbColor: "#F59E0B",
          wallpaper: "sunset" as const,
          deskPet: "cat-fig" as const,
          lampStyle: "orb" as const,
          nameplateTag: "LEAD DEV",
        },
      },
      {
        id: "u2",
        fullName: "Ana Santos",
        firstName: "Ana",
        avatarUrl: null,
        headline: "UI Intern",
        role: "member" as const,
        totalRenderedHours: 18,
        requiredHours: 486,
        percentComplete: 3.7,
        deskTier: 0 as const,
        shiftStatus: "offline" as const,
        todayTimeIn: null,
        todayTimeOut: null,
        todayBreakMinutes: 60,
        todayDayStatus: "regular" as const,
        todayRenderedHours: 0,
        todaySummary: "",
        loggedDaysCount: 2,
        preferredDeskIndex: 1,
        deskStyle: null,
      },
    ];
    const desks = buildDeskSlots(members);
    const memberById = new Map(members.map((m) => [m.id, m]));
    const parent = new three.Group();
    const built = buildThreeDesks(three, parent, desks, memberById);

    // Live swap across companions, lamps, finishes, wallpapers & nameplate without throwing or leaking
    for (const [pet, lamp, finish, wp] of [
      ["duck", "neon-bar", "slate", "terminal"],
      ["matcha", "banker", "birch", "ocean"],
      ["globe", "none", "sakura", "lofi"],
      ["cactus", "orb", "oak", "code"],
    ] as const) {
      built.updateDeskStyle(
        "u1",
        {
          woodFinish: finish,
          chairColor: "#2563EB",
          matColor: "#1E3A5F",
          rgbColor: "#34D399",
          wallpaper: wp,
          deskPet: pet,
          lampStyle: lamp,
          nameplateTag: pet.toUpperCase(),
        },
        "clocked_in",
      );
    }
    built.updateDeskStatus("u2", "completed");

    // Interactive desk showcase center, boop trigger & cute per-frame animations
    const center = built.getDeskCenter3d("u1");
    expect(center).not.toBeNull();
    const boopFx = built.boopDesk("u1");
    expect(boopFx).not.toBeNull();
    expect(boopFx!.sparkCount).toBeGreaterThanOrEqual(10);
    // Step animation through pop-in + chair 360° swivel + reduced-motion reset
    for (let step = 0; step < 12; step += 1) {
      built.animate(1 + step * 0.05, 0.05, false, false, "u1");
    }
    built.animate(2, 0.05, true, false, "u1");

    // Elastic pop-in scale overshoots past 1.0 near peak and settles cleanly to 1.0
    expect(evalElasticPopScale(0.2, 0.52)).toBeGreaterThan(1.0);
    expect(evalElasticPopScale(0.52, 0.52)).toBe(1);

    // Close-up desk showcase camera frames desk on left on desktop, upper half on portrait, all 4 presets finite
    const camOut = createDeskShowcaseCameraOut();
    const presets: readonly DeskShowcasePreset[] = ["hero", "item", "chair", "top"];
    for (const preset of presets) {
      const desktop = computeDeskShowcaseCameraInto(camOut, center!.cx, center!.cz, preset, 0.25, 0.1, 16 / 9);
      const desktopFov = desktop.fov;
      expect(Number.isFinite(desktop.camX) && Number.isFinite(desktop.camY) && Number.isFinite(desktop.camZ)).toBe(true);
      expect(desktop.camY).toBeGreaterThan(0.8);
      // Desktop split shifts lookX slightly right of desk so desk renders cleanly in open left area
      if (preset === "hero") expect(desktop.lookX).toBeGreaterThan(center!.cx);
      const mobile = computeDeskShowcaseCameraInto(camOut, center!.cx, center!.cz, preset, 0, 0, 390 / 844);
      expect(mobile.fov).toBeGreaterThan(desktopFov);
    }

    let draws = 0;
    parent.traverse((obj) => {
      if (!obj.visible || !(obj instanceof three.Mesh)) return;
      if (Array.isArray(obj.material)) draws += obj.material.length;
      else if (obj.material.visible) draws += 1;
    });
    expect(draws).toBeLessThanOrEqual(85);
    expect(built.interactables.length).toBe(2);
    disposeObject3DTree(three, parent);
  });

  it("keeps all *-anchors.ts files pure data with zero circular runtime imports", () => {
    const worldDir = path.resolve(process.cwd(), "src", "lib", "world");
    const anchorFiles: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.name.endsWith("-anchors.ts")) anchorFiles.push(full);
      }
    };
    walk(worldDir);
    expect(anchorFiles.length).toBeGreaterThanOrEqual(3);

    const runtimeImportRe = /^\s*import\s+(?!type\b).*from\s+["']([^"']+)["']/gm;
    for (const file of anchorFiles) {
      const src = fs.readFileSync(file, "utf8");
      for (const match of src.matchAll(runtimeImportRe)) {
        const spec = match[1] ?? "";
        if (spec.endsWith("-anchors")) continue;
        expect(
          /(?:^|\/)(?:layout|three-room|three-outdoors|three-town-shops)(?:$|\/)|builder|^three$/.test(spec),
          `${path.relative(worldDir, file)} must not runtime-import "${spec}"`,
        ).toBe(false);
      }
    }
  });

  it("keeps sculpted vehicles finite (zero NaN vertices) and ground-flush (no sunken wheels)", () => {
    stubMinimalCanvasDocument();
    const mats = createDistrictMaterials(three);
    const texCache = createVehicleSharedTextureCache(three, 4);
    const rigs: Array<{ name: string; root: three.Object3D }> = [
      { name: "jeepney", root: buildPhilippineJeepneyRig(three, mats, "bayan-blue", 4, true, texCache).group },
      { name: "pcx", root: buildMotorcycleMesh(three, createShowcaseMotorcycleSpec("pcx", 0), false, 4, texCache).group },
      { name: "sport", root: buildMotorcycleMesh(three, createShowcaseMotorcycleSpec("sportsbike", 0), true, 4, texCache).group },
      { name: "trike", root: buildTricycleMesh(three, createShowcaseMotorcycleSpec("tricycle", 0), true, 4, texCache).group },
    ];

    const box = new three.Box3();
    for (const { name, root } of rigs) {
      root.updateMatrixWorld(true);
      box.setFromObject(root);
      expect(Number.isFinite(box.min.y) && Number.isFinite(box.max.y), `${name} finite bbox`).toBe(true);
      expect(box.min.y, `${name} sunken below ground (min.y=${box.min.y})`).toBeGreaterThanOrEqual(-0.08);
      root.traverse((obj) => {
        if (!(obj instanceof three.Mesh)) return;
        const pos = obj.geometry.getAttribute("position");
        if (!pos) return;
        const arr = pos.array;
        const badIdx = findNonFiniteIndex(arr);
        expect(badIdx, `${name} finite vertex`).toBe(-1);
      });
      disposeObject3DTree(three, root);
    }
  });

  it("defers ambient roaming traffic cleanly at boot and keeps Studio + NPC shadow draw budgets tight", () => {
    stubMinimalCanvasDocument();
    const mats = createDistrictMaterials(three);
    const parent = new three.Group();
    const balancedGroup = new three.Group();
    const jeepRig = buildPhilippineJeepneyRig(three, mats, "bayan-blue", 1, true);
    parent.add(jeepRig.group);
    const deferred = buildTownTraffic(three, parent, balancedGroup, jeepRig, mats, createHitProxyKit(three), 1, undefined, true);
    expect(deferred.getRoamingMotoObstacles().length).toBe(0);
    expect(deferred.getExtraJeepObstacles().length).toBe(0);
    // Potato never builds deferred roaming AI vehicles
    deferred.animate(3.0, 0.016, "potato", false, 0, 0);
    expect(deferred.getRoamingMotoObstacles().length).toBe(0);
    expect(deferred.getExtraJeepObstacles().length).toBe(0);
    // Balanced progressively streams roaming vehicles after arrival window
    for (let i = 0; i < 6; i += 1) {
      deferred.animate(2.5 + i * 0.2, 0.02, "balanced", false, 0, 0);
    }
    expect(deferred.getExtraJeepObstacles().length + deferred.getRoamingMotoObstacles().length).toBeGreaterThan(0);

    // OJT Studio draw-call ceiling (after batching 6 multi-material carpets & signboards)
    const roomParent = new three.Group();
    buildThreeOfficeRoom(three, roomParent, [], false, 4);
    let roomDraws = 0;
    roomParent.traverse((o) => {
      if (!o.visible || !(o instanceof three.Mesh)) return;
      if (Array.isArray(o.material)) roomDraws += o.material.length;
      else if (o.material.visible) roomDraws += 1;
    });
    expect(roomDraws).toBeLessThanOrEqual(105);

    // Town NPCs cast shadows from torso + head only (<= 20 shadow draws across all 8 NPCs)
    const kit = createAvatarSharedKit(three);
    const npcParent = new three.Group();
    const npcs = buildTownNpcs(three, npcParent, kit);
    let npcShadowDraws = 0;
    npcParent.traverse((o) => {
      if (o instanceof three.Mesh && o.castShadow) npcShadowDraws += 1;
    });
    expect(npcShadowDraws).toBeLessThanOrEqual(20);
    npcs.initVisibility(0, -10, "potato");
    expect(npcParent.children.some((c) => !c.visible)).toBe(true);

    npcs.dispose();
    kit.dispose();
    disposeObject3DTree(three, roomParent);
    disposeObject3DTree(three, parent);
    disposeObject3DTree(three, balancedGroup);
    jeepRig.headlightMat.dispose();
    jeepRig.taillightMat.dispose();
  });

  it("emits linear bump maps, sRGB detail maps, and finite ground-flush sculpted campus sedan geometry", () => {
    stubMinimalCanvasDocument();
    for (const bump of [
      createAsphaltBumpTexture(three, 4),
      createCobbleBumpTexture(three, 4),
      createWoodPlankBumpTexture(three, 7, 4, 4),
      createConcretePadBumpTexture(three, 3, 5, 4),
    ]) {
      expect(bump.colorSpace).toBe(three.NoColorSpace);
      bump.dispose();
    }
    const leafTex = createCanopyLeafTexture(three, 4);
    expect(leafTex.colorSpace).toBe(three.SRGBColorSpace);
    leafTex.dispose();

    const mats = createDistrictMaterials(three);
    const sedan = buildCampusParkedSedan(three, mats, 0, 0);
    sedan.updateMatrixWorld(true);
    const box = new three.Box3().setFromObject(sedan);
    expect(box.min.y).toBeGreaterThanOrEqual(-0.02);
    expect(box.max.y).toBeGreaterThan(1.1);
    disposeObject3DTree(three, sedan);
  });

  it("builds all 4 full-tile shop compounds cleanly within draw budget and keeps doors, NPCs & bikes unblocked", () => {
    stubMinimalCanvasDocument();
    const shopsParent = new three.Group();
    const handles = buildThreeTownShops(three, shopsParent, 4);
    expect(handles.interactables.length).toBe(4);
    expect(handles.mascotBees.length).toBe(1);
    expect(handles.gymFanBlades.length).toBe(1);

    let draws = 0;
    shopsParent.traverse((obj) => {
      if (!obj.visible || !(obj instanceof three.Mesh)) return;
      const pos = obj.geometry.getAttribute("position");
      if (pos) expect(findNonFiniteIndex(pos.array)).toBe(-1);
      if (Array.isArray(obj.material)) draws += obj.material.length;
      else if (obj.material.visible) draws += 1;
    });
    expect(draws).toBeLessThanOrEqual(130);

    const hitboxes = buildWorldHitboxes([]);
    const checkClear = (wx: number, wy: number, label: string) => {
      const moved = resolveCircleHitboxes(wx, wy, 0, 0, 12, hitboxes, OUTDOOR_WORLD_BOUNDS);
      const disp = Math.hypot(moved.x - wx, moved.y - wy);
      expect(disp, `${label} at (${wx},${wy}) collided (disp=${disp.toFixed(1)})`).toBeLessThan(2);
    };

    for (const id of ["jabili", "starsbak", "seven-evelyn", "gym"] as const) {
      const zone = WORLD_ZONES.find((z) => z.id === id)!;
      checkClear(zone.interactPoint.x, zone.interactPoint.y, `shop door ${id}`);
    }
    for (const npcId of ["tricia-jabili", "kenji-coffee", "jessa-gym"] as const) {
      const npc = TOWN_NPC_SPECS.find((n) => n.id === npcId)!;
      checkClear(npc.homeWx, npc.homeWy, `npc ${npcId}`);
    }
    const sevBike = MOTO_BAY_STALLS.find((b) => b.id === "bike-sev-aerox")!;
    checkClear(sevBike.wx, sevBike.wy, "bike-sev-aerox");

    disposeObject3DTree(three, shopsParent);
  });
});
