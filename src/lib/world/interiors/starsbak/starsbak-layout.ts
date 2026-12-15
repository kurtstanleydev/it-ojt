import {
  aabbFromCenter,
  aabbFromRect,
  circleHitbox,
  type WorldHitbox,
} from "@/lib/world/hitboxes";
import { FLAGSHIP_CAMERA_CONFIG } from "@/lib/world/interiors/shop-shell";
import type { ShopInteriorStation } from "@/lib/world/three-shop-interiors";

export const STARSBAK_META = {
  shopId: "starsbak" as const,
  title: "Starsbak",
  keeperName: "Barista Bea",
  greeting:
    "Welcome to Starsbak Reserve! Craft your custom drink at the Espresso Bar, claim it at Hand-Off, or open your OJT laptop at the Community Table!",
};

export const STARSBAK_CAMERA_CONFIG = FLAGSHIP_CAMERA_CONFIG;

/**
 * Pure geometry-matched Starsbak Flagship Roastery hitboxes & interactive stations
 * (exported for deterministic unit tests).
 */
export function buildStarsbakLayoutData(): {
  hitboxes: WorldHitbox[];
  stations: ShopInteriorStation[];
} {
  const hitboxes: WorldHitbox[] = [
    // North Espresso Bar Theater, Pastry Case & Mobile Hand-Off Bar (continuous stone spine)
    aabbFromRect(-4.65, -6.45, 9.9, 2.02),
    // NW Retail Tumbler, Mug & Whole-Bean Merch Wall Shelf
    aabbFromRect(-8.85, -6.45, 3.65, 1.05),
    // NE Coffee Bean Roaster & Reserve Barrel Corner
    circleHitbox(7.55, -5.25, 0.85),
    // Center Live-Edge Timber Community Coworking Table
    aabbFromCenter(0, 0.45, 4.1, 1.32),
    // West Wing North Plush Living-Room Lounge (Coffee Table + Sofa Backrest + Armrests)
    aabbFromCenter(-6.8, -1.65, 1.4, 0.82),
    aabbFromCenter(-6.8, -3.02, 2.15, 0.34),
    aabbFromCenter(-7.82, -2.55, 0.24, 0.68),
    aabbFromCenter(-5.78, -2.55, 0.24, 0.68),
    // West Wing South Plush Living-Room Lounge (Coffee Table + Sofa Backrest + Armrests)
    aabbFromCenter(-6.8, 2.35, 1.4, 0.82),
    aabbFromCenter(-6.8, 3.72, 2.15, 0.34),
    aabbFromCenter(-7.82, 3.25, 0.24, 0.68),
    aabbFromCenter(-5.78, 3.25, 0.24, 0.68),
    // West Corner Brass Floor Lamp & Fiddle-Leaf Fig
    circleHitbox(-8.35, 5.15, 0.42),
    // East Wall North Self-Serve Condiment & Syrup Bar + CLAYGO Chute
    aabbFromCenter(8.15, -1.2, 0.92, 2.75),
    // East Wall South Sunlit Window Coffee Bar Counter
    aabbFromCenter(8.22, 2.95, 0.84, 3.1),
    // South Entrance Flanking Olive-Tree Planters
    circleHitbox(-2.45, 5.55, 0.38),
    circleHitbox(2.45, 5.55, 0.38),
  ];

  const stations: ShopInteriorStation[] = [
    {
      id: "exit-door",
      kind: "exit",
      label: "Step Outside",
      hint: "Back to OJT Island",
      interactX: 0,
      interactZ: 5.65,
    },
    {
      id: "shop-counter",
      kind: "counter",
      label: `Order from ${STARSBAK_META.keeperName}`,
      hint: "Espresso Bar",
      interactX: -1.1,
      interactZ: -3.55,
    },
    {
      id: "starsbak-pastry-station",
      kind: "experience",
      experienceAction: "starsbak-pastry",
      label: "Artisan Pastry Case",
      hint: "Browse Warm Bakery",
      interactX: 0.95,
      interactZ: -3.55,
      actionX: 0.95,
      actionZ: -3.72,
      actionYaw: Math.PI,
    },
    {
      id: "starsbak-pickup-station",
      kind: "experience",
      experienceAction: "starsbak-pickup",
      label: "Hand-Off Pickup Bar",
      hint: "Claim Crafted Drink",
      interactX: 3.65,
      interactZ: -3.55,
      actionX: 3.65,
      actionZ: -3.72,
      actionYaw: Math.PI,
    },
    {
      id: "starsbak-merch-station",
      kind: "experience",
      experienceAction: "starsbak-merch",
      label: "Tumblers & Reserve Beans",
      hint: "BYO Cup (-₱10)",
      interactX: -7.0,
      interactZ: -4.55,
      actionX: -7.0,
      actionZ: -4.65,
      actionYaw: Math.PI,
    },
    {
      id: "starsbak-condiment-station",
      kind: "experience",
      experienceAction: "starsbak-condiment",
      label: "Condiment Bar & CLAYGO",
      hint: "Drizzle · Cinnamon · Bin",
      interactX: 6.75,
      interactZ: -1.2,
      actionX: 6.9,
      actionZ: -1.2,
      actionYaw: Math.PI * 0.5,
    },
    // 5 Sittable Third-Place Café Spots (all with exact tableX/Y/Z for 3D cups, pastries & OJT laptop!)
    {
      id: "starsbak-community-north",
      kind: "seat",
      label: "Community Table (North)",
      hint: "Sit · Sip · Open Laptop",
      interactX: -0.65,
      interactZ: -1.15,
      seatX: -0.65,
      seatZ: -0.68,
      seatYaw: 0,
      tableX: -0.65,
      tableY: 0.78,
      tableZ: 0.14,
      unseatX: -0.65,
      unseatZ: -1.25,
    },
    {
      id: "starsbak-community-south",
      kind: "seat",
      label: "Community Table (South)",
      hint: "Sit · Sip · Open Laptop",
      interactX: 0.65,
      interactZ: 2.05,
      seatX: 0.65,
      seatZ: 1.58,
      seatYaw: Math.PI,
      tableX: 0.65,
      tableY: 0.78,
      tableZ: 0.76,
      unseatX: 0.65,
      unseatZ: 2.15,
    },
    {
      id: "starsbak-lounge-north",
      kind: "seat",
      label: "Plush Sofa Lounge (North)",
      hint: "Relax & Sip",
      interactX: -4.75,
      interactZ: -2.25,
      seatX: -6.8,
      seatZ: -2.55,
      seatYaw: 0,
      tableX: -6.8,
      tableY: 0.56,
      tableZ: -1.65,
      unseatX: -4.75,
      unseatZ: -2.25,
    },
    {
      id: "starsbak-lounge-south",
      kind: "seat",
      label: "Plush Sofa Lounge (South)",
      hint: "Relax & Sip",
      interactX: -4.75,
      interactZ: 2.95,
      seatX: -6.8,
      seatZ: 3.25,
      seatYaw: Math.PI,
      tableX: -6.8,
      tableY: 0.56,
      tableZ: 2.35,
      unseatX: -4.75,
      unseatZ: 2.95,
    },
    {
      id: "starsbak-window-bar",
      kind: "seat",
      label: "East Window Coffee Bar",
      hint: "Solo Work & Sip",
      interactX: 6.45,
      interactZ: 2.95,
      seatX: 7.22,
      seatZ: 2.95,
      seatYaw: Math.PI * 0.5,
      tableX: 8.02,
      tableY: 0.98,
      tableZ: 2.95,
      unseatX: 6.45,
      unseatZ: 2.95,
    },
  ];

  return { hitboxes, stations };
}
