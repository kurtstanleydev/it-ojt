import type * as THREE from "three";
import { createSoftRadialTexture, makeCanvasTexture } from "@/lib/world/three-textures";

export type JeepneyLiveryId =
  | "bayan-blue"
  | "patok-chrome"
  | "sarao-classic"
  | "fiesta-gold";

export interface JeepneyLiverySpec {
  readonly id: JeepneyLiveryId;
  readonly label: string;
  readonly placardText: string;
  readonly routeTitle: string;
  readonly routeSubtitle: string;
  readonly bodyHex: string;
  readonly hoodHex: string;
  readonly stripeHex: string;
  readonly accentHex: string;
  readonly placardBg: string;
  readonly placardFg: string;
  readonly routeBg: string;
  readonly routeFg: string;
  readonly artStyle: "bayan" | "patok" | "sarao" | "fiesta";
}

export const JEEPNEY_LIVERIES: readonly JeepneyLiverySpec[] = [
  {
    id: "bayan-blue",
    label: "Bayan Blue",
    placardText: "BAYAN",
    routeTitle: "BAYAN",
    routeSubtitle: "STUDIO · JABILI · 7-EVELYN · STARSBAK",
    bodyHex: "#1D4ED8",
    hoodHex: "#DC2626",
    stripeHex: "#FACC15",
    accentHex: "#FFFFFF",
    placardBg: "#FACC15",
    placardFg: "#B91C1C",
    routeBg: "#1E293B",
    routeFg: "#FACC15",
    artStyle: "bayan",
  },
  {
    id: "patok-chrome",
    label: "Patok Chrome",
    placardText: "PATOK",
    routeTitle: "CUBAO · PATOK",
    routeSubtitle: "MONTALBAN · MARIKINA · EXPRESS",
    bodyHex: "#CBD5E1",
    hoodHex: "#DB2777",
    stripeHex: "#06B6D4",
    accentHex: "#F472B6",
    placardBg: "#06B6D4",
    placardFg: "#0F172A",
    routeBg: "#1E1B4B",
    routeFg: "#38BDF8",
    artStyle: "patok",
  },
  {
    id: "sarao-classic",
    label: "Sarao Classic",
    placardText: "QUIAPO",
    routeTitle: "QUIAPO · TAFT",
    routeSubtitle: "DIVISORIA · RECTO · ESCOLTA",
    bodyHex: "#047857",
    hoodHex: "#FEF3C7",
    stripeHex: "#EA580C",
    accentHex: "#FDE047",
    placardBg: "#FEF3C7",
    placardFg: "#065F46",
    routeBg: "#064E3B",
    routeFg: "#FDE047",
    artStyle: "sarao",
  },
  {
    id: "fiesta-gold",
    label: "Fiesta Manila",
    placardText: "FAIRVIEW",
    routeTitle: "FAIRVIEW · ESPAÑA",
    routeSubtitle: "COMMONWEALTH · QC · LUNETA",
    bodyHex: "#B91C1C",
    hoodHex: "#1E3A8A",
    stripeHex: "#F59E0B",
    accentHex: "#FEF08A",
    placardBg: "#F59E0B",
    placardFg: "#7F1D1D",
    routeBg: "#450A0A",
    routeFg: "#FDE047",
    artStyle: "fiesta",
  },
];

export function getJeepneyLiverySpec(id: JeepneyLiveryId): JeepneyLiverySpec {
  return JEEPNEY_LIVERIES.find((l) => l.id === id) ?? JEEPNEY_LIVERIES[0]!;
}

/** Shared per-scene vehicle texture cache to eliminate redundant shadow/beam/grille/plate/badge uploads. */
export interface VehicleSharedTextureCache {
  readonly shadowTex: THREE.CanvasTexture;
  readonly beamTex: THREE.CanvasTexture;
  readonly jeepGrilleTex: THREE.CanvasTexture;
  readonly placardByLivery: Map<JeepneyLiveryId, THREE.CanvasTexture>;
  readonly sideArtByLivery: Map<JeepneyLiveryId, THREE.CanvasTexture>;
  readonly bikeBadgeByKey: Map<string, THREE.CanvasTexture>;
  readonly plateByCode: Map<string, THREE.CanvasTexture>;
  readonly riderVestByBrand: Map<string, THREE.CanvasTexture>;
  readonly todaDecalByKey: Map<string, THREE.CanvasTexture>;
}

