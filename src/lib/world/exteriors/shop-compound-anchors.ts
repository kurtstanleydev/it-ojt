import { aabbFromCenter, circleHitbox, type WorldHitbox } from "@/lib/world/hitboxes";

export interface CompoundSedanSpec {
  readonly wx: number;
  readonly wy: number;
  readonly rotY: number;
  readonly paintHex: string;
}

export interface CompoundScooterSpec {
  readonly wx: number;
  readonly wy: number;
  readonly rotY: number;
  readonly bodyHex: string;
  readonly boxHex?: string;
}

export interface CompoundPlanterSpec {
  readonly wx: number;
  readonly wy: number;
  readonly wPx: number;
  readonly dPx: number;
  readonly accentHex: string;
}

export interface CompoundPylonSpec {
  readonly wx: number;
  readonly wy: number;
  readonly title: string;
  readonly subtitle: string;
  readonly bgHex: string;
  readonly accentHex: string;
  readonly textHex?: string;
  readonly rotY?: number;
}

export interface CompoundParkingBaySpec {
  readonly wx: number;
  readonly wy: number;
  readonly wPx: number;
  readonly dPx: number;
  readonly vertical: boolean;
  readonly wheelStopDir: -1 | 1;
}

/**
 * Pure-data single source of truth for all 4 Full-Tile Shop Compounds
 * (Jabili, Starsbak, Seven Evelyn, Moby Gym). Shared 1:1 by 3D builders & hitboxes.
 * Zero runtime imports from layout/three/builders to prevent circular TDZ crashes.
 */

// ── 1. JABILI FULL-BLOCK COMPOUND (wx: -198..678, wy: 1234..2326) ─────────────
export const JABILI_PARKING_BAYS: readonly CompoundParkingBaySpec[] = [
  { wx: 20, wy: 1355, wPx: 112, dPx: 170, vertical: true, wheelStopDir: -1 },
  { wx: 148, wy: 1355, wPx: 112, dPx: 170, vertical: true, wheelStopDir: -1 },
  { wx: 276, wy: 1355, wPx: 112, dPx: 170, vertical: true, wheelStopDir: -1 },
  { wx: 404, wy: 1355, wPx: 112, dPx: 170, vertical: true, wheelStopDir: -1 },
  { wx: 540, wy: 1355, wPx: 112, dPx: 170, vertical: true, wheelStopDir: -1 },
  // East customer bays (south of delivery rider zone)
  { wx: 582, wy: 1960, wPx: 162, dPx: 108, vertical: false, wheelStopDir: 1 },
  { wx: 582, wy: 2088, wPx: 162, dPx: 108, vertical: false, wheelStopDir: 1 },
];

export const JABILI_PARKED_SEDANS: readonly CompoundSedanSpec[] = [
  { wx: 20, wy: 1355, rotY: 0, paintHex: "#F1F5F9" },
  { wx: 404, wy: 1355, rotY: 0, paintHex: "#DC2626" },
  { wx: 582, wy: 2088, rotY: -Math.PI / 2, paintHex: "#334155" },
];

export const JABILI_DELIVERY_SCOOTERS: readonly CompoundScooterSpec[] = [
  { wx: 556, wy: 1640, rotY: -Math.PI / 2, bodyHex: "#E31837", boxHex: "#FFC72C" },
  { wx: 556, wy: 1720, rotY: -Math.PI / 2, bodyHex: "#E31837", boxHex: "#FFC72C" },
];

export const JABILI_PLANTERS: readonly CompoundPlanterSpec[] = [
  { wx: -158, wy: 2266, wPx: 64, dPx: 54, accentHex: "#FFC72C" },
  { wx: 626, wy: 2266, wPx: 74, dPx: 54, accentHex: "#E31837" },
  { wx: 626, wy: 1272, wPx: 74, dPx: 44, accentHex: "#FFC72C" },
];

export const JABILI_PYLON: CompoundPylonSpec = {
  wx: 472,
  wy: 2248,
  title: "JABILI",
  subtitle: "DRIVE-THRU 24H",
  bgHex: "#E31837",
  accentHex: "#FFC72C",
  textHex: "#FFFFFF",
};

// Drive-thru structures (West lane wx: -180..-12)
export const JABILI_DT_ARCH_POS = { wx: -96, wy: 1410 } as const;
export const JABILI_DT_MENU_POS = { wx: -18, wy: 1585 } as const;
export const JABILI_PERGOLA_POS = { wx: 76, wy: 2145 } as const;

