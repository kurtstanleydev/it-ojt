import type * as THREE from "three";
import { makeCanvasTexture } from "@/lib/world/textures/texture-helpers";

/** Matte tactile sports-court acrylic with micro-rubber speckle and subtle panel seams. */
export function createCourtAcrylicTexture(
  three: typeof THREE,
  baseHex: string,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 256, 256);

      // Soft painter-grade tonal mottling (cozy AC:NH acrylic feel)
      for (let i = 0; i < 28; i += 1) {
        const x = ((i * 73 + 19) % 256);
        const y = ((i * 119 + 41) % 256);
        const r = 24 + (i % 4) * 14;
        const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
        grad.addColorStop(
          0,
          i % 2 === 0 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.045)",
        );
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }

      // Fine matte rubber grip speckle
      for (let i = 0; i < 650; i += 1) {
        const x = (i * 53 + (i % 7) * 13) % 256;
        const y = (i * 97 + (i % 11) * 17) % 256;
        ctx.fillStyle =
          i % 3 === 0 ? "rgba(255,255,255,0.065)" : "rgba(0,0,0,0.055)";
        ctx.fillRect(x, y, 2, 2);
      }

      // Subtle court roll seam lines
      ctx.fillStyle = "rgba(0,0,0,0.045)";
      ctx.fillRect(0, 127, 256, 1);
      ctx.fillRect(127, 0, 1, 256);
    },
    { repeatX: 6, repeatY: 8, anisotropy },
  );
}

/** Stylized concrete paver deck with beveled expansion joints and warm aggregate grain. */
export function createSlatePaverDeckTexture(
  three: typeof THREE,
  baseHex: string,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 256, 256);

      // Subtle per-slab tonal variation (4x4 cozy stone pavers)
      const tile = 64;
      for (let ty = 0; ty < 4; ty += 1) {
        for (let tx = 0; tx < 4; tx += 1) {
          const hash = (tx * 17 + ty * 31) % 5;
          ctx.fillStyle =
            hash < 2
              ? "rgba(255,255,255,0.04)"
              : hash === 2
                ? "rgba(0,0,0,0.045)"
                : "rgba(255,248,235,0.02)";
          ctx.fillRect(tx * tile + 2, ty * tile + 2, tile - 4, tile - 4);
          // Crisp top-left bevel catchlight
          ctx.fillStyle = "rgba(255,255,255,0.07)";
          ctx.fillRect(tx * tile + 2, ty * tile + 2, tile - 4, 2);
          ctx.fillRect(tx * tile + 2, ty * tile + 2, 2, tile - 4);
        }
      }

      // Fine concrete aggregate speckle
      for (let i = 0; i < 520; i += 1) {
        const x = (i * 41 + 13) % 256;
        const y = (i * 89 + 29) % 256;
        ctx.fillStyle =
          i % 2 === 0 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.065)";
        ctx.fillRect(x, y, 2, 2);
      }

      // Recessed expansion joints
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      for (let g = 0; g < 256; g += tile) {
        ctx.fillRect(0, g, 256, 2);
        ctx.fillRect(g, 0, 2, 256);
      }
    },
    { repeatX: 7, repeatY: 11, anisotropy },
  );
}

/** Woven stadium windscreen fabric with subtle crosshatch and reinforced top/bottom hem. */
export function createWindscreenMeshTexture(
  three: typeof THREE,
  baseHex: string,
  accentHex: string,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    128,
    (ctx) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 256, 128);

      // Vertical & horizontal woven mesh ribs
      ctx.fillStyle = "rgba(0,0,0,0.12)";
      for (let x = 0; x < 256; x += 6) ctx.fillRect(x, 0, 1, 128);
      for (let y = 0; y < 128; y += 6) ctx.fillRect(0, y, 256, 1);

      // Gentle vertical AO gradient (darker near bottom ground seam)
      const ao = ctx.createLinearGradient(0, 0, 0, 128);
      ao.addColorStop(0, "rgba(255,255,255,0.07)");
      ao.addColorStop(0.65, "rgba(0,0,0,0)");
      ao.addColorStop(1, "rgba(0,0,0,0.26)");
      ctx.fillStyle = ao;
      ctx.fillRect(0, 0, 256, 128);

      // Accent top trim & brass grommets
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 0, 256, 8);
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      for (let gx = 16; gx < 256; gx += 32) {
        ctx.beginPath();
        ctx.arc(gx, 14, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { repeatX: 3, repeatY: 1, anisotropy },
  );
}

/** Ribbed architectural metal roof texture for dugouts, bleachers, and sheds. */
export function createCorrugatedAwningTexture(
  three: typeof THREE,
  baseHex: string,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    128,
    (ctx) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 256, 128);
      for (let x = 0; x < 256; x += 16) {
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.fillRect(x, 0, 5, 128);
        ctx.fillStyle = "rgba(0,0,0,0.18)";
        ctx.fillRect(x + 9, 0, 4, 128);
      }
      // Front drip-edge shadow
      const edge = ctx.createLinearGradient(0, 0, 0, 128);
      edge.addColorStop(0, "rgba(255,255,255,0.08)");
      edge.addColorStop(0.85, "rgba(0,0,0,0)");
      edge.addColorStop(1, "rgba(0,0,0,0.22)");
      ctx.fillStyle = edge;
      ctx.fillRect(0, 0, 256, 128);
    },
    { repeatX: 2, repeatY: 1, anisotropy },
  );
}
