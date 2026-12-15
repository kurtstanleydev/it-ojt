import { aabbFromCenter, circleHitbox, type WorldHitbox } from "@/lib/world/hitboxes";
import type { PhWallSignKind } from "@/lib/world/outdoors/ph-street-prop-textures";

export interface PhStreetSignSpec {
  readonly kind: PhWallSignKind;
  readonly x: number;
  readonly y: number;
  readonly rotY: number;
}

/** Authentic Philippine barangay & street sign coordinates (shared 1:1 with colliders). */
export const PH_STREET_SIGN_SPECS: readonly PhStreetSignSpec[] = [
  { kind: "bawal-umihi", x: 2710, y: 886, rotY: 0 },
  { kind: "bawal-umihi", x: -130, y: 2348, rotY: 0 },
  { kind: "bawal-basura", x: 1006, y: 2672, rotY: Math.PI },
  { kind: "bawal-basura", x: 2194, y: 2672, rotY: Math.PI },
  { kind: "tow-away", x: 505, y: 886, rotY: 0 },
  { kind: "tow-away", x: 2695, y: 2348, rotY: 0 },
  { kind: "vulcanizing", x: 665, y: 650, rotY: 0 },
  { kind: "humps-ahead", x: 648, y: 1440, rotY: Math.PI / 2 },
  { kind: "humps-ahead", x: 2552, y: 2060, rotY: -Math.PI / 2 },
];

export interface TropicalBlossomTreeSpec {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly kind: "narra" | "banaba" | "mango";
}

