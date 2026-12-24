import type * as THREE from "three";
import { makeCanvasTexture } from "@/lib/world/textures/texture-helpers";

export function createShopSignTexture(
  three: typeof THREE,
  options: {
    title: string;
    subtitle: string;
    bg: string;
    border: string;
    textColor: string;
    stripeColors?: readonly string[];
    badgeNumber?: string;
    badgeBg?: string;
    anisotropy?: number;
  },
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    96,
    (ctx) => {
      ctx.scale(0.5, 0.5);
      ctx.fillStyle = options.bg;
      ctx.fillRect(0, 0, 512, 192);
      // Subtle top gloss sheen so signage reads like an illuminated acrylic fascia
      const sheen = ctx.createLinearGradient(0, 0, 0, 96);
      sheen.addColorStop(0, "rgba(255,255,255,0.16)");
      sheen.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, 512, 96);

      if (options.stripeColors?.length) {
        options.stripeColors.forEach((col, i) => {
          ctx.fillStyle = col;
          ctx.fillRect(0, 10 + i * 13, 512, 11);
        });
      }
      ctx.strokeStyle = options.border;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, 502, 182);

      let textCenterX = 256;
      if (options.badgeNumber) {
        ctx.fillStyle = options.badgeBg ?? "#008163";
        ctx.beginPath();
        ctx.roundRect(22, 54, 98, 116, 14);
        ctx.fill();
        ctx.fillStyle = "#F48120";
        ctx.font = "900 88px ui-rounded, ui-sans-serif, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(options.badgeNumber, 71, 116);
        // Classic horizontal ribbon across the 7
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(28, 101, 86, 20);
        ctx.fillStyle = "#008163";
        ctx.font = "900 13px ui-sans-serif, system-ui, sans-serif";
        ctx.fillText("EVELYN", 71, 111);
        textCenterX = 314;
      }

      ctx.fillStyle = options.textColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = options.badgeNumber
        ? "900 52px ui-rounded, 'SF Pro Rounded', ui-sans-serif, system-ui, sans-serif"
        : "900 66px ui-rounded, 'SF Pro Rounded', ui-sans-serif, system-ui, sans-serif";
      ctx.fillText(options.title, textCenterX, options.stripeColors ? 102 : 82);
      ctx.font = "800 22px ui-monospace, SFMono-Regular, monospace";
      ctx.globalAlpha = 0.92;
      ctx.fillText(options.subtitle, textCenterX, options.stripeColors ? 150 : 144);
    },
    { anisotropy: options.anisotropy },
  );
}

export function createWhiteboardTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    128,
    (ctx) => {
      ctx.scale(0.5, 0.5);
      ctx.fillStyle = "#FCFDFB";
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = "#1E293B";
      ctx.fillRect(0, 0, 512, 38);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 18px ui-monospace, SFMono-Regular, monospace";
      ctx.textBaseline = "middle";
      ctx.fillText("OJT SPRINT BOARD · 486H ROADMAP", 18, 20);
      for (const col of [
        { label: "TO DO", x: 16, color: "#FEF08A" },
        { label: "IN PROGRESS", x: 180, color: "#BAE6FD" },
        { label: "SHIPPED", x: 344, color: "#A7F3D0" },
      ]) {
        ctx.fillStyle = "#F1F5F9";
        ctx.beginPath();
        ctx.roundRect(col.x, 50, 152, 190, 8);
        ctx.fill();
        ctx.fillStyle = "#475569";
        ctx.font = "800 13px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText(col.label, col.x + 10, 68);
        for (let r = 0; r < 3; r += 1) {
          const cy = 84 + r * 48;
          ctx.fillStyle = col.color;
          ctx.beginPath();
          ctx.roundRect(col.x + 10, cy, 132, 38, 6);
          ctx.fill();
          ctx.fillStyle = "rgba(30, 41, 59, 0.35)";
          ctx.fillRect(col.x + 18, cy + 11, 88 - r * 12, 5);
          ctx.fillRect(col.x + 18, cy + 22, 62 + r * 8, 4);
        }
      }
    },
    { anisotropy },
  );
}

export function createExpeditionMapTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    96,
    (ctx) => {
      ctx.scale(0.5, 0.5);
      const grad = ctx.createLinearGradient(0, 0, 512, 192);
      grad.addColorStop(0, "#172554");
      grad.addColorStop(1, "#1E3A8A");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 192);
      ctx.strokeStyle = "rgba(125, 211, 252, 0.14)";
      ctx.lineWidth = 1;
      for (let x = 32; x < 512; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 192);
        ctx.stroke();
      }
      for (let y = 32; y < 192; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(512, y);
        ctx.stroke();
      }
      ctx.fillStyle = "#E0F2FE";
      ctx.font = "800 18px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("486H ISLAND EXPEDITION", 20, 28);
      ctx.strokeStyle = "#38BDF8";
      ctx.lineWidth = 5;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.moveTo(46, 134);
      ctx.bezierCurveTo(160, 62, 340, 155, 466, 78);
      ctx.stroke();
      ctx.setLineDash([]);
      for (const s of [
        { x: 46, y: 134, label: "0h", color: "#93C5FD" },
        { x: 256, y: 112, label: "243h", color: "#34D399" },
        { x: 466, y: 78, label: "486h", color: "#FACC15" },
      ]) {
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "700 15px ui-monospace, SFMono-Regular, monospace";
        ctx.textAlign = "center";
        ctx.fillText(s.label, s.x, s.y + 26);
      }
    },
    { anisotropy },
  );
}

