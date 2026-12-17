import type * as THREE from "three";
import { makeCanvasTexture } from "@/lib/world/three-textures";

export type PosteFlyerKind = "poso-negro" | "tubero" | "bedspacer" | "bawal-dikit";

export type PhWallSignKind =
  | "bawal-umihi"
  | "bawal-basura"
  | "tow-away"
  | "vulcanizing"
  | "humps-ahead";

export interface UvAtlasRect {
  readonly u0: number;
  readonly v0: number;
  readonly u1: number;
  readonly v1: number;
}

/** 2x2 UV sub-rectangles (OpenGL bottom-left origin) for the merged Meralco Poste flyer atlas. */
export const POSTE_FLYER_UV_RECTS: Record<PosteFlyerKind, UvAtlasRect> = {
  "poso-negro": { u0: 0, v0: 0.5, u1: 0.5, v1: 1 },
  tubero: { u0: 0.5, v0: 0.5, u1: 1, v1: 1 },
  bedspacer: { u0: 0, v0: 0, u1: 0.5, v1: 0.5 },
  "bawal-dikit": { u0: 0.5, v0: 0, u1: 1, v1: 0.5 },
};

/** 3x2 UV sub-rectangles (OpenGL bottom-left origin) for the merged PH street sign atlas. */
export const PH_SIGN_UV_RECTS: Record<PhWallSignKind, UvAtlasRect> = {
  "bawal-umihi": { u0: 0, v0: 0.5, u1: 1 / 3, v1: 1 },
  "bawal-basura": { u0: 1 / 3, v0: 0.5, u1: 2 / 3, v1: 1 },
  "tow-away": { u0: 2 / 3, v0: 0.5, u1: 1, v1: 1 },
  vulcanizing: { u0: 0, v0: 0, u1: 1 / 3, v1: 0.5 },
  "humps-ahead": { u0: 1 / 3, v0: 0, u1: 2 / 3, v1: 0.5 },
};

