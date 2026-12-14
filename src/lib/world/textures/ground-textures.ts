import type * as THREE from "three";
import { drawWrapped, makeCanvasTexture } from "@/lib/world/textures/texture-helpers";

export function createHoneyOakTexture(
  three: typeof THREE,
  isDarkUi: boolean,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = isDarkUi ? "#C89E73" : "#F0D9B9";
      ctx.fillRect(0, 0, size, size);
      const tints = [
        "rgba(255, 248, 234, 0.22)",
        "rgba(155, 102, 52, 0.08)",
        "rgba(240, 214, 174, 0.16)",
        "rgba(130, 80, 38, 0.1)",
      ];
      for (let row = 0; row < 8; row += 1) {
        const y = row * 32;
        ctx.fillStyle = tints[row % tints.length]!;
        ctx.fillRect(0, y, size, 31);
        ctx.fillStyle = "rgba(122, 74, 34, 0.055)";
        ctx.fillRect(0, y + 7, size, 1.5);
        ctx.fillRect(0, y + 17, size, 1.5);
        ctx.fillRect(0, y + 25, size, 1);
        ctx.fillStyle = "rgba(96, 56, 26, 0.2)";
        ctx.fillRect(0, y + 31, size, 1);
        ctx.fillRect((row * 96 + 38) % size, y, 1.5, 32);
      }
    },
    { repeatX: 7, repeatY: 4, anisotropy },
  );
}

