import type * as THREE from "three";
import {
  makeGpItemBoxTex,
  makeGpJumpRampTex,
  makeGpOilSlickTex,
} from "@/lib/world/outdoors/karting-gp-textures";
import {
  GP_CHICANE_CONES,
  GP_ITEM_BOX_SLOTS,
  GP_JUMP_RAMPS,
  GP_OIL_SLICKS,
} from "@/lib/world/vehicles/kart-gp-layout";
import { MAX_KART_BANANAS, MAX_KART_SHELLS } from "@/lib/world/vehicles/kart-items";
import type { KartRaceLiveFrame } from "@/lib/world/vehicles/kart-physics";

export interface GpTrackPropsController {
  readonly syncFrame: (frame: KartRaceLiveFrame) => void;
}

/** Adds static 3D Jump Ramps & Glossy Oil Slick decals into `staticGroup` before batching. */
export function addGpStaticObstacles(
  three: typeof THREE,
  staticGroup: THREE.Group,
  anisotropy: number,
): void {
  // 1. Two Angled Jump Ramps (wedged upward along kart travel direction `+Z` local -> aligned with `ramp.yaw`)
  const rampShape = new three.Shape();
  rampShape.moveTo(-2.3, 0);
  rampShape.lineTo(2.3, 0);
  rampShape.lineTo(2.3, 0.88);
  rampShape.closePath();
  const rampWedgeGeo = new three.ExtrudeGeometry(rampShape, {
    depth: 3.3,
    bevelEnabled: false,
  });
  // Rotate wedge so ramp rises along local +Z and spans X = [-1.65..+1.65]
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

  for (const ramp of GP_JUMP_RAMPS) {
    const g = new three.Group();
    g.position.set(ramp.x, 0.032, ramp.z);
    g.rotation.y = ramp.yaw;
    const base = new three.Mesh(rampWedgeGeo, rampSideMat);
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);
    // Sloped chevron deck plate flush on top of the wedge (angle = atan2(0.88, 4.6) = 0.189 rad)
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

  // 2. Five Iridescent Oil Slick Puddles (risky racing lines)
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
  for (const oil of GP_OIL_SLICKS) {
    const patch = new three.Mesh(new three.CircleGeometry(oil.radius, 18), oilMat);
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(oil.x, 0.048, oil.z);
    staticGroup.add(patch);
  }
}

