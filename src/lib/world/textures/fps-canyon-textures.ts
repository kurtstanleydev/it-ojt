import type * as THREE from "three";
import { makeCanvasTexture } from "@/lib/world/textures/texture-helpers";

/** Classic CS 1.6 Canyon Fortress muted tactical courtyard grass with blade grain & worn earth patches. */
export function createFpsCanyonGrassTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    512,
    (ctx) => {
      ctx.fillStyle = "#527347";
      ctx.fillRect(0, 0, 512, 512);

      // Subtle worn dirt/clover mottling
      for (let i = 0; i < 90; i += 1) {
        const x = (i * 97 + 29) % 512;
        const y = (i * 149 + 41) % 512;
        const r = 18 + (i % 24);
        ctx.fillStyle = i % 2 === 0 ? "rgba(104, 128, 76, 0.14)" : "rgba(62, 82, 48, 0.16)";
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Stylized grass blade strokes
      for (let i = 0; i < 2400; i += 1) {
        const x = (i * 61 + 19) % 512;
        const y = (i * 103 + 37) % 512;
        ctx.fillStyle =
          i % 3 === 0
            ? "rgba(138, 174, 112, 0.16)"
            : i % 3 === 1
              ? "rgba(38, 58, 32, 0.18)"
              : "rgba(98, 118, 74, 0.14)";
        ctx.fillRect(x, y, 2, 5);
      }
    },
    { repeatX: 12, repeatY: 10, anisotropy },
  );
}

/** Weathered tan-grey stone brick perimeter wall (matching classic CS canyon fort). */
export function createFpsStoneBrickTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    512,
    (ctx) => {
      ctx.fillStyle = "#8C7D6B";
      ctx.fillRect(0, 0, 512, 512);
      const rows = 8;
      const rh = 512 / rows;
      for (let r = 0; r < rows; r += 1) {
        const y = r * rh;
        const off = (r % 2) * 64;
        for (let c = -1; c < 5; c += 1) {
          const x = c * 128 + off;
          const v = (r * 11 + c * 7) & 3;
          ctx.fillStyle = v === 0 ? "#9A8B78" : v === 1 ? "#7F705F" : v === 2 ? "#8E806D" : "#756655";
          ctx.fillRect(x + 3, y + 3, 122, rh - 6);
          ctx.fillStyle = "rgba(255,248,236,0.12)";
          ctx.fillRect(x + 3, y + 3, 122, 4);
          ctx.fillStyle = "rgba(34,26,18,0.34)";
          ctx.fillRect(x, y, 3, rh);
        }
        ctx.fillStyle = "rgba(36, 28, 22, 0.42)";
        ctx.fillRect(0, y, 512, 4);
      }
      for (let i = 0; i < 1200; i += 1) {
        const x = (i * 83) % 512;
        const y = (i * 139) % 512;
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,250,240,0.06)" : "rgba(32,24,18,0.1)";
        ctx.fillRect(x, y, 3, 2);
      }
      const ao = ctx.createLinearGradient(0, 340, 0, 512);
      ao.addColorStop(0, "rgba(0,0,0,0)");
      ao.addColorStop(1, "rgba(22,16,10,0.38)");
      ctx.fillStyle = ao;
      ctx.fillRect(0, 340, 512, 172);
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
    512,
    512,
    (ctx) => {
      ctx.fillStyle = "#5E7685";
      ctx.fillRect(0, 0, 512, 512);
      const rows = 6;
      const rh = 512 / rows;
      for (let r = 0; r < rows; r += 1) {
        const y = r * rh;
        const off = (r % 2) * 84;
        for (let c = -1; c < 4; c += 1) {
          const x = c * 168 + off;
          const v = (r * 5 + c * 9) & 3;
          ctx.fillStyle = v === 0 ? "#6A8493" : v === 1 ? "#546B78" : v === 2 ? "#607A89" : "#4C626F";
          ctx.fillRect(x + 3, y + 3, 162, rh - 6);
          ctx.fillStyle = "rgba(220,240,255,0.11)";
          ctx.fillRect(x + 3, y + 3, 162, 4);
          ctx.fillStyle = "rgba(16,26,34,0.34)";
          ctx.fillRect(x, y, 3, rh);
        }
        ctx.fillStyle = "rgba(16, 26, 34, 0.38)";
        ctx.fillRect(0, y, 512, 4);
      }
      const ao = ctx.createLinearGradient(0, 360, 0, 512);
      ao.addColorStop(0, "rgba(0,0,0,0)");
      ao.addColorStop(1, "rgba(10,18,26,0.34)");
      ctx.fillStyle = ao;
      ctx.fillRect(0, 360, 512, 152);
    },
    { repeatX: 2, repeatY: 1, anisotropy },
  );
}