function drawPosteFlyerTile(
  ctx: CanvasRenderingContext2D,
  kind: PosteFlyerKind,
  ox: number,
  oy: number,
  w: number,
  h: number,
): void {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.clearRect(0, 0, w, h);

  // Underlying torn old poster scrap ("palimpsest" effect on real PH poles)
  ctx.save();
  ctx.translate(w * 0.52, h * 0.51);
  ctx.rotate(kind === "tubero" ? -0.05 : 0.045);
  ctx.fillStyle = kind === "bedspacer" ? "#E8DFC8" : "#DFD9CC";
  ctx.fillRect(-w * 0.45, -h * 0.45, w * 0.9, h * 0.88);
  ctx.restore();

  // Sun-faded, weathered colored bond paper (no artificial thick black computer border)
  const pad = 10;
  const pw = w - pad * 2;
  const ph = h - pad * 2;
  const paperBg =
    kind === "poso-negro"
      ? "#F3E496"
      : kind === "tubero"
        ? "#D6E4EE"
        : kind === "bedspacer"
          ? "#F1CEDB"
          : "#EAE7DF";
  ctx.fillStyle = paperBg;
  ctx.fillRect(pad, pad, pw, ph);

  // Subtle rain/sun weathering wash + photocopy grain
  const rainWash = ctx.createLinearGradient(0, pad, 0, h - pad);
  rainWash.addColorStop(0, "rgba(120, 102, 78, 0.16)");
  rainWash.addColorStop(0.28, "rgba(255, 255, 255, 0.06)");
  rainWash.addColorStop(0.82, "rgba(87, 75, 58, 0.08)");
  rainWash.addColorStop(1, "rgba(71, 61, 48, 0.22)");
  ctx.fillStyle = rainWash;
  ctx.fillRect(pad, pad, pw, ph);

  ctx.fillStyle = "rgba(45, 38, 30, 0.055)";
  for (let i = 0; i < 28; i += 1) {
    ctx.fillRect(pad + ((i * 53) % (pw - 6)), pad + ((i * 37) % (ph - 10)), 2 + (i % 3), 2 + (i % 4));
  }

  // Soft paper edge crease
  ctx.strokeStyle = "rgba(30, 41, 59, 0.24)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(pad + 0.5, pad + 0.5, pw - 1, ph - 1);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const cx = w * 0.5;

  if (kind === "poso-negro") {
    // Classic weathered Malabanan Siphoning bond-paper flyer
    ctx.fillStyle = "#B91C1C";
    ctx.fillRect(pad + 6, pad + 10, pw - 12, 42);
    ctx.fillStyle = "#FAF5E8";
    ctx.font = "900 23px Impact, 'Arial Black', sans-serif";
    ctx.fillText("MALABANAN", cx, pad + 32, pw - 22);
    ctx.fillStyle = "#18181B";
    ctx.font = "900 25px Impact, 'Arial Black', sans-serif";
    ctx.fillText("POSO NEGRO", cx, pad + 78, pw - 18);
    ctx.fillStyle = "#991B1B";
    ctx.font = "800 15px ui-sans-serif, sans-serif";
    ctx.fillText("SIPHONING · DECLOGGING", cx, pad + 106, pw - 18);
    ctx.fillStyle = "#27272A";
    ctx.font = "700 13px ui-monospace, monospace";
    ctx.fillText("24/7 FAST SERVICE · MURA", cx, pad + 132, pw - 18);
    // Hand-scrawled Pentel pen contact number
    ctx.save();
    ctx.translate(cx, pad + 162);
    ctx.rotate(-0.025);
    ctx.fillStyle = "#1E3A8A";
    ctx.font = "900 19px ui-monospace, monospace";
    ctx.fillText("0917-542-8819", 0, 0, pw - 20);
    ctx.restore();
  } else if (kind === "tubero") {
    // Authentic Lipat Bahay / Trucking photocopy flyer
    ctx.fillStyle = "#1E3A8A";
    ctx.fillRect(pad + 6, pad + 10, pw - 12, 40);
    ctx.fillStyle = "#FEF08A";
    ctx.font = "900 23px Impact, 'Arial Black', sans-serif";
    ctx.fillText("LIPAT BAHAY", cx, pad + 31, pw - 20);
    // Minimal photocopied closed-van truck silhouette
    ctx.fillStyle = "#1E293B";
    ctx.fillRect(cx - 34, pad + 62, 44, 24);
    ctx.fillRect(cx + 12, pad + 69, 20, 17);
    ctx.beginPath();
    ctx.arc(cx - 20, pad + 88, 6, 0, Math.PI * 2);
    ctx.arc(cx + 22, pad + 88, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#18181B";
    ctx.font = "800 16px ui-sans-serif, sans-serif";
    ctx.fillText("L300 · CLOSED VAN · ELF", cx, pad + 114, pw - 18);
    ctx.fillStyle = "#B91C1C";
    ctx.font = "800 14px ui-monospace, monospace";
    ctx.fillText("MAY PAHINANTE · 24 HRS", cx, pad + 138, pw - 18);
    ctx.fillStyle = "#18181B";
    ctx.font = "900 17px ui-monospace, monospace";
    ctx.fillText("0928-411-0932", cx, pad + 164, pw - 20);
  } else if (kind === "bedspacer") {
    // Classic pink/salmon Bedspace For Rent flyer with handwritten marker price
    ctx.fillStyle = "#9D174D";
    ctx.fillRect(pad + 6, pad + 10, pw - 12, 40);
    ctx.fillStyle = "#FDF2F8";
    ctx.font = "900 22px Impact, 'Arial Black', sans-serif";
    ctx.fillText("BEDSPACE FOR RENT", cx, pad + 31, pw - 18);
    ctx.fillStyle = "#18181B";
    ctx.font = "800 17px ui-sans-serif, sans-serif";
    ctx.fillText("LADIES / GENTS · STUDENTS", cx, pad + 74, pw - 18);
    ctx.save();
    ctx.translate(cx, pad + 106);
    ctx.rotate(0.02);
    ctx.fillStyle = "#B91C1C";
    ctx.font = "900 23px ui-monospace, monospace";
    ctx.fillText("₱2,500 / MO", 0, 0, pw - 20);
    ctx.restore();
    ctx.fillStyle = "#27272A";
    ctx.font = "700 13px ui-monospace, monospace";
    ctx.fillText("FREE WIFI · TUBIG · ILAW", cx, pad + 136, pw - 18);
    ctx.fillStyle = "#831843";
    ctx.font = "800 16px ui-monospace, monospace";
    ctx.fillText("TXT: 0915-774-2091", cx, pad + 164, pw - 18);
  } else {
    // Weathered "BAWAL MAGDIKIT" notice ironically covered by a crooked yellow Malabanan sticker
    ctx.fillStyle = "#991B1B";
    ctx.fillRect(pad + 6, pad + 10, pw - 12, 52);
    ctx.fillStyle = "#F5F5F4";
    ctx.font = "900 20px Impact, 'Arial Black', sans-serif";
    ctx.fillText("BAWAL MAGDIKIT", cx, pad + 26, pw - 22);
    ctx.fillText("NG POSTER DITO", cx, pad + 48, pw - 22);
    ctx.save();
    ctx.translate(cx + 6, pad + 136);
    ctx.rotate(-0.12);
    ctx.fillStyle = "#F3E496";
    ctx.fillRect(-72, -42, 144, 84);
    ctx.strokeStyle = "rgba(153, 27, 27, 0.72)";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-72, -42, 144, 84);
    ctx.fillStyle = "#B91C1C";
    ctx.font = "900 18px Impact, sans-serif";
    ctx.fillText("MALABANAN", 0, -14);
    ctx.fillStyle = "#18181B";
    ctx.font = "800 13px ui-monospace, monospace";
    ctx.fillText("24/7 SIPHONING", 0, 10);
    ctx.fillText("0917-542-8819", 0, 29);
    ctx.restore();
  }

  // Yellowed translucent packing/masking tape strips (angled naturally)
  ctx.save();
  ctx.fillStyle = "rgba(232, 212, 148, 0.72)";
  ctx.translate(pad + 24, pad + 6);
  ctx.rotate(-0.18);
  ctx.fillRect(-20, -6, 40, 12);
  ctx.restore();
  ctx.save();
  ctx.fillStyle = "rgba(232, 212, 148, 0.72)";
  ctx.translate(w - pad - 24, pad + 8);
  ctx.rotate(0.14);
  ctx.fillRect(-20, -6, 40, 12);
  ctx.restore();

  // Authentic "tilapia" tear-off phone number tabs at bottom (with 2 tabs already ripped off!)
  const tabY = h - pad - 30;
  ctx.strokeStyle = "rgba(30, 41, 59, 0.42)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad + 4, tabY);
  ctx.lineTo(w - pad - 4, tabY);
  for (let tx = pad + 26; tx < w - pad - 12; tx += 22) {
    ctx.moveTo(tx, tabY);
    ctx.lineTo(tx, h - pad);
  }
  ctx.stroke();
  // Missing ripped-off tabs (reveals pole/background)
  ctx.clearRect(pad + 48, tabY + 2, 21, 30);
  ctx.clearRect(w - pad - 56, tabY + 2, 21, 30);

  // Subtle heavy-duty staple marks
  ctx.fillStyle = "#52525B";
  ctx.fillRect(pad + 8, pad + 86, 8, 2);
  ctx.fillRect(w - pad - 16, pad + 92, 8, 2);
  ctx.restore();
}