/** Instanced dynamic props: 6 Chicane Cones, 12 spinning `?` Item Boxes, 6 Bananas, 4 Shells & 4 Plasma Shields. */
export function createGpTrackPropsController(
  three: typeof THREE,
  root: THREE.Group,
  anisotropy: number,
): GpTrackPropsController {
  const dummy = new three.Object3D();

  // 1. Static Instanced Apex Chicane Cones (2 draw calls total: orange cones + white reflective rings)
  const coneCount = GP_CHICANE_CONES.length;
  const coneInst = new three.InstancedMesh(
    new three.ConeGeometry(0.32, 0.88, 10),
    new three.MeshLambertMaterial({ color: "#F97316" }),
    coneCount,
  );
  const coneBandInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.14, 0.22, 0.2, 10),
    new three.MeshLambertMaterial({ color: "#F8FAFC" }),
    coneCount,
  );
  coneInst.frustumCulled = false;
  coneBandInst.frustumCulled = false;
  GP_CHICANE_CONES.forEach((c, i) => {
    dummy.position.set(c.x, 0.46, c.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    coneInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(c.x, 0.56, c.z);
    dummy.updateMatrix();
    coneBandInst.setMatrixAt(i, dummy.matrix);
  });
  coneInst.instanceMatrix.needsUpdate = true;
  coneBandInst.instanceMatrix.needsUpdate = true;
  root.add(coneInst, coneBandInst);

  // 2. Twelve Spinning Holographic `?` Item Boxes + glowing pad rings (2 draw calls total)
  const boxTex = makeGpItemBoxTex(three, anisotropy);
  const boxMat = new three.MeshStandardMaterial({
    map: boxTex,
    emissive: "#FFFFFF",
    emissiveMap: boxTex,
    emissiveIntensity: 0.52,
    roughness: 0.22,
    metalness: 0.2,
  });
  const itemBoxInst = new three.InstancedMesh(
    new three.BoxGeometry(1.12, 1.12, 1.12),
    boxMat,
    GP_ITEM_BOX_SLOTS.length,
  );
  const itemRingInst = new three.InstancedMesh(
    new three.RingGeometry(0.62, 0.92, 16),
    new three.MeshBasicMaterial({
      color: "#38BDF8",
      transparent: true,
      opacity: 0.6,
      side: three.DoubleSide,
      depthWrite: false,
    }),
    GP_ITEM_BOX_SLOTS.length,
  );
  itemBoxInst.frustumCulled = false;
  itemRingInst.frustumCulled = false;
  root.add(itemBoxInst, itemRingInst);

  // 3. Sculpted 3D Banana Peels (splayed peel + brown stem vertex colors, 1 draw call)
  const bananaGeo = new three.LatheGeometry(
    [
      new three.Vector2(0.01, 0.0),
      new three.Vector2(0.46, 0.04),
      new three.Vector2(0.32, 0.16),
      new three.Vector2(0.18, 0.36),
      new three.Vector2(0.11, 0.56),
      new three.Vector2(0.05, 0.68),
      new three.Vector2(0.01, 0.72),
    ],
    10,
  );
  const bPos = bananaGeo.attributes.position!;
  const bCol = new Float32Array(bPos.count * 3);
  for (let i = 0; i < bPos.count; i += 1) {
    const y = bPos.getY(i);
    const stem = y > 0.57;
    bCol[i * 3] = stem ? 0.38 : 0.99;
    bCol[i * 3 + 1] = stem ? 0.24 : 0.82;
    bCol[i * 3 + 2] = stem ? 0.1 : 0.08;
  }
  bananaGeo.setAttribute("color", new three.BufferAttribute(bCol, 3));
  const bananaInst = new three.InstancedMesh(
    bananaGeo,
    new three.MeshLambertMaterial({ vertexColors: true }),
    MAX_KART_BANANAS,
  );
  bananaInst.frustumCulled = false;
  bananaInst.visible = false;
  root.add(bananaInst);

  // 4. Sculpted Spinning Homing Red Shells (domed crimson carapace + crisp white belly rim, 1 draw call)
  const shellGeo = new three.LatheGeometry(
    [
      new three.Vector2(0.01, 0.0),
      new three.Vector2(0.56, 0.02),
      new three.Vector2(0.62, 0.12),
      new three.Vector2(0.58, 0.24),
      new three.Vector2(0.42, 0.42),
      new three.Vector2(0.18, 0.5),
      new three.Vector2(0.01, 0.52),
    ],
    14,
  );
  const sPos = shellGeo.attributes.position!;
  const sCol = new Float32Array(sPos.count * 3);
  for (let i = 0; i < sPos.count; i += 1) {
    const y = sPos.getY(i);
    const rim = y < 0.17;
    sCol[i * 3] = rim ? 0.97 : 0.92;
    sCol[i * 3 + 1] = rim ? 0.97 : 0.14;
    sCol[i * 3 + 2] = rim ? 0.98 : 0.16;
  }
  shellGeo.setAttribute("color", new three.BufferAttribute(sCol, 3));
  const shellInst = new three.InstancedMesh(
    shellGeo,
    new three.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.15 }),
    MAX_KART_SHELLS,
  );
  shellInst.frustumCulled = false;
  shellInst.visible = false;
  root.add(shellInst);

  // 5. Pooled Translucent Cyan Plasma Shield Domes (player + 3 rivals = 4 slots, 1 draw call)
  const shieldInst = new three.InstancedMesh(
    new three.SphereGeometry(1.36, 14, 10),
    new three.MeshBasicMaterial({
      color: "#38BDF8",
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
    4,
  );
  shieldInst.frustumCulled = false;
  shieldInst.visible = false;
  root.add(shieldInst);

  return {
    syncFrame(frame) {
      const t = performance.now() * 0.0026;
      // Item boxes spin & bob smoothly; collapse cleanly while respawning
      for (let i = 0; i < GP_ITEM_BOX_SLOTS.length; i += 1) {
        const slot = GP_ITEM_BOX_SLOTS[i]!;
        const active = frame.items.itemBoxes[i] !== false;
        if (active) {
          const bob = Math.sin(t * 1.4 + i * 0.8) * 0.18;
          dummy.position.set(slot.x, 1.18 + bob, slot.z);
          dummy.rotation.set(0.45, t + i * 0.6, 0.35);
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          itemBoxInst.setMatrixAt(i, dummy.matrix);

          dummy.position.set(slot.x, 0.06, slot.z);
          dummy.rotation.set(-Math.PI / 2, 0, 0);
          dummy.scale.setScalar(0.95 + Math.sin(t * 2 + i) * 0.08);
          dummy.updateMatrix();
          itemRingInst.setMatrixAt(i, dummy.matrix);
        } else {
          dummy.position.set(slot.x, -5, slot.z);
          dummy.scale.setScalar(0.001);
          dummy.updateMatrix();
          itemBoxInst.setMatrixAt(i, dummy.matrix);
          itemRingInst.setMatrixAt(i, dummy.matrix);
        }
      }
      itemBoxInst.instanceMatrix.needsUpdate = true;
      itemRingInst.instanceMatrix.needsUpdate = true;

      // Active dropped bananas
      const bans = frame.items.bananas;
      bananaInst.visible = bans.length > 0;
      if (bananaInst.visible) {
        for (let i = 0; i < MAX_KART_BANANAS; i += 1) {
          const b = bans[i];
          if (b) {
            dummy.position.set(b.x, 0.04, b.z);
            dummy.rotation.set(0.06, i * 1.1, 0.05);
            dummy.scale.setScalar(1);
          } else {
            dummy.position.set(0, -10, 0);
            dummy.scale.setScalar(0.001);
          }
          dummy.updateMatrix();
          bananaInst.setMatrixAt(i, dummy.matrix);
        }
        bananaInst.instanceMatrix.needsUpdate = true;
      }

      // Active spinning homing red shells
      const shells = frame.items.shells;
      shellInst.visible = shells.length > 0;
      if (shellInst.visible) {
        for (let i = 0; i < MAX_KART_SHELLS; i += 1) {
          const sh = shells[i];
          if (sh) {
            dummy.position.set(sh.x, 0.06, sh.z);
            dummy.rotation.set(0, t * 7 + i, 0);
            dummy.scale.setScalar(1);
          } else {
            dummy.position.set(0, -10, 0);
            dummy.scale.setScalar(0.001);
          }
          dummy.updateMatrix();
          shellInst.setMatrixAt(i, dummy.matrix);
        }
        shellInst.instanceMatrix.needsUpdate = true;
      }

      // Active translucent cyan Plasma Shield bubbles
      const allPoses = [frame.player, ...frame.rivals];
      let anyShield = false;
      for (let i = 0; i < 4; i += 1) {
        const pose = allPoses[i];
        if (pose && pose.shielded) {
          anyShield = true;
          const pulse = 1 + Math.sin(t * 4.5 + i) * 0.04;
          dummy.position.set(pose.x, 0.72 + pose.hopY, pose.z);
          dummy.rotation.set(0, t * 1.5, 0);
          dummy.scale.setScalar(pulse);
        } else {
          dummy.position.set(0, -10, 0);
          dummy.scale.setScalar(0.001);
        }
        dummy.updateMatrix();
        shieldInst.setMatrixAt(i, dummy.matrix);
      }
      shieldInst.visible = anyShield;
      if (anyShield) shieldInst.instanceMatrix.needsUpdate = true;
    },
  };
}
