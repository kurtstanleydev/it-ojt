import type * as THREE from "three";
import { makeCanvasTexture } from "@/lib/world/textures/texture-helpers";

/** Desert sandstone ashlar blocks (cs_deathmap / dust-inspired warm stylized stone). */
export function createFpsSandstoneTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.fillStyle = "#D6BC8B";
      ctx.fillRect(0, 0, 256, 256);

      const rows = 4;
      const rowH = 256 / rows;
      for (let r = 0; r < rows; r += 1) {
        const y = r * rowH;
        const offset = (r % 2) * 64;
        for (let c = -1; c < 3; c += 1) {
          const x = c * 128 + offset;
          const shade = ((r * 7 + c * 13) & 3);
          ctx.fillStyle =
            shade === 0 ? "#DFC89B" : shade === 1 ? "#CDB17E" : shade === 2 ? "#D8BF8E" : "#C6A974";
          ctx.fillRect(x + 2, y + 2, 124, rowH - 4);
          // Warm sunlit top highlight
          ctx.fillStyle = "rgba(255,250,235,0.18)";
          ctx.fillRect(x + 2, y + 2, 124, 4);
        }
      }

      // Fine warm desert grain
      for (let i = 0; i < 600; i += 1) {
        const x = (i * 53 + 17) % 256;
        const y = (i * 97 + 31) % 256;
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(90,62,28,0.08)";
        ctx.fillRect(x, y, 2, 2);
      }

      // Mortar joints
      ctx.fillStyle = "rgba(92,69,38,0.34)";
      for (let r = 0; r < rows; r += 1) {
        ctx.fillRect(0, r * rowH, 256, 3);
      }
    },
    { repeatX: 2, repeatY: 1, anisotropy },
  );
}

/** Iconic CS wooden military supply crate with framed border & diagonal cross-brace. */
export function createFpsCrateTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.fillStyle = "#B6864C";
      ctx.fillRect(0, 0, 256, 256);

      // Horizontal wood planks
      for (let y = 0; y < 256; y += 32) {
        ctx.fillStyle = y % 64 === 0 ? "rgba(255,245,220,0.07)" : "rgba(60,35,10,0.08)";
        ctx.fillRect(0, y, 256, 30);
        ctx.fillStyle = "rgba(55,32,12,0.28)";
        ctx.fillRect(0, y + 30, 256, 2);
      }

      // Diagonal brace
      ctx.strokeStyle = "#946834";
      ctx.lineWidth = 26;
      ctx.beginPath();
      ctx.moveTo(22, 234);
      ctx.lineTo(234, 22);
      ctx.stroke();

      // Outer wooden frame
      ctx.strokeStyle = "#8C6130";
      ctx.lineWidth = 28;
      ctx.strokeRect(14, 14, 228, 228);

      // Dark inner bevel & corner bolts
      ctx.strokeStyle = "rgba(45,25,8,0.45)";
      ctx.lineWidth = 3;
      ctx.strokeRect(28, 28, 200, 200);
      ctx.fillStyle = "#334155";
      for (const [bx, by] of [[16, 16], [240, 16], [16, 240], [240, 240]] as const) {
        ctx.beginPath();
        ctx.arc(bx, by, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { repeatX: 1, repeatY: 1, anisotropy },
  );
}

/** Sun-baked desert courtyard paving with expansion seams for the 90m x 90m arena floor. */
export function createFpsArenaGroundTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.fillStyle = "#CBB58A";
      ctx.fillRect(0, 0, 256, 256);

      // Large sandstone courtyard tiles (2x2 per repeat)
      for (let ty = 0; ty < 2; ty += 1) {
        for (let tx = 0; tx < 2; tx += 1) {
          ctx.fillStyle = (tx + ty) % 2 === 0 ? "rgba(255,248,225,0.06)" : "rgba(110,85,48,0.06)";
          ctx.fillRect(tx * 128 + 2, ty * 128 + 2, 124, 124);
        }
      }

      // Sand grit & warm dust drifts
      for (let i = 0; i < 720; i += 1) {
        const x = (i * 47 + 11) % 256;
        const y = (i * 83 + 23) % 256;
        ctx.fillStyle = i % 3 === 0 ? "rgba(255,250,235,0.07)" : "rgba(95,72,38,0.08)";
        ctx.fillRect(x, y, 2, 2);
      }

      ctx.fillStyle = "rgba(88,68,40,0.22)";
      ctx.fillRect(0, 0, 256, 2);
      ctx.fillRect(0, 128, 256, 2);
      ctx.fillRect(0, 0, 2, 256);
      ctx.fillRect(128, 0, 2, 256);
    },
    { repeatX: 18, repeatY: 18, anisotropy },
  );
}

/** Ribbed industrial concrete bunker wall with subtle caution trim along base. */
export function createFpsConcreteWallTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.fillStyle = "#8E99A8";
      ctx.fillRect(0, 0, 256, 256);

      // Vertical cast-concrete formwork panels
      for (let x = 0; x < 256; x += 64) {
        ctx.fillStyle = x % 128 === 0 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
        ctx.fillRect(x + 2, 0, 60, 256);
        ctx.fillStyle = "rgba(15,23,42,0.22)";
        ctx.fillRect(x, 0, 2, 256);
      }

      // Tie-rod dimples
      ctx.fillStyle = "rgba(15,23,42,0.28)";
      for (let x = 32; x < 256; x += 64) {
        for (const y of [64, 160]) {
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Bottom AO gradient
      const ao = ctx.createLinearGradient(0, 180, 0, 256);
      ao.addColorStop(0, "rgba(0,0,0,0)");
      ao.addColorStop(1, "rgba(15,23,42,0.28)");
      ctx.fillStyle = ao;
      ctx.fillRect(0, 180, 256, 76);
    },
    { repeatX: 2, repeatY: 1, anisotropy },
  );
}
