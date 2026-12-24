import type * as THREE from "three";
import { drawWrapped, hash2d, makeCanvasTexture } from "@/lib/world/textures/texture-helpers";

export {
  createBarkTexture,
  createCedarSlatTexture,
  createConcretePaverPadTexture,
  createPlasterWallTexture,
  createRoofShingleTexture,
  createSoftRadialTexture,
  createSoftRectShadowTexture,
  createStudioCarpetTexture,
  createWovenRugTexture,
} from "@/lib/world/textures/architectural-textures";

export function createHoneyOakTexture(
  three: typeof THREE,
  isDarkUi: boolean,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 512;
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.scale(0.5, 0.5);
      ctx.fillStyle = isDarkUi ? "#BE9368" : "#EAD1AE";
      ctx.fillRect(0, 0, size, size);
      const tints = isDarkUi
        ? ["rgba(255,238,214,0.16)", "rgba(116,72,34,0.14)", "rgba(225,190,148,0.12)", "rgba(92,56,24,0.16)"]
        : ["rgba(255,250,240,0.28)", "rgba(155,102,52,0.11)", "rgba(244,218,178,0.22)", "rgba(128,78,36,0.12)"];
      const plankH = 64;
      for (let row = 0; row < 8; row += 1) {
        const y = row * plankH;
        const seamX = (row * 192 + 76) % size;
        ctx.fillStyle = tints[row % tints.length]!;
        ctx.fillRect(0, y, size, plankH - 2);
        ctx.fillStyle = tints[(row + 2) % tints.length]!;
        ctx.fillRect(seamX, y, size - seamX, plankH - 2);
        for (let g = 0; g < 9; g += 1) {
          const gy = y + 5 + g * 6.4;
          ctx.strokeStyle = g % 3 === 0 ? "rgba(104,60,24,0.11)" : g % 3 === 1 ? "rgba(255,248,232,0.12)" : "rgba(130,82,38,0.075)";
          ctx.lineWidth = g % 3 === 0 ? 1.6 : 1.1;
          ctx.beginPath();
          ctx.moveTo(0, gy);
          for (let x = 64; x <= size; x += 64) {
            ctx.lineTo(x, gy + Math.sin(x * 0.02 + row * 1.7 + g) * 2.4);
          }
          ctx.stroke();
        }
        if (row % 3 === 1) {
          const kx = (row * 137 + 110) % (size - 80) + 40;
          ctx.strokeStyle = "rgba(96,54,22,0.16)";
          ctx.lineWidth = 1.4;
          for (const r of [6, 12]) {
            ctx.beginPath();
            ctx.ellipse(kx, y + 32, r * 2.2, r * 0.65, 0.06, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        ctx.fillStyle = "rgba(255,250,238,0.26)";
        ctx.fillRect(0, y + 1, size, 2);
        ctx.fillStyle = "rgba(84,48,20,0.28)";
        ctx.fillRect(0, y + plankH - 2, size, 2);
        ctx.fillRect(seamX, y, 2.2, plankH);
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
    256,
    256,
    (ctx) => {
      ctx.scale(0.5, 0.5);
      ctx.fillStyle = "#58C446";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 44; i += 1) {
        const r = 40 + hash2d(i, 1, 7) * 58;
        const cx = hash2d(i, 2, 7) * size;
        const cy = hash2d(i, 3, 7) * size;
        const sunlit = i % 2 === 0;
        drawWrapped(size, cx, cy, r + 2, (ox, oy) => {
          const grad = ctx.createRadialGradient(ox, oy, 2, ox, oy, r);
          grad.addColorStop(0, sunlit ? "rgba(198,248,96,0.24)" : "rgba(22,126,54,0.18)");
          grad.addColorStop(1, sunlit ? "rgba(198,248,96,0)" : "rgba(22,126,54,0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(ox, oy, r, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      const cell = 64;
      for (let row = 0; row < 8; row += 1) {
        const shift = row % 2 === 0 ? 0 : cell * 0.5;
        for (let col = -1; col <= 8; col += 1) {
          const tx = col * cell + shift + 18;
          const ty = row * cell + 22;
          ctx.fillStyle = (row + col) % 2 === 0 ? "rgba(186,244,104,0.22)" : "rgba(28,132,56,0.16)";
          ctx.beginPath();
          ctx.moveTo(tx, ty - 9);
          ctx.quadraticCurveTo(tx + 11, ty - 7, tx + 9, ty + 6);
          ctx.quadraticCurveTo(tx, ty + 12, tx - 9, ty + 6);
          ctx.quadraticCurveTo(tx - 11, ty - 7, tx, ty - 9);
          ctx.fill();
        }
      }
      for (let i = 0; i < 520; i += 1) {
        const bx = hash2d(i, 4, 13) * size;
        const by = hash2d(i, 5, 13) * size;
        const tilt = (hash2d(i, 6, 13) - 0.5) * 0.9;
        const len = 3.5 + hash2d(i, 7, 13) * 4.5;
        ctx.fillStyle =
          i % 4 === 0 ? "rgba(24,118,48,0.3)"
            : i % 4 === 1 ? "rgba(202,250,118,0.28)"
              : i % 4 === 2 ? "rgba(42,148,60,0.26)"
                : "rgba(146,216,86,0.26)";
        drawWrapped(size, bx, by, 8, (ox, oy) => {
          ctx.beginPath();
          ctx.ellipse(ox, oy, len, 1.5, tilt, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      for (let i = 0; i < 28; i += 1) {
        const fx = hash2d(i, 8, 19) * size;
        const fy = hash2d(i, 9, 19) * size;
        ctx.fillStyle = i % 3 === 0 ? "rgba(255,253,240,0.82)" : i % 3 === 1 ? "rgba(254,240,110,0.78)" : "rgba(251,164,200,0.72)";
        drawWrapped(size, fx, fy, 4, (ox, oy) => {
          ctx.beginPath();
          ctx.arc(ox, oy, 2.0 + (i % 2) * 0.5, 0, Math.PI * 2);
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
  const size = 512;
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.scale(0.5, 0.5);
      ctx.fillStyle = "#9C8D78";
      ctx.fillRect(0, 0, size, size);
      const stones = ["#EFE6D8", "#E5D8C3", "#F3ECE0", "#D9CCB6", "#E9DFCE", "#E1D3BC"];
      const cell = 128;
      for (let row = 0; row < 4; row += 1) {
        const shift = row % 2 === 0 ? 0 : 64;
        for (let col = -1; col <= 4; col += 1) {
          const x = col * cell + shift + 6;
          const y = row * cell + 6;
          const w = cell - 12;
          const h = cell - 12;
          const idx = Math.floor(hash2d(col + 10, row + 5, 23) * stones.length) % stones.length;
          ctx.fillStyle = "rgba(68,54,38,0.3)";
          ctx.beginPath();
          ctx.roundRect(x - 1, y + 2, w + 2, h + 2, 18);
          ctx.fill();
          const sg = ctx.createLinearGradient(x, y, x, y + h);
          sg.addColorStop(0, stones[idx]!);
          sg.addColorStop(1, stones[(idx + 3) % stones.length]!);
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.roundRect(x, y, w, h, 16);
          ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.42)";
          ctx.beginPath();
          ctx.roundRect(x + 12, y + 5, w - 24, 7, 3);
          ctx.fill();
          ctx.fillStyle = "rgba(92,74,52,0.22)";
          ctx.beginPath();
          ctx.roundRect(x + 10, y + h - 11, w - 20, 6, 3);
          ctx.fill();
          if ((row + col) % 3 === 0) {
            ctx.strokeStyle = "rgba(116,96,72,0.16)";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x + 18, y + 34);
            ctx.lineTo(x + 56, y + 48);
            ctx.lineTo(x + 84, y + 40);
            ctx.stroke();
          }
        }
      }
      for (let i = 0; i < 950; i += 1) {
        const x = hash2d(i, 1, 27) * size;
        const y = hash2d(i, 2, 27) * size;
        ctx.fillStyle =
          i % 7 === 0 ? "rgba(104,132,78,0.14)"
            : i % 2 === 0 ? "rgba(255,255,255,0.2)" : "rgba(106,84,58,0.16)";
        ctx.fillRect(x, y, 2 + (i % 3), 2);
      }
    },
    { repeatX: 1, repeatY: 1, anisotropy },
  );
}

export function createWaterRippleTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 512;
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.scale(0.5, 0.5);
      ctx.fillStyle = "#D6EEF4";
      ctx.fillRect(0, 0, size, size);
      // Soft broad lagoon depth swells
      for (let i = 0; i < 36; i += 1) {
        const cx = hash2d(i, 1, 41) * size;
        const cy = hash2d(i, 2, 41) * size;
        const rx = 28 + hash2d(i, 3, 41) * 44;
        const ry = 10 + hash2d(i, 4, 41) * 16;
        drawWrapped(size, cx, cy, rx + 4, (x, y) => {
          const g = ctx.createRadialGradient(x, y, 2, x, y, rx);
          g.addColorStop(0, i % 2 === 0 ? "rgba(255,255,255,0.22)" : "rgba(32,108,154,0.14)");
          g.addColorStop(1, "rgba(214,238,244,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(x, y, rx, ry, Math.sin(i) * 0.14, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      // Crisp sunlit wavelet streaks & troughs
      for (let i = 0; i < 210; i += 1) {
        const rx = 5 + (i % 16) * 1.4;
        ctx.fillStyle = i % 3 ? "rgba(255,255,255,0.78)" : "rgba(44,116,162,0.24)";
        drawWrapped(size, hash2d(i, 1, 43) * size, hash2d(i, 2, 43) * size, rx + 4, (x, y) => {
          ctx.beginPath();
          ctx.ellipse(x, y, rx, 1.1 + (i % 3) * 0.55, Math.sin(i) * 0.12, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    },
    { repeatX: 34, repeatY: 34, anisotropy },
  );
}

export function createBeachSandTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 512;
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.scale(0.5, 0.5);
      ctx.fillStyle = "#F4D590";
      ctx.fillRect(0, 0, size, size);
      // Wind-swept sand dune ripples (highlight crest + shaded trough)
      for (let y = 0; y < size; y += 28) {
        ctx.strokeStyle = "rgba(176,136,78,0.14)";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        for (let x = 32; x <= size; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.036 + y * 0.2) * 4.5);
        ctx.stroke();

        ctx.strokeStyle = "rgba(255,250,234,0.22)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, y - 3);
        for (let x = 32; x <= size; x += 32) ctx.lineTo(x, y - 3 + Math.sin(x * 0.036 + y * 0.2) * 4.5);
        ctx.stroke();
      }
      // Fine coral/shell sand grain
      for (let i = 0; i < 1600; i += 1) {
        ctx.fillStyle =
          i % 7 === 0
            ? "rgba(255,254,248,0.52)"
            : i % 3 === 0
              ? "rgba(255,248,230,0.34)"
              : "rgba(166,124,70,0.2)";
        ctx.fillRect(hash2d(i, 1, 47) * size, hash2d(i, 2, 47) * size, 2, 2);
      }
    },
    { repeatX: 16, repeatY: 13, anisotropy },
  );
}

export function createFeatheredEarthClearingTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  return makeCanvasTexture(three, size, size, (ctx) => {
    ctx.clearRect(0, 0, size, size);
    const grad = ctx.createRadialGradient(128, 128, 22, 128, 128, 124);
    grad.addColorStop(0, "rgba(76,61,47,0.96)");
    grad.addColorStop(0.32, "rgba(136,109,82,0.92)");
    grad.addColorStop(0.68, "rgba(148,124,94,0.72)");
    grad.addColorStop(0.88, "rgba(122,114,80,0.24)");
    grad.addColorStop(1, "rgba(104,122,74,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 200; i += 1) {
      const ang = i * 2.39996;
      const rad = Math.sqrt((i + 0.5) / 200) * 106;
      const fade = Math.max(0, 1 - rad / 114);
      ctx.fillStyle = i % 3 === 0
        ? `rgba(218,194,158,${(0.36 * fade).toFixed(2)})`
        : `rgba(74,54,38,${(0.3 * fade).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(128 + Math.cos(ang) * rad, 128 + Math.sin(ang) * rad, 1.8 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  }, { anisotropy });
}
