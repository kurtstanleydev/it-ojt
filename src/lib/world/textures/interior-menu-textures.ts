import type * as THREE from "three";
import { makeCanvasTexture } from "@/lib/world/textures/texture-helpers";

export function createJabiliQueueTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    384,
    192,
    (ctx) => {
      ctx.fillStyle = "#141923";
      ctx.fillRect(0, 0, 384, 192);
      ctx.fillStyle = "#E11D2E";
      ctx.fillRect(0, 0, 384, 42);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 18px ui-rounded, ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("ORDER CLAIM · NOW SERVING", 192, 22);
      ctx.fillStyle = "#1E293B";
      ctx.fillRect(14, 54, 170, 124);
      ctx.fillRect(200, 54, 170, 124);
      ctx.fillStyle = "#4ADE80";
      ctx.font = "800 14px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("READY", 99, 74);
      ctx.font = "900 38px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("#104", 99, 114);
      ctx.fillText("#105", 99, 156);
      ctx.fillStyle = "#FACC15";
      ctx.font = "800 14px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("PREPARING", 285, 74);
      ctx.font = "900 34px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("#106", 285, 114);
      ctx.fillText("#107", 285, 156);
    },
    { anisotropy },
  );
}

export function createJabiliKioskTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    384,
    (ctx) => {
      ctx.fillStyle = "#FFF8EC";
      ctx.fillRect(0, 0, 256, 384);
      ctx.fillStyle = "#E11D2E";
      ctx.fillRect(0, 0, 256, 68);
      ctx.fillStyle = "#FACC15";
      ctx.fillRect(0, 68, 256, 8);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 22px ui-rounded, ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("SELF-ORDER", 128, 28);
      ctx.font = "700 13px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("TOUCH TO START", 128, 52);

      const cards: ReadonlyArray<[string, string, string, number, number]> = [
        ["CHICKEN", "₱165", "#E11D2E", 16, 92],
        ["JOLLY SPAG", "₱62", "#F59E0B", 136, 92],
        ["MANGO PIE", "₱48", "#D97706", 16, 206],
        ["YUMBURGER", "₱42", "#B91C1C", 136, 206],
      ];
      for (const [label, price, accent, x, y] of cards) {
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.roundRect(x, y, 104, 100, 10);
        ctx.fill();
        ctx.strokeStyle = "#FDE68A";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(x + 52, y + 34, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1E293B";
        ctx.font = "800 13px ui-sans-serif, system-ui, sans-serif";
        ctx.fillText(label, x + 52, y + 70);
        ctx.fillStyle = accent;
        ctx.font = "800 13px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText(price, x + 52, y + 88);
      }

      ctx.fillStyle = "#E11D2E";
      ctx.beginPath();
      ctx.roundRect(22, 326, 212, 40, 10);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 16px ui-rounded, ui-sans-serif, system-ui, sans-serif";
      ctx.fillText("TAP · PAY · CLAIM", 128, 347);
    },
    { anisotropy },
  );
}

export function createJabiliMuralTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    256,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 512, 256);
      grad.addColorStop(0, "#FFF7E6");
      grad.addColorStop(1, "#FDE6C4");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = "rgba(250, 204, 21, 0.35)";
      ctx.beginPath();
      ctx.arc(256, 155, 118, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "#15803D";
      for (const [lx, ly, rot] of [
        [64, 185, -0.5],
        [96, 155, -0.15],
        [448, 185, 0.5],
        [416, 155, 0.15],
      ] as const) {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, 24, 58, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = "#E11D2E";
      ctx.beginPath();
      ctx.roundRect(76, 68, 360, 74, 18);
      ctx.fill();
      ctx.strokeStyle = "#FACC15";
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 38px ui-rounded, ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("BIDA ANG SAYA!", 256, 106);
      ctx.fillStyle = "#B91C1C";
      ctx.font = "800 18px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("CHICKENJOY · SPAGHETTI · OJT FEAST", 256, 186);
      ctx.fillStyle = "#D97706";
      ctx.font = "700 14px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("FLAGSHIP ISLAND BRANCH · EST. 486H", 256, 218);
    },
    { anisotropy },
  );
}

export function createSevenCliqqTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    384,
    (ctx) => {
      ctx.fillStyle = "#F8FAFC";
      ctx.fillRect(0, 0, 256, 384);
      ctx.fillStyle = "#008163";
      ctx.fillRect(0, 0, 256, 68);
      ctx.fillStyle = "#F97316";
      ctx.fillRect(0, 68, 256, 8);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 24px ui-rounded, ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("CLiQQ KIOSK", 128, 28);
      ctx.font = "700 12px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("24/7 BILLS · LOAD · E-WALLET", 128, 52);

      const tiles: ReadonlyArray<[string, string, number, number]> = [
        ["E-LOAD", "#F97316", 16, 94],
        ["GCASH", "#0EA5E9", 136, 94],
        ["BILLS PAY", "#008163", 16, 206],
        ["CLiQQ SHOP", "#EE2526", 136, 206],
      ];
      for (const [label, col, x, y] of tiles) {
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.roundRect(x, y, 104, 96, 10);
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(x + 52, y + 36, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1E293B";
        ctx.font = "800 13px ui-sans-serif, system-ui, sans-serif";
        ctx.fillText(label, x + 52, y + 76);
      }

      ctx.fillStyle = "#008163";
      ctx.beginPath();
      ctx.roundRect(22, 326, 212, 40, 10);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 15px ui-rounded, ui-sans-serif, system-ui, sans-serif";
      ctx.fillText("PRINT SLIP & PAY", 128, 347);
    },
    { anisotropy },
  );
}

