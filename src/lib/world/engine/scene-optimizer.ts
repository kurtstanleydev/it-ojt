import type * as THREE from "three";

export interface OptimizeSubtreeOptions {
  /** Objects (and their entire subtrees) that move, toggle visibility, or mutate at runtime. */
  liveRoots?: ReadonlySet<THREE.Object3D>;
  /** Materials mutated at runtime (e.g. emissive/opacity sky updates) — never baked/merged away. */
  liveMaterials?: ReadonlySet<THREE.Material>;
  /** Spatial chunk size in meters for frustum-cullable world batching (0 = single bucket). */
  chunkSize?: number;
  /** Bake untextured opaque Lambert/Standard colors into vertexColors for massive draw-call collapse. */
  mergeVertexColors?: boolean;
  /** Freeze matrixAutoUpdate = false on static nodes (keep root itself untouched when it moves). */
  freezeMatrices?: boolean;
  /** Keep the passed root node's matrixAutoUpdate untouched (true for moving rigid pivots). */
  keepRootDynamic?: boolean;
  /** Dispose replaced geometries/materials that have zero remaining owners inside ownerRootForDispose ?? root. */
  disposeReplaced?: boolean;
  /** Wider owner subtree to check before disposing replaced geometries/materials (prevents disposing shared sibling mats). */
  ownerRootForDispose?: THREE.Object3D;
  /** Optional output lists to track newly created merged geometries/materials for custom disposers (e.g. avatar rigs). */
  outCreatedGeos?: THREE.BufferGeometry[];
  outCreatedMats?: THREE.Material[];
}

export interface OptimizeSubtreeStats {
  meshesBefore: number;
  meshesMerged: number;
  mergedBatches: number;
  frozenNodes: number;
}

interface MergeEntry {
  mesh: THREE.Mesh;
  relMatrix: THREE.Matrix4;
  color: THREE.Color | null;
}

interface MergeBucket {
  parentGroup: THREE.Object3D;
  material: THREE.Material;
  useVertexColors: boolean;
  needsUv: boolean;
  castShadow: boolean;
  receiveShadow: boolean;
  entries: MergeEntry[];
}

function materialTextureKey(m: THREE.Material): string {
  const rec = m as unknown as {
    map?: THREE.Texture | null;
    bumpMap?: THREE.Texture | null;
    emissiveMap?: THREE.Texture | null;
    normalMap?: THREE.Texture | null;
    roughnessMap?: THREE.Texture | null;
    metalnessMap?: THREE.Texture | null;
    alphaMap?: THREE.Texture | null;
    aoMap?: THREE.Texture | null;
  };
  return [
    rec.map?.uuid ?? "",
    rec.bumpMap?.uuid ?? "",
    rec.emissiveMap?.uuid ?? "",
    rec.normalMap?.uuid ?? "",
    rec.roughnessMap?.uuid ?? "",
    rec.metalnessMap?.uuid ?? "",
    rec.alphaMap?.uuid ?? "",
    rec.aoMap?.uuid ?? "",
  ].join(",");
}

function canonicalMaterialKey(m: THREE.Material): string {
  const std = m as THREE.MeshStandardMaterial;
  const col = "color" in m && std.color ? std.color.getHexString() : "";
  const em = "emissive" in m && std.emissive ? std.emissive.getHexString() : "";
  const emI = "emissiveIntensity" in m && typeof std.emissiveIntensity === "number"
    ? std.emissiveIntensity.toFixed(3)
    : "";
  const r = "roughness" in m && typeof std.roughness === "number" ? std.roughness.toFixed(3) : "";
  const mt = "metalness" in m && typeof std.metalness === "number" ? std.metalness.toFixed(3) : "";
  return [
    m.type,
    col,
    em,
    emI,
    r,
    mt,
    m.side,
    m.transparent ? 1 : 0,
    m.opacity.toFixed(3),
    m.alphaTest.toFixed(3),
    m.depthWrite ? 1 : 0,
    m.blending,
    m.vertexColors ? 1 : 0,
    m.toneMapped ? 1 : 0,
    m.polygonOffset ? `${m.polygonOffsetFactor}:${m.polygonOffsetUnits}` : "",
    materialTextureKey(m),
  ].join("|");
}

