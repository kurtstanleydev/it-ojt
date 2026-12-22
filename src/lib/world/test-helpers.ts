import type * as THREE from "three";

/**
 * Installs a lightweight zero-overhead canvas stub on `globalThis.document`
 * so Three.js procedural builders run deterministically under Node Vitest.
 */
export function stubWorldCanvasDocument(): void {
  (globalThis as unknown as { document: unknown }).document = {
    createElement: () => ({ width: 0, height: 0, getContext: () => null }),
  };
}

/** Zero-allocation check that every coordinate in a BufferAttribute array is finite. */
export function findNonFiniteIndex(arr: ArrayLike<number>): number {
  for (let i = 0; i < arr.length; i += 1) {
    if (!Number.isFinite(arr[i])) return i;
  }
  return -1;
}

/** Counts visible draw calls across an Object3D subtree. */
export function countVisibleDrawCalls(three: typeof THREE, root: THREE.Object3D): number {
  let draws = 0;
  root.traverse((obj) => {
    if (!obj.visible || !(obj instanceof three.Mesh)) return;
    if (Array.isArray(obj.material)) draws += obj.material.length;
    else if (obj.material.visible) draws += 1;
  });
  return draws;
}
