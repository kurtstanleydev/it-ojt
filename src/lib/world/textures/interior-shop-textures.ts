import type * as THREE from "three";
import { makeCanvasTexture } from "@/lib/world/textures/texture-helpers";

export function createShopFloorTileTexture(
  three: typeof THREE,
  variant: "jabili" | "starsbak" | "seven-evelyn" | "gym",
  anisotropy = 4,
  repeatX = 6,
  repeatY = 4.5,
): THREE.CanvasTexture {
  const size = 256;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      if (variant === "jabili") {
        ctx.fillStyle = "#E5D0B8";
        ctx.fillRect(0, 0, size, size);
        for (let r = 0; r < 4; r += 1) {
          for (let c = 0; c < 4; c += 1) {
            ctx.fillStyle = (r + c) % 2 === 0 ? "#EFE0CE" : "#E5CEB4";
            ctx.fillRect(c * 64 + 2, r * 64 + 2, 60, 60);
          }
        }
        ctx.strokeStyle = "rgba(130, 82, 54, 0.24)";
        ctx.lineWidth = 2;
        for (let i = 0; i <= 4; i += 1) {
          ctx.beginPath();
          ctx.moveTo(i * 64, 0);
          ctx.lineTo(i * 64, size);
          ctx.moveTo(0, i * 64);
          ctx.lineTo(size, i * 64);
          ctx.stroke();
        }
      } else if (variant === "starsbak") {
        const planks = ["#654531", "#573B29", "#6E4D37", "#503524"];
        for (let r = 0; r < 8; r += 1) {
          const y = r * 32;
          ctx.fillStyle = planks[r % planks.length]!;
          ctx.fillRect(0, y, size, 30);
          ctx.fillStyle = "rgba(255, 224, 185, 0.06)";
          ctx.fillRect(0, y + 6, size, 2);
          ctx.fillStyle = "rgba(25, 14, 8, 0.34)";
          ctx.fillRect(0, y + 30, size, 2);
          ctx.fillRect((r * 84 + 36) % size, y, 2, 32);
        }
      } else if (variant === "seven-evelyn") {
        ctx.fillStyle = "#B8C5D1";
        ctx.fillRect(0, 0, size, size);
        for (let r = 0; r < 4; r += 1) {
          for (let c = 0; c < 4; c += 1) {
            ctx.fillStyle = (r + c) % 2 === 0 ? "#D6E0E9" : "#CBD7E2";
            ctx.fillRect(c * 64 + 1.5, r * 64 + 1.5, 61, 61);
          }
        }
        const flecks = ["#64748B", "#0EA5E9", "#F97316", "#10B981"];
        ctx.globalAlpha = 0.3;
        for (let i = 0; i < 72; i += 1) {
          ctx.fillStyle = flecks[i % flecks.length]!;
          ctx.fillRect((i * 43 + 7) % size, (i * 67 + 13) % size, 3, 3);
        }
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = "#1E2530";
        ctx.fillRect(0, 0, size, size);
        ctx.strokeStyle = "rgba(15, 23, 42, 0.65)";
        ctx.lineWidth = 3;
        ctx.strokeRect(2, 2, 124, 124);
        ctx.strokeRect(130, 2, 124, 124);
        ctx.strokeRect(2, 130, 124, 124);
        ctx.strokeRect(130, 130, 124, 124);
        for (let i = 0; i < 90; i += 1) {
          ctx.fillStyle =
            i % 5 === 0 ? "rgba(249, 115, 22, 0.25)" : "rgba(148, 163, 184, 0.16)";
          ctx.fillRect((i * 37 + 9) % size, (i * 59 + 11) % size, 3, 3);
        }
      }
    },
    { repeatX, repeatY, anisotropy },
  );
}

export function createCharcoalBrickTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.fillStyle = "#111827";
      ctx.fillRect(0, 0, 256, 256);
      const tones = ["#1F2937", "#263244", "#1B2433", "#2A3648"];
      for (let r = 0; r < 8; r += 1) {
        const shift = r % 2 === 0 ? 0 : 32;
        for (let c = -1; c <= 4; c += 1) {
          ctx.fillStyle = tones[Math.abs(r * 3 + c * 5) % tones.length]!;
          ctx.beginPath();
          ctx.roundRect(c * 64 + shift + 3, r * 32 + 3, 58, 26, 3);
          ctx.fill();
        }
      }
    },
    { repeatX: 6, repeatY: 2.2, anisotropy },
  );
}

export function createGymTurfTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    512,
    (ctx) => {
      for (let i = 0; i < 8; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "#1D7F4C" : "#187043";
        ctx.fillRect(0, i * 64, 256, 64);
      }
      ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
      for (let i = 0; i < 160; i += 1) {
        ctx.fillRect((i * 41 + 7) % 256, (i * 73 + 11) % 512, 2, 4);
      }
      ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
      ctx.fillRect(10, 12, 8, 488);
      ctx.fillRect(238, 12, 8, 488);
      ctx.fillRect(10, 12, 236, 6);
      ctx.fillRect(10, 494, 236, 6);
      ctx.font = "900 22px ui-monospace, SFMono-Regular, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let m = 1; m <= 5; m += 1) {
        const y = 44 + (m - 1) * 96;
        ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
        ctx.fillRect(24, y - 2, 46, 4);
        ctx.fillRect(186, y - 2, 46, 4);
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        ctx.fillText(`${m}M`, 128, y);
      }
    },
    { anisotropy },
  );
}

export function createGymTimerTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    384,
    128,
    (ctx) => {
      ctx.fillStyle = "#090D16";
      ctx.fillRect(0, 0, 384, 128);
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, 378, 122);
      ctx.fillStyle = "#FB923C";
      ctx.font = "800 18px ui-monospace, SFMono-Regular, monospace";
      ctx.textAlign = "left";
      ctx.fillText("HIIT · ROUND 4/6", 20, 32);
      ctx.fillStyle = "#4ADE80";
      ctx.textAlign = "right";
      ctx.fillText("WORK", 364, 32);
      ctx.fillStyle = "#EF4444";
      ctx.font = "900 62px ui-monospace, SFMono-Regular, monospace";
      ctx.textAlign = "center";
      ctx.fillText("00:45", 192, 92);
    },
    { anisotropy },
  );
}

export function createBrickWallTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.fillStyle = "#5F4B3E";
      ctx.fillRect(0, 0, 256, 256);
      const tones = ["#7B4333", "#6E3A2C", "#864C39", "#643427"];
      for (let r = 0; r < 8; r += 1) {
        const shift = r % 2 === 0 ? 0 : 32;
        for (let c = -1; c <= 4; c += 1) {
          ctx.fillStyle = tones[Math.abs(r * 3 + c * 5) % tones.length]!;
          ctx.beginPath();
          ctx.roundRect(c * 64 + shift + 2.5, r * 32 + 2.5, 59, 27, 3);
          ctx.fill();
          ctx.fillStyle = "rgba(255, 228, 200, 0.05)";
          ctx.fillRect(c * 64 + shift + 5, r * 32 + 4, 52, 4);
        }
      }
    },
    { repeatX: 4, repeatY: 2, anisotropy },
  );
}

export function createExitMatTexture(
  three: typeof THREE,
  accentHex: string,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    128,
    (ctx) => {
      ctx.fillStyle = "#C68B59";
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, 236, 108);
      ctx.fillStyle = "#FFFDF7";
      ctx.font = "900 30px ui-rounded, ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("EXIT  ↓", 128, 66);
    },
    { anisotropy },
  );
}
