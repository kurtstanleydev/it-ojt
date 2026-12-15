import type * as THREE from "three";
import { ROAD_LANES } from "@/lib/world/layout/layout-anchors";
import { softBox, turnedProfile } from "@/lib/world/model-geometry";
import {
  PH_STREET_SIGN_SPECS,
  type PhStreetSignSpec,
} from "@/lib/world/outdoors/filipino-acnh-anchors";
import {
  createPhStreetSignAtlasTexture,
  createSpeedHumpChevronTexture,
  createStormDrainGrateTexture,
  PH_SIGN_UV_RECTS,
} from "@/lib/world/outdoors/ph-street-textures";
import { to3dX, to3dZ } from "@/lib/world/three-room";

export { PH_STREET_SIGN_SPECS, type PhStreetSignSpec };

/** Builds a smooth unit parabolic crowned speed-hump mesh (ridge along X, arch across Z). */
function createParabolicHumpGeometry(three: typeof THREE): THREE.BufferGeometry {
  const segs = 6;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const z = t - 0.5;
    const y = Math.sin(t * Math.PI) * 0.095;
    const dyDz = Math.cos(t * Math.PI) * Math.PI * 0.095;
    const ny = 1 / Math.hypot(1, dyDz);
    const nz = -dyDz * ny;

    // Left end (x = -0.5) & Right end (x = +0.5)
    positions.push(-0.5, y, z, 0.5, y, z);
    normals.push(0, ny, nz, 0, ny, nz);
    uvs.push(0, t, 1, t);
  }
  for (let i = 0; i < segs; i += 1) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, c, b, b, c, d);
  }
  const geo = new three.BufferGeometry();
  geo.setAttribute("position", new three.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new three.Float32BufferAttribute(normals, 3));
  geo.setAttribute("uv", new three.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/** Merges all 9 PH street sign front faces into 1 single UV-atlased BufferGeometry! */
function buildMergedStreetSignFacesGeometry(
  three: typeof THREE,
  specs: readonly PhStreetSignSpec[],
): THREE.BufferGeometry {
  const basePlane = new three.PlaneGeometry(0.86, 0.58);
  const srcPos = basePlane.getAttribute("position")!;
  const srcNorm = basePlane.getAttribute("normal")!;
  const srcUv = basePlane.getAttribute("uv")!;
  const srcIdx = basePlane.getIndex()!;

  const vPer = srcPos.count;
  const iPer = srcIdx.count;
  const positions = new Float32Array(vPer * specs.length * 3);
  const normals = new Float32Array(vPer * specs.length * 3);
  const uvs = new Float32Array(vPer * specs.length * 2);
  const indices = new Uint16Array(iPer * specs.length);

  const mat4 = new three.Matrix4();
  const normMat = new three.Matrix3();
  const euler = new three.Euler();
  const quat = new three.Quaternion();
  const posObj = new three.Vector3();
  const scaleOne = new three.Vector3(1, 1, 1);
  const v = new three.Vector3();
  const n = new three.Vector3();

  for (let idx = 0; idx < specs.length; idx += 1) {
    const sp = specs[idx]!;
    const rect = PH_SIGN_UV_RECTS[sp.kind];
    const u0 = rect.u0 + 0.002;
    const u1 = rect.u1 - 0.002;
    const v0 = rect.v0 + 0.002;
    const v1 = rect.v1 - 0.002;

    const sx = to3dX(sp.x);
    const sz = to3dZ(sp.y);
    // Mount sign proud in front of the 0.036m-radius galvanized pole so the pole never pierces the face!
    const offZ = 0.088;
    posObj.set(sx + Math.sin(sp.rotY) * offZ, 1.84, sz + Math.cos(sp.rotY) * offZ);
    euler.set(0, sp.rotY, 0);
    quat.setFromEuler(euler);
    mat4.compose(posObj, quat, scaleOne);
    normMat.getNormalMatrix(mat4);

    const vOff = idx * vPer;
    for (let i = 0; i < vPer; i += 1) {
      v.fromBufferAttribute(srcPos, i).applyMatrix4(mat4);
      const p3 = (vOff + i) * 3;
      positions[p3] = v.x;
      positions[p3 + 1] = v.y;
      positions[p3 + 2] = v.z;

      n.fromBufferAttribute(srcNorm, i).applyMatrix3(normMat).normalize();
      normals[p3] = n.x;
      normals[p3 + 1] = n.y;
      normals[p3 + 2] = n.z;

      const p2 = (vOff + i) * 2;
      uvs[p2] = u0 + srcUv.getX(i) * (u1 - u0);
      uvs[p2 + 1] = v0 + srcUv.getY(i) * (v1 - v0);
    }

    const iOff = idx * iPer;
    for (let i = 0; i < iPer; i += 1) {
      indices[iOff + i] = srcIdx.getX(i) + vOff;
    }
  }

  basePlane.dispose();
  const merged = new three.BufferGeometry();
  merged.setAttribute("position", new three.BufferAttribute(positions, 3));
  merged.setAttribute("normal", new three.BufferAttribute(normals, 3));
  merged.setAttribute("uv", new three.BufferAttribute(uvs, 2));
  merged.setIndex(new three.BufferAttribute(indices, 1));
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Builds Manila-style urban sidewalk & road details with ultra-low draw calls:
 * - Chamfered alternating Yellow & Black painted MMDA sidewalk curbs (2 InstancedMeshes)
 * - Textured slotted cast-iron boulevard storm-drain grates (1 InstancedMesh on `balancedGroup`)
 * - Smooth crowned parabolic speed humps with baked yellow chevrons (1 InstancedMesh!)
 * - 9 PH street signs w/ turned concrete-footed poles, beveled steel frames & 1-draw atlas (3 draws total, down from 19!)
 */
export function buildPhUrbanRoadProps(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  dummy: THREE.Object3D,
  anisotropy: number,
): void {
  // 1. Chamfered Alternating Yellow & Black Painted Concrete Curbs
  const curbYellowMat = new three.MeshLambertMaterial({ color: "#FACC15" });
  const curbBlackMat = new three.MeshLambertMaterial({ color: "#18181B" });
  const yellowCurbs: Array<{ x: number; z: number; len: number }> = [];
  const blackCurbs: Array<{ x: number; z: number; len: number }> = [];

  const addPaintedCurbRun = (xStart: number, xEnd: number, yWorld: number) => {
    const segPx = 56;
    let toggle = true;
    for (let x = xStart; x < xEnd - 12; x += segPx) {
      const x2 = Math.min(xEnd, x + segPx);
      const entry = {
        x: to3dX((x + x2) * 0.5),
        z: to3dZ(yWorld),
        len: (x2 - x) * 0.025,
      };
      if (toggle) yellowCurbs.push(entry);
      else blackCurbs.push(entry);
      toggle = !toggle;
    }
  };

  addPaintedCurbRun(-450, -78, 918);
  addPaintedCurbRun(118, 1482, 918);
  addPaintedCurbRun(1718, 3162, 918);
  addPaintedCurbRun(3358, 3650, 918);
  // North City Blvd south curbs (cleanly broken around Moby Gym & Seven Evelyn crosswalks!)
  addPaintedCurbRun(-190, -68, 1182);
  addPaintedCurbRun(108, 670, 1182);
  addPaintedCurbRun(910, 1372, 1182);
  addPaintedCurbRun(1828, 2290, 1182);
  addPaintedCurbRun(2530, 3172, 1182);
  addPaintedCurbRun(3348, 3390, 1182);
  // South City Blvd north curbs (matching sandstone curb runs, clear of Jabili, Bridge & Starsbak drives!)
  addPaintedCurbRun(-190, 142, 2378);
  addPaintedCurbRun(338, 670, 2378);
  addPaintedCurbRun(910, 1512, 2378);
  addPaintedCurbRun(1688, 2290, 2378);
  addPaintedCurbRun(2530, 2862, 2378);
  addPaintedCurbRun(3058, 3390, 2378);
  // South City Blvd south curbs (cleanly broken around Jabili, South Bridge & Starsbak crosswalks!)
  addPaintedCurbRun(-450, 152, 2642);
  addPaintedCurbRun(328, 1462, 2642);
  addPaintedCurbRun(1738, 2872, 2642);
  addPaintedCurbRun(3048, 3650, 2642);

  const curbGeo = softBox(three, 1, 0.042, 0.3, 0.012);
  const yCurbInst = new three.InstancedMesh(curbGeo, curbYellowMat, yellowCurbs.length);
  const bCurbInst = new three.InstancedMesh(curbGeo, curbBlackMat, blackCurbs.length);
  yCurbInst.frustumCulled = false;
  bCurbInst.frustumCulled = false;
  yellowCurbs.forEach((c, i) => {
    dummy.position.set(c.x, 0.068, c.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(c.len, 1, 1);
    dummy.updateMatrix();
    yCurbInst.setMatrixAt(i, dummy.matrix);
  });
  blackCurbs.forEach((c, i) => {
    dummy.position.set(c.x, 0.068, c.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(c.len, 1, 1);
    dummy.updateMatrix();
    bCurbInst.setMatrixAt(i, dummy.matrix);
  });
  yCurbInst.instanceMatrix.needsUpdate = true;
  bCurbInst.instanceMatrix.needsUpdate = true;
  parent.add(yCurbInst, bCurbInst);

  // 2. Textured Cast-Iron Boulevard Storm-Drain Grates (Balanced/High, clear of all crosswalks!)
  const grateCoords: Array<[number, number]> = [];
  for (const gx of [120, 480, 1120, 2080, 2720, 3080]) {
    grateCoords.push([gx, 932], [gx, 1168], [gx, 2392], [gx, 2628]);
  }
  const grateMat = new three.MeshLambertMaterial({
    map: createStormDrainGrateTexture(three, anisotropy),
  });
  const grateInst = new three.InstancedMesh(
    new three.BoxGeometry(0.8, 0.025, 0.44),
    grateMat,
    grateCoords.length,
  );
  grateInst.frustumCulled = false;
  grateCoords.forEach(([gx, gy], i) => {
    dummy.position.set(to3dX(gx), 0.03, to3dZ(gy));
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    grateInst.setMatrixAt(i, dummy.matrix);
  });
  grateInst.instanceMatrix.needsUpdate = true;
  balancedGroup.add(grateInst);

  // 3. Smooth Crowned Parabolic Speed Humps w/ Baked Yellow Chevrons (1 draw call total!)
  const humps: ReadonlyArray<{ x: number; y: number; w: number; d: number; horiz: boolean }> = [
    { x: ROAD_LANES.westInnerCenter, y: 1480, w: 5.3, d: 0.78, horiz: true },
    { x: ROAD_LANES.westInnerCenter, y: 2080, w: 5.3, d: 0.78, horiz: true },
    { x: ROAD_LANES.eastInnerCenter, y: 1480, w: 5.3, d: 0.78, horiz: true },
    { x: ROAD_LANES.eastInnerCenter, y: 2080, w: 5.3, d: 0.78, horiz: true },
    { x: 1340, y: ROAD_LANES.northRingCenter, w: 0.78, d: 6.3, horiz: false },
    { x: 1860, y: ROAD_LANES.northRingCenter, w: 0.78, d: 6.3, horiz: false },
  ];
  const humpMat = new three.MeshLambertMaterial({
    map: createSpeedHumpChevronTexture(three, anisotropy),
  });
  const humpInst = new three.InstancedMesh(
    createParabolicHumpGeometry(three),
    humpMat,
    humps.length,
  );
  humpInst.frustumCulled = false;
  humpInst.receiveShadow = true;
  humps.forEach((h, i) => {
    dummy.position.set(to3dX(h.x), 0.015, to3dZ(h.y));
    if (h.horiz) {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(h.w, 1, h.d);
    } else {
      dummy.rotation.set(0, Math.PI / 2, 0);
      dummy.scale.set(h.d, 1, h.w);
    }
    dummy.updateMatrix();
    humpInst.setMatrixAt(i, dummy.matrix);
  });
  humpInst.instanceMatrix.needsUpdate = true;
  parent.add(humpInst);

  // 4. 9 PH Street & Barangay Notices (1 pole InstancedMesh + 1 frame InstancedMesh + 1 atlased face mesh = 3 draws!)
  const poleMat = new three.MeshStandardMaterial({ color: "#94A3B8", roughness: 0.4, metalness: 0.6 });
  const signBackMat = new three.MeshLambertMaterial({ color: "#475569" });
  const footedPoleGeo = turnedProfile(
    three,
    [
      [0.11, 0], [0.1, 0.14], [0.065, 0.18], [0.044, 0.2],
      [0.036, 2.08], [0.048, 2.1], [0.042, 2.13], [0.01, 2.14],
    ],
    8,
  );
  const poleInst = new three.InstancedMesh(footedPoleGeo, poleMat, PH_STREET_SIGN_SPECS.length);
  poleInst.castShadow = true;
  poleInst.frustumCulled = false;

  const backplateInst = new three.InstancedMesh(
    softBox(three, 0.9, 0.62, 0.048, 0.012),
    signBackMat,
    PH_STREET_SIGN_SPECS.length,
  );
  backplateInst.castShadow = true;
  backplateInst.frustumCulled = false;

  PH_STREET_SIGN_SPECS.forEach((spec, idx) => {
    const sx = to3dX(spec.x);
    const sz = to3dZ(spec.y);
    dummy.position.set(sx, 0, sz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(sx + Math.sin(spec.rotY) * 0.06, 1.84, sz + Math.cos(spec.rotY) * 0.06);
    dummy.rotation.set(0, spec.rotY, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    backplateInst.setMatrixAt(idx, dummy.matrix);
  });
  poleInst.instanceMatrix.needsUpdate = true;
  backplateInst.instanceMatrix.needsUpdate = true;

  const signAtlasTex = createPhStreetSignAtlasTexture(three, anisotropy);
  const mergedSignFaces = new three.Mesh(
    buildMergedStreetSignFacesGeometry(three, PH_STREET_SIGN_SPECS),
    new three.MeshStandardMaterial({
      map: signAtlasTex,
      emissive: "#FFFFFF",
      emissiveMap: signAtlasTex,
      emissiveIntensity: 0.14,
      roughness: 0.4,
    }),
  );
  mergedSignFaces.matrixAutoUpdate = false;
  mergedSignFaces.updateMatrix();
  parent.add(poleInst, backplateInst, mergedSignFaces);
}
