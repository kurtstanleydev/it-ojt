import type * as THREE from "three";

export interface HitProxyKit {
  readonly geo: THREE.BoxGeometry;
  readonly mat: THREE.MeshBasicMaterial;
  create: (
    key: "interactKind" | "interiorKind",
    kind: string,
    idKey: "interactId" | "interiorId",
    id: string,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ) => THREE.Mesh;
}

/**
 * Shared 1-geometry / 1-material hit-proxy factory so all invisible raycast hitboxes
 * share a single GPU buffer & material (disposed cleanly with the parent scene tree).
 */
export function createHitProxyKit(three: typeof THREE): HitProxyKit {
  const geo = new three.BoxGeometry(1, 1, 1);
  const mat = new three.MeshBasicMaterial({ visible: false });
  return {
    geo,
    mat,
    create(key, kind, idKey, id, w, h, d, x, y, z) {
      const proxy = new three.Mesh(geo, mat);
      proxy.scale.set(w, h, d);
      proxy.position.set(x, y, z);
      proxy.userData[key] = kind;
      proxy.userData[idKey] = id;
      return proxy;
    },
  };
}

/** Shared lightweight invisible click/hover raycast proxy box. */
export function makeHitProxy(
  three: typeof THREE,
  key: "interactKind" | "interiorKind",
  kind: string,
  idKey: "interactId" | "interiorId",
  id: string,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  kit?: HitProxyKit,
): THREE.Mesh {
  if (kit) return kit.create(key, kind, idKey, id, w, h, d, x, y, z);
  const proxy = new three.Mesh(
    new three.BoxGeometry(w, h, d),
    new three.MeshBasicMaterial({ visible: false }),
  );
  proxy.position.set(x, y, z);
  proxy.userData[key] = kind;
  proxy.userData[idKey] = id;
  return proxy;
}

/** 6-face BoxGeometry material array so artwork renders cleanly on one face without edge stretching. */
export function makeFaceBox(
  three: typeof THREE,
  w: number,
  h: number,
  d: number,
  faceMat: THREE.Material,
  frameMat: THREE.Material,
  faceIndex: 0 | 2 | 4 = 4,
): THREE.Mesh {
  // Keep the sign's own UVs, but submit all five frame faces in one draw.
  const geometry = new three.BoxGeometry(w, h, d);
  const index = geometry.getIndex()!;
  const front = faceIndex * 6;
  for (let i = 0; i < 6; i++) {
    const saved = index.getX(i);
    index.setX(i, index.getX(front + i));
    index.setX(front + i, saved);
  }
  geometry.clearGroups();
  geometry.addGroup(0, 6, 0);
  geometry.addGroup(6, 30, 1);
  return new three.Mesh(geometry, [faceMat, frameMat]);
}

/** Backlit front-facing sign box using a 6-face material array. */
export function makeFrontSignBox(
  three: typeof THREE,
  w: number,
  h: number,
  d: number,
  signTex: THREE.CanvasTexture,
  frameMat: THREE.Material,
  emissiveIntensity = 0.28,
): THREE.Mesh {
  const faceMat = new three.MeshStandardMaterial({
    map: signTex,
    emissive: "#FFFFFF",
    emissiveMap: signTex,
    emissiveIntensity,
    roughness: 0.4,
  });
  return makeFaceBox(three, w, h, d, faceMat, frameMat, 4);
}

/**
 * Single-draw-face backlit sign box whose housing merges cleanly into `optimizeStaticSubtree`
 * vertex-color batches (eliminating the unmergeable 2-draw material array of `makeFrontSignBox`).
 */
export function makeBatchableSignBox(
  three: typeof THREE,
  w: number,
  h: number,
  d: number,
  signTex: THREE.CanvasTexture,
  frameMat: THREE.Material,
  emissiveIntensity = 0.28,
  castShadow = false,
): THREE.Group {
  const group = new three.Group();
  const housing = new three.Mesh(new three.BoxGeometry(w, h, d), frameMat);
  housing.castShadow = castShadow;
  group.add(housing);
  const faceMat = new three.MeshStandardMaterial({
    map: signTex,
    emissive: "#FFFFFF",
    emissiveMap: signTex,
    emissiveIntensity,
    roughness: 0.4,
  });
  const face = new three.Mesh(new three.PlaneGeometry(w * 0.992, h * 0.992), faceMat);
  face.position.z = d * 0.5 + 0.004;
  group.add(face);
  return group;
}

/** Computes an accurate world-bounds sphere on a static InstancedMesh so Three.js frustum-culls it off-screen. */
export function enableInstancedFrustumCulling(inst: THREE.InstancedMesh): void {
  if (inst.count <= 0) return;
  inst.computeBoundingSphere();
  if (inst.boundingSphere) inst.boundingSphere.radius += 2.0;
  inst.frustumCulled = true;
}

const TEXTURE_SLOTS = [
  "map",
  "bumpMap",
  "normalMap",
  "roughnessMap",
  "metalnessMap",
  "emissiveMap",
  "alphaMap",
  "aoMap",
] as const;

/** Exhaustively disposes all unique geometries, materials & textures under an Object3D tree. */
export function disposeObject3DTree(
  three: typeof THREE,
  root: THREE.Object3D,
  clearChildren = true,
  excludeMaterials?: ReadonlySet<THREE.Material>,
): void {
  const geos = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();
  const texs = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const isRenderable =
      obj instanceof three.Mesh ||
      obj instanceof three.Points ||
      obj instanceof three.Line ||
      obj instanceof three.Sprite;
    if (!isRenderable) return;

    if (obj instanceof three.InstancedMesh) obj.dispose();
    if ("geometry" in obj && obj.geometry instanceof three.BufferGeometry) {
      geos.add(obj.geometry);
    }
    const list = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of list) {
      if (!m || excludeMaterials?.has(m)) continue;
      mats.add(m);
      const record = m as unknown as Record<string, unknown>;
      for (const slot of TEXTURE_SLOTS) {
        const tex = record[slot];
        if (tex instanceof three.Texture) texs.add(tex);
      }
    }
  });

  if (clearChildren) root.clear();
  for (const t of texs) t.dispose();
  for (const m of mats) m.dispose();
  for (const g of geos) g.dispose();
}
