import type * as THREE from "three";
import {
  BANANA_PLANT_CLUSTERS,
  FIESTA_BANDERITA_SPANS,
  FIESTA_POLE_COORDS,
  PHILIPPINE_BLOSSOM_TREES,
} from "@/lib/world/outdoors/filipino-acnh-anchors";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { createBarkTexture, makeCanvasTexture } from "@/lib/world/three-textures";

export function createSawaliWallTexture(three: typeof THREE, anisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(three, 128, 128, (ctx) => {
    ctx.fillStyle = "#D6B07C";
    ctx.fillRect(0, 0, 128, 128);
    // Warm herringbone bamboo sawali weave
    for (let y = 0; y < 128; y += 16) {
      for (let x = 0; x < 128; x += 16) {
        ctx.fillStyle = ((x + y) / 16) % 2 === 0 ? "#DFBE8E" : "#C49A64";
        ctx.fillRect(x + 1, y + 1, 14, 14);
        ctx.strokeStyle = "rgba(110, 70, 32, 0.24)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, 15, 15);
      }
    }
  }, { repeatX: 2, repeatY: 1, anisotropy });
}

export function createNipaThatchTexture(three: typeof THREE, anisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(three, 128, 128, (ctx) => {
    ctx.fillStyle = "#B68646";
    ctx.fillRect(0, 0, 128, 128);
    for (let row = 0; row < 8; row += 1) {
      const y = row * 16;
      ctx.fillStyle = row % 2 === 0 ? "#C89855" : "#A6773B";
      ctx.fillRect(0, y, 128, 14);
      ctx.fillStyle = "rgba(78, 48, 18, 0.28)";
      ctx.fillRect(0, y + 14, 128, 2);
      for (let s = 0; s < 128; s += 8) {
        ctx.fillStyle = s % 16 === 0 ? "rgba(255, 232, 178, 0.22)" : "rgba(74, 46, 16, 0.16)";
        ctx.fillRect(s, y + 2, 2, 11);
      }
    }
  }, { repeatX: 2, repeatY: 2, anisotropy });
}

export function createCapizWindowTexture(three: typeof THREE, anisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(three, 128, 96, (ctx) => {
    ctx.fillStyle = "#FFF7DF";
    ctx.fillRect(0, 0, 128, 96);
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        ctx.fillStyle = (r + c) % 2 === 0 ? "#FFF9E8" : "#F5E7C6";
        ctx.fillRect(c * 32 + 3, r * 32 + 3, 26, 26);
      }
    }
    ctx.strokeStyle = "#7C4D2B";
    ctx.lineWidth = 4;
    for (let c = 0; c <= 4; c += 1) {
      ctx.beginPath();
      ctx.moveTo(c * 32, 0);
      ctx.lineTo(c * 32, 96);
      ctx.stroke();
    }
    for (let r = 0; r <= 3; r += 1) {
      ctx.beginPath();
      ctx.moveTo(0, r * 32);
      ctx.lineTo(128, r * 32);
      ctx.stroke();
    }
  }, { anisotropy });
}

export interface SteppingStoneSpec {
  readonly x: number;
  readonly z: number;
  readonly s: number;
}

export interface FilipinoAcnhFloraHandles {
  stoneInst: THREE.InstancedMesh | null;
}

/**
 * Builds instanced Philippine tropical foliage & festive street dressing:
 * - Optional stepping-stone paths (skipped when empty)
 * - Golden Narra, Pink Banaba & Mango Blossom Trees (2 InstancedMeshes)
 * - Tropical Banana ("Saging") plants with arching fronds (2 InstancedMeshes)
 * - Fiesta Banderitas bamboo poles + strung colorful pennant flags (2 InstancedMeshes + 1 LineSegments)
 */
