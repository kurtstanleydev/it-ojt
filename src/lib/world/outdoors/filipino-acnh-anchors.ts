import { aabbFromCenter, circleHitbox, type WorldHitbox } from "@/lib/world/hitboxes";
import type { PhWallSignKind } from "@/lib/world/outdoors/ph-street-prop-textures";

export interface PhStreetSignSpec {
  readonly kind: PhWallSignKind;
  readonly x: number;
  readonly y: number;
  readonly rotY: number;
}

/**
 * Authentic Philippine street notices placed strictly on sidewalks/curb verges,
 * oriented toward the isometric viewer & oncoming streets (zero obscured backplates).
 */
export const PH_STREET_SIGN_SPECS: readonly PhStreetSignSpec[] = [
  { kind: "bawal-umihi", x: 3460, y: 886, rotY: 0 },
  { kind: "bawal-umihi", x: -130, y: 2348, rotY: 0 },
  { kind: "bawal-basura", x: 1060, y: 2672, rotY: 0 },
  { kind: "bawal-basura", x: 2140, y: 2672, rotY: 0 },
  { kind: "tow-away", x: 250, y: 886, rotY: 0 },
  { kind: "tow-away", x: 2660, y: 2348, rotY: 0 },
  { kind: "vulcanizing", x: 950, y: 2348, rotY: 0 },
  { kind: "humps-ahead", x: 648, y: 1440, rotY: Math.PI / 3 },
  { kind: "humps-ahead", x: 2552, y: 2060, rotY: -Math.PI / 3 },
];

export interface TropicalBlossomTreeSpec {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly kind: "narra" | "banaba" | "mango";
}

export interface BanderitaSpanSpec {
  readonly ax: number;
  readonly ay: number;
  readonly bx: number;
  readonly by: number;
  readonly sag: number;
  readonly flags: number;
}

/**
 * Single source of truth for Philippine Urban Streetscape landmarks:
 * - OJT Piso WiFi 5G + Tambayan (NW boulevard frontage) & Aling Nena's Sari-Sari Store (NE boulevard frontage)
 * - Fishball/Kwek-Kwek Cart & Torbetet Cart (Campfire Promenade pads), Manong's Taho (Bayan Terminal NE pad),
 *   & Ilocos Empanada Cart (Downtown Promenade facing North City Blvd)
 * - Bayside Waiting Shed & Coastal Monoblock Tambayan (South Baywalk Expressway promenade)
 * - Wishing Plaza Fiesta Banderitas & Golden Narra / Pink Banaba / Mango Blossom Trees
 * Shared 1:1 by `filipino-acnh-village.ts`, `ph-street-vendors.ts`, `ph-street-carts.ts`, and `layout-colliders.ts`.
 */
export const PISO_WIFI_POS = { x: 418, y: 722 } as const;
export const SARI_SARI_POS = { x: 2486, y: 722 } as const;
export const BAYSIDE_SHED_POS = { x: 1180, y: 3420 } as const;
export const BAYSIDE_TAMBAYAN_POS = { x: 2020, y: 3420 } as const;

export const SORBETES_CART_POS = { x: 1408, y: 2146 } as const;
export const TORBETET_CART_POS = SORBETES_CART_POS;
export const FISHBALL_CART_POS = { x: 1792, y: 2146 } as const;
export const TAHO_CART_POS = { x: 1262, y: 1378 } as const;
export const EMPANADA_CART_POS = { x: 2320, y: 794 } as const;

export const PHILIPPINE_BLOSSOM_TREES: readonly TropicalBlossomTreeSpec[] = [
  // North campus lawns behind Piso WiFi & Sari-Sari Store + Studio flanking accents
  { x: 310, y: 480, scale: 1.02, kind: "narra" },
  { x: 2540, y: 470, scale: 0.98, kind: "banaba" },
  { x: 1035, y: 756, scale: 0.94, kind: "mango" },
  { x: 2165, y: 756, scale: 0.94, kind: "narra" },
  // Flanking Campfire Park north corners (clear of flower beds, carts & bleacher)
  { x: 1406, y: 1922, scale: 0.88, kind: "banaba" },
  { x: 1794, y: 1922, scale: 0.88, kind: "narra" },
  // Sunny South Seaside coastal meadows flanking Bayside Waiting Shed & Tambayan
  { x: 860, y: 3260, scale: 1.08, kind: "narra" },
  { x: 2340, y: 3260, scale: 1.08, kind: "banaba" },
  { x: -120, y: 3220, scale: 1.06, kind: "mango" },
  { x: 3320, y: 3220, scale: 1.06, kind: "narra" },
];