export function createServerMonitorTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    144,
    (ctx) => {
      ctx.fillStyle = "#0B1120";
      ctx.fillRect(0, 0, 256, 144);
      ctx.strokeStyle = "#1E293B";
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, 252, 140);
      ctx.fillStyle = "#34D399";
      ctx.font = "800 16px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("SIN1 · 99.98% OK", 14, 28);
      ctx.strokeStyle = "#38BDF8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      [108, 96, 102, 74, 88, 62, 78, 56, 70, 64, 58].forEach((py, idx) => {
        if (idx === 0) ctx.moveTo(16, py);
        else ctx.lineTo(16 + idx * 22, py);
      });
      ctx.stroke();
      ctx.fillStyle = "#94A3B8";
      ctx.font = "700 12px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("DB: 2ms   MEM: LOW", 14, 128);
    },
    { anisotropy },
  );
}

export function createCodeScreenTexture(
  three: typeof THREE,
  accent: "active" | "done",
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    128,
    80,
    (ctx) => {
      ctx.fillStyle = "#0F172A";
      ctx.fillRect(0, 0, 128, 80);
      ctx.fillStyle = "#1E293B";
      ctx.fillRect(0, 0, 24, 80);
      ctx.fillStyle = accent === "active" ? "#38BDF8" : "#F59E0B";
      ctx.fillRect(24, 0, 36, 6);
      const colors =
        accent === "active"
          ? ["#38BDF8", "#A7F3D0", "#FDE047", "#C084FC", "#94A3B8"]
          : ["#FCD34D", "#4ADE80", "#FDBA74", "#94A3B8", "#38BDF8"];
      for (let i = 0; i < 8; i += 1) {
        ctx.fillStyle = colors[i % colors.length]!;
        ctx.fillRect(30 + (i % 3) * 8, 14 + i * 7.5, 28 + ((i * 19) % 44), 3.5);
      }
    },
    { mipmaps: false },
  );
}

export function createShopBoardTexture(
  three: typeof THREE,
  options: {
    header: string;
    rows: ReadonlyArray<[string, string]>;
    bg: string;
    headerBg: string;
    accent: string;
    textColor: string;
    anisotropy?: number;
  },
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    256,
    (ctx) => {
      ctx.fillStyle = options.bg;
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = options.headerBg;
      ctx.fillRect(0, 0, 512, 56);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 26px ui-rounded, ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(options.header, 256, 29);
      ctx.strokeStyle = options.accent;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, 506, 250);
      options.rows.slice(0, 4).forEach(([label, price], idx) => {
        const y = 88 + idx * 42;
        ctx.fillStyle = options.textColor;
        ctx.font = "700 22px ui-sans-serif, system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(label, 28, y);
        ctx.fillStyle = options.accent;
        ctx.font = "800 22px ui-monospace, SFMono-Regular, monospace";
        ctx.textAlign = "right";
        ctx.fillText(price, 484, y);
        if (idx < 3) {
          ctx.fillStyle = "rgba(148, 163, 184, 0.2)";
          ctx.fillRect(28, y + 20, 456, 2);
        }
      });
    },
    { anisotropy: options.anisotropy },
  );
}

export function createChalkboardTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    192,
    256,
    (ctx) => {
      ctx.fillStyle = "#1E293B";
      ctx.fillRect(0, 0, 192, 256);
      ctx.strokeStyle = "#A97449";
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, 178, 242);
      ctx.textAlign = "center";
      ctx.fillStyle = "#86EFAC";
      ctx.font = "800 22px ui-rounded, system-ui, sans-serif";
      ctx.fillText("STARSBAK", 96, 48);
      ctx.fillStyle = "#F8FAFC";
      ctx.font = "700 17px ui-sans-serif, system-ui, sans-serif";
      ctx.fillText("SPANISH LATTE", 96, 94);
      ctx.fillText("MATCHA FRAPPE", 96, 128);
      ctx.fillText("OT COLD BREW", 96, 162);
      ctx.fillStyle = "#FDE047";
      ctx.font = "800 16px ui-monospace, monospace";
      ctx.fillText("FREE WI-FI!", 96, 212);
    },
    { anisotropy },
  );
}

export function createDeskNameplateTexture(
  three: typeof THREE,
  stationNum: string,
  label: string,
  accentHex: string,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    160,
    56,
    (ctx) => {
      ctx.fillStyle = "#FFFDF9";
      ctx.fillRect(0, 0, 160, 56);
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 0, 46, 56);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 20px ui-monospace, SFMono-Regular, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(stationNum, 23, 29);
      ctx.fillStyle = "#1E293B";
      ctx.font = "800 19px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "left";
      const safe = label.trim().slice(0, 9).toUpperCase();
      ctx.fillText(safe || "OPEN", 56, 29);
      ctx.strokeStyle = "#CBD5E1";
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, 157, 53);
    },
    { mipmaps: false },
  );
}