export function createVehicleSharedTextureCache(
  three: typeof THREE,
  anisotropy: number,
): VehicleSharedTextureCache {
  return {
    shadowTex: createSoftRadialTexture(three, "rgba(10, 14, 22, 0.56)", "rgba(10, 14, 22, 0)"),
    beamTex: createSoftRadialTexture(three, "rgba(255, 250, 210, 0.52)", "rgba(255, 250, 210, 0)"),
    jeepGrilleTex: createJeepneyGrilleTexture(three, anisotropy),
    placardByLivery: new Map(),
    sideArtByLivery: new Map(),
    bikeBadgeByKey: new Map(),
    plateByCode: new Map(),
    riderVestByBrand: new Map(),
    todaDecalByKey: new Map(),
  };
}

/** Authentic chrome-slatted Sarao radiator grille texture with recessed dark louvers & bolts. */
export function createJeepneyGrilleTexture(
  three: typeof THREE,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    112,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 0, 112);
      grad.addColorStop(0, "#F1F5F9");
      grad.addColorStop(0.5, "#CBD5E1");
      grad.addColorStop(1, "#94A3B8");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 112);

      // Recessed matte black intake cavity + fine honeycomb mesh grid
      ctx.fillStyle = "#0F172A";
      ctx.fillRect(14, 14, 228, 84);
      ctx.strokeStyle = "rgba(148,163,184,0.22)";
      ctx.lineWidth = 1.5;
      for (let my = 22; my < 96; my += 10) {
        ctx.beginPath(); ctx.moveTo(16, my); ctx.lineTo(240, my); ctx.stroke();
      }

      // 7 iconic vertical Sarao stainless radiator slots w/ crisp chrome specular edges
      for (let i = 0; i < 6; i += 1) {
        const sx = 34 + i * 36;
        ctx.fillStyle = "#CBD5E1";
        ctx.fillRect(sx, 12, 9, 88);
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(sx + 1, 14, 2.5, 84);
        ctx.fillStyle = "rgba(15,23,42,0.35)";
        ctx.fillRect(sx + 7.5, 14, 1.5, 84);
      }

      // Horizontal chrome center trim + mini PH diamond badge
      ctx.fillStyle = "#F8FAFC";
      ctx.fillRect(10, 51, 236, 10);
      ctx.fillStyle = "#DC2626";
      ctx.beginPath();
      ctx.moveTo(128, 36);
      ctx.lineTo(148, 56);
      ctx.lineTo(128, 76);
      ctx.lineTo(108, 56);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#FACC15";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Chrome outer frame bevel
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 5;
      ctx.strokeRect(2.5, 2.5, 251, 107);
    },
    { anisotropy },
  );
}

/** Illuminated windshield/roof route placard with painted border and high-contrast lettering. */
export function createJeepneyPlacardTexture(
  three: typeof THREE,
  spec: JeepneyLiverySpec,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    96,
    (ctx) => {
      ctx.fillStyle = spec.placardBg;
      ctx.fillRect(0, 0, 256, 96);
      ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
      ctx.fillRect(0, 0, 256, 26);
      ctx.strokeStyle = spec.placardFg;
      ctx.lineWidth = 9;
      ctx.strokeRect(5, 5, 246, 86);
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2;
      ctx.strokeRect(12, 12, 232, 72);
      ctx.fillStyle = spec.placardFg;
      ctx.font = "900 44px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(spec.placardText, 128, 52, 218);
    },
    { anisotropy },
  );
}

/**
 * Hand-painted Sarao/Patok jeepney flank artwork (body color, swept speed ribbons,
 * Filipino sunburst/chevron motifs, chrome molding rivets, and crisp route signboard!).
 */