/** Single 512x512 2x2 texture atlas for all 4 Meralco Poste flyers (1 merged draw call!). */
export function createPosteFlyerAtlasTexture(
  three: typeof THREE,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(three, 512, 512, (ctx) => {
    drawPosteFlyerTile(ctx, "poso-negro", 0, 0, 256, 256);
    drawPosteFlyerTile(ctx, "tubero", 256, 0, 256, 256);
    drawPosteFlyerTile(ctx, "bedspacer", 0, 256, 256, 256);
    drawPosteFlyerTile(ctx, "bawal-dikit", 256, 256, 256, 256);
  }, { anisotropy });
}

/** Single-flyer convenience wrapper (kept for backward compatibility). */
export function createPosteFlyerTexture(
  three: typeof THREE,
  kind: PosteFlyerKind,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(three, 256, 256, (ctx) => {
    drawPosteFlyerTile(ctx, kind, 0, 0, 256, 256);
  }, { anisotropy });
}

function drawPhStreetSignTile(
  ctx: CanvasRenderingContext2D,
  kind: PhWallSignKind,
  ox: number,
  oy: number,
  w: number,
  h: number,
): void {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const cx = w * 0.5;

  if (kind === "bawal-umihi") {
    ctx.fillStyle = "#FEF9C3";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#DC2626";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = "#DC2626";
    ctx.font = "900 31px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("BAWAL UMIHI", cx, 52, w - 24);
    ctx.fillText("DITO!", cx, 90, w - 24);
    ctx.fillStyle = "#111827";
    ctx.font = "800 16px ui-monospace, monospace";
    ctx.fillText("MULTA ₱500 · MAY CCTV", cx, 146, w - 24);
  } else if (kind === "bawal-basura") {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#15803D";
    ctx.fillRect(0, 0, w, 48);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 22px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("ISLAND ORDINANCE", cx, 24, w - 20);
    ctx.fillStyle = "#DC2626";
    ctx.font = "900 24px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("BAWAL MAGTAPON", cx, 88, w - 22);
    ctx.fillText("NG BASURA DITO", cx, 120, w - 22);
    ctx.fillStyle = "#1E293B";
    ctx.font = "800 14px ui-monospace, monospace";
    ctx.fillText("KEEP OJT ISLAND CLEAN", cx, 160, w - 22);
  } else if (kind === "tow-away") {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#DC2626";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = "#DC2626";
    ctx.fillRect(10, 10, w - 20, 48);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 25px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("TOW-AWAY ZONE", cx, 34, w - 26);
    // Classic red no-parking slash emblem + label
    ctx.strokeStyle = "#DC2626";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(46, 102, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(32, 88);
    ctx.lineTo(60, 116);
    ctx.stroke();
    ctx.fillStyle = "#111827";
    ctx.font = "900 24px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("NO PARKING", cx + 22, 102, w - 82);
    ctx.font = "800 16px ui-monospace, monospace";
    ctx.fillText("BOTH SIDES · CLAMPING", cx, 152, w - 24);
  } else if (kind === "vulcanizing") {
    ctx.fillStyle = "#1E293B";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#FACC15";
    ctx.lineWidth = 9;
    ctx.strokeRect(4.5, 4.5, w - 9, h - 9);
    ctx.fillStyle = "#FACC15";
    ctx.font = "900 30px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("VULCANIZING", cx, 50, w - 24);
    ctx.fillStyle = "#38BDF8";
    ctx.font = "900 22px ui-monospace, monospace";
    ctx.fillText("AIR & WATER · 24H", cx, 98, w - 24);
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "800 15px ui-monospace, monospace";
    ctx.fillText("MOTOR · TRIKE · JEEP", cx, 148, w - 24);
  } else {
    ctx.fillStyle = "#FACC15";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = "#111827";
    ctx.font = "900 28px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("SLOW DOWN", cx, 52, w - 24);
    ctx.font = "900 30px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("HUMPS AHEAD", cx, 98, w - 24);
    ctx.font = "800 15px ui-monospace, monospace";
    ctx.fillText("INGAT SA PAGMAMANEHO", cx, 150, w - 24);
  }

  // Corner mounting rivet bolts for tactile stamped-steel realism
  ctx.fillStyle = "#64748B";
  for (const [rx, ry] of [[16, 16], [w - 16, 16], [16, h - 16], [w - 16, h - 16]] as const) {
    ctx.beginPath();
    ctx.arc(rx, ry, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Single 768x384 3x2 texture atlas for all 5 PH street signs (merges 9 signs into 1 draw call!). */
export function createPhStreetSignAtlasTexture(
  three: typeof THREE,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(three, 768, 384, (ctx) => {
    drawPhStreetSignTile(ctx, "bawal-umihi", 0, 0, 256, 192);
    drawPhStreetSignTile(ctx, "bawal-basura", 256, 0, 256, 192);
    drawPhStreetSignTile(ctx, "tow-away", 512, 0, 256, 192);
    drawPhStreetSignTile(ctx, "vulcanizing", 0, 192, 256, 192);
    drawPhStreetSignTile(ctx, "humps-ahead", 256, 192, 256, 192);
  }, { anisotropy });
}

/** Single-sign convenience wrapper (kept for backward compatibility). */
export function createPhStreetSignTexture(
  three: typeof THREE,
  kind: PhWallSignKind,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(three, 256, 192, (ctx) => {
    drawPhStreetSignTile(ctx, kind, 0, 0, 256, 192);
  }, { anisotropy });
}

/** Alternating black-asphalt & high-vis yellow stripes baked onto curved parabolic speed humps. */
export function createSpeedHumpChevronTexture(
  three: typeof THREE,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(three, 256, 64, (ctx) => {
    ctx.fillStyle = "#1E293B";
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = "#FACC15";
    for (let x = 16; x < 256; x += 44) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 22, 0);
      ctx.lineTo(x + 12, 64);
      ctx.lineTo(x - 10, 64);
      ctx.closePath();
      ctx.fill();
    }
    // Subtle asphalt speckle grain
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    for (let i = 0; i < 64; i += 1) {
      ctx.fillRect((i * 37) % 256, (i * 19) % 64, 3, 2);
    }
  }, { anisotropy });
}

/** Slotted cast-iron boulevard storm-drain grate texture (concrete bezel + recessed bars). */
export function createStormDrainGrateTexture(
  three: typeof THREE,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(three, 128, 72, (ctx) => {
    ctx.fillStyle = "#94A3B8";
    ctx.fillRect(0, 0, 128, 72);
    ctx.fillStyle = "#334155";
    ctx.fillRect(8, 8, 112, 56);
    // Dark recessed drainage slots
    ctx.fillStyle = "#090D16";
    for (let sx = 14; sx < 112; sx += 12) {
      ctx.fillRect(sx, 14, 7, 44);
    }
    // Center cast-iron cross stiffener bar
    ctx.fillStyle = "#475569";
    ctx.fillRect(8, 34, 112, 4);
    ctx.strokeStyle = "#1E293B";
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, 112, 56);
  }, { anisotropy });
}