export function createCloverMeadowTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 512;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = "#6FBD60";
      ctx.fillRect(0, 0, size, size);
      // Subtle sun-mowed park turf bands for architectural lawn richness
      for (let b = 0; b < 8; b += 1) {
        ctx.fillStyle = b % 2 === 0 ? "rgba(255, 255, 232, 0.045)" : "rgba(44, 108, 46, 0.045)";
        ctx.fillRect(b * 64, 0, 64, size);
      }
      for (let i = 0; i < 48; i += 1) {
        const r = 30 + (i % 4) * 14;
        ctx.fillStyle =
          i % 2 === 0 ? "rgba(86, 168, 76, 0.24)" : "rgba(154, 222, 126, 0.24)";
        drawWrapped(size, (i * 151 + 37) % size, (i * 109 + 53) % size, r + 2, (ox, oy) => {
          ctx.beginPath();
          ctx.arc(ox, oy, r, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      for (let i = 0; i < 84; i += 1) {
        const rot = (i % 6) * 0.45;
        ctx.fillStyle =
          i % 3 === 0 ? "rgba(74, 148, 66, 0.28)" : "rgba(174, 232, 144, 0.28)";
        drawWrapped(size, (i * 89 + 29) % size, (i * 131 + 17) % size, 10, (ox, oy) => {
          ctx.beginPath();
          ctx.ellipse(ox, oy, 6.5, 3.6, rot, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      for (let i = 0; i < 12; i += 1) {
        ctx.fillStyle =
          i % 2 === 0 ? "rgba(255, 253, 238, 0.65)" : "rgba(254, 240, 138, 0.6)";
        drawWrapped(size, (i * 197 + 61) % size, (i * 163 + 43) % size, 4, (ox, oy) => {
          ctx.beginPath();
          ctx.arc(ox, oy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    },
    { repeatX: 11, repeatY: 8, anisotropy },
  );
}

export function createCobblestoneTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = "#B9AA92";
      ctx.fillRect(0, 0, size, size);
      const stones = ["#EFE6D8", "#E6DAC6", "#F4ECE0", "#DDD0BA", "#EAE0CF"];
      const cell = 64;
      for (let row = 0; row < 4; row += 1) {
        const shift = row % 2 === 0 ? 0 : 32;
        for (let col = -1; col <= 4; col += 1) {
          const x = col * cell + shift + 3;
          const y = row * cell + 3;
          const idx = (((row * 5 + col * 3) % stones.length) + stones.length) % stones.length;
          ctx.fillStyle = stones[idx]!;
          ctx.beginPath();
          ctx.roundRect(x, y, cell - 6, cell - 6, 10);
          ctx.fill();
          ctx.fillStyle = "rgba(255, 255, 255, 0.34)";
          ctx.fillRect(x + 7, y + 3, cell - 20, 4);
          ctx.fillStyle = "rgba(105, 86, 62, 0.16)";
          ctx.fillRect(x + 6, y + cell - 10, cell - 18, 3);
        }
      }
      // Subtle mineral speckle across pavers
      for (let i = 0; i < 42; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.22)" : "rgba(120,96,70,0.12)";
        ctx.fillRect((i * 47 + 13) % size, (i * 83 + 29) % size, 3, 2);
      }
    },
    { repeatX: 1, repeatY: 1, anisotropy },
  );
}

export function createSoftRadialTexture(
  three: typeof THREE,
  innerColor: string,
  outerColor: string,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    64,
    64,
    (ctx) => {
      const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
      grad.addColorStop(0, innerColor);
      grad.addColorStop(0.55, innerColor.replace(/[\d.]+\)$/, "0.38)"));
      grad.addColorStop(1, outerColor);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
    },
    { mipmaps: false },
  );
}

export function createSkyDomeTexture(
  three: typeof THREE,
  skyTop: string,
  skyHorizon: string,
  isNight: boolean,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    512,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0, skyTop);
      grad.addColorStop(0.42, skyTop);
      grad.addColorStop(0.56, skyHorizon);
      grad.addColorStop(1, skyHorizon);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 512);
      // Soft atmospheric horizon scattering glow band
      const band = ctx.createLinearGradient(0, 210, 0, 310);
      band.addColorStop(0, "rgba(255,255,255,0)");
      band.addColorStop(0.5, isNight ? "rgba(147,197,253,0.14)" : "rgba(255,248,220,0.28)");
      band.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = band;
      ctx.fillRect(0, 210, 256, 100);
      if (isNight) {
        // Subtle diagonal Milky Way stardust veil
        ctx.fillStyle = "rgba(186, 214, 255, 0.06)";
        for (let b = 0; b < 14; b += 1) {
          ctx.beginPath();
          ctx.ellipse(b * 20, 48 + b * 12, 34, 14, 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        for (let i = 0; i < 140; i += 1) {
          ctx.fillStyle =
            i % 5 === 0
              ? "rgba(254, 240, 138, 0.94)"
              : i % 3 === 0
                ? "rgba(191, 219, 254, 0.88)"
                : "rgba(255, 255, 255, 0.84)";
          const r = i % 11 === 0 ? 2.0 : i % 4 === 0 ? 1.35 : 0.85;
          ctx.beginPath();
          ctx.arc((i * 53 + 17) % 252, (i * 37 + 9) % 235, r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // High-altitude painted cirrus cloud streaks for daytime sky depth
        ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
        for (let c = 0; c < 12; c += 1) {
          ctx.beginPath();
          ctx.ellipse((c * 67 + 24) % 256, 118 + (c % 5) * 24, 38 + (c % 3) * 14, 4.5, 0.04, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
    { mipmaps: false },
  );
}

export function createPlasterWallTexture(
  three: typeof THREE,
  baseHex = "#F8F2E7",
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 128;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 90; i += 1) {
        const r = 4 + (i % 6) * 2.5;
        ctx.fillStyle =
          i % 2 === 0 ? "rgba(255, 255, 255, 0.14)" : "rgba(120, 96, 68, 0.045)";
        drawWrapped(size, (i * 53 + 17) % size, (i * 71 + 29) % size, r + 1, (ox, oy) => {
          ctx.beginPath();
          ctx.arc(ox, oy, r, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    },
    { repeatX: 4, repeatY: 2, anisotropy },
  );
}

export function createRoofShingleTexture(
  three: typeof THREE,
  baseHex: string,
  shadeHex: string,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 128;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, size, size);
      const cell = 32;
      for (let r = 0; r < 4; r += 1) {
        const shift = r % 2 === 0 ? 0 : 16;
        for (let c = -1; c <= 4; c += 1) {
          const x = c * cell + shift;
          const y = r * cell;
          ctx.fillStyle = (r + c) % 2 === 0 ? baseHex : shadeHex;
          ctx.beginPath();
          ctx.roundRect(x + 2, y + 2, cell - 4, cell - 3, [2, 2, 10, 10]);
          ctx.fill();
          ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
          ctx.fillRect(x + 5, y + 4, cell - 10, 3);
          ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
          ctx.fillRect(x + 2, y + cell - 2, cell - 4, 2);
        }
      }
    },
    { repeatX: 4, repeatY: 2, anisotropy },
  );
}

export function createCedarSlatTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    128,
    128,
    (ctx) => {
      ctx.fillStyle = "#9C6A42";
      ctx.fillRect(0, 0, 128, 128);
      for (let row = 0; row < 8; row += 1) {
        const y = row * 16;
        ctx.fillStyle = row % 2 === 0 ? "#AC784E" : "#96633C";
        ctx.fillRect(0, y, 128, 14);
        ctx.fillStyle = "rgba(42, 22, 10, 0.35)";
        ctx.fillRect(0, y + 14, 128, 2);
      }
    },
    { repeatX: 3, repeatY: 2, anisotropy },
  );
}

export function createWaterRippleTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = "#48B5E6";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 28; i += 1) {
        const rx = 18 + (i % 4) * 8;
        const ry = 5 + (i % 3) * 2;
        ctx.strokeStyle =
          i % 3 === 0 ? "rgba(224, 248, 255, 0.42)" : "rgba(186, 236, 255, 0.28)";
        ctx.lineWidth = 2.5;
        drawWrapped(size, (i * 83 + 19) % size, (i * 61 + 37) % size, rx + 4, (ox, oy) => {
          ctx.beginPath();
          ctx.ellipse(ox, oy, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        });
      }
    },
    { repeatX: 24, repeatY: 24, anisotropy },
  );
}