// ── 2. STARSBAK FULL-BLOCK COMPOUND (wx: 2522..3398, wy: 1234..2326) ──────────
export const STARSBAK_PARKING_BAYS: readonly CompoundParkingBaySpec[] = [
  { wx: 2660, wy: 1355, wPx: 112, dPx: 170, vertical: true, wheelStopDir: -1 },
  { wx: 2788, wy: 1355, wPx: 112, dPx: 170, vertical: true, wheelStopDir: -1 },
  { wx: 2916, wy: 1355, wPx: 112, dPx: 170, vertical: true, wheelStopDir: -1 },
  { wx: 3044, wy: 1355, wPx: 112, dPx: 170, vertical: true, wheelStopDir: -1 },
  { wx: 3172, wy: 1355, wPx: 112, dPx: 170, vertical: true, wheelStopDir: -1 },
];

export const STARSBAK_PARKED_SEDANS: readonly CompoundSedanSpec[] = [
  { wx: 2660, wy: 1355, rotY: 0, paintHex: "#1E293B" },
  { wx: 3044, wy: 1355, rotY: 0, paintHex: "#CBD5E1" },
];

export const STARSBAK_PLANTERS: readonly CompoundPlanterSpec[] = [
  { wx: 2576, wy: 1272, wPx: 74, dPx: 44, accentHex: "#00704A" },
  { wx: 3348, wy: 2266, wPx: 68, dPx: 54, accentHex: "#00704A" },
  { wx: 2576, wy: 2266, wPx: 74, dPx: 54, accentHex: "#D97706" },
];

export const STARSBAK_PYLON: CompoundPylonSpec = {
  wx: 2716,
  wy: 2248,
  title: "STARSBAK",
  subtitle: "RESERVE · DRIVE-THRU",
  bgHex: "#1B2421",
  accentHex: "#00704A",
  textHex: "#FFFFFF",
};

export const STARSBAK_DT_ARCH_POS = { wx: 3296, wy: 1410 } as const;
export const STARSBAK_DT_MENU_POS = { wx: 3214, wy: 1585 } as const;
export const STARSBAK_PERGOLA_POS = { wx: 2642, wy: 1790 } as const;

// ── 3. SEVEN EVELYN COMPOUND (wx: 2880..3600, wy: 170..866) ───────────────────
export const SEVEN_PARKING_BAYS: readonly CompoundParkingBaySpec[] = [
  { wx: 2972, wy: 325, wPx: 156, dPx: 108, vertical: false, wheelStopDir: -1 },
  { wx: 2972, wy: 455, wPx: 156, dPx: 108, vertical: false, wheelStopDir: -1 },
];

export const SEVEN_PARKED_SEDANS: readonly CompoundSedanSpec[] = [
  { wx: 2972, wy: 325, rotY: Math.PI / 2, paintHex: "#E2E8F0" },
];

export const SEVEN_SCOOTERS: readonly CompoundScooterSpec[] = [
  { wx: 2962, wy: 640, rotY: 0, bodyHex: "#008163" },
];

export const SEVEN_PLANTERS: readonly CompoundPlanterSpec[] = [
  { wx: 2924, wy: 816, wPx: 64, dPx: 46, accentHex: "#F48120" },
  { wx: 3542, wy: 224, wPx: 68, dPx: 46, accentHex: "#008163" },
];

export const SEVEN_PYLON: CompoundPylonSpec = {
  wx: 3532,
  wy: 804,
  title: "7-EVELYN",
  subtitle: "OPEN 24/7 · ATM",
  bgHex: "#008163",
  accentHex: "#F48120",
  textHex: "#FFFFFF",
};

// ── 4. MOBY GYM ATHLETIC COMPLEX (wx: -380..340, wy: 170..866) ────────────────
export const GYM_PARKING_BAYS: readonly CompoundParkingBaySpec[] = [
  { wx: -278, wy: 325, wPx: 156, dPx: 108, vertical: false, wheelStopDir: -1 },
  { wx: -278, wy: 455, wPx: 156, dPx: 108, vertical: false, wheelStopDir: -1 },
];

export const GYM_PARKED_SEDANS: readonly CompoundSedanSpec[] = [
  { wx: -278, wy: 325, rotY: Math.PI / 2, paintHex: "#1E293B" },
];

export const GYM_PLANTERS: readonly CompoundPlanterSpec[] = [
  { wx: -332, wy: 224, wPx: 68, dPx: 46, accentHex: "#F97316" },
  { wx: 292, wy: 224, wPx: 68, dPx: 46, accentHex: "#38BDF8" },
];