export function createJeepneySideArtTexture(
  three: typeof THREE,
  spec: JeepneyLiverySpec,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    144,
    (ctx) => {
      // Base painted sheet-metal body
      ctx.fillStyle = spec.bodyHex;
      ctx.fillRect(0, 0, 512, 144);

      // Brushed stainless metallic sheen for Patok Chrome or clear-coat gloss band
      const gloss = ctx.createLinearGradient(0, 0, 0, 144);
      gloss.addColorStop(0, "rgba(255,255,255,0.22)");
      gloss.addColorStop(0.42, "rgba(255,255,255,0.03)");
      gloss.addColorStop(1, "rgba(0,0,0,0.24)");
      ctx.fillStyle = gloss;
      ctx.fillRect(0, 0, 512, 144);

      // Swept classic Filipino jeepney diagonal lightning / speed chevrons
      ctx.fillStyle = spec.stripeHex;
      ctx.beginPath();
      ctx.moveTo(0, 96);
      ctx.lineTo(132, 62);
      ctx.lineTo(512, 62);
      ctx.lineTo(512, 86);
      ctx.lineTo(148, 86);
      ctx.lineTo(0, 122);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = spec.hoodHex;
      ctx.beginPath();
      ctx.moveTo(0, 118);
      ctx.lineTo(164, 92);
      ctx.lineTo(512, 92);
      ctx.lineTo(512, 114);
      ctx.lineTo(174, 114);
      ctx.lineTo(0, 138);
      ctx.closePath();
      ctx.fill();

      // Secondary accent swoop / zigzag depending on livery identity
      ctx.fillStyle = spec.accentHex;
      if (spec.artStyle === "patok") {
        for (let k = 0; k < 4; k += 1) {
          const bx = 24 + k * 28;
          ctx.beginPath();
          ctx.moveTo(bx, 126);
          ctx.lineTo(bx + 18, 72);
          ctx.lineTo(bx + 30, 72);
          ctx.lineTo(bx + 12, 126);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        ctx.fillRect(0, 56, 512, 6);
        ctx.fillRect(0, 124, 512, 5);
      }

      // Upper recessed route banner strip (crisp, unclipped maxWidth)
      ctx.fillStyle = spec.routeBg;
      ctx.fillRect(16, 8, 480, 44);
      ctx.strokeStyle = spec.stripeHex;
      ctx.lineWidth = 3;
      ctx.strokeRect(17.5, 9.5, 477, 41);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 21px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(spec.routeTitle, 256, 23, 452);

      ctx.fillStyle = spec.routeFg;
      ctx.font = "800 13px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText(spec.routeSubtitle, 256, 41, 456);

      // Stylized 8-ray Filipino sunburst medallion emblem on forward flank
      ctx.save();
      ctx.translate(68, 92);
      ctx.fillStyle = spec.stripeHex;
      for (let r = 0; r < 8; r += 1) {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(4, -7);
        ctx.lineTo(-4, -7);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = "#FEF08A";
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      // Stainless diamond-plate rocker sill & bolted chrome trim rivets
      const sillGrad = ctx.createLinearGradient(0, 130, 0, 144);
      sillGrad.addColorStop(0, "#F8FAFC");
      sillGrad.addColorStop(0.5, "#CBD5E1");
      sillGrad.addColorStop(1, "#64748B");
      ctx.fillStyle = sillGrad;
      ctx.fillRect(0, 130, 512, 14);
      ctx.fillStyle = "rgba(71,85,105,0.45)";
      for (let rx = 10; rx < 504; rx += 16) {
        ctx.fillRect(rx, 133, 4, 2);
        ctx.fillRect(rx + 6, 139, 4, 2);
      }
      ctx.fillStyle = "#334155";
      for (let rx = 18; rx < 500; rx += 32) {
        ctx.beginPath();
        ctx.arc(rx, 137, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { anisotropy },
  );
}