export function createSevenChillerTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    256,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, "#E0F7FF");
      grad.addColorStop(1, "#BAE6FD");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = "#008163";
      ctx.fillRect(0, 0, 512, 34);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 18px ui-monospace, SFMono-Regular, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("ICE COLD BEVERAGES · 2°C CHILLER", 256, 18);
      const colors = ["#EF4444", "#0EA5E9", "#22C55E", "#F97316", "#FACC15", "#8B5CF6"];
      for (let row = 0; row < 4; row += 1) {
        const shelfY = 82 + row * 48;
        ctx.fillStyle = "#334155";
        ctx.fillRect(8, shelfY, 496, 5);
        for (let b = 0; b < 18; b += 1) {
          ctx.fillStyle = colors[(row * 5 + b) % colors.length]!;
          ctx.beginPath();
          ctx.roundRect(14 + b * 27, shelfY - 34, 18, 33, 4);
          ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.4)";
          ctx.fillRect(17 + b * 27, shelfY - 30, 4, 24);
        }
      }
      ctx.fillStyle = "rgba(15, 23, 42, 0.45)";
      for (let m = 1; m < 4; m += 1) {
        ctx.fillRect(m * 128 - 3, 34, 6, 222);
      }
    },
    { anisotropy },
  );
}

export function createSevenSlurpeeSignTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    160,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 512, 160);
      grad.addColorStop(0, "#0F172A");
      grad.addColorStop(1, "#0C4A6E");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 160);
      ctx.fillStyle = "#F97316";
      ctx.fillRect(0, 0, 512, 10);
      ctx.fillStyle = "#008163";
      ctx.fillRect(0, 10, 512, 10);
      ctx.fillStyle = "#EE2526";
      ctx.fillRect(0, 20, 512, 10);
      ctx.fillStyle = "#38BDF8";
      ctx.font = "900 44px ui-rounded, ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("SLURPEE & BIG GULP", 256, 82);
      ctx.fillStyle = "#FDE047";
      ctx.font = "800 18px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("BLUE RASPBERRY · CHERRY · GREEN APPLE", 256, 130);
    },
    { anisotropy },
  );
}

export function createStarsbakQueueTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    384,
    192,
    (ctx) => {
      ctx.fillStyle = "#121C18";
      ctx.fillRect(0, 0, 384, 192);
      ctx.fillStyle = "#00704A";
      ctx.fillRect(0, 0, 384, 44);
      ctx.fillStyle = "#D4A359";
      ctx.fillRect(0, 44, 384, 4);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 20px ui-monospace, SFMono-Regular, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("HAND-OFF · MOBILE PICKUP", 192, 23);

      ctx.fillStyle = "#A7F3D0";
      ctx.font = "700 13px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("NOW CALLING CUP NAMES", 192, 74);

      const tags: ReadonlyArray<[string, number, string]> = [
        ["QORT", 82, "#4ADE80"],
        ["KARLOH", 192, "#FDE68A"],
        ["MEEGWEL", 302, "#4ADE80"],
      ];
      for (const [label, cx, col] of tags) {
        ctx.fillStyle = "#1E2D26";
        ctx.beginPath();
        ctx.roundRect(cx - 48, 94, 96, 46, 8);
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.font = "800 16px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText(label, cx, 118);
      }

      ctx.fillStyle = "#94A3B8";
      ctx.font = "700 12px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("FREE WI-FI · STARSBAK_5G · BYO CUP -₱10", 192, 168);
    },
    { anisotropy },
  );
}

export function createStarsbakMuralTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    256,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 512, 256);
      grad.addColorStop(0, "#14261E");
      grad.addColorStop(1, "#0B1913");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = "#D4A359";
      ctx.lineWidth = 5;
      ctx.strokeRect(14, 14, 484, 228);

      ctx.fillStyle = "rgba(212, 163, 89, 0.22)";
      ctx.beginPath();
      ctx.arc(256, 152, 92, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "#00704A";
      for (const [lx, ly, rot] of [
        [86, 162, -0.55],
        [114, 134, -0.2],
        [426, 162, 0.55],
        [398, 134, 0.2],
      ] as const) {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, 20, 48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.fillStyle = "#F8FAFC";
      ctx.font = "900 32px Georgia, ui-serif, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("STARSBAK RESERVE", 256, 94);
      ctx.fillStyle = "#D4A359";
      ctx.font = "800 15px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("BENGUET · SUMATRA · ETHIOPIA ROAST", 256, 142);
      ctx.fillStyle = "#A7F3D0";
      ctx.font = "700 13px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("THIRD PLACE FOR IT OJT · EST. 486H", 256, 198);
    },
    { anisotropy },
  );
}
