import type * as THREE from "three";

/** Fronds pivot from the trunk. Split edges and a raised midrib catch side light. */
export function palmLeaf(three: typeof THREE) {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  for (let row = 0; row <= 10; row++) {
    const t = row / 10;
    const y = 2.1 * t - 2.55 * t * t;
    const w = 0.016 + Math.sin(t * Math.PI) ** 0.75 * (row % 2 ? 0.37 : 0.23);
    const z = 2.15 * t;
    positions.push(-w, y - w * 0.48, z, 0, y, z, w, y - w * 0.48, z);
    const shade = 0.46 + t * 0.52;
    colors.push(shade, shade, shade, 1, 1, 0.86, shade, shade, shade);
    if (row === 0) continue;
    const a = row * 3;
    indices.push(a - 3, a, a - 2, a - 2, a, a + 1, a - 2, a + 1, a - 1, a - 1, a + 1, a + 2);
  }
  const geo = new three.BufferGeometry();
  geo.setAttribute("position", new three.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new three.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** A single continuous, tapered trunk in local coordinates. */
export function palmTrunk(three: typeof THREE) {
  const geo = new three.CylinderGeometry(0.109, 0.212, 3.68, 8, 8);
  const pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const h = pos.getY(i) + 1.84;
    pos.setXYZ(i, pos.getX(i) + 1.18 * (h / 3.68) ** 2, h, pos.getZ(i));
  }
  geo.computeVertexNormals();
  return geo;
}

/** Concentric strips leave the land empty and concentrate vertices near the surf. */
export function lagoonGeometry(three: typeof THREE, foam: boolean) {
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const rings: ReadonlyArray<[number, string]> = foam
    ? [[-0.15, "#ffffff"], [1.65, "#ffffff"]]
    : [[-0.3, "#a4e9cf"], [3, "#4bcabb"], [12, "#179eae"], [34, "#176d99"], [88, "#206a92"], [270, "#21547e"]];
  const color = new three.Color();
  const segments = 64;
  for (let side = 0; side < 4; side++) {
    const horizontal = side % 2 === 0;
    const sign = side < 2 ? 1 : -1;
    for (let step = 0; step <= segments; step++) {
      const t = step * 2 / segments - 1;
      const wave = Math.sin(step * 1.3) * 0.19 + Math.sin(step * 0.7) * 0.14;
      for (const [ring, hex] of rings) {
        const d = ring + (1 - Math.abs(t)) * wave * Math.min(6, Math.max(0, ring * 1.5));
        const x = sign * (117.0 + d) * (horizontal ? t : 1);
        const z = sign * (85.0 + d) * (horizontal ? -1 : t) + 7.5;
        const i = positions.length / 3;
        positions.push(x, 0, z);
        color.set(hex);
        colors.push(color.r, color.g, color.b);
        if (foam) uvs.push(step / 4, ring < 0 ? 0 : 1);
        else uvs.push(x / 660, z / 660);
        if (step > 0 && ring !== rings[0]![0]) {
          const prev = i - rings.length;
          indices.push(prev - 1, i - 1, i, prev - 1, i, prev);
        }
      }
    }
  }
  const geo = new three.BufferGeometry();
  geo.setAttribute("position", new three.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new three.Float32BufferAttribute(uvs, 2));
  geo.setAttribute("color", new three.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Sculpted tropical mountain/cordillera silhouettes with valley-to-crest atmospheric shading & clean ridge UVs. */
export function islandRidge(three: typeof THREE) {
  const geo = new three.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const pos = geo.getAttribute("position");
  const uv = geo.getAttribute("uv");
  const colors: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const rawY = pos.getY(i);
    const ridgeNoise =
      0.84 +
      0.22 * Math.sin(4.5 * x + z * 3.2) +
      0.14 * Math.cos(8.5 * z - x * 6.0) +
      0.08 * Math.sin(15 * x + 11 * z);
    const h = Math.max(0, rawY ** 1.48 * ridgeNoise);
    pos.setY(i, h);
    // Cylindrical-planar ridge UVs so forest canopy texture wraps seamlessly without pole pinching
    const ang = Math.atan2(z, x) / (Math.PI * 2) + 0.5;
    uv.setXY(i, ang * 2.0, Math.min(1, 1 - rawY));
    // Cool misty foothills -> lush deep forest mid-slopes -> sunlit mossy ridge crests
    const r = 0.42 + h * 0.48;
    const g = 0.58 + h * 0.39;
    const b = 0.68 + h * 0.24;
    colors.push(r, g, b);
  }
  geo.setAttribute("color", new three.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}
