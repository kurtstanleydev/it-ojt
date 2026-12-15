import type * as THREE from "three";
import { makeCanvasTexture } from "@/lib/world/three-textures";

export {
  createPhStreetSignAtlasTexture,
  createPhStreetSignTexture,
  createPosteFlyerAtlasTexture,
  createPosteFlyerTexture,
  createSpeedHumpChevronTexture,
  createStormDrainGrateTexture,
  PH_SIGN_UV_RECTS,
  POSTE_FLYER_UV_RECTS,
  type PhWallSignKind,
  type PosteFlyerKind,
} from "@/lib/world/outdoors/ph-street-prop-textures";

/** Draws crisp Philippine Barangay Welcome Arch header (front or rear exit message) w/ circular sun seal. */
export function createBarangayArchSignTexture(
  three: typeof THREE,
  anisotropy: number,
  side: "front" | "back" = "front",
): THREE.CanvasTexture {
  return makeCanvasTexture(three, 512, 112, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, 112);
    grad.addColorStop(0, "#1E3A8A");
    grad.addColorStop(1, "#172554");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 112);
    ctx.fillStyle = "#FACC15";
    ctx.fillRect(0, 0, 512, 10);
    ctx.fillRect(0, 102, 512, 10);
    ctx.fillStyle = "#DC2626";
    ctx.fillRect(0, 10, 512, 5);
    ctx.fillRect(0, 97, 512, 5);

    // Circular Barangay Sun Seal on left
    ctx.save();
    ctx.translate(58, 56);
    ctx.fillStyle = "#FACC15";
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1D4ED8";
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FDE047";
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 8; i += 1) {
      const a = (Math.PI * 2 * i) / 8;
      ctx.strokeStyle = "#FDE047";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
      ctx.lineTo(Math.cos(a) * 21, Math.sin(a) * 21);
      ctx.stroke();
    }
    ctx.restore();

    // Subtle right-side decorative PH star accents
    ctx.fillStyle = "#FDE047";
    for (const sy of [34, 56, 78]) {
      ctx.beginPath();
      ctx.arc(482, sy, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 31px ui-sans-serif, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      side === "front" ? "BRGY. OJT ISLAND" : "MARAMING SALAMAT",
      276,
      43,
      368,
    );
    ctx.fillStyle = "#FDE047";
    ctx.font = "800 17px ui-monospace, monospace";
    ctx.fillText(
      side === "front"
        ? "MALIGAYANG PAGDATING · DISCIPLINE ZONE"
        : "DRIVE SAFELY · BALIK PO KAYO SA BRGY. OJT",
      276,
      79,
      376,
    );
  }, { anisotropy });
}

/** Colorful hanging shampoo, 3-in-1 coffee & foil chichirya sachets for Sari-Sari Store frontage. */
export function createSariSariSachetsTexture(
  three: typeof THREE,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(three, 256, 128, (ctx) => {
    ctx.clearRect(0, 0, 256, 128);
    const cols = ["#EF4444", "#2563EB", "#FACC15", "#10B981", "#EC4899", "#F97316", "#8B5CF6", "#06B6D4"];
    for (let c = 0; c < 8; c += 1) {
      const x = 6 + c * 31;
      ctx.strokeStyle = "#CBD5E1";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 12, 0);
      ctx.lineTo(x + 12, 124);
      ctx.stroke();
      for (let r = 0; r < 4; r += 1) {
        const y = 7 + r * 29;
        const base = cols[(c + r * 2) % cols.length]!;
        ctx.fillStyle = base;
        ctx.fillRect(x, y, 24, 25);
        // Foil crimp top/bottom edges
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.fillRect(x, y, 24, 3);
        ctx.fillStyle = "rgba(0,0,0,0.28)";
        ctx.fillRect(x, y + 22, 24, 3);
        // Label banner + diagonal gloss sheen
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.fillRect(x + 3, y + 7, 18, 6);
        ctx.fillStyle = "rgba(15,23,42,0.55)";
        ctx.fillRect(x + 5, y + 15, 14, 3);
        ctx.fillStyle = "rgba(255,255,255,0.2)";
        ctx.beginPath();
        ctx.moveTo(x + 2, y + 3);
        ctx.lineTo(x + 11, y + 3);
        ctx.lineTo(x + 5, y + 22);
        ctx.lineTo(x + 2, y + 22);
        ctx.closePath();
        ctx.fill();
      }
    }
  }, { anisotropy });
}

