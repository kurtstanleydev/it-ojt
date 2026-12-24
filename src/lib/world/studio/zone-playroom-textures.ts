import type * as THREE from "three";
import { makeCanvasTexture } from "@/lib/world/three-textures";

export function createUnoTableFeltTexture(
  three: typeof THREE,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.scale(0.5, 0.5);
      const c = 256;
      const grad = ctx.createRadialGradient(c, c, 28, c, c, 256);
      grad.addColorStop(0, "#17864D");
      grad.addColorStop(0.62, "#10623A");
      grad.addColorStop(1, "#0A3F26");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);

      // Subtle felt weave grain
      ctx.fillStyle = "rgba(255, 255, 255, 0.025)";
      for (let i = 0; i < 420; i += 1) {
        ctx.fillRect((i * 53 + 11) % 512, (i * 89 + 7) % 512, 2, 2);
      }

      // Outer stitched gold & dashed inner rings
      ctx.strokeStyle = "rgba(253, 224, 71, 0.4)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(c, c, 232, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(c, c, 214, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // 4-color UNO tabletop directional ring
      const segColors = ["#E52521", "#F5B700", "#2EA043", "#0072CE"] as const;
      segColors.forEach((col, i) => {
        const a0 = i * (Math.PI / 2) + 0.14;
        const a1 = (i + 1) * (Math.PI / 2) - 0.14;
        ctx.strokeStyle = col;
        ctx.lineWidth = 14;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(c, c, 152, a0, a1);
        ctx.stroke();
      });

      // Center tilted UNO oval emblem
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate(-0.42);
      ctx.fillStyle = "#C81E1E";
      ctx.strokeStyle = "#F8FAFC";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 92, 60, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = "900 54px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 9;
      ctx.strokeStyle = "#18181B";
      ctx.strokeText("UNO", 0, 3);
      ctx.fillStyle = "#FACC15";
      ctx.fillText("UNO", 0, 3);
      ctx.restore();
    },
    { anisotropy },
  );
}

export function createArcadeScreenTexture(
  three: typeof THREE,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    192,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 0, 192);
      grad.addColorStop(0, "#090B24");
      grad.addColorStop(0.65, "#1E1B4B");
      grad.addColorStop(1, "#311042");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 192);

      // Retro synth horizon grid
      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 1.5;
      for (let y = 136; y <= 192; y += 12) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
      for (let x = -40; x <= 296; x += 28) {
        ctx.beginPath();
        ctx.moveTo(128, 134);
        ctx.lineTo(x, 192);
        ctx.stroke();
      }

      // Pixel space invaders / arcade blocks
      const rowColors = ["#F43F5E", "#FACC15", "#38BDF8"] as const;
      rowColors.forEach((col, r) => {
        ctx.fillStyle = col;
        for (let c = 0; c < 6; c += 1) {
          const bx = 34 + c * 32;
          const by = 44 + r * 20;
          ctx.fillRect(bx, by, 16, 10);
          ctx.fillRect(bx + 4, by - 4, 8, 4);
        }
      });

      // Player ship & laser bolt
      ctx.fillStyle = "#4ADE80";
      ctx.fillRect(116, 152, 24, 8);
      ctx.fillRect(124, 144, 8, 8);
      ctx.fillStyle = "#FEF08A";
      ctx.fillRect(126, 104, 4, 30);

      // Top HUD & CRT scanlines
      ctx.fillStyle = "#F8FAFC";
      ctx.font = "900 13px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("1UP 08420", 12, 20);
      ctx.fillStyle = "#FACC15";
      ctx.fillText("HI 12800", 168, 20);
      ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
      for (let y = 0; y < 192; y += 4) ctx.fillRect(0, y, 256, 1);
    },
    { anisotropy },
  );
}

export function createArcadeMarqueeTexture(
  three: typeof THREE,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    64,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 256, 64);
      grad.addColorStop(0, "#4C1D95");
      grad.addColorStop(0.5, "#BE185D");
      grad.addColorStop(1, "#EA580C");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 64);
      ctx.strokeStyle = "#FDE047";
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, 248, 56);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "900 26px ui-sans-serif, system-ui, sans-serif";
      ctx.fillStyle = "#FEF08A";
      ctx.fillText("OJT ARCADE", 128, 34);
    },
    { anisotropy },
  );
}
