import type * as THREE from "three";
import {
  makeGpItemBoxTex,
  makeGpJumpRampTex,
  makeGpOilSlickTex,
} from "@/lib/world/outdoors/karting-gp-textures";
import type { KartTrackSpec } from "@/lib/world/vehicles/kart-gp-tracks";
import { MAX_KART_BANANAS, MAX_KART_SHELLS } from "@/lib/world/vehicles/kart-items";
import type { KartRaceLiveFrame } from "@/lib/world/vehicles/kart-physics";

export interface GpTrackPropsController {
  readonly syncFrame: (frame: KartRaceLiveFrame) => void;
}

/** Adds static 3D Jump Ramps & Glossy Oil Slick decals for any of the 6 GP tracks before batching. */
export function addGpStaticObstacles(
  three: typeof THREE,
  staticGroup: THREE.Group,
  track: KartTrackSpec,
  anisotropy: number,
): void {
  const rampShape = new three.Shape();
  rampShape.moveTo(-2.3, 0);
  rampShape.lineTo(2.3, 0);
  rampShape.lineTo(2.3, 0.88);
  rampShape.closePath();
  const rampWedgeGeo = new three.ExtrudeGeometry(rampShape, { depth: 3.3, bevelEnabled: false });
  rampWedgeGeo.translate(0, 0, -1.65);
  rampWedgeGeo.rotateY(-Math.PI / 2);

  const rampSideMat = new three.MeshLambertMaterial({ color: "#EA580C" });
  const rampDeckMat = new three.MeshStandardMaterial({
    map: makeGpJumpRampTex(three, anisotropy),
    roughness: 0.45,
    metalness: 0.12,
    emissive: "#F59E0B",
    emissiveIntensity: 0.18,
  });
  const railMat = new three.MeshLambertMaterial({ color: "#F8FAFC" });
  const deckGeo = new three.PlaneGeometry(3.25, 4.68);

  for (const ramp of track.jumpRamps) {
    const g = new three.Group();
    g.position.set(ramp.x, 0.032, ramp.z);
    g.rotation.y = ramp.yaw;
    const base = new three.Mesh(rampWedgeGeo, rampSideMat);
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);
    const deck = new three.Mesh(deckGeo, rampDeckMat);
    deck.position.set(0, 0.46, 0);
    deck.rotation.x = -Math.PI / 2 - Math.atan2(0.88, 4.6);
    g.add(deck);
    for (const sx of [-1.68, 1.68] as const) {
      const rail = new three.Mesh(new three.BoxGeometry(0.14, 0.24, 4.65), railMat);
      rail.position.set(sx, 0.56, 0);
      rail.rotation.x = -Math.atan2(0.88, 4.6);
      g.add(rail);
    }
    staticGroup.add(g);
  }

  const oilMat = new three.MeshStandardMaterial({
    map: makeGpOilSlickTex(three, anisotropy),
    transparent: true,
    roughness: 0.12,
    metalness: 0.35,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  for (const oil of track.oilSlicks) {
    const patch = new three.Mesh(new three.CircleGeometry(oil.radius, 18), oilMat);
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(oil.x, 0.048, oil.z);
    staticGroup.add(patch);
  }
}

/** Instanced biome landmarks around the perimeter (2–3 draw calls per biome, cleanly hidden on Potato). */
export function buildBiomePerimeterScenery(
  three: typeof THREE,
  parent: THREE.Group,
  track: KartTrackSpec,
  dummy: THREE.Object3D,
): THREE.Group {
  const group = new three.Group();
  const coords: Array<readonly [number, number, number]> = [];
  for (let i = 0; i < 64; i += 1) {
    const a = (i / 64) * Math.PI * 2;
    const r = i % 2 === 0 ? 1.04 : 1.18;
    const x = -22 + Math.cos(a) * 194 * r;
    const z = 4 + Math.sin(a) * 172 * r;
    const nearTrap = track.gravelTraps.some((g) => Math.hypot(x - g.x, z - g.z) < Math.max(g.w, g.d) * 0.65 + 5);
    const nearTrack = track.splinePoints.some((p) => Math.hypot(x - p.x, z - p.z) < 16);
    if (nearTrap || nearTrack) continue;
    coords.push([x, z, 0.92 + (i % 4) * 0.18]);
  }
  const n = Math.max(1, coords.length);

  if (track.biome === "coastal") {
    // Tropical Palm Trees + turquoise Manila Bay horizon water strip on West coast
    const trunks = new three.InstancedMesh(new three.CylinderGeometry(0.18, 0.32, 5.4, 7), new three.MeshLambertMaterial({ color: "#8D5B34" }), n);
    const fronds = new three.InstancedMesh(new three.ConeGeometry(2.8, 1.35, 6), new three.MeshLambertMaterial({ color: "#22A06B" }), n);
    trunks.frustumCulled = false; fronds.frustumCulled = false;
    coords.forEach(([x, z, sc], i) => {
      dummy.position.set(x, 2.7 * sc, z); dummy.rotation.set(0.12, i * 1.3, 0.08); dummy.scale.setScalar(sc); dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x + 0.35 * sc, 5.5 * sc, z + 0.25 * sc); dummy.rotation.set(0, i * 0.9, 0); dummy.updateMatrix();
      fronds.setMatrixAt(i, dummy.matrix);
    });
    trunks.instanceMatrix.needsUpdate = true; fronds.instanceMatrix.needsUpdate = true;
    const bayWater = new three.Mesh(
      new three.PlaneGeometry(240, 720),
      new three.MeshStandardMaterial({ color: "#0EA5E9", roughness: 0.22, metalness: 0.28 }),
    );
    bayWater.rotation.x = -Math.PI / 2;
    bayWater.position.set(-305, 0.05, 0);
    group.add(trunks, fronds, bayWater);
  } else if (track.biome === "neon") {
    // Cyberpunk BGC Skyline Monoliths + Glowing Cyan/Magenta Roof Caps
    const towers = new three.InstancedMesh(new three.BoxGeometry(8.5, 24, 8.5), new three.MeshLambertMaterial({ color: "#1E293B" }), n);
    const caps = new three.InstancedMesh(new three.BoxGeometry(8.7, 0.75, 8.7), new three.MeshBasicMaterial({ color: "#FFFFFF" }), n);
    towers.frustumCulled = false; caps.frustumCulled = false;
    const cyan = new three.Color("#38BDF8"); const pink = new three.Color("#F472B6");
    coords.forEach(([x, z, sc], i) => {
      const h = (0.7 + (i % 5) * 0.38) * sc;
      dummy.position.set(x, 12 * h, z); dummy.rotation.set(0, (i % 2) * 0.4, 0); dummy.scale.set(sc, h, sc); dummy.updateMatrix();
      towers.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, 24 * h + 0.35, z); dummy.scale.set(sc, 1, sc); dummy.updateMatrix();
      caps.setMatrixAt(i, dummy.matrix);
      caps.setColorAt(i, i % 2 === 0 ? cyan : pink);
    });
    towers.instanceMatrix.needsUpdate = true; caps.instanceMatrix.needsUpdate = true;
    if (caps.instanceColor) caps.instanceColor.needsUpdate = true;
    group.add(towers, caps);
  } else if (track.biome === "volcano") {
    // Jagged Obsidian Volcanic Spires + Glowing Magma Base Rings
    const spires = new three.InstancedMesh(new three.ConeGeometry(3.8, 12.5, 5), new three.MeshLambertMaterial({ color: "#292328" }), n);
    const glow = new three.InstancedMesh(new three.RingGeometry(3.4, 4.6, 10), new three.MeshBasicMaterial({ color: "#F97316", side: three.DoubleSide }), n);
    spires.frustumCulled = false; glow.frustumCulled = false;
    coords.forEach(([x, z, sc], i) => {
      const h = (0.85 + (i % 4) * 0.32) * sc;
      dummy.position.set(x, 6.2 * h, z); dummy.rotation.set(0, i * 1.1, 0); dummy.scale.set(sc, h, sc); dummy.updateMatrix();
      spires.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, 0.06, z); dummy.rotation.set(-Math.PI / 2, 0, 0); dummy.scale.setScalar(sc); dummy.updateMatrix();
      glow.setMatrixAt(i, dummy.matrix);
    });
    spires.instanceMatrix.needsUpdate = true; glow.instanceMatrix.needsUpdate = true;
    group.add(spires, glow);
  } else if (track.biome === "heritage") {
    // Spanish-era Intramuros Stone Bastion Towers & Terracotta Roofs
    const walls = new three.InstancedMesh(new three.BoxGeometry(5.2, 6.6, 5.2), new three.MeshLambertMaterial({ color: "#D6C5A8" }), n);
    const roofs = new three.InstancedMesh(new three.ConeGeometry(4.2, 2.8, 4), new three.MeshLambertMaterial({ color: "#B94A32" }), n);
    walls.frustumCulled = false; roofs.frustumCulled = false;
    coords.forEach(([x, z, sc], i) => {
      dummy.position.set(x, 3.3 * sc, z); dummy.rotation.set(0, Math.PI / 4 + (i % 2) * 0.25, 0); dummy.scale.setScalar(sc); dummy.updateMatrix();
      walls.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, 7.9 * sc, z); dummy.updateMatrix();
      roofs.setMatrixAt(i, dummy.matrix);
    });
    walls.instanceMatrix.needsUpdate = true; roofs.instanceMatrix.needsUpdate = true;
    group.add(walls, roofs);
  } else {
    // Meadow & Cordillera Pine Touge (taller dark Benguet pines on touge)
    const isTouge = track.biome === "touge";
    const trunks = new three.InstancedMesh(new three.CylinderGeometry(0.24, 0.38, isTouge ? 4.6 : 3.6, 7), new three.MeshLambertMaterial({ color: isTouge ? "#5C3A21" : "#7C4A2D" }), n);
    const crowns = new three.InstancedMesh(new three.ConeGeometry(isTouge ? 2.4 : 2.6, isTouge ? 7.4 : 5.4, 7), new three.MeshLambertMaterial({ color: isTouge ? "#1B5E3A" : "#2D7A3E" }), n);
    trunks.frustumCulled = false; crowns.frustumCulled = false;
    coords.forEach(([x, z, sc], i) => {
      dummy.position.set(x, (isTouge ? 2.3 : 1.8) * sc, z); dummy.rotation.set(0, i * 0.7, 0); dummy.scale.setScalar(sc); dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, (isTouge ? 6.2 : 4.9) * sc, z); dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix);
    });
    trunks.instanceMatrix.needsUpdate = true; crowns.instanceMatrix.needsUpdate = true;
    group.add(trunks, crowns);
  }

  parent.add(group);
  return group;
}

