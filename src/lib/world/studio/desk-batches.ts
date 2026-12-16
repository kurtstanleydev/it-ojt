import type * as THREE from "three";
import { OFFICE_FLOOR_Y } from "@/lib/world/layout";
import { to3dX, to3dZ } from "@/lib/world/studio/room-types";
import { createSoftRadialTexture } from "@/lib/world/three-textures";
import type { WorldDeskSlot } from "@/lib/world/types";

/** Only static furniture shares draw calls. Live screens, proxies, rings and awards
 * keep their original Object3D handles and local transforms. */
export function batchDeskFurniture(
  three: typeof THREE,
  row: THREE.Group,
  live: ReadonlySet<THREE.Object3D>,
) {
  const batches = new Map<string, THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]>();
  row.updateWorldMatrix(true, true);
  const toLocal = row.matrixWorld.clone().invert();
  const local = new three.Matrix4();
  const isLiveNode = (obj: THREE.Object3D): boolean => {
    let cur: THREE.Object3D | null = obj;
    while (cur && cur !== row) {
      if (live.has(cur)) return true;
      cur = cur.parent;
    }
    return false;
  };
  row.traverse((obj) => {
    if (!(obj instanceof three.Mesh) || isLiveNode(obj) || Array.isArray(obj.material) ||
        !obj.material.visible || obj.material.transparent || !obj.visible) return;
    const key = [obj.geometry.uuid, obj.material.uuid, obj.castShadow, obj.receiveShadow].join(":");
    const meshes = batches.get(key);
    if (meshes) meshes.push(obj);
    else batches.set(key, [obj]);
  });
  for (const meshes of batches.values()) {
    if (meshes.length < 2) continue;
    const first = meshes[0]!;
    const batch = new three.InstancedMesh(first.geometry, first.material, meshes.length);
    batch.castShadow = first.castShadow;
    batch.receiveShadow = first.receiveShadow;
    meshes.forEach((mesh, index) => {
      batch.setMatrixAt(index, local.multiplyMatrices(toLocal, mesh.matrixWorld));
      mesh.removeFromParent();
    });
    batch.instanceMatrix.needsUpdate = true;
    batch.computeBoundingSphere();
    row.add(batch);
  }
}

export function deskContactShadows(three: typeof THREE, desks: readonly WorldDeskSlot[]) {
  const mat = new three.MeshBasicMaterial({
    map: createSoftRadialTexture(three, "rgba(34,21,31,0.46)", "rgba(34,21,31,0)"),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const shadows = new three.InstancedMesh(new three.PlaneGeometry(1, 1), mat, desks.length * 2);
  const stamp = new three.Object3D();
  stamp.rotation.x = -Math.PI / 2;
  desks.forEach((desk, i) => {
    stamp.position.set(to3dX(desk.x + desk.w / 2), OFFICE_FLOOR_Y + 0.024, to3dZ(desk.y + desk.h / 2));
    stamp.scale.set(4.1, 2.42, 1);
    stamp.updateMatrix();
    shadows.setMatrixAt(i * 2, stamp.matrix);
    stamp.position.z += 0.94;
    stamp.scale.set(1.26, 1.18, 1);
    stamp.updateMatrix();
    shadows.setMatrixAt(i * 2 + 1, stamp.matrix);
  });
  shadows.instanceMatrix.needsUpdate = true;
  shadows.computeBoundingSphere();
  return shadows;
}