function isVertexColorBakeable(
  three: typeof THREE,
  mat: THREE.Material,
  liveMaterials: ReadonlySet<THREE.Material>,
): { kind: "lambert" | "standard" | "basic"; key: string; roughness: number; metalness: number } | null {
  if (liveMaterials.has(mat)) return null;
  if (!mat.visible || mat.transparent || mat.alphaTest > 0 || mat.polygonOffset || mat.vertexColors) {
    return null;
  }
  if (materialTextureKey(mat) !== ",,,,,,,") return null;

  if (mat instanceof three.MeshLambertMaterial) {
    if (mat.emissiveIntensity > 0 && (mat.emissive.r > 0 || mat.emissive.g > 0 || mat.emissive.b > 0)) {
      return null;
    }
    return {
      kind: "lambert",
      key: `vc:lambert:${mat.side}:${mat.toneMapped ? 1 : 0}`,
      roughness: 1,
      metalness: 0,
    };
  }
  if (mat instanceof three.MeshStandardMaterial) {
    if (mat.emissiveIntensity > 0 && (mat.emissive.r > 0 || mat.emissive.g > 0 || mat.emissive.b > 0)) {
      return null;
    }
    // Clamp minimum roughness >= 0.18 on static merged metallic buckets for specular anti-aliasing
    const r = Math.max(0.18, Math.round(mat.roughness * 5) / 5);
    const mt = Math.round(mat.metalness * 4) / 4;
    return {
      kind: "standard",
      key: `vc:std:${mat.side}:${r.toFixed(2)}:${mt.toFixed(2)}:${mat.toneMapped ? 1 : 0}`,
      roughness: r,
      metalness: mt,
    };
  }
  if (mat instanceof three.MeshBasicMaterial) {
    return {
      kind: "basic",
      key: `vc:basic:${mat.side}:${mat.toneMapped ? 1 : 0}`,
      roughness: 1,
      metalness: 0,
    };
  }
  return null;
}