export interface BananaClusterSpec {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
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
 * Single source of truth for Philippine Urban Streetscape & Barangay landmarks:
 * - Modern Painted Concrete PH Barangay Welcome Archway framing Studio-to-Plaza promenade
 * - Aling Nena's Sari-Sari Store (East lawn), Piso WiFi / Tambayan (West lawn)
 * - Fishball/Kwek-Kwek Cart, Sorbetes Cart & Manong's Taho Vendor Station
 * - Bayside Concrete Waiting Shed & Coastal Monoblock Tambayan
 * - Fiesta Banderitas spans, Golden Narra / Pink Banaba / Mango trees & Banana clusters
 * Shared 1:1 by `filipino-acnh-village.ts`, `ph-street-vendors.ts`, and `layout-colliders.ts`.
 */
export const BARANGAY_ARCH_POS = {
  y: 774,
  leftX: 1456,
  rightX: 1744,
  centerX: 1600,
} as const;

export const PISO_WIFI_POS = { x: 492, y: 560 } as const;
export const SARI_SARI_POS = { x: 2624, y: 416 } as const;
export const BAYSIDE_SHED_POS = { x: 1050, y: 3190 } as const;
export const BAYSIDE_TAMBAYAN_POS = { x: 2150, y: 3190 } as const;

export const SORBETES_CART_POS = { x: 1418, y: 2040 } as const;
export const FISHBALL_CART_POS = { x: 1782, y: 2040 } as const;
export const TAHO_CART_POS = { x: 1316, y: 1356 } as const;

export const PHILIPPINE_BLOSSOM_TREES: readonly TropicalBlossomTreeSpec[] = [
  // Flanking Studio north & garden lawns
  { x: 356, y: 690, scale: 1.02, kind: "narra" },
  { x: 2435, y: 685, scale: 0.94, kind: "banaba" },
  { x: 1035, y: 760, scale: 0.94, kind: "mango" },
  { x: 2165, y: 760, scale: 0.94, kind: "narra" },
  // Flanking Campfire & Plaza south corners (clear of flower beds & paths!)
  { x: 1414, y: 1906, scale: 0.88, kind: "banaba" },
  { x: 1786, y: 1906, scale: 0.88, kind: "narra" },
  // Sunny South Seaside tropical meadows
  { x: 840, y: 3180, scale: 1.08, kind: "narra" },
  { x: 2360, y: 3180, scale: 1.08, kind: "banaba" },
  { x: -120, y: 3180, scale: 1.06, kind: "mango" },
  { x: 3320, y: 3180, scale: 1.06, kind: "narra" },
];

export const BANANA_PLANT_CLUSTERS: readonly BananaClusterSpec[] = [
  { x: 392, y: 540, scale: 1.0 },
  { x: 590, y: 535, scale: 0.95 },
  { x: 2520, y: 386, scale: 0.98 },
  { x: 2722, y: 392, scale: 1.02 },
  { x: 948, y: 3165, scale: 1.05 },
  { x: 1154, y: 3168, scale: 0.95 },
  { x: 2046, y: 3168, scale: 0.95 },
  { x: 2254, y: 3165, scale: 1.05 },
  { x: 1388, y: 2158, scale: 0.88 },
  { x: 1812, y: 2158, scale: 0.88 },
  { x: -120, y: 760, scale: 0.96 },
  { x: 3090, y: 760, scale: 0.96 },
];

/** High-clearance fiesta banderita pole coordinates (shared 1:1 with colliders). */
export const FIESTA_POLE_COORDS: ReadonlyArray<{ readonly x: number; readonly y: number }> = [
  { x: 1378, y: 1272 },
  { x: 1378, y: 1772 },
  { x: 1822, y: 1272 },
  { x: 1822, y: 1772 },
  { x: 1126, y: 774 },
  { x: 2074, y: 774 },
];

export const FIESTA_BANDERITA_SPANS: readonly BanderitaSpanSpec[] = [
  { ax: 1378, ay: 1272, bx: 1822, by: 1272, sag: 0.42, flags: 15 },
  { ax: 1378, ay: 1772, bx: 1822, by: 1772, sag: 0.42, flags: 15 },
  { ax: 1378, ay: 1272, bx: 1378, by: 1772, sag: 0.48, flags: 17 },
  { ax: 1822, ay: 1272, bx: 1822, by: 1772, sag: 0.48, flags: 17 },
  { ax: 1126, ay: 774, bx: 1456, by: 774, sag: 0.36, flags: 12 },
  { ax: 1744, ay: 774, bx: 2074, by: 774, sag: 0.36, flags: 12 },
];

/** Blue 55-gallon Barangay Trash Drums placed along downtown boulevard sidewalks (1:1 collider matched). */
export const BARANGAY_TRASH_DRUMS: ReadonlyArray<{ readonly x: number; readonly y: number }> = [
  { x: 1204, y: 886 },
  { x: 1996, y: 886 },
  { x: 1330, y: 1212 },
  { x: 1870, y: 1212 },
  { x: 1240, y: 2350 },
  { x: 1960, y: 2350 },
];

/** Exact 1:1 outdoor collision hitboxes for all Philippine urban streetscape & barangay landmarks. */
export function buildFilipinoAcnhHitboxes(): WorldHitbox[] {
  return [
    // Modern Concrete Barangay Welcome Arch pillars (center 1490..1710 stays 100% open!)
    circleHitbox(BARANGAY_ARCH_POS.leftX, BARANGAY_ARCH_POS.y, 16),
    circleHitbox(BARANGAY_ARCH_POS.rightX, BARANGAY_ARCH_POS.y, 16),
    // Aling Nena's Sari-Sari Store & Piso WiFi / Tambayan (replacing North Bahay Kubos)
    aabbFromCenter(SARI_SARI_POS.x + 8, SARI_SARI_POS.y, 152, 114),
    aabbFromCenter(PISO_WIFI_POS.x, PISO_WIFI_POS.y, 128, 102),
    // Bayside Concrete Waiting Shed & Coastal Tambayan (replacing South Bahay Kubos)
    aabbFromCenter(BAYSIDE_SHED_POS.x, BAYSIDE_SHED_POS.y, 138, 92),
    aabbFromCenter(BAYSIDE_TAMBAYAN_POS.x, BAYSIDE_TAMBAYAN_POS.y, 126, 94),
    // Street Vendors: Sorbetes Cart, Fishball/Kwek-Kwek Cart & Taho Vendor Station
    aabbFromCenter(SORBETES_CART_POS.x, SORBETES_CART_POS.y, 64, 44),
    aabbFromCenter(FISHBALL_CART_POS.x, FISHBALL_CART_POS.y, 66, 46),
    aabbFromCenter(TAHO_CART_POS.x, TAHO_CART_POS.y, 54, 30),
    // Blue Barangay 55-gallon Trash Drums & Authentic PH Street/Barangay Sign Poles
    ...BARANGAY_TRASH_DRUMS.map((d) => circleHitbox(d.x, d.y, 10)),
    ...PH_STREET_SIGN_SPECS.map((s) => circleHitbox(s.x, s.y, 6)),
    // Fiesta Banderita posts, Blossom trees & Banana clusters
    ...FIESTA_POLE_COORDS.map((p) => circleHitbox(p.x, p.y, 6)),
    ...PHILIPPINE_BLOSSOM_TREES.map((t) => circleHitbox(t.x, t.y, Math.round(14 * t.scale))),
    ...BANANA_PLANT_CLUSTERS.map((b) => circleHitbox(b.x, b.y, 10)),
  ];
}