export function buildFilipinoAcnhFlora(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  dummy: THREE.Object3D,
  anisotropy: number,
  bambooMat: THREE.Material,
  stoneBaseMat: THREE.Material,
  stepStones: readonly SteppingStoneSpec[],
): FilipinoAcnhFloraHandles {
  // 1. Optional stepping-stone paths
  let stoneInst: THREE.InstancedMesh | null = null;
  if (stepStones.length > 0) {
    stoneInst = new three.InstancedMesh(
      new three.CylinderGeometry(1, 1.06, 0.05, 10),
      stoneBaseMat,
      stepStones.length,
    );
    stoneInst.receiveShadow = true;
    stepStones.forEach((st, idx) => {
      dummy.position.set(st.x, 0.024, st.z);
      dummy.rotation.set(0, idx * 0.7, 0);
      dummy.scale.set(st.s * 1.15, 1, st.s * 0.85);
      dummy.updateMatrix();
      stoneInst!.setMatrixAt(idx, dummy.matrix);
    });
    stoneInst.instanceMatrix.needsUpdate = true;
    stoneInst.computeBoundingSphere();
    parent.add(stoneInst);
  }

  // 2. Philippine Blossom Trees (Golden Narra, Pink Banaba & Lush Mango)
  const barkMat = new three.MeshLambertMaterial({ map: createBarkTexture(three, anisotropy) });
  const tCount = PHILIPPINE_BLOSSOM_TREES.length;
  const blossomTrunkInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.22, 0.38, 1.9, 10),
    barkMat,
    tCount,
  );
  blossomTrunkInst.castShadow = true;
  const canopyOffsets: ReadonlyArray<readonly [number, number, number, number]> = [
    [0, 2.85, 0, 1.18],
    [-0.78, 2.25, 0.34, 0.92],
    [0.78, 2.25, 0.3, 0.92],
    [0, 2.28, -0.7, 0.94],
  ];
  const blossomCanopyInst = new three.InstancedMesh(
    new three.IcosahedronGeometry(1, 1),
    new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    tCount * canopyOffsets.length,
  );
  blossomCanopyInst.castShadow = true;
  const narraMain = new three.Color("#FACC15");
  const narraHi = new three.Color("#FEF08A");
  const banabaMain = new three.Color("#F472B6");
  const banabaHi = new three.Color("#FBCFE8");
  const mangoMain = new three.Color("#4DB857");
  const mangoHi = new three.Color("#73D46C");

  let bcIdx = 0;
  PHILIPPINE_BLOSSOM_TREES.forEach((t, idx) => {
    const x3 = to3dX(t.x);
    const z3 = to3dZ(t.y);
    dummy.position.set(x3, 0.95 * t.scale, z3);
    dummy.rotation.set(0, idx * 0.9, 0);
    dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    blossomTrunkInst.setMatrixAt(idx, dummy.matrix);

    const baseCol = t.kind === "narra" ? narraMain : t.kind === "banaba" ? banabaMain : mangoMain;
    const topCol = t.kind === "narra" ? narraHi : t.kind === "banaba" ? banabaHi : mangoHi;
    canopyOffsets.forEach(([ox, oy, oz, r], cIdx) => {
      dummy.position.set(x3 + ox * t.scale, oy * t.scale, z3 + oz * t.scale);
      dummy.rotation.set(0, cIdx * 1.4 + idx, 0);
      dummy.scale.set(r * t.scale * 1.12, r * t.scale * 0.94, r * t.scale);
      dummy.updateMatrix();
      blossomCanopyInst.setMatrixAt(bcIdx, dummy.matrix);
      blossomCanopyInst.setColorAt(bcIdx, cIdx === 0 ? topCol : baseCol);
      bcIdx += 1;
    });
  });
  blossomTrunkInst.instanceMatrix.needsUpdate = true;
  blossomCanopyInst.instanceMatrix.needsUpdate = true;
  if (blossomCanopyInst.instanceColor) blossomCanopyInst.instanceColor.needsUpdate = true;
  blossomTrunkInst.computeBoundingSphere();
  blossomCanopyInst.computeBoundingSphere();
  parent.add(blossomTrunkInst, blossomCanopyInst);

  // 3. Philippine Banana Plants ("Saging") with arching tropical fronds
  const bCount = BANANA_PLANT_CLUSTERS.length;
  const bananaStemInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.11, 0.16, 1.38, 8),
    new three.MeshLambertMaterial({ color: "#65A30D" }),
    bCount,
  );
  bananaStemInst.castShadow = true;
  const bananaFrondsPerPlant = 6;
  const bananaLeafInst = new three.InstancedMesh(
    new three.BoxGeometry(0.34, 0.035, 1.28),
    new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    bCount * bananaFrondsPerPlant,
  );
  const bLeafA = new three.Color("#4CAF50");
  const bLeafB = new three.Color("#66BB6A");
  let blIdx = 0;
  BANANA_PLANT_CLUSTERS.forEach((b, idx) => {
    const x3 = to3dX(b.x);
    const z3 = to3dZ(b.y);
    dummy.position.set(x3, 0.69 * b.scale, z3);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(b.scale);
    dummy.updateMatrix();
    bananaStemInst.setMatrixAt(idx, dummy.matrix);
    for (let f = 0; f < bananaFrondsPerPlant; f += 1) {
      const ang = (Math.PI * 2 * f) / bananaFrondsPerPlant + idx * 0.5;
      dummy.position.set(
        x3 + Math.sin(ang) * 0.55 * b.scale,
        (1.36 + (f % 2) * 0.14) * b.scale,
        z3 + Math.cos(ang) * 0.55 * b.scale,
      );
      dummy.rotation.set(0.32 + (f % 2) * 0.14, ang, 0, "YXZ");
      dummy.scale.setScalar(b.scale);
      dummy.updateMatrix();
      bananaLeafInst.setMatrixAt(blIdx, dummy.matrix);
      bananaLeafInst.setColorAt(blIdx, f % 2 === 0 ? bLeafA : bLeafB);
      blIdx += 1;
    }
  });
  dummy.rotation.set(0, 0, 0, "XYZ");
  bananaStemInst.instanceMatrix.needsUpdate = true;
  bananaLeafInst.instanceMatrix.needsUpdate = true;
  if (bananaLeafInst.instanceColor) bananaLeafInst.instanceColor.needsUpdate = true;
  bananaStemInst.computeBoundingSphere();
  bananaLeafInst.computeBoundingSphere();
  parent.add(bananaStemInst, bananaLeafInst);

  // 4. Fiesta Banderitas (bamboo posts + overhead string + colorful triangular pennants)
  const poleInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.065, 0.085, 3.65, 7),
    bambooMat,
    FIESTA_POLE_COORDS.length,
  );
  poleInst.castShadow = true;
  FIESTA_POLE_COORDS.forEach((p, idx) => {
    dummy.position.set(to3dX(p.x), 1.825, to3dZ(p.y));
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(idx, dummy.matrix);
  });
  poleInst.instanceMatrix.needsUpdate = true;
  poleInst.computeBoundingSphere();
  parent.add(poleInst);

  const totalFlags = FIESTA_BANDERITA_SPANS.reduce((acc, s) => acc + s.flags, 0);
  const flagInst = new three.InstancedMesh(
    new three.ConeGeometry(0.18, 0.34, 3),
    new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    totalFlags,
  );
  const fiestaPalette = [
    new three.Color("#EF4444"),
    new three.Color("#FACC15"),
    new three.Color("#2563EB"),
    new three.Color("#10B981"),
    new three.Color("#F97316"),
    new three.Color("#EC4899"),
    new three.Color("#FFFDF7"),
  ];
  const stringCoords: number[] = [];
  let flagIdx = 0;
  for (const sp of FIESTA_BANDERITA_SPANS) {
    const ax = to3dX(sp.ax);
    const az = to3dZ(sp.ay);
    const bx = to3dX(sp.bx);
    const bz = to3dZ(sp.by);
    const yaw = Math.atan2(bx - ax, bz - az) + Math.PI / 2;
    const baseY = 3.55;
    const segs = 10;
    for (let s = 0; s < segs; s += 1) {
      const t0 = s / segs;
      const t1 = (s + 1) / segs;
      stringCoords.push(
        ax + (bx - ax) * t0, baseY - 4 * t0 * (1 - t0) * sp.sag, az + (bz - az) * t0,
        ax + (bx - ax) * t1, baseY - 4 * t1 * (1 - t1) * sp.sag, az + (bz - az) * t1,
      );
    }
    for (let f = 1; f <= sp.flags; f += 1) {
      const t = f / (sp.flags + 1);
      const fx = ax + (bx - ax) * t;
      const fz = az + (bz - az) * t;
      const fy = baseY - 4 * t * (1 - t) * sp.sag - 0.17;
      dummy.position.set(fx, fy, fz);
      dummy.rotation.set(Math.PI, yaw, 0, "YXZ");
      dummy.scale.set(1, 1, 0.18);
      dummy.updateMatrix();
      flagInst.setMatrixAt(flagIdx, dummy.matrix);
      flagInst.setColorAt(flagIdx, fiestaPalette[flagIdx % fiestaPalette.length]!);
      flagIdx += 1;
    }
  }
  dummy.rotation.set(0, 0, 0, "XYZ");
  flagInst.instanceMatrix.needsUpdate = true;
  if (flagInst.instanceColor) flagInst.instanceColor.needsUpdate = true;
  flagInst.computeBoundingSphere();
  const stringGeo = new three.BufferGeometry();
  stringGeo.setAttribute("position", new three.Float32BufferAttribute(stringCoords, 3));
  const stringLines = new three.LineSegments(
    stringGeo,
    new three.LineBasicMaterial({ color: "#FFF8EC", transparent: true, opacity: 0.72 }),
  );
  balancedGroup.add(flagInst, stringLines);

  return { stoneInst };
}
