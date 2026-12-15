import type * as THREE from "three";
import { makeCanvasTexture } from "@/lib/world/three-textures";

/** Draws crisp Philippine Barangay Welcome Arch header with circular sun/gear seal. */
export function createBarangayArchSignTexture(
  three: typeof THREE,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(three, 512, 112, (ctx) => {
    ctx.fillStyle = "#1E3A8A";
    ctx.fillRect(0, 0, 512, 112);
    ctx.fillStyle = "#FACC15";
    ctx.fillRect(0, 0, 512, 10);
    ctx.fillRect(0, 102, 512, 10);
    ctx.fillStyle = "#DC2626";
    ctx.fillRect(0, 10, 512, 5);

    // Circular Barangay Seal on left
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
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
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

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 32px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("BRGY. OJT ISLAND", 282, 44);
    ctx.fillStyle = "#FDE047";
    ctx.font = "800 18px monospace";
    ctx.fillText("MALIGAYANG PAGDATING · DISCIPLINE ZONE", 282, 80);
  }, { anisotropy });
}

/** Colorful hanging shampoo, 3-in-1 coffee & chichirya sachets for Sari-Sari Store frontage. */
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
      ctx.lineTo(x + 12, 122);
      ctx.stroke();
      for (let r = 0; r < 4; r += 1) {
        const y = 8 + r * 29;
        ctx.fillStyle = cols[(c + r * 2) % cols.length]!;
        ctx.fillRect(x, y, 24, 24);
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.fillRect(x + 3, y + 6, 18, 6);
        ctx.fillStyle = "rgba(0,0,0,0.22)";
        ctx.fillRect(x, y + 20, 24, 4);
      }
    }
  }, { anisotropy });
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
    ctx.fillRect(8, 8, 176, 56);
    ctx.fillStyle = "#111827";
    ctx.font = "900 28px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("PISO WIFI", 96, 28);
    ctx.fillStyle = "#B91C1C";
    ctx.font = "800 13px monospace";
    ctx.fillText("INSERT COIN · PAUSE TIME", 96, 51);

    // Rate table
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(14, 74, 164, 82);
    ctx.fillStyle = "#38BDF8";
    ctx.font = "800 16px monospace";
    ctx.fillText("₱1 = 15 MINS", 96, 94);
    ctx.fillStyle = "#4ADE80";
    ctx.fillText("₱5 = 1 HOUR", 96, 117);
    ctx.fillStyle = "#FDE047";
    ctx.fillText("₱10 = 3 HOURS", 96, 140);

    // Coin slot graphic + QR sticker
    ctx.fillStyle = "#334155";
    ctx.fillRect(28, 170, 48, 62);
    ctx.fillStyle = "#020617";
    ctx.fillRect(48, 182, 8, 34);
    ctx.fillStyle = "#22C55E";
    ctx.fillRect(92, 174, 72, 24);
    ctx.fillStyle = "#052E16";
    ctx.font = "900 11px monospace";
    ctx.fillText("FAST 5G", 128, 186);
    ctx.fillStyle = "#F8FAFC";
    ctx.fillRect(92, 206, 72, 26);
    ctx.fillStyle = "#0F172A";
    ctx.font = "700 10px monospace";
    ctx.fillText("10.0.0.1", 128, 219);
  }, { anisotropy });
}

export type PosteFlyerKind = "poso-negro" | "tubero" | "bedspacer" | "bawal-dikit";

/** Authentic Philippine Meralco-poste paper flyers (Poso Negro, Tubero, Bedspacer, Bawal Magdikit!). */
export function createPosteFlyerTexture(
  three: typeof THREE,
  kind: PosteFlyerKind,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(three, 160, 200, (ctx) => {
    const bg =
      kind === "poso-negro"
        ? "#FEF08A"
        : kind === "tubero"
          ? "#DBEAFE"
          : kind === "bedspacer"
            ? "#FCE7F3"
            : "#FFFFFF";
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 160, 200);
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 152, 192);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    if (kind === "poso-negro") {
      ctx.fillStyle = "#DC2626";
      ctx.fillRect(8, 8, 144, 44);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 20px sans-serif";
      ctx.fillText("SIPHONING", 80, 30);
      ctx.fillStyle = "#111827";
      ctx.font = "900 24px sans-serif";
      ctx.fillText("POSO NEGRO", 80, 82);
      ctx.fillStyle = "#B91C1C";
      ctx.font = "800 15px monospace";
      ctx.fillText("MALABANAN 24/7", 80, 114);
      ctx.fillStyle = "#1E293B";
      ctx.font = "700 13px monospace";
      ctx.fillText("DECLOGGING · FAST", 80, 144);
      ctx.fillStyle = "#1D4ED8";
      ctx.font = "900 15px monospace";
      ctx.fillText("0917-OJT-8888", 80, 174);
    } else if (kind === "tubero") {
      ctx.fillStyle = "#1D4ED8";
      ctx.fillRect(8, 8, 144, 42);
      ctx.fillStyle = "#FACC15";
      ctx.font = "900 22px sans-serif";
      ctx.fillText("TUBERO 24/7", 80, 29);
      ctx.fillStyle = "#0F172A";
      ctx.font = "900 18px sans-serif";
      ctx.fillText("BARADONG LABABO", 80, 78);
      ctx.font = "800 15px sans-serif";
      ctx.fillText("CR · DRAINAGE", 80, 108);
      ctx.fillStyle = "#DC2626";
      ctx.font = "900 17px monospace";
      ctx.fillText("MURA & PULIDO!", 80, 140);
      ctx.fillStyle = "#0F172A";
      ctx.font = "800 14px monospace";
      ctx.fillText("CALL KUYA BOY", 80, 172);
    } else if (kind === "bedspacer") {
      ctx.fillStyle = "#BE185D";
      ctx.fillRect(8, 8, 144, 40);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 20px sans-serif";
      ctx.fillText("BEDSPACER", 80, 28);
      ctx.fillStyle = "#111827";
      ctx.font = "900 19px sans-serif";
      ctx.fillText("FOR OJT INTERNS", 80, 76);
      ctx.fillStyle = "#047857";
      ctx.font = "900 18px monospace";
      ctx.fillText("FREE WIFI · AC", 80, 112);
      ctx.fillStyle = "#1E293B";
      ctx.font = "800 15px monospace";
      ctx.fillText("NEAR STUDIO", 80, 144);
      ctx.fillStyle = "#BE185D";
      ctx.font = "900 15px monospace";
      ctx.fillText("TEXT ATE NENA", 80, 174);
    } else {
      ctx.fillStyle = "#DC2626";
      ctx.fillRect(8, 8, 144, 52);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 18px sans-serif";
      ctx.fillText("BAWAL MAGDIKIT", 80, 25);
      ctx.fillText("NG POSTER DITO", 80, 46);
      // Ironic tilted mini poso-negro sticker pasted right over it!
      ctx.save();
      ctx.translate(84, 130);
      ctx.rotate(-0.12);
      ctx.fillStyle = "#FEF08A";
      ctx.fillRect(-58, -42, 116, 84);
      ctx.strokeStyle = "#B91C1C";
      ctx.lineWidth = 3;
      ctx.strokeRect(-58, -42, 116, 84);
      ctx.fillStyle = "#DC2626";
      ctx.font = "900 15px sans-serif";
      ctx.fillText("POSO NEGRO", 0, -14);
      ctx.fillStyle = "#111827";
      ctx.font = "800 12px monospace";
      ctx.fillText("24/7 SIPHONING", 0, 10);
      ctx.fillText("TEXT NOW!", 0, 28);
      ctx.restore();
    }
  }, { anisotropy });
}