export function createBeachSandTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 128;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = "#EED9AB";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 48; i += 1) {
        ctx.fillStyle =
          i % 3 === 0 ? "rgba(255, 250, 235, 0.35)" : "rgba(186, 148, 92, 0.16)";
        drawWrapped(size, (i * 47 + 11) % size, (i * 89 + 23) % size, 6, (ox, oy) => {
          ctx.beginPath();
          ctx.ellipse(ox, oy, 5, 2.2, 0.1, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    },
    { repeatX: 16, repeatY: 13, anisotropy },
  );
}

export function createWovenRugTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.fillStyle = "#F5DEC1";
      ctx.fillRect(0, 0, 256, 256);
      for (const [rad, col, lw] of [
        [114, "#D97757", 10],
        [92, "#6FA58F", 8],
        [68, "#F6BD60", 8],
        [42, "#FFF8EC", 14],
      ] as const) {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.arc(128, 128, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
    },
    { anisotropy },
  );
}

export function createBarkTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    128,
    128,
    (ctx) => {
      ctx.fillStyle = "#8C5A3B";
      ctx.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 24; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(62, 34, 18, 0.24)" : "rgba(176, 124, 84, 0.18)";
        ctx.fillRect((i * 19 + 5) % 128, 0, 3 + (i % 3), 128);
      }
    },
    { repeatX: 2, repeatY: 1, anisotropy },
  );
}

export function createSoftRectShadowTexture(three: typeof THREE): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    64,
    64,
    (ctx) => {
      ctx.filter = "blur(6px)";
      ctx.fillStyle = "rgba(18, 34, 22, 0.42)";
      ctx.beginPath();
      ctx.roundRect(10, 10, 44, 44, 10);
      ctx.fill();
      ctx.filter = "none";
    },
    { mipmaps: false },
  );
}

export function createStudioCarpetTexture(
  three: typeof THREE,
  baseHex: string,
  borderHex: string,
  stripeHex: string,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    128,
    (ctx) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = stripeHex;
      for (let y = 8; y < 120; y += 8) {
        ctx.fillRect(8, y, 240, 2);
      }
      ctx.strokeStyle = borderHex;
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, 248, 120);
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 2;
      ctx.strokeRect(12, 12, 232, 104);
    },
    { anisotropy },
  );
}
