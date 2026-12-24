import type * as THREE from "three";
import { drawWrapped, hash2d, makeCanvasTexture } from "@/lib/world/textures/texture-helpers";

export function createPlasterWallTexture(
  three: typeof THREE,
  baseHex = "#F8F2E7",
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 120; i += 1) {
        const rx = 8 + hash2d(i, 1, 33) * 18;
        const ry = 4 + hash2d(i, 2, 33) * 10;
        const ang = hash2d(i, 3, 33) * Math.PI;
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.16)" : "rgba(116,92,66,0.055)";
        drawWrapped(size, hash2d(i, 4, 33) * size, hash2d(i, 5, 33) * size, rx + 2, (ox, oy) => {
          ctx.beginPath();
          ctx.ellipse(ox, oy, rx, ry, ang, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      for (let i = 0; i < 620; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.12)" : "rgba(96,76,54,0.065)";
        ctx.fillRect(hash2d(i, 6, 33) * size, hash2d(i, 7, 33) * size, 2, 2);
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
  const size = 256;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = shadeHex;
      ctx.fillRect(0, 0, size, size);
      const cell = 64;
      for (let r = 0; r < 4; r += 1) {
        const shift = r % 2 === 0 ? 0 : 32;
        for (let c = -1; c <= 4; c += 1) {
          const x = c * cell + shift;
          const y = r * cell;
          ctx.fillStyle = "rgba(18,10,6,0.26)";
          ctx.beginPath();
          ctx.roundRect(x + 3, y + 6, cell - 6, cell - 4, [3, 3, 18, 18]);
          ctx.fill();
          const tg = ctx.createLinearGradient(x, y, x + cell, y);
          tg.addColorStop(0, shadeHex);
          tg.addColorStop(0.38, baseHex);
          tg.addColorStop(0.66, baseHex);
          tg.addColorStop(1, shadeHex);
          ctx.fillStyle = tg;
          ctx.beginPath();
          ctx.roundRect(x + 3, y + 2, cell - 6, cell - 6, [3, 3, 18, 18]);
          ctx.fill();
          ctx.fillStyle = "rgba(255,244,230,0.2)";
          ctx.fillRect(x + 14, y + 6, 12, cell - 18);
          ctx.fillStyle = "rgba(0,0,0,0.22)";
          ctx.fillRect(x + 4, y + cell - 6, cell - 8, 3);
        }
      }
      for (let i = 0; i < 420; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,245,235,0.08)" : "rgba(30,14,8,0.1)";
        ctx.fillRect(hash2d(i, 1, 39) * size, hash2d(i, 2, 39) * size, 2, 3);
      }
    },
    { repeatX: 4, repeatY: 2, anisotropy },
  );
}

export function createCedarSlatTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = "#9C6A42";
      ctx.fillRect(0, 0, size, size);
      const slats = ["#AF7B50", "#99653D", "#A67248", "#8E5D38"];
      for (let row = 0; row < 8; row += 1) {
        const y = row * 32;
        ctx.fillStyle = slats[row % slats.length]!;
        ctx.fillRect(0, y, size, 28);
        ctx.fillStyle = "rgba(255,234,205,0.18)";
        ctx.fillRect(0, y + 1, size, 2);
        for (let g = 0; g < 4; g += 1) {
          ctx.fillStyle = g % 2 === 0 ? "rgba(56,28,12,0.11)" : "rgba(255,232,202,0.08)";
          ctx.fillRect(0, y + 6 + g * 5.5, size, 1.4);
        }
        ctx.fillStyle = "rgba(32,16,6,0.52)";
        ctx.fillRect(0, y + 28, size, 4);
      }
    },
    { repeatX: 3, repeatY: 2, anisotropy },
  );
}