/** Chilled illuminated glass door texture showing stocked rows of cold soda bottles & cans! */
export function createSodaCoolerGlassTexture(
  three: typeof THREE,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(three, 128, 224, (ctx) => {
    const bg = ctx.createLinearGradient(0, 0, 0, 224);
    bg.addColorStop(0, "#0C4A6E");
    bg.addColorStop(1, "#082F49");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 128, 224);

    // Top illuminated brand header
    ctx.fillStyle = "#DC2626";
    ctx.fillRect(6, 6, 116, 28);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 16px ui-sans-serif, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("ICE COLD", 64, 20);

    // 4 stocked bottle shelves (Coke red, Sprite green, Royal orange, Iced Tea gold)
    const shelfColors = ["#DC2626", "#16A34A", "#F97316", "#FACC15"];
    for (let row = 0; row < 4; row += 1) {
      const shelfY = 82 + row * 44;
      ctx.fillStyle = "#CBD5E1";
      ctx.fillRect(8, shelfY, 112, 4);
      const col = shelfColors[row]!;
      for (let b = 0; b < 5; b += 1) {
        const bx = 16 + b * 20;
        ctx.fillStyle = col;
        ctx.fillRect(bx, shelfY - 26, 12, 26);
        ctx.fillRect(bx + 3, shelfY - 34, 6, 9);
        ctx.fillStyle = "rgba(255,255,255,0.75)";
        ctx.fillRect(bx + 2, shelfY - 19, 8, 6);
      }
    }

    // Diagonal glass frost reflection streak
    ctx.fillStyle = "rgba(186, 230, 253, 0.16)";
    ctx.beginPath();
    ctx.moveTo(0, 38);
    ctx.lineTo(74, 38);
    ctx.lineTo(18, 224);
    ctx.lineTo(0, 224);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#94A3B8";
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 124, 220);
  }, { anisotropy });
}

/** Crisp repeating corrugated galvanized sheet-metal ("yero") roof texture. */
export function createCorrugatedYeroTexture(
  three: typeof THREE,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(three, 128, 128, (ctx) => {
    ctx.fillStyle = "#94A3B8";
    ctx.fillRect(0, 0, 128, 128);
    for (let x = 0; x < 128; x += 16) {
      const g = ctx.createLinearGradient(x, 0, x + 16, 0);
      g.addColorStop(0, "#64748B");
      g.addColorStop(0.35, "#CBD5E1");
      g.addColorStop(0.65, "#E2E8F0");
      g.addColorStop(1, "#64748B");
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 16, 128);
    }
    // Horizontal sheet overlap seam + galvanized nail dots
    ctx.fillStyle = "rgba(30, 41, 59, 0.3)";
    ctx.fillRect(0, 62, 128, 3);
    ctx.fillStyle = "#475569";
    for (let x = 8; x < 128; x += 32) {
      ctx.beginPath();
      ctx.arc(x, 60, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }, { repeatX: 3, repeatY: 2, anisotropy });
}

/** Authentic glowing Philippine Piso WiFi / PisoNet vendo machine front panel. */
export function createPisoWifiPanelTexture(
  three: typeof THREE,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(three, 192, 256, (ctx) => {
    ctx.fillStyle = "#1D4ED8";
    ctx.fillRect(0, 0, 192, 256);
    ctx.fillStyle = "#FACC15";
    ctx.fillRect(8, 8, 176, 58);

    // Mini WiFi arcs icon on left of header
    ctx.strokeStyle = "#1D4ED8";
    ctx.lineWidth = 3;
    for (const r of [6, 12, 18]) {
      ctx.beginPath();
      ctx.arc(30, 46, r, -Math.PI * 0.78, -Math.PI * 0.22);
      ctx.stroke();
    }
    ctx.fillStyle = "#1D4ED8";
    ctx.beginPath();
    ctx.arc(30, 46, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#111827";
    ctx.font = "900 25px ui-sans-serif, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("PISO WIFI", 112, 27);
    ctx.fillStyle = "#B91C1C";
    ctx.font = "800 12px ui-monospace, monospace";
    ctx.fillText("INSERT COIN · PAUSE TIME", 110, 50);

    // Recessed LCD rate table screen
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(14, 76, 164, 82);
    ctx.strokeStyle = "#38BDF8";
    ctx.lineWidth = 2;
    ctx.strokeRect(15, 77, 162, 80);
    ctx.fillStyle = "#38BDF8";
    ctx.font = "800 16px ui-monospace, monospace";
    ctx.fillText("₱1 = 15 MINS", 96, 96);
    ctx.fillStyle = "#4ADE80";
    ctx.fillText("₱5 = 1 HOUR", 96, 118);
    ctx.fillStyle = "#FDE047";
    ctx.fillText("₱10 = 3 HOURS", 96, 141);

    // Coin slot graphic + Fast 5G badge + portal IP
    ctx.fillStyle = "#334155";
    ctx.fillRect(24, 170, 52, 66);
    ctx.fillStyle = "#020617";
    ctx.fillRect(46, 182, 8, 36);
    ctx.fillStyle = "#94A3B8";
    ctx.fillRect(30, 224, 40, 6);

    ctx.fillStyle = "#22C55E";
    ctx.fillRect(88, 174, 80, 26);
    ctx.fillStyle = "#052E16";
    ctx.font = "900 12px ui-monospace, monospace";
    ctx.fillText("FAST 5G", 128, 187);

    ctx.fillStyle = "#F8FAFC";
    ctx.fillRect(88, 206, 80, 28);
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 11px ui-monospace, monospace";
    ctx.fillText("10.0.0.1", 128, 220);
  }, { anisotropy });
}
