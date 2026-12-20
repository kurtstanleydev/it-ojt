import type * as THREE from "three";
import { makeCanvasTexture } from "@/lib/world/textures/texture-helpers";

/** Classic CS 1.6 Canyon Fortress muted tactical courtyard grass. */
export function createFpsCanyonGrassTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.fillStyle = "#537349";
      ctx.fillRect(0, 0, 256, 256);

      // Subtle mottled courtyard turf variation
      for (let i = 0; i < 900; i += 1) {
        const x = (i * 61 + 19) % 256;
        const y = (i * 103 + 37) % 256;
        ctx.fillStyle =
          i % 3 === 0
            ? "rgba(130, 165, 108, 0.12)"
            : i % 3 === 1
              ? "rgba(42, 62, 36, 0.14)"
              : "rgba(95, 110, 72, 0.1)";
        ctx.fillRect(x, y, 4, 3);
      }
    },
    { repeatX: 16, repeatY: 14, anisotropy },
  );
}

/** Weathered tan-grey stone brick perimeter wall (matching classic CS canyon fort). */
export function createFpsStoneBrickTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.fillStyle = "#8C7D6B";
      ctx.fillRect(0, 0, 256, 256);
      const rows = 8;
      const rh = 256 / rows;
      for (let r = 0; r < rows; r += 1) {
        const y = r * rh;
        const off = (r % 2) * 32;
        for (let c = -1; c < 5; c += 1) {
          const x = c * 64 + off;
          const v = (r * 11 + c * 7) & 3;
          ctx.fillStyle = v === 0 ? "#998A77" : v === 1 ? "#807160" : v === 2 ? "#8E806D" : "#776858";
          ctx.fillRect(x + 2, y + 2, 60, rh - 4);
        }
        ctx.fillStyle = "rgba(38, 30, 24, 0.35)";
        ctx.fillRect(0, y, 256, 2);
      }
      const ao = ctx.createLinearGradient(0, 170, 0, 256);
      ao.addColorStop(0, "rgba(0,0,0,0)");
      ao.addColorStop(1, "rgba(25,18,12,0.32)");
      ctx.fillStyle = ao;
      ctx.fillRect(0, 170, 256, 86);
    },
    { repeatX: 3, repeatY: 1, anisotropy },
  );
}

/** Iconic blue-grey concrete block divider walls from classic CS canyon courtyard. */
export function createFpsSlateDividerTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.fillStyle = "#5F7785";
      ctx.fillRect(0, 0, 256, 256);
      const rows = 6;
      const rh = 256 / rows;
      for (let r = 0; r < rows; r += 1) {
        const y = r * rh;
        const off = (r % 2) * 42;
        for (let c = -1; c < 4; c += 1) {
          const x = c * 84 + off;
          const v = (r * 5 + c * 9) & 3;
          ctx.fillStyle = v === 0 ? "#698290" : v === 1 ? "#566D7A" : v === 2 ? "#617A88" : "#4E6471";
          ctx.fillRect(x + 2, y + 2, 80, rh - 4);
        }
        ctx.fillStyle = "rgba(18, 28, 36, 0.32)";
        ctx.fillRect(0, y, 256, 2);
      }
      const ao = ctx.createLinearGradient(0, 180, 0, 256);
      ao.addColorStop(0, "rgba(0,0,0,0)");
      ao.addColorStop(1, "rgba(12,20,28,0.28)");
      ctx.fillStyle = ao;
      ctx.fillRect(0, 180, 256, 76);
    },
    { repeatX: 2, repeatY: 1, anisotropy },
  );
}
