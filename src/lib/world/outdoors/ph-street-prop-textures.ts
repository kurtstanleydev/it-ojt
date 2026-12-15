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
  const bg =
    kind === "poso-negro"
      ? "#FEF08A"
      : kind === "tubero"
        ? "#DBEAFE"
        : kind === "bedspacer"
          ? "#FCE7F3"
          : "#FFFFFF";
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, w - 8, h - 8);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const cx = w * 0.5;

  if (kind === "poso-negro") {
    ctx.fillStyle = "#DC2626";
    ctx.fillRect(8, 8, w - 16, 48);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 24px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("SIPHONING", cx, 32, w - 24);
    ctx.fillStyle = "#111827";
    ctx.font = "900 28px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("POSO NEGRO", cx, 88, w - 22);
    ctx.fillStyle = "#B91C1C";
    ctx.font = "800 18px ui-monospace, monospace";
    ctx.fillText("MALABANAN 24/7", cx, 124, w - 22);
    ctx.fillStyle = "#1E293B";
    ctx.font = "700 15px ui-monospace, monospace";
    ctx.fillText("DECLOGGING · FAST", cx, 154, w - 22);
    ctx.fillStyle = "#1D4ED8";
    ctx.font = "900 18px ui-monospace, monospace";
    ctx.fillText("0917-OJT-8888", cx, 186, w - 22);
  } else if (kind === "tubero") {
    ctx.fillStyle = "#1D4ED8";
    ctx.fillRect(8, 8, w - 16, 48);
    ctx.fillStyle = "#FACC15";
    ctx.font = "900 26px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("TUBERO 24/7", cx, 32, w - 24);
    ctx.fillStyle = "#0F172A";
    ctx.font = "900 22px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("BARADONG LABABO", cx, 86, w - 22);
    ctx.font = "800 18px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("CR · DRAINAGE", cx, 118, w - 22);
    ctx.fillStyle = "#DC2626";
    ctx.font = "900 20px ui-monospace, monospace";
    ctx.fillText("MURA & PULIDO!", cx, 150, w - 22);
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 16px ui-monospace, monospace";
    ctx.fillText("CALL KUYA BOY", cx, 184, w - 22);
  } else if (kind === "bedspacer") {
    ctx.fillStyle = "#BE185D";
    ctx.fillRect(8, 8, w - 16, 48);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 24px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("BEDSPACER", cx, 32, w - 24);
    ctx.fillStyle = "#111827";
    ctx.font = "900 22px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("FOR OJT INTERNS", cx, 84, w - 22);
    ctx.fillStyle = "#047857";
    ctx.font = "900 21px ui-monospace, monospace";
    ctx.fillText("FREE WIFI · AC", cx, 122, w - 22);
    ctx.fillStyle = "#1E293B";
    ctx.font = "800 17px ui-monospace, monospace";
    ctx.fillText("NEAR STUDIO", cx, 154, w - 22);
    ctx.fillStyle = "#BE185D";
    ctx.font = "900 17px ui-monospace, monospace";
    ctx.fillText("TEXT ATE NENA", cx, 186, w - 22);
  } else {
    ctx.fillStyle = "#DC2626";
    ctx.fillRect(8, 8, w - 16, 60);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 22px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("BAWAL MAGDIKIT", cx, 28, w - 24);
    ctx.fillText("NG POSTER DITO", cx, 52, w - 24);
    // Ironic tilted mini poso-negro sticker pasted right over it!
    ctx.save();
    ctx.translate(cx + 4, 146);
    ctx.rotate(-0.11);
    ctx.fillStyle = "#FEF08A";
    ctx.fillRect(-74, -48, 148, 96);
    ctx.strokeStyle = "#B91C1C";
    ctx.lineWidth = 4;
    ctx.strokeRect(-74, -48, 148, 96);
    ctx.fillStyle = "#DC2626";
    ctx.font = "900 19px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("POSO NEGRO", 0, -16);
    ctx.fillStyle = "#111827";
    ctx.font = "800 15px ui-monospace, monospace";
    ctx.fillText("24/7 SIPHONING", 0, 10);
    ctx.fillText("TEXT NOW!", 0, 32);
    ctx.restore();
  }

  // Authentic masking-tape corners + bottom tear-off phone-number fringe!
  ctx.fillStyle = "rgba(253, 230, 138, 0.78)";
  ctx.fillRect(6, 4, 34, 12);
  ctx.fillRect(w - 40, 4, 34, 12);
  ctx.strokeStyle = "rgba(15, 23, 42, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(8, h - 34);
  ctx.lineTo(w - 8, h - 34);
  for (let tx = 28; tx < w - 16; tx += 24) {
    ctx.moveTo(tx, h - 34);
    ctx.lineTo(tx, h - 6);
  }
  ctx.stroke();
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