export function createBarkTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = "#855336";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 56; i += 1) {
        const x = hash2d(i, 1, 51) * size;
        const w = 3 + hash2d(i, 2, 51) * 7;
        ctx.strokeStyle = i % 3 === 0 ? "rgba(50,26,12,0.34)" : i % 3 === 1 ? "rgba(176,126,84,0.22)" : "rgba(72,40,22,0.24)";
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        for (let y = 32; y <= size; y += 32) {
          ctx.lineTo(x + Math.sin(y * 0.04 + i) * 3.2, y);
        }
        ctx.stroke();
      }
      for (let i = 0; i < 220; i += 1) {
        ctx.fillStyle = i % 9 === 0 ? "rgba(118,148,88,0.18)" : "rgba(42,20,10,0.16)";
        ctx.fillRect(hash2d(i, 3, 51) * size, hash2d(i, 4, 51) * size, 3, 6);
      }
    },
    { repeatX: 2, repeatY: 1, anisotropy },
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
        [114, "#D97757", 12], [92, "#6FA58F", 10], [68, "#F6BD60", 9], [42, "#FFF8EC", 14],
      ] as const) {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.arc(128, 128, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(92,56,30,0.16)";
      ctx.lineWidth = 1.5;
      for (let a = 0; a < 48; a += 1) {
        const ang = (Math.PI * 2 * a) / 48;
        ctx.beginPath();
        ctx.moveTo(128 + Math.cos(ang) * 34, 128 + Math.sin(ang) * 34);
        ctx.lineTo(128 + Math.cos(ang) * 122, 128 + Math.sin(ang) * 122);
        ctx.stroke();
      }
    },
    { anisotropy },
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
    512,
    256,
    (ctx) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = stripeHex;
      for (let y = 16; y < 240; y += 12) ctx.fillRect(16, y, 480, 2.5);
      for (let x = 16; x < 496; x += 16) {
        ctx.fillStyle = "rgba(255,255,255,0.08)";
        ctx.fillRect(x, 16, 2, 224);
      }
      for (let i = 0; i < 600; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.045)";
        ctx.fillRect(16 + hash2d(i, 1, 63) * 480, 16 + hash2d(i, 2, 63) * 224, 3, 2);
      }
      ctx.strokeStyle = stripeHex;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(256, 46); ctx.lineTo(444, 128); ctx.lineTo(256, 210); ctx.lineTo(68, 128);
      ctx.closePath();
      ctx.stroke();
      ctx.strokeStyle = borderHex;
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, 498, 242);
      ctx.strokeStyle = "rgba(255,255,255,0.34)";
      ctx.lineWidth = 3;
      ctx.strokeRect(20, 20, 472, 216);
    },
    { anisotropy },
  );
}

export function createConcretePaverPadTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 512;
  return makeCanvasTexture(three, 256, 256, (ctx) => {
    ctx.scale(0.5, 0.5);
    ctx.fillStyle = "#C3CAD3";
    ctx.fillRect(0, 0, size, size);
    const slabs = ["#CCD3DC", "#BFC7D1", "#C7CFD9", "#B9C1CC"];
    for (let r = 0; r < 2; r += 1) {
      for (let c = 0; c < 2; c += 1) {
        const sx = c * 256 + 4;
        const sy = r * 256 + 4;
        ctx.fillStyle = slabs[(r * 2 + c) % slabs.length]!;
        ctx.fillRect(sx, sy, 248, 248);
        const sg = ctx.createLinearGradient(sx, sy, sx + 248, sy + 248);
        sg.addColorStop(0, "rgba(255,255,255,0.12)");
        sg.addColorStop(0.55, "rgba(255,255,255,0)");
        sg.addColorStop(1, "rgba(51,65,85,0.1)");
        ctx.fillStyle = sg;
        ctx.fillRect(sx, sy, 248, 248);
      }
    }
    for (let y = 0; y < size; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? "rgba(255,255,255,0.06)" : "rgba(51,65,85,0.045)";
      ctx.fillRect(0, y, size, 1.5);
    }
    for (let i = 0; i < 1400; i += 1) {
      ctx.fillStyle = i % 3 === 0 ? "rgba(255,255,255,0.18)" : "rgba(51,65,85,0.14)";
      ctx.fillRect(hash2d(i, 1, 67) * size, hash2d(i, 2, 67) * size, 2 + (i % 2), 2);
    }
    ctx.strokeStyle = "rgba(51,65,85,0.44)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 256); ctx.lineTo(size, 256);
    ctx.moveTo(256, 0); ctx.lineTo(256, size);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.32)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 260); ctx.lineTo(size, 260);
    ctx.moveTo(260, 0); ctx.lineTo(260, size);
    ctx.stroke();
  }, { repeatX: 3, repeatY: 5, anisotropy });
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
      grad.addColorStop(0.5, innerColor.replace(/[\d.]+\)$/, (alpha) => `${parseFloat(alpha) * 0.37})`));
      grad.addColorStop(1, outerColor);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
    },
    { mipmaps: false },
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