/** High-clearance fiesta banderita pole coordinates framing Grand Wishing Plaza (1:1 collider matched). */
export const FIESTA_POLE_COORDS: ReadonlyArray<{ readonly x: number; readonly y: number }> = [
  { x: 1378, y: 1272 },
  { x: 1378, y: 1772 },
  { x: 1822, y: 1272 },
  { x: 1822, y: 1772 },
];

export const FIESTA_BANDERITA_SPANS: readonly BanderitaSpanSpec[] = [
  { ax: 1378, ay: 1272, bx: 1822, by: 1272, sag: 0.42, flags: 15 },
  { ax: 1378, ay: 1772, bx: 1822, by: 1772, sag: 0.42, flags: 15 },
  { ax: 1378, ay: 1272, bx: 1378, by: 1772, sag: 0.48, flags: 17 },
  { ax: 1822, ay: 1272, bx: 1822, by: 1772, sag: 0.48, flags: 17 },
];

/** Blue 55-gallon Street Trash Drums placed cleanly along downtown boulevard sidewalks (1:1 collider matched). */
export const BARANGAY_TRASH_DRUMS: ReadonlyArray<{ readonly x: number; readonly y: number }> = [
  { x: 1140, y: 886 },
  { x: 2060, y: 886 },
  { x: 1326, y: 1212 },
  { x: 1874, y: 1212 },
  { x: 1240, y: 2350 },
  { x: 1960, y: 2350 },
];

/** Exact 1:1 outdoor collision hitboxes for all Philippine urban streetscape landmarks. */
export function buildFilipinoAcnhHitboxes(): WorldHitbox[] {
  return [
    // Aling Nena's Sari-Sari Store & OJT Piso WiFi 5G Tambayan
    aabbFromCenter(SARI_SARI_POS.x + 8, SARI_SARI_POS.y, 152, 114),
    aabbFromCenter(PISO_WIFI_POS.x, PISO_WIFI_POS.y, 128, 102),
    // Bayside Waiting Shed & Coastal Monoblock Tambayan
    aabbFromCenter(BAYSIDE_SHED_POS.x, BAYSIDE_SHED_POS.y, 138, 92),
    aabbFromCenter(BAYSIDE_TAMBAYAN_POS.x, BAYSIDE_TAMBAYAN_POS.y, 126, 94),
    // Street Vendors: Torbetet Cart, Fishball/Kwek-Kwek Cart, Taho Vendor Station & Ilocos Empanada Cart
    aabbFromCenter(SORBETES_CART_POS.x, SORBETES_CART_POS.y, 64, 44),
    aabbFromCenter(FISHBALL_CART_POS.x, FISHBALL_CART_POS.y, 66, 46),
    aabbFromCenter(TAHO_CART_POS.x, TAHO_CART_POS.y, 54, 30),
    aabbFromCenter(EMPANADA_CART_POS.x, EMPANADA_CART_POS.y, 68, 46),
    // Blue 55-gallon Trash Drums & Authentic PH Street Sign Poles
    ...BARANGAY_TRASH_DRUMS.map((d) => circleHitbox(d.x, d.y, 10)),
    ...PH_STREET_SIGN_SPECS.map((s) => circleHitbox(s.x, s.y, 6)),
    // Wishing Plaza Fiesta Banderita posts & Tropical Blossom Trees
    ...FIESTA_POLE_COORDS.map((p) => circleHitbox(p.x, p.y, 6)),
    ...PHILIPPINE_BLOSSOM_TREES.map((t) => circleHitbox(t.x, t.y, Math.round(14 * t.scale))),
  ];
}
