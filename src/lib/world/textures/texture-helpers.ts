import type * as THREE from "three";

export interface CanvasTexOpts {
  repeatX?: number;
  repeatY?: number;
  anisotropy?: number;
  mipmaps?: boolean;
  /** Use `"linear"` for grayscale bump/roughness maps so values stay linear on GPU. */
  colorSpace?: "srgb" | "linear";
}

/** Fast deterministic 0..1 integer hash (eliminates diagonal moiré grid stripes in procedural noise). */
export function hash2d(x: number, y: number, seed = 0): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

export function makeCanvasTexture(
  three: typeof THREE,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  opts: CanvasTexOpts = {},
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx);

  const tex = new three.CanvasTexture(canvas);
  tex.colorSpace = opts.colorSpace === "linear" ? three.NoColorSpace : three.SRGBColorSpace;
  if (opts.repeatX !== undefined && opts.repeatY !== undefined) {
    tex.wrapS = three.RepeatWrapping;
    tex.wrapT = three.RepeatWrapping;
    tex.repeat.set(opts.repeatX, opts.repeatY);
  }
  if (opts.mipmaps === false) {
    tex.generateMipmaps = false;
    tex.minFilter = three.LinearFilter;
  } else {
    tex.minFilter = three.LinearMipmapLinearFilter;
    tex.anisotropy = Math.max(1, Math.min(8, opts.anisotropy ?? 4));
  }
  tex.magFilter = three.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Draws a shape wrapped seamlessly across tile edges so repeated grass/stone never shows seams. */
export function drawWrapped(
  size: number,
  x: number,
  y: number,
  pad: number,
  draw: (ox: number, oy: number) => void,
): void {
  const xs = [0];
  if (x < pad) xs.push(size);
  else if (x > size - pad) xs.push(-size);

  const ys = [0];
  if (y < pad) ys.push(size);
  else if (y > size - pad) ys.push(-size);

  for (const dx of xs) {
    for (const dy of ys) {
      draw(x + dx, y + dy);
    }
  }
}

const LOGO_IMAGE_PROMISES = new Map<string, Promise<HTMLImageElement | null>>();

/** Deduplicated browser loader for static public WebP brand logos used in 3D signage. */
export function loadCachedLogoImage(url: string): Promise<HTMLImageElement | null> {
  if (typeof window === "undefined" || typeof Image === "undefined") {
    return Promise.resolve(null);
  }
  const existing = LOGO_IMAGE_PROMISES.get(url);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
  LOGO_IMAGE_PROMISES.set(url, promise);
  return promise;
}