export type PhWallSignKind =
  | "bawal-umihi"
  | "bawal-basura"
  | "tow-away"
  | "vulcanizing"
  | "humps-ahead";

/** Iconic Philippine urban street & barangay notices. */
export function createPhStreetSignTexture(
  three: typeof THREE,
  kind: PhWallSignKind,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(three, 224, 152, (ctx) => {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (kind === "bawal-umihi") {
      ctx.fillStyle = "#FEF9C3";
      ctx.fillRect(0, 0, 224, 152);
      ctx.strokeStyle = "#DC2626";
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, 214, 142);
      ctx.fillStyle = "#DC2626";
      ctx.font = "900 28px sans-serif";
      ctx.fillText("BAWAL UMIHI", 112, 48);
      ctx.fillText("DITO!", 112, 84);
      ctx.fillStyle = "#111827";
      ctx.font = "800 15px monospace";
      ctx.fillText("MULTA ₱500 · MAY CCTV", 112, 122);
    } else if (kind === "bawal-basura") {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, 224, 152);
      ctx.fillStyle = "#15803D";
      ctx.fillRect(0, 0, 224, 44);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 20px sans-serif";
      ctx.fillText("BRGY. ORDINANCE", 112, 22);
      ctx.fillStyle = "#DC2626";
      ctx.font = "900 22px sans-serif";
      ctx.fillText("BAWAL MAGTAPON", 112, 76);
      ctx.fillText("NG BASURA DITO", 112, 104);
      ctx.fillStyle = "#1E293B";
      ctx.font = "800 13px monospace";
      ctx.fillText("KEEP OJT ISLAND CLEAN", 112, 134);
    } else if (kind === "tow-away") {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, 224, 152);
      ctx.strokeStyle = "#DC2626";
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, 214, 142);
      ctx.fillStyle = "#DC2626";
      ctx.fillRect(10, 10, 204, 44);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 23px sans-serif";
      ctx.fillText("TOW-AWAY ZONE", 112, 32);
      ctx.fillStyle = "#111827";
      ctx.font = "900 21px sans-serif";
      ctx.fillText("NO PARKING", 112, 82);
      ctx.font = "800 15px monospace";
      ctx.fillText("BOTH SIDES · CLAMPING", 112, 118);
    } else if (kind === "vulcanizing") {
      ctx.fillStyle = "#1E293B";
      ctx.fillRect(0, 0, 224, 152);
      ctx.strokeStyle = "#FACC15";
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, 216, 144);
      ctx.fillStyle = "#FACC15";
      ctx.font = "900 27px sans-serif";
      ctx.fillText("VULCANIZING", 112, 46);
      ctx.fillStyle = "#38BDF8";
      ctx.font = "900 20px monospace";
      ctx.fillText("AIR & WATER · 24H", 112, 88);
      ctx.fillStyle = "#F8FAFC";
      ctx.font = "700 14px monospace";
      ctx.fillText("MOTOR · TRIKE · JEEP", 112, 124);
    } else {
      ctx.fillStyle = "#FACC15";
      ctx.fillRect(0, 0, 224, 152);
      ctx.strokeStyle = "#111827";
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, 214, 142);
      ctx.fillStyle = "#111827";
      ctx.font = "900 25px sans-serif";
      ctx.fillText("SLOW DOWN", 112, 46);
      ctx.font = "900 27px sans-serif";
      ctx.fillText("HUMPS AHEAD", 112, 86);
      ctx.font = "800 14px monospace";
      ctx.fillText("INGAT SA PAGMAMANEHO", 112, 124);
    }
  }, { anisotropy });
}
