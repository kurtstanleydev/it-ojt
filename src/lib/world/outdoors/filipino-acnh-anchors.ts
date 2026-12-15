import { aabbFromCenter, circleHitbox, type WorldHitbox } from "@/lib/world/hitboxes";

export interface BahayKuboSpec {
  readonly id: string;
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly rotY: number;
  readonly trimColor: string;
  readonly flowerColor: string;
}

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
 * Single source of truth for Philippine Animal Crossing Barangay landmarks:
 * - Barangay Welcome Archway framing the Studio-to-Plaza north promenade
 * - 4 cozy Bahay Kubo nipa cottages tucked in open green lawns
 * - Sorbetes ("Dirty Ice Cream") & Halo-Halo cart + Bamboo Papag rest nook by Campfire Meadow
 * - Fiesta Banderitas spans, Golden Narra / Pink Banaba / Mango trees & Banana (Saging) clusters
 * Shared 1:1 by `filipino-acnh-village.ts` (3D meshes) and `layout-colliders.ts` (hitboxes).
 */
export const BARANGAY_ARCH_POS = {
  y: 774,
  leftX: 1456,
  rightX: 1744,
  centerX: 1600,
} as const;

export const BAHAY_KUBO_SPECS: readonly BahayKuboSpec[] = [
  {
    id: "kubo-west-garden",
    name: "Kubo ni Juan",
    x: 492,
    y: 560,
    rotY: 0,
    trimColor: "#D97706",
    flowerColor: "#F43F5E",
  },
  {
    id: "kubo-east-garden",
    name: "Kubo ni Maria",
    x: 2624,
    y: 416,
    rotY: 0,
    trimColor: "#0D9488",
    flowerColor: "#EC4899",
  },
  {
    id: "kubo-sw-bay",
    name: "Kubo sa Baybayin",
    x: 1050,
    y: 3190,
    rotY: Math.PI,
    trimColor: "#EA580C",
    flowerColor: "#FACC15",
  },
  {
    id: "kubo-se-bay",
    name: "Kubo sa Dalampasigan",
    x: 2150,
    y: 3190,
    rotY: Math.PI,
    trimColor: "#2563EB",
    flowerColor: "#FB7185",
  },
];

export const SORBETES_CART_POS = { x: 1418, y: 2040 } as const;
export const BAMBOO_PAPAG_POS = { x: 1782, y: 2040 } as const;

export const PHILIPPINE_BLOSSOM_TREES: readonly TropicalBlossomTreeSpec[] = [
  // Flanking Studio north & garden lawns
  { x: 356, y: 690, scale: 1.02, kind: "narra" },
  { x: 2510, y: 640, scale: 0.98, kind: "banaba" },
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
  // Grand Wishing Plaza west & east perimeter fiesta poles
  { x: 1378, y: 1272 },
  { x: 1378, y: 1772 },
  { x: 1822, y: 1272 },
  { x: 1822, y: 1772 },
  // Studio front garden west & east outer fiesta poles (connecting to Barangay Arch!)
  { x: 1126, y: 774 },
  { x: 2074, y: 774 },
];

export const FIESTA_BANDERITA_SPANS: readonly BanderitaSpanSpec[] = [
  // Grand Wishing Plaza framing spans (high along perimeter edges, clear of fountain center!)
  { ax: 1378, ay: 1272, bx: 1822, by: 1272, sag: 0.42, flags: 15 },
  { ax: 1378, ay: 1772, bx: 1822, by: 1772, sag: 0.42, flags: 15 },
  { ax: 1378, ay: 1272, bx: 1378, by: 1772, sag: 0.48, flags: 17 },
  { ax: 1822, ay: 1272, bx: 1822, by: 1772, sag: 0.48, flags: 17 },
  // Studio Garden festive bunting flanking the Barangay Welcome Arch
  { ax: 1126, ay: 774, bx: 1456, by: 774, sag: 0.36, flags: 12 },
  { ax: 1744, ay: 774, bx: 2074, by: 774, sag: 0.36, flags: 12 },
];

/** Exact 1:1 outdoor collision hitboxes for all Philippine Animal Crossing landmarks. */
export function buildFilipinoAcnhHitboxes(): WorldHitbox[] {
  const boxes: WorldHitbox[] = [
    // Barangay Welcome Archway side stone/bamboo pillars + flanking hibiscus pots (center 1490..1710 stays 100% open!)
    circleHitbox(BARANGAY_ARCH_POS.leftX, BARANGAY_ARCH_POS.y, 14),
    circleHitbox(BARANGAY_ARCH_POS.leftX - 18, BARANGAY_ARCH_POS.y, 10),
    circleHitbox(BARANGAY_ARCH_POS.rightX, BARANGAY_ARCH_POS.y, 14),
    circleHitbox(BARANGAY_ARCH_POS.rightX + 18, BARANGAY_ARCH_POS.y, 10),
    // Sorbetes ("Dirty Ice Cream") Cart & Bamboo Papag Nook beside Campfire Meadow
    aabbFromCenter(SORBETES_CART_POS.x, SORBETES_CART_POS.y, 64, 44),
    aabbFromCenter(BAMBOO_PAPAG_POS.x, BAMBOO_PAPAG_POS.y, 68, 52),
    // 4 Bahay Kubo nipa cottages (1:1 matched to rendered stilts, deck & front bamboo steps)
    ...BAHAY_KUBO_SPECS.map((k) =>
      aabbFromCenter(k.x, k.y + (k.rotY === 0 ? 7 : -7), 136, 132),
    ),
    // Fiesta Banderita timber posts
    ...FIESTA_POLE_COORDS.map((p) => circleHitbox(p.x, p.y, 6)),
    // Philippine Narra / Banaba / Mango blossoming trees (exact trunk circles)
    ...PHILIPPINE_BLOSSOM_TREES.map((t) => circleHitbox(t.x, t.y, Math.round(14 * t.scale))),
    // Banana (Saging) plant trunks
    ...BANANA_PLANT_CLUSTERS.map((b) => circleHitbox(b.x, b.y, 10)),
  ];
  return boxes;
}