function mergeBucketEntries(
  three: typeof THREE,
  bucket: MergeBucket,
): THREE.BufferGeometry | null {
  let totalVerts = 0;
  let totalIndices = 0;

  for (const entry of bucket.entries) {
    const pos = entry.mesh.geometry.getAttribute("position");
    const norm = entry.mesh.geometry.getAttribute("normal");
    if (!pos || !norm) return null;
    if (bucket.needsUv && !entry.mesh.geometry.getAttribute("uv")) return null;
    if (bucket.useVertexColors) {
      const col = entry.mesh.geometry.getAttribute("color");
      if (col && col.itemSize !== 3) return null;
    }
    totalVerts += pos.count;
    const idx = entry.mesh.geometry.getIndex();
    totalIndices += idx ? idx.count : pos.count;
  }
  if (totalVerts === 0 || totalIndices === 0) return null;

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = bucket.needsUv ? new Float32Array(totalVerts * 2) : null;
  const colors = bucket.useVertexColors ? new Float32Array(totalVerts * 3) : null;
  const indices = totalVerts <= 65535
    ? new Uint16Array(totalIndices)
    : new Uint32Array(totalIndices);

  const vec = new three.Vector3();
  const nrm = new three.Vector3();
  const normMat = new three.Matrix3();

  let vOffset = 0;
  let iOffset = 0;

  for (const entry of bucket.entries) {
    const geo = entry.mesh.geometry;
    const pos = geo.getAttribute("position")!;
    const norm = geo.getAttribute("normal")!;
    const uv = uvs ? geo.getAttribute("uv")! : null;
    const srcColor = colors ? geo.getAttribute("color") : null;
    const m = entry.relMatrix;
    normMat.getNormalMatrix(m);

    const cr = entry.color ? entry.color.r : 1;
    const cg = entry.color ? entry.color.g : 1;
    const cb = entry.color ? entry.color.b : 1;

    for (let i = 0; i < pos.count; i += 1) {
      vec.fromBufferAttribute(pos, i).applyMatrix4(m);
      const p3 = (vOffset + i) * 3;
      positions[p3] = vec.x;
      positions[p3 + 1] = vec.y;
      positions[p3 + 2] = vec.z;

      nrm.fromBufferAttribute(norm, i).applyMatrix3(normMat).normalize();
      normals[p3] = nrm.x;
      normals[p3 + 1] = nrm.y;
      normals[p3 + 2] = nrm.z;

      if (uvs && uv) {
        const p2 = (vOffset + i) * 2;
        uvs[p2] = uv.getX(i);
        uvs[p2 + 1] = uv.getY(i);
      }
      if (colors) {
        if (srcColor) {
          colors[p3] = srcColor.getX(i) * cr;
          colors[p3 + 1] = srcColor.getY(i) * cg;
          colors[p3 + 2] = srcColor.getZ(i) * cb;
        } else {
          colors[p3] = cr;
          colors[p3 + 1] = cg;
          colors[p3 + 2] = cb;
        }
      }
    }

    const srcIdx = geo.getIndex();
    if (srcIdx) {
      for (let i = 0; i < srcIdx.count; i += 1) {
        indices[iOffset + i] = srcIdx.getX(i) + vOffset;
      }
      iOffset += srcIdx.count;
    } else {
      for (let i = 0; i < pos.count; i += 1) {
        indices[iOffset + i] = vOffset + i;
      }
      iOffset += pos.count;
    }

    vOffset += pos.count;
  }

  const merged = new three.BufferGeometry();
  merged.setAttribute("position", new three.BufferAttribute(positions, 3));
  merged.setAttribute("normal", new three.BufferAttribute(normals, 3));
  if (uvs) merged.setAttribute("uv", new three.BufferAttribute(uvs, 2));
  if (colors) merged.setAttribute("color", new three.BufferAttribute(colors, 3));
  merged.setIndex(new three.BufferAttribute(indices, 1));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

/** Losslessly optimizes a static/rigid Three.js subtree (material dedup, spatial vertex-color batching, matrix freeze). */
export function optimizeStaticSubtree(
  three: typeof THREE,
  root: THREE.Object3D,
  options: OptimizeSubtreeOptions = {},
): OptimizeSubtreeStats {
  const {
    liveRoots = new Set<THREE.Object3D>(),
    liveMaterials = new Set<THREE.Material>(),
    chunkSize = 0,
    mergeVertexColors = true,
    freezeMatrices = true,
    keepRootDynamic = false,
    disposeReplaced = false,
    ownerRootForDispose,
    outCreatedGeos,
    outCreatedMats,
  } = options;

  root.updateMatrixWorld(true);
  const invRootMatrix = root.matrixWorld.clone().invert();
  const canonicalMats = new Map<string, THREE.Material>();
  const vcMats = new Map<string, THREE.Material>();
  const buckets = new Map<string, MergeBucket>();
  const replacedGeos = new Set<THREE.BufferGeometry>();
  const replacedMats = new Set<THREE.Material>();
  const worldPos = new three.Vector3();

  let meshesBefore = 0;

  function walkCollect(obj: THREE.Object3D) {
    if (obj !== root && liveRoots.has(obj)) return;
    if (!obj.visible && obj !== root) return;

    if (
      obj instanceof three.Mesh &&
      !(obj instanceof three.InstancedMesh) &&
      !Array.isArray(obj.material)
    ) {
      meshesBefore += 1;
      const mat = obj.material;
      const isProtected =
        Boolean(obj.name) ||
        Boolean(obj.userData.isFloor) ||
        Boolean(obj.userData.interactKind) ||
        Boolean(obj.userData.interiorKind);

      if (
        !isProtected &&
        mat.visible &&
        !mat.transparent &&
        obj.geometry.getAttribute("position") &&
        obj.geometry.getAttribute("normal")
      ) {
        const relMatrix = new three.Matrix4().multiplyMatrices(invRootMatrix, obj.matrixWorld);
        if (relMatrix.determinant() > 1e-8) {
          let chunkKey = "0";
          if (chunkSize > 0) {
            worldPos.setFromMatrixPosition(obj.matrixWorld);
            chunkKey = `${Math.floor(worldPos.x / chunkSize)},${Math.floor(worldPos.z / chunkSize)}`;
          }

          const vcSpec = mergeVertexColors ? isVertexColorBakeable(three, mat, liveMaterials) : null;
          let bucketMat: THREE.Material;
          let matKey: string;
          let useVertexColors = false;
          let needsUv = false;
          let entryColor: THREE.Color | null = null;

          if (vcSpec) {
            matKey = vcSpec.key;
            let sharedVc = vcMats.get(matKey);
            if (!sharedVc) {
              if (vcSpec.kind === "lambert") {
                sharedVc = new three.MeshLambertMaterial({
                  color: "#FFFFFF",
                  vertexColors: true,
                  side: mat.side,
                  toneMapped: mat.toneMapped,
                });
              } else if (vcSpec.kind === "standard") {
                sharedVc = new three.MeshStandardMaterial({
                  color: "#FFFFFF",
                  roughness: vcSpec.roughness,
                  metalness: vcSpec.metalness,
                  vertexColors: true,
                  side: mat.side,
                  toneMapped: mat.toneMapped,
                });
              } else {
                sharedVc = new three.MeshBasicMaterial({
                  color: "#FFFFFF",
                  vertexColors: true,
                  side: mat.side,
                  toneMapped: mat.toneMapped,
                });
              }
              vcMats.set(matKey, sharedVc);
            }
            bucketMat = sharedVc;
            useVertexColors = true;
            entryColor = (mat as THREE.MeshLambertMaterial).color;
          } else {
            if (liveMaterials.has(mat)) {
              matKey = `live:${mat.uuid}`;
              bucketMat = mat;
            } else {
              const sig = canonicalMaterialKey(mat);
              const existing = canonicalMats.get(sig);
              if (existing) {
                bucketMat = existing;
                if (existing !== mat) replacedMats.add(mat);
              } else {
                canonicalMats.set(sig, mat);
                bucketMat = mat;
              }
              matKey = `mat:${bucketMat.uuid}`;
            }
            needsUv = materialTextureKey(bucketMat) !== ",,,,,,,";
          }

          if (!needsUv || obj.geometry.getAttribute("uv")) {
            const bKey = `${chunkKey}|${matKey}|${obj.castShadow ? 1 : 0}|${obj.receiveShadow ? 1 : 0}`;
            let bucket = buckets.get(bKey);
            if (!bucket) {
              bucket = {
                parentGroup: root,
                material: bucketMat,
                useVertexColors,
                needsUv,
                castShadow: obj.castShadow,
                receiveShadow: obj.receiveShadow,
                entries: [],
              };
              buckets.set(bKey, bucket);
            }
            bucket.entries.push({ mesh: obj, relMatrix, color: entryColor });
          }
        }
      }
    }

    const children = obj.children;
    for (let i = 0; i < children.length; i += 1) {
      walkCollect(children[i]!);
    }
  }

  walkCollect(root);

  let meshesMerged = 0;
  let mergedBatches = 0;
  const usedVcMats = new Set<THREE.Material>();

  for (const bucket of buckets.values()) {
    if (bucket.entries.length < 2) continue;
    const mergedGeo = mergeBucketEntries(three, bucket);
    if (!mergedGeo) continue;

    const mergedMesh = new three.Mesh(mergedGeo, bucket.material);
    mergedMesh.castShadow = bucket.castShadow;
    mergedMesh.receiveShadow = bucket.receiveShadow;
    mergedMesh.frustumCulled = true;
    bucket.parentGroup.add(mergedMesh);
    outCreatedGeos?.push(mergedGeo);
    if (bucket.useVertexColors) usedVcMats.add(bucket.material);

    for (const entry of bucket.entries) {
      if (disposeReplaced) {
        replacedGeos.add(entry.mesh.geometry);
        if (!Array.isArray(entry.mesh.material) && entry.mesh.material !== bucket.material) {
          replacedMats.add(entry.mesh.material);
        }
      }
      entry.mesh.removeFromParent();
    }
    meshesMerged += bucket.entries.length;
    mergedBatches += 1;
  }

  // Dispose unused temporary vertex-color materials (buckets that had < 2 entries)
  for (const m of vcMats.values()) {
    if (!usedVcMats.has(m)) m.dispose();
    else outCreatedMats?.push(m);
  }

  // Prune empty non-live wrapper groups left behind after merging
  function pruneEmptyGroups(obj: THREE.Object3D): boolean {
    if (obj === root || liveRoots.has(obj)) return false;
    for (let i = obj.children.length - 1; i >= 0; i -= 1) {
      pruneEmptyGroups(obj.children[i]!);
    }
    if (obj.type === "Group" && obj.children.length === 0) {
      obj.removeFromParent();
      return true;
    }
    return false;
  }
  for (let i = root.children.length - 1; i >= 0; i -= 1) {
    pruneEmptyGroups(root.children[i]!);
  }

  if (disposeReplaced && (replacedGeos.size > 0 || replacedMats.size > 0)) {
    const checkRoot = ownerRootForDispose ?? root;
    const stillUsedGeos = new Set<THREE.BufferGeometry>();
    const stillUsedMats = new Set<THREE.Material>();
    checkRoot.traverse((obj) => {
      if (obj instanceof three.Mesh || obj instanceof three.Points) {
        stillUsedGeos.add(obj.geometry);
        const list = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of list) stillUsedMats.add(m);
      }
    });
    for (const g of replacedGeos) {
      if (!stillUsedGeos.has(g)) g.dispose();
    }
    for (const m of replacedMats) {
      if (!stillUsedMats.has(m) && !liveMaterials.has(m)) m.dispose();
    }
  }

  let frozenNodes = 0;
  if (freezeMatrices) {
    root.updateMatrixWorld(true);
    const freezeWalk = (obj: THREE.Object3D) => {
      if (obj !== root && (liveRoots.has(obj) || !obj.visible || Boolean(obj.name))) return;
      if (!(keepRootDynamic && obj === root)) {
        obj.matrixAutoUpdate = false;
        frozenNodes += 1;
      }
      for (let i = 0; i < obj.children.length; i += 1) freezeWalk(obj.children[i]!);
    };
    freezeWalk(root);
  }

  return { meshesBefore, meshesMerged, mergedBatches, frozenNodes };
}
