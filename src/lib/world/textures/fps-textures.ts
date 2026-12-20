import type * as THREE from "three";
import { makeCanvasTexture } from "@/lib/world/textures/texture-helpers";

/** Desert sandstone ashlar blocks with subtle weathering, sunlit bevels, and mortar AO. */
export function createFpsSandstoneTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    512,
    (ctx) => {
      ctx.fillStyle = "#D4B987";
      ctx.fillRect(0, 0, 512, 512);

      const rows = 4;
      const rowH = 512 / rows;
      for (let r = 0; r < rows; r += 1) {
        const y = r * rowH;
        const offset = (r % 2) * 128;
        for (let c = -1; c < 3; c += 1) {
          const x = c * 256 + offset;
          const shade = (r * 7 + c * 13) & 3;
          ctx.fillStyle =
            shade === 0 ? "#E0C99A" : shade === 1 ? "#CBB07D" : shade === 2 ? "#D7BE8D" : "#C4A670";
          ctx.fillRect(x + 4, y + 4, 248, rowH - 8);

          // Sunlit top bevel + bottom shadow edge
          ctx.fillStyle = "rgba(255,250,235,0.22)";
          ctx.fillRect(x + 4, y + 4, 248, 6);
          ctx.fillStyle = "rgba(78,56,26,0.18)";
          ctx.fillRect(x + 4, y + rowH - 10, 248, 6);

          // Vertical block seam
          ctx.fillStyle = "rgba(72,50,24,0.34)";
          ctx.fillRect(x, y, 4, rowH);
        }
      }

      // Warm desert sand grain & pitted limestone speckles
      for (let i = 0; i < 1800; i += 1) {
        const x = (i * 89 + 17) % 512;
        const y = (i * 151 + 31) % 512;
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,252,240,0.08)" : "rgba(84,58,25,0.1)";
        ctx.fillRect(x, y, 3, 2);
      }

      // Horizontal mortar joints + base contact AO
      ctx.fillStyle = "rgba(82,60,30,0.4)";
      for (let r = 0; r < rows; r += 1) {
        ctx.fillRect(0, r * rowH, 512, 5);
      }
      const ao = ctx.createLinearGradient(0, 360, 0, 512);
      ao.addColorStop(0, "rgba(0,0,0,0)");
      ao.addColorStop(1, "rgba(42,28,12,0.28)");
      ctx.fillStyle = ao;
      ctx.fillRect(0, 360, 512, 152);
    },
    { repeatX: 2, repeatY: 1, anisotropy },
  );
}

/** Paired grayscale bump map for sandstone/masonry relief (zero extra draw calls). */
export function createFpsMasonryBumpTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.fillStyle = "#B8B8B8";
      ctx.fillRect(0, 0, 256, 256);
      const rows = 4;
      const rh = 256 / rows;
      ctx.fillStyle = "#303030";
      for (let r = 0; r < rows; r += 1) {
        const y = r * rh;
        ctx.fillRect(0, y, 256, 4);
        const off = (r % 2) * 64;
        for (let c = 0; c < 3; c += 1) {
          ctx.fillRect((c * 128 + off) % 256, y, 4, rh);
        }
      }
      for (let i = 0; i < 650; i += 1) {
        const x = (i * 59 + 13) % 256;
        const y = (i * 97 + 29) % 256;
        ctx.fillStyle = i % 2 === 0 ? "#D8D8D8" : "#8E8E8E";
        ctx.fillRect(x, y, 2, 2);
      }
    },
    { repeatX: 2, repeatY: 1, anisotropy },
  );
}