export const GYM_PYLON: CompoundPylonSpec = {
  wx: -322,
  wy: 804,
  title: "MOBY GYM",
  subtitle: "24/7 ATHLETIC CLUB",
  bgHex: "#1A2230",
  accentHex: "#F97316",
  textHex: "#FFFFFF",
};

export const GYM_OUTDOOR_TURF_POS = { wx: 262, wy: 470 } as const;

function sedanHitbox(s: CompoundSedanSpec): WorldHitbox {
  const isHorizontal = Math.abs(Math.sin(s.rotY)) > 0.7;
  return aabbFromCenter(s.wx, s.wy, isHorizontal ? 104 : 68, isHorizontal ? 68 : 104);
}

/**
 * Generates exact 1:1 static colliders for every new full-tile shop compound prop
 * (parked sedans, delivery scooters, drive-thru posts/menus, pergolas, planters & pylons).
 * Keeps all shop doors, drive-thru aisles, parking lanes & NPC home radii walkable!
 */
export function buildShopCompoundHitboxes(): WorldHitbox[] {
  const out: WorldHitbox[] = [];

  for (const s of [
    ...JABILI_PARKED_SEDANS,
    ...STARSBAK_PARKED_SEDANS,
    ...SEVEN_PARKED_SEDANS,
    ...GYM_PARKED_SEDANS,
  ]) {
    out.push(sedanHitbox(s));
  }

  for (const sc of [...JABILI_DELIVERY_SCOOTERS, ...SEVEN_SCOOTERS]) {
    out.push(circleHitbox(sc.wx, sc.wy, 22));
  }

  for (const p of [
    ...JABILI_PLANTERS,
    ...STARSBAK_PLANTERS,
    ...SEVEN_PLANTERS,
    ...GYM_PLANTERS,
  ]) {
    out.push(aabbFromCenter(p.wx, p.wy, p.wPx, p.dPx));
  }

  for (const py of [JABILI_PYLON, STARSBAK_PYLON, SEVEN_PYLON, GYM_PYLON]) {
    out.push(aabbFromCenter(py.wx, py.wy, 34, 34));
  }

  // Jabili drive-thru arch posts, menu board, pergola table & delivery awning posts
  out.push(
    circleHitbox(JABILI_DT_ARCH_POS.wx - 68, JABILI_DT_ARCH_POS.wy, 9),
    circleHitbox(JABILI_DT_ARCH_POS.wx + 68, JABILI_DT_ARCH_POS.wy, 9),
    aabbFromCenter(JABILI_DT_MENU_POS.wx, JABILI_DT_MENU_POS.wy, 36, 76),
    aabbFromCenter(JABILI_PERGOLA_POS.wx, JABILI_PERGOLA_POS.wy, 96, 64),
    // Extra Jabili south al-fresco tables (clear of door at (240,1848) and NPC Tricia at (420,1960))
    circleHitbox(262, 2145, 26),
    circleHitbox(384, 2145, 26),
  );

  // Starsbak drive-thru arch posts, menu board, west pergola co-working table & extra patio tables
  out.push(
    circleHitbox(STARSBAK_DT_ARCH_POS.wx - 68, STARSBAK_DT_ARCH_POS.wy, 9),
    circleHitbox(STARSBAK_DT_ARCH_POS.wx + 68, STARSBAK_DT_ARCH_POS.wy, 9),
    aabbFromCenter(STARSBAK_DT_MENU_POS.wx, STARSBAK_DT_MENU_POS.wy, 36, 76),
    aabbFromCenter(STARSBAK_PERGOLA_POS.wx, STARSBAK_PERGOLA_POS.wy, 86, 136),
    circleHitbox(2935, 2145, 26),
    circleHitbox(3095, 2145, 26),
  );

  // Seven Evelyn outdoor tambayan umbrella tables on East plaza
  out.push(
    circleHitbox(3480, 695, 26),
    circleHitbox(3480, 560, 26),
  );

  // Moby Gym outdoor functional turf rack & tire-flip / hydration props
  out.push(
    aabbFromCenter(GYM_OUTDOOR_TURF_POS.wx, GYM_OUTDOOR_TURF_POS.wy - 95, 42, 42),
    circleHitbox(GYM_OUTDOOR_TURF_POS.wx + 24, GYM_OUTDOOR_TURF_POS.wy + 95, 22),
  );

  return out;
}