/** Instanced dynamic props: Chicane Cones, 12 spinning `?` Item Boxes, Bananas, Red Shells & Plasma Shields. */
export function createGpTrackPropsController(
  three: typeof THREE,
  root: THREE.Group,
  track: KartTrackSpec,
  anisotropy: number,
): GpTrackPropsController {
  const dummy = new three.Object3D();

  const coneCount = Math.max(1, track.chicaneCones.length);
  const coneInst = new three.InstancedMesh(new three.ConeGeometry(0.32, 0.88, 10), new three.MeshLambertMaterial({ color: "#F97316" }), coneCount);
  const coneBandInst = new three.InstancedMesh(new three.CylinderGeometry(0.14, 0.22, 0.2, 10), new three.MeshLambertMaterial({ color: "#F8FAFC" }), coneCount);
  coneInst.frustumCulled = false; coneBandInst.frustumCulled = false;
  track.chicaneCones.forEach((c, i) => {
    dummy.position.set(c.x, 0.46, c.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
    coneInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(c.x, 0.56, c.z); dummy.updateMatrix();
    coneBandInst.setMatrixAt(i, dummy.matrix);
  });
  coneInst.instanceMatrix.needsUpdate = true; coneBandInst.instanceMatrix.needsUpdate = true;
  root.add(coneInst, coneBandInst);

  const boxTex = makeGpItemBoxTex(three, anisotropy);
  const boxMat = new three.MeshStandardMaterial({ map: boxTex, emissive: "#FFFFFF", emissiveMap: boxTex, emissiveIntensity: 0.52, roughness: 0.22, metalness: 0.2 });
  const itemBoxInst = new three.InstancedMesh(new three.BoxGeometry(1.12, 1.12, 1.12), boxMat, track.itemBoxSlots.length);
  const itemRingInst = new three.InstancedMesh(
    new three.RingGeometry(0.62, 0.92, 16),
    new three.MeshBasicMaterial({ color: "#38BDF8", transparent: true, opacity: 0.6, side: three.DoubleSide, depthWrite: false }),
    track.itemBoxSlots.length,
  );
  itemBoxInst.frustumCulled = false; itemRingInst.frustumCulled = false;
  root.add(itemBoxInst, itemRingInst);

  const bananaGeo = new three.LatheGeometry([
    new three.Vector2(0.01, 0.0), new three.Vector2(0.46, 0.04), new three.Vector2(0.32, 0.16),
    new three.Vector2(0.18, 0.36), new three.Vector2(0.11, 0.56), new three.Vector2(0.05, 0.68), new three.Vector2(0.01, 0.72),
  ], 10);
  const bPos = bananaGeo.attributes.position!;
  const bCol = new Float32Array(bPos.count * 3);
  for (let i = 0; i < bPos.count; i += 1) {
    const stem = bPos.getY(i) > 0.57;
    bCol[i * 3] = stem ? 0.38 : 0.99; bCol[i * 3 + 1] = stem ? 0.24 : 0.82; bCol[i * 3 + 2] = stem ? 0.1 : 0.08;
  }
  bananaGeo.setAttribute("color", new three.BufferAttribute(bCol, 3));
  const bananaInst = new three.InstancedMesh(bananaGeo, new three.MeshLambertMaterial({ vertexColors: true }), MAX_KART_BANANAS);
  bananaInst.frustumCulled = false; bananaInst.visible = false;
  root.add(bananaInst);

  const shellGeo = new three.LatheGeometry([
    new three.Vector2(0.01, 0.0), new three.Vector2(0.56, 0.02), new three.Vector2(0.62, 0.12),
    new three.Vector2(0.58, 0.24), new three.Vector2(0.42, 0.42), new three.Vector2(0.18, 0.5), new three.Vector2(0.01, 0.52),
  ], 14);
  const sPos = shellGeo.attributes.position!;
  const sCol = new Float32Array(sPos.count * 3);
  for (let i = 0; i < sPos.count; i += 1) {
    const rim = sPos.getY(i) < 0.17;
    sCol[i * 3] = rim ? 0.97 : 0.92; sCol[i * 3 + 1] = rim ? 0.97 : 0.14; sCol[i * 3 + 2] = rim ? 0.98 : 0.16;
  }
  shellGeo.setAttribute("color", new three.BufferAttribute(sCol, 3));
  const shellInst = new three.InstancedMesh(shellGeo, new three.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.15 }), MAX_KART_SHELLS);
  shellInst.frustumCulled = false; shellInst.visible = false;
  root.add(shellInst);

  const shieldInst = new three.InstancedMesh(
    new three.SphereGeometry(1.36, 14, 10),
    new three.MeshBasicMaterial({ color: "#38BDF8", transparent: true, opacity: 0.32, depthWrite: false }),
    4,
  );
  shieldInst.frustumCulled = false; shieldInst.visible = false;
  root.add(shieldInst);

  return {
    syncFrame(frame) {
      const t = performance.now() * 0.0026;
      for (let i = 0; i < track.itemBoxSlots.length; i += 1) {
        const slot = track.itemBoxSlots[i]!;
        const active = frame.items.itemBoxes[i] !== false;
        if (active) {
          dummy.position.set(slot.x, 1.18 + Math.sin(t * 1.4 + i * 0.8) * 0.18, slot.z);
          dummy.rotation.set(0.45, t + i * 0.6, 0.35); dummy.scale.setScalar(1); dummy.updateMatrix();
          itemBoxInst.setMatrixAt(i, dummy.matrix);
          dummy.position.set(slot.x, 0.06, slot.z); dummy.rotation.set(-Math.PI / 2, 0, 0);
          dummy.scale.setScalar(0.95 + Math.sin(t * 2 + i) * 0.08); dummy.updateMatrix();
          itemRingInst.setMatrixAt(i, dummy.matrix);
        } else {
          dummy.position.set(slot.x, -5, slot.z); dummy.scale.setScalar(0.001); dummy.updateMatrix();
          itemBoxInst.setMatrixAt(i, dummy.matrix); itemRingInst.setMatrixAt(i, dummy.matrix);
        }
      }
      itemBoxInst.instanceMatrix.needsUpdate = true;
      itemRingInst.instanceMatrix.needsUpdate = true;

      const bans = frame.items.bananas;
      bananaInst.visible = bans.length > 0;
      if (bananaInst.visible) {
        for (let i = 0; i < MAX_KART_BANANAS; i += 1) {
          const b = bans[i];
          if (b) { dummy.position.set(b.x, 0.04, b.z); dummy.rotation.set(0.06, i * 1.1, 0.05); dummy.scale.setScalar(1); }
          else { dummy.position.set(0, -10, 0); dummy.scale.setScalar(0.001); }
          dummy.updateMatrix(); bananaInst.setMatrixAt(i, dummy.matrix);
        }
        bananaInst.instanceMatrix.needsUpdate = true;
      }

      const shells = frame.items.shells;
      shellInst.visible = shells.length > 0;
      if (shellInst.visible) {
        for (let i = 0; i < MAX_KART_SHELLS; i += 1) {
          const sh = shells[i];
          if (sh) { dummy.position.set(sh.x, 0.06, sh.z); dummy.rotation.set(0, t * 7 + i, 0); dummy.scale.setScalar(1); }
          else { dummy.position.set(0, -10, 0); dummy.scale.setScalar(0.001); }
          dummy.updateMatrix(); shellInst.setMatrixAt(i, dummy.matrix);
        }
        shellInst.instanceMatrix.needsUpdate = true;
      }

      const allPoses = [frame.player, ...frame.rivals];
      let anyShield = false;
      for (let i = 0; i < 4; i += 1) {
        const pose = allPoses[i];
        if (pose && pose.shielded) {
          anyShield = true;
          dummy.position.set(pose.x, 0.72 + pose.hopY, pose.z);
          dummy.rotation.set(0, t * 1.5, 0); dummy.scale.setScalar(1 + Math.sin(t * 4.5 + i) * 0.04);
        } else { dummy.position.set(0, -10, 0); dummy.scale.setScalar(0.001); }
        dummy.updateMatrix(); shieldInst.setMatrixAt(i, dummy.matrix);
      }
      shieldInst.visible = anyShield;
      if (anyShield) shieldInst.instanceMatrix.needsUpdate = true;
    },
  };
}
