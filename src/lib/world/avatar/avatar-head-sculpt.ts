import type * as THREE from "three";
import type { SavedWorldChinStyle } from "@/lib/preferences/constants";

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep01(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

/**
 * Generates an organically vertex-deformed 3D head geometry from the base sphere
 * so every chin/jaw option (Normal, Mahaba Baba, Tabingi Kaliwa/Kanan, Panga)
 * reshapes the actual lower face seamlessly with zero glued-on primitive lumps.
 */
export function createSculptedHeadGeometry(
  baseHeadGeo: THREE.BufferGeometry,
  chinStyle: SavedWorldChinStyle,
): THREE.BufferGeometry {
  if (chinStyle === "normal") return baseHeadGeo;

  const geo = baseHeadGeo.clone();
  const pos = geo.attributes.position;
  if (!pos) return geo;

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    // Preserve upper face (eyes at y=+0.01, brows, ears, forehead, hairline) 100% untouched.
    if (y >= -0.025) continue;

    const t = clamp01((-y - 0.025) / 0.3);
    const w = smoothstep01(t);
    const front = clamp01((z + 0.08) / 0.38);

    let nx = x;
    let ny = y;
    let nz = z;

    if (chinStyle === "crooked-left" || chinStyle === "crooked-right") {
      const dir = chinStyle === "crooked-left" ? -1 : 1;
      const jawWeight = Math.pow(t, 1.32);
      const frontWeight = 0.48 + 0.52 * front;
      // Smooth continuous lateral jaw/chin skew across the whole lower face
      nx += dir * 0.132 * jawWeight * frontWeight;
      // Gently tuck the opposite lower cheek inward so the silhouette curves cleanly
      if (x * dir < 0) {
        nx += dir * 0.03 * w * front;
      }
      // Subtle asymmetric chin point & slight forward projection
      const targetSide = clamp01((x * dir + 0.12) / 0.34);
      ny -= 0.034 * w * front * (0.55 + 0.45 * targetSide);
      nz += 0.032 * w * front;
    } else if (chinStyle === "long") {
      const centerFocus = Math.exp(-Math.pow(x / 0.22, 2));
      const chinFocus = Math.exp(-Math.pow(x / 0.145, 2));
      const extWeight = Math.pow(t, 1.28);
      // Taper lower jaw width gracefully into an unmistakable sculpted long chin
      nx *= 1 - 0.18 * w * front;
      ny -= 0.155 * extWeight * (0.36 + 0.64 * centerFocus) * (0.42 + 0.58 * front);
      nz += 0.072 * w * chinFocus * front;
      // Subtle sculpted vertex chin cleft dimple (zero floating overlay mesh!)
      const dimple =
        0.012 *
        Math.exp(-Math.pow(x / 0.024, 2)) *
        Math.exp(-Math.pow((t - 0.78) / 0.16, 2)) *
        front;
      nz -= dimple;
    } else if (chinStyle === "square") {
      const jawBand = Math.exp(-Math.pow((t - 0.56) / 0.28, 2));
      const sideWeight = Math.min(1, Math.abs(x) / 0.125);
      // Broaden mandibular jaw angles into a chiseled square jawline
      nx += Math.sign(x) * 0.072 * jawBand * sideWeight * (0.42 + 0.58 * front);
      nz += 0.038 * w * front * Math.exp(-Math.pow(x / 0.24, 2));
      // Gently flatten the very bottom chin shelf for a strong jaw base
      if (y < -0.268) {
        ny = -0.268 + (y + 0.268) * 0.42;
      }
    }

    pos.setXYZ(i, nx, ny, nz);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

export function createAllSculptedHeadGeos(
  baseHeadGeo: THREE.BufferGeometry,
): Record<SavedWorldChinStyle, THREE.BufferGeometry> {
  return {
    normal: baseHeadGeo,
    long: createSculptedHeadGeometry(baseHeadGeo, "long"),
    "crooked-left": createSculptedHeadGeometry(baseHeadGeo, "crooked-left"),
    "crooked-right": createSculptedHeadGeometry(baseHeadGeo, "crooked-right"),
    square: createSculptedHeadGeometry(baseHeadGeo, "square"),
  };
}
