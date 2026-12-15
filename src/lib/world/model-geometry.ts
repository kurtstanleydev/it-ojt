import type * as THREE from "three";

/** Fixed-cost bevel, with flat face normals and matching normals at each seam. */
export function softBox(
  three: typeof THREE,
  width: number,
  height: number,
  depth: number,
  radius: number,
) {
  const geo = new three.BoxGeometry(width, height, depth, 3, 3, 3);
  const position = geo.getAttribute("position");
  const normal = geo.getAttribute("normal");
  const r = Math.min(radius, Math.min(width, height, depth) * 0.49);
  const point = new three.Vector3();
  const center = new three.Vector3();
  const extent = new three.Vector3(width, height, depth).multiplyScalar(0.5);
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i);
    for (const axis of ["x", "y", "z"] as const) {
      center[axis] = Math.sign(point[axis]) * (extent[axis] - r);
      point[axis] = Math.abs(point[axis]) > extent[axis] * 0.5 ? Math.sign(point[axis]) : 0;
    }
    point.normalize();
    normal.setXYZ(i, point.x, point.y, point.z);
    center.addScaledVector(point, r);
    position.setXYZ(i, center.x, center.y, center.z);
  }
  return geo;
}

/** Revolve a hand-drawn cross-section, listed bottom to top. */
export function turnedProfile(
  three: typeof THREE,
  section: ReadonlyArray<readonly [radius: number, height: number]>,
  segments = 18,
) {
  return new three.LatheGeometry(section.map(([r, y]) => new three.Vector2(r, y)), segments);
}
