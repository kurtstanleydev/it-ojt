import type * as THREE from "three";
import {
  attachFoliageWindShader,
  type WorldShaderUniforms,
} from "@/lib/world/engine/world-shaders";
import {
  FIESTA_BANDERITA_SPANS,
  FIESTA_POLE_COORDS,
  PHILIPPINE_BLOSSOM_TREES,
} from "@/lib/world/outdoors/filipino-acnh-anchors";
import { turnedProfile } from "@/lib/world/model-geometry";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { createBarkTexture, createCanopyLeafTexture } from "@/lib/world/three-textures";

export interface SteppingStoneSpec {
  readonly x: number;
  readonly z: number;
  readonly s: number;
}

export interface FilipinoAcnhFloraHandles {
  stoneInst: THREE.InstancedMesh | null;
}

/**
 * Builds instanced Philippine tropical foliage & festive plaza dressing:
 * - Optional stepping-stone paths (skipped when empty)
 * - Golden Narra, Pink Banaba & Mango Blossom Trees (2 InstancedMeshes)
 * - Wishing Plaza Fiesta Banderitas bamboo poles + strung colorful pennant flags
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
  shaderUniforms?: WorldShaderUniforms,
  sharedBarkTex?: THREE.CanvasTexture,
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

  // 2. Philippine Blossom Trees (Golden Narra, Pink Banaba & Lush Mango — flared-root trunks + leafy dappled canopies!)
  const barkMat = new three.MeshLambertMaterial({ map: sharedBarkTex ?? createBarkTexture(three, anisotropy) });
  const tCount = PHILIPPINE_BLOSSOM_TREES.length;
  const blossomTrunkGeo = turnedProfile(
    three,
    [[0.48, 0], [0.4, 0.22], [0.3, 0.68], [0.24, 1.32], [0.22, 1.72], [0.28, 1.92]],
    11,
  );
  const blossomTrunkInst = new three.InstancedMesh(blossomTrunkGeo, barkMat, tCount);
  blossomTrunkInst.castShadow = true;
  const canopyOffsets: ReadonlyArray<readonly [number, number, number, number]> = [
    [0, 2.85, 0, 1.18],
    [-0.78, 2.25, 0.34, 0.92],
    [0.78, 2.25, 0.3, 0.92],
    [0, 2.28, -0.7, 0.94],
  ];
  const blossomCanopyGeo = new three.IcosahedronGeometry(1, 1);
  const bPos = blossomCanopyGeo.getAttribute("position");
  const bCols: number[] = [];
  for (let i = 0; i < bPos.count; i += 1) {
    const x = bPos.getX(i);
    const y = bPos.getY(i);
    const z = bPos.getZ(i);
    const r = 1 + Math.sin(x * 7 + y * 5) * Math.cos(z * 6) * 0.095;
    bPos.setXYZ(i, x * r, y * r, z * r);
    const light = (1 + y) * 0.5;
    bCols.push(0.55 + light * 0.55, 0.55 + light * 0.55, 0.65 + light * 0.42);
  }
  blossomCanopyGeo.setAttribute("color", new three.Float32BufferAttribute(bCols, 3));
  blossomCanopyGeo.computeVertexNormals();
  const blossomCanopyMat = new three.MeshLambertMaterial({
    color: "#FFFFFF",
    map: createCanopyLeafTexture(three, anisotropy),
    vertexColors: true,
  });
  if (shaderUniforms) {
    attachFoliageWindShader(blossomCanopyMat, shaderUniforms, {
      amp: 0.08, freq: 1.4, baseOffset: -0.75, span: 1.85, backlight: 0.13, keySuffix: "blossom",
    });
  }
  const blossomCanopyInst = new three.InstancedMesh(
    blossomCanopyGeo,
    blossomCanopyMat,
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
    dummy.position.set(x3, 0, z3);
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

  // 3. Wishing Plaza Fiesta Banderitas (bamboo posts + overhead string + colorful triangular pennants)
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
  const flagMat = new three.MeshLambertMaterial({ color: "#FFFFFF" });
  if (shaderUniforms) {
    attachFoliageWindShader(flagMat, shaderUniforms, {
      amp: 0.055, freq: 2.75, baseOffset: -0.17, span: 0.34, backlight: 0.06, keySuffix: "banderita",
    });
  }
  const flagInst = new three.InstancedMesh(
    new three.ConeGeometry(0.18, 0.34, 3),
    flagMat,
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
