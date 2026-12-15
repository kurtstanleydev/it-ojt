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
      // Sunlit Philippine Animal Crossing tropical meadow green
      ctx.fillStyle = "#66B85E";
      ctx.fillRect(0, 0, size, size);
      // Soft radial sunlit & dappled leaf tonal washes (wrapped seamlessly)
      for (let i = 0; i < 36; i += 1) {
        const r = 48 + (i % 4) * 20;
        const cx = (i * 151 + i * i * 7 + 37) % size;
        const cy = (i * 109 + i * i * 11 + 53) % size;
        const inner = i % 2 === 0 ? "rgba(182, 234, 114, 0.14)" : "rgba(44, 128, 72, 0.1)";
        const outer = i % 2 === 0 ? "rgba(182, 234, 114, 0)" : "rgba(44, 128, 72, 0)";
        drawWrapped(size, cx, cy, r + 2, (ox, oy) => {
          const grad = ctx.createRadialGradient(ox, oy, 2, ox, oy, r);
          grad.addColorStop(0, inner);
          grad.addColorStop(1, outer);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(ox, oy, r, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      // Subtle iconic Animal Crossing soft rounded triangle / clover grass tiles
      const cell = 64;
      for (let row = 0; row < 8; row += 1) {
        const shift = row % 2 === 0 ? 0 : cell * 0.5;
        for (let col = -1; col <= 8; col += 1) {
          const tx = col * cell + shift + 18;
          const ty = row * cell + 22;
          ctx.fillStyle = (row + col) % 2 === 0 ? "rgba(176, 232, 122, 0.2)" : "rgba(46, 134, 68, 0.13)";
          ctx.beginPath();
          ctx.moveTo(tx, ty - 9);
          ctx.quadraticCurveTo(tx + 11, ty - 7, tx + 9, ty + 6);
          ctx.quadraticCurveTo(tx, ty + 12, tx - 9, ty + 6);
          ctx.quadraticCurveTo(tx - 11, ty - 7, tx, ty - 9);
          ctx.fill();
        }
      }
      // Fine painterly grass blade tufts & scattered sampaguita wildflower flecks
      for (let i = 0; i < 150; i += 1) {
        const bx = (i * 89 + i * i * 3 + 29) % size;
        const by = (i * 131 + i * i * 5 + 17) % size;
        const tilt = ((i % 7) - 3) * 0.24;
        ctx.fillStyle = i % 2 === 0 ? "rgba(46, 132, 66, 0.2)" : "rgba(182, 236, 132, 0.22)";
        drawWrapped(size, bx, by, 7, (ox, oy) => {
          ctx.beginPath();
          ctx.ellipse(ox, oy, 4.2, 1.8, tilt, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      for (let i = 0; i < 14; i += 1) {
        ctx.fillStyle = i % 3 === 0 ? "rgba(255, 253, 240, 0.62)" : i % 3 === 1 ? "rgba(254, 240, 138, 0.56)" : "rgba(251, 182, 206, 0.52)";
        drawWrapped(size, (i * 197 + 61) % size, (i * 163 + 43) % size, 4, (ox, oy) => {
          ctx.beginPath();
          ctx.arc(ox, oy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    },
    { repeatX: 16, repeatY: 11, anisotropy },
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
      // Preserve the source alpha so faint glows never form a bright ring.
      grad.addColorStop(0.5, innerColor.replace(/[\d.]+\)$/, (alpha) => `${parseFloat(alpha) * 0.37})`));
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
    1024,
    512,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0, skyTop);
      grad.addColorStop(0.26, skyTop);
      grad.addColorStop(0.5, skyHorizon);
      grad.addColorStop(1, skyHorizon);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 512);
      if (isNight) return;
      ctx.fillStyle = "rgba(255,253,235,0.075)";
      for (let i = 0; i < 38; i++) {
        const x = 4 + ((i * 467 + 19) % 1016);
        const y = 30 + ((i * 97 + i * i * 0.21) % 201);
        for (const dx of [-1024, 0, 1024]) {
          ctx.beginPath();
          ctx.ellipse(x + dx, y, 22 + (i % 6) * 8, 1.4 + i % 3, -0.04, 0, Math.PI * 2);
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
      ctx.fillStyle = "#D9EFF4";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 72; i++) {
        const rx = 3 + i % 12;
        ctx.fillStyle = i % 3 ? "rgba(255,255,255,0.83)" : "rgba(57,124,168,0.26)";
        drawWrapped(size, (i * 83 + i * i * 7) % size, (i * 61 + 37) % size, rx + 4, (x, y) => {
          ctx.beginPath();
          ctx.ellipse(x, y, rx, 0.9 + i % 3 * 0.5, Math.sin(i) * 0.12, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    },
    { repeatX: 38, repeatY: 38, anisotropy },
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

export function createConcretePaverPadTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  return makeCanvasTexture(three, size, size, (ctx) => {
    ctx.fillStyle = "#C7CDD6";
    ctx.fillRect(0, 0, size, size);
    for (let r = 0; r < 2; r += 1) {
      for (let c = 0; c < 2; c += 1) {
        ctx.fillStyle = (r + c) % 2 === 0 ? "#CED4DC" : "#C1C8D2";
        ctx.fillRect(c * 128 + 2, r * 128 + 2, 124, 124);
      }
    }
    for (let i = 0; i < 240; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.16)" : "rgba(71,85,105,0.12)";
      ctx.fillRect((i * 67 + 11) % size, (i * 97 + 19) % size, 2 + (i % 2), 2);
    }
    ctx.strokeStyle = "rgba(71, 85, 105, 0.34)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 128); ctx.lineTo(size, 128);
    ctx.moveTo(128, 0); ctx.lineTo(128, size);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 131); ctx.lineTo(size, 131);
    ctx.moveTo(131, 0); ctx.lineTo(131, size);
    ctx.stroke();
  }, { repeatX: 3, repeatY: 5, anisotropy });
}

export function createFeatheredEarthClearingTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  return makeCanvasTexture(three, size, size, (ctx) => {
    ctx.clearRect(0, 0, size, size);
    const grad = ctx.createRadialGradient(128, 128, 22, 128, 128, 124);
    grad.addColorStop(0, "rgba(76, 61, 47, 0.96)");
    grad.addColorStop(0.32, "rgba(136, 109, 82, 0.92)");
    grad.addColorStop(0.68, "rgba(148, 124, 94, 0.72)");
    grad.addColorStop(0.88, "rgba(122, 114, 80, 0.24)");
    grad.addColorStop(1, "rgba(104, 122, 74, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 140; i += 1) {
      const ang = i * 2.39996;
      const rad = Math.sqrt((i + 0.5) / 140) * 104;
      const fade = Math.max(0, 1 - rad / 112);
      ctx.fillStyle = i % 3 === 0
        ? `rgba(218, 194, 158, ${(0.34 * fade).toFixed(2)})`
        : `rgba(74, 54, 38, ${(0.28 * fade).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(128 + Math.cos(ang) * rad, 128 + Math.sin(ang) * rad, 1.8 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  }, { anisotropy });
}