/** Iconic CS wooden military supply crate with framed border, cross-brace, metal brackets & stencil. */
export function createFpsCrateTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    512,
    (ctx) => {
      ctx.fillStyle = "#B48349";
      ctx.fillRect(0, 0, 512, 512);

      // Horizontal grained wood planks
      for (let y = 0; y < 512; y += 48) {
        ctx.fillStyle = y % 96 === 0 ? "rgba(255,245,220,0.08)" : "rgba(58,34,10,0.09)";
        ctx.fillRect(0, y, 512, 45);
        ctx.fillStyle = "rgba(48,28,10,0.32)";
        ctx.fillRect(0, y + 45, 512, 3);
      }
      for (let i = 0; i < 420; i += 1) {
        const x = (i * 73) % 512;
        const y = (i * 113) % 512;
        ctx.fillStyle = "rgba(55,30,10,0.1)";
        ctx.fillRect(x, y, 24, 2);
      }

      // Diagonal timber cross-brace
      ctx.strokeStyle = "#916430";
      ctx.lineWidth = 48;
      ctx.beginPath();
      ctx.moveTo(42, 470);
      ctx.lineTo(470, 42);
      ctx.stroke();

      // Heavy outer wooden frame
      ctx.strokeStyle = "#895D2D";
      ctx.lineWidth = 54;
      ctx.strokeRect(27, 27, 458, 458);

      // Recessed inner shadow & stencil marking
      ctx.strokeStyle = "rgba(38,20,6,0.5)";
      ctx.lineWidth = 5;
      ctx.strokeRect(54, 54, 404, 404);

      ctx.fillStyle = "rgba(30,22,14,0.42)";
      ctx.font = "bold 28px monospace";
      ctx.fillText("ORD-04", 74, 102);
      ctx.fillRect(74, 112, 110, 4);

      // Steel corner reinforcement brackets & rivets
      ctx.fillStyle = "#334155";
      for (const [bx, by] of [[10, 10], [452, 10], [10, 452], [452, 452]] as const) {
        ctx.fillRect(bx, by, 50, 50);
        ctx.fillStyle = "#64748B";
        ctx.beginPath();
        ctx.arc(bx + 25, by + 25, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#334155";
      }
    },
    { repeatX: 1, repeatY: 1, anisotropy },
  );
}

/** Sun-baked desert courtyard paving with expansion seams and subtle dust drifts. */
export function createFpsArenaGroundTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    512,
    (ctx) => {
      ctx.fillStyle = "#C9B285";
      ctx.fillRect(0, 0, 512, 512);

      for (let ty = 0; ty < 4; ty += 1) {
        for (let tx = 0; tx < 4; tx += 1) {
          const v = (tx * 3 + ty * 5) & 3;
          ctx.fillStyle =
            v === 0
              ? "rgba(255,248,225,0.08)"
              : v === 1
                ? "rgba(110,85,48,0.08)"
                : v === 2
                  ? "rgba(235,215,175,0.05)"
                  : "rgba(95,72,38,0.06)";
          ctx.fillRect(tx * 128 + 3, ty * 128 + 3, 122, 122);
        }
      }

      for (let i = 0; i < 1600; i += 1) {
        const x = (i * 83 + 11) % 512;
        const y = (i * 137 + 23) % 512;
        ctx.fillStyle = i % 3 === 0 ? "rgba(255,250,235,0.08)" : "rgba(95,72,38,0.09)";
        ctx.fillRect(x, y, 3, 2);
      }

      ctx.fillStyle = "rgba(85,64,36,0.26)";
      for (let p = 0; p < 512; p += 128) {
        ctx.fillRect(0, p, 512, 3);
        ctx.fillRect(p, 0, 3, 512);
      }
    },
    { repeatX: 14, repeatY: 14, anisotropy },
  );
}

/** Ribbed industrial concrete bunker wall with cast panels, tie-rods, and tactical base stripe. */
export function createFpsConcreteWallTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    512,
    (ctx) => {
      ctx.fillStyle = "#8C98A7";
      ctx.fillRect(0, 0, 512, 512);

      for (let x = 0; x < 512; x += 128) {
        ctx.fillStyle = x % 256 === 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
        ctx.fillRect(x + 3, 0, 122, 512);
        ctx.fillStyle = "rgba(15,23,42,0.26)";
        ctx.fillRect(x, 0, 3, 512);
      }

      // Tie-rod holes + concrete speckle
      ctx.fillStyle = "rgba(15,23,42,0.32)";
      for (let x = 64; x < 512; x += 128) {
        for (const y of [128, 320]) {
          ctx.beginPath();
          ctx.arc(x, y, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      for (let i = 0; i < 1200; i += 1) {
        const x = (i * 71) % 512;
        const y = (i * 127) % 512;
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.05)" : "rgba(15,23,42,0.07)";
        ctx.fillRect(x, y, 2, 2);
      }

      // Subtle tactical amber/charcoal curb trim near bottom
      ctx.fillStyle = "rgba(217,119,6,0.35)";
      ctx.fillRect(0, 466, 512, 10);

      const ao = ctx.createLinearGradient(0, 360, 0, 512);
      ao.addColorStop(0, "rgba(0,0,0,0)");
      ao.addColorStop(1, "rgba(15,23,42,0.34)");
      ctx.fillStyle = ao;
      ctx.fillRect(0, 360, 512, 152);
    },
    { repeatX: 2, repeatY: 1, anisotropy },
  );
}
