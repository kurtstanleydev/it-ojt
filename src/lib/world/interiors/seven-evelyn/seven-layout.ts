import {
  aabbFromCenter,
  aabbFromRect,
  type WorldHitbox,
} from "@/lib/world/hitboxes";
import { FLAGSHIP_CAMERA_CONFIG } from "@/lib/world/interiors/shop-shell";
import type { ShopInteriorStation } from "@/lib/world/three-shop-interiors";

export const SEVEN_EVELYN_META = {
  shopId: "seven-evelyn" as const,
  title: "Seven Evelyn",
  keeperName: "Kuya Jun",
  greeting:
    "Good day po! Browse the aisles, swirl a Slurpee, brew City Café, use CLiQQ or the ATM, then check out here & dine!",
};

export const SEVEN_EVELYN_CAMERA_CONFIG = FLAGSHIP_CAMERA_CONFIG;

/**
 * Pure geometry-matched Seven Evelyn flagship interior hitboxes & stations (exported for deterministic tests).
 */
export function buildSevenEvelynLayoutData(): {
  hitboxes: WorldHitbox[];
  stations: ShopInteriorStation[];
} {
  const hitboxes: WorldHitbox[] = [
    // North-Center Checkout, Siopao Steamer, Big Bite Roller & Barcode Belt
    aabbFromRect(-3.2, -6.4, 6.4, 2.02),
    // NW Slurpee & Big Gulp Beverage Bar
    aabbFromRect(-8.8, -6.45, 4.7, 1.72),
    // NE City Café Espresso Bar, Pastry Case & Busog Meal Microwaves
    aabbFromRect(4.1, -6.45, 4.7, 1.72),
    // West Wing Double-Sided Retail Snack & Noodle Gondola Aisles (wide 2.0m+ aisles!)
    aabbFromCenter(-6.6, -0.15, 1.12, 3.88),
    aabbFromCenter(-3.55, -0.15, 1.12, 3.88),
    // SW Vertical CLiQQ Touchscreen Kiosk & 24/7 Bank ATM (1:1 slimmed footprints)
    aabbFromCenter(-8.32, 3.75, 0.56, 0.76),
    aabbFromCenter(-8.28, 5.15, 0.64, 0.84),
    // Center-East Fresh Grab-and-Go Ready-to-Eat Island (wide 4.65m central promenade!)
    aabbFromCenter(2.45, -0.15, 1.72, 2.46),
    // East Wall 6-Bay Illuminated Cold Beverage Chiller Wall
    aabbFromCenter(8.45, -0.05, 1.15, 4.86),
    // SE Flagship Communal Oak Study/Dining Table & East Window High Bar
    aabbFromCenter(4.55, 3.65, 2.44, 1.06),
    aabbFromCenter(8.35, 4.35, 0.92, 2.46),
    // CLAYGO Clean-As-You-Go Station & South Entrance Anti-Theft EAS Security Gates
    aabbFromCenter(2.85, 5.55, 0.88, 0.62),
    aabbFromCenter(-1.85, 5.45, 0.28, 0.6),
    aabbFromCenter(1.85, 5.45, 0.28, 0.6),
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
      label: `Checkout with ${SEVEN_EVELYN_META.keeperName}`,
      hint: "Scan & Pay",
      interactX: 0.65,
      interactZ: -3.65,
    },
    {
      id: "sev-slurpee-station",
      kind: "experience",
      experienceAction: "sev-slurpee",
      label: "Slurpee & Big Gulp Bar",
      hint: "Self-Serve Freeze",
      interactX: -6.35,
      interactZ: -3.95,
      actionX: -6.35,
      actionZ: -4.24,
      actionYaw: Math.PI,
      unseatX: -6.35,
      unseatZ: -3.85,
    },
    {
      id: "sev-siopao-station",
      kind: "experience",
      experienceAction: "sev-siopao",
      label: "Siopao Steamer & Big Bite",
      hint: "Hot Food Counter",
      interactX: -2.25,
      interactZ: -3.85,
      actionX: -2.25,
      actionZ: -4.02,
      actionYaw: Math.PI,
      unseatX: -2.25,
      unseatZ: -3.65,
    },
    {
      id: "sev-citycafe-station",
      kind: "experience",
      experienceAction: "sev-citycafe",
      label: "City Café Espresso Bar",
      hint: "Brew Fresh Coffee",
      interactX: 6.15,
      interactZ: -3.95,
      actionX: 6.15,
      actionZ: -4.24,
      actionYaw: Math.PI,
      unseatX: 6.15,
      unseatZ: -3.85,
    },
    {
      id: "sev-microwave-station",
      kind: "experience",
      experienceAction: "sev-microwave",
      label: "Busog Meal Microwave",
      hint: "Reheat Meal Hot",
      interactX: 8.0,
      interactZ: -3.95,
      actionX: 8.0,
      actionZ: -4.22,
      actionYaw: Math.PI,
      unseatX: 8.0,
      unseatZ: -3.85,
    },
    {
      id: "sev-snacks-station",
      kind: "experience",
      experienceAction: "sev-aisle",
      label: "Snack & Noodle Aisle",
      hint: "Add to Basket",
      interactX: -5.08,
      interactZ: -0.15,
    },
    {
      id: "sev-fresh-station",
      kind: "experience",
      experienceAction: "sev-fresh",
      label: "Fresh Busog Meals",
      hint: "Grab & Go Island",
      interactX: 0.95,
      interactZ: -0.15,
    },
    {
      id: "sev-chiller-station",
      kind: "experience",
      experienceAction: "sev-chiller",
      label: "2°C Cold Beverage Chiller",
      hint: "Chilled Drinks",
      interactX: 6.85,
      interactZ: -0.05,
    },
    {
      id: "sev-cliqq-station",
      kind: "experience",
      experienceAction: "sev-cliqq",
      label: "CLiQQ Bills & E-Load",
      hint: "Print Payment Slip",
      interactX: -7.05,
      interactZ: 3.75,
      actionX: -7.28,
      actionZ: 3.75,
      actionYaw: -Math.PI * 0.5,
      unseatX: -6.95,
      unseatZ: 3.75,
    },
    {
      id: "sev-atm-station",
      kind: "experience",
      experienceAction: "sev-atm",
      label: "24/7 Bank ATM",
      hint: "Withdraw Cash",
      interactX: -7.05,
      interactZ: 5.15,
      actionX: -7.28,
      actionZ: 5.15,
      actionYaw: -Math.PI * 0.5,
      unseatX: -6.95,
      unseatZ: 5.15,
    },
    {
      id: "sev-claygo-station",
      kind: "experience",
      experienceAction: "sev-claygo",
      label: "CLAYGO Trash & Trays",
      hint: "Clean As You Go",
      interactX: 2.85,
      interactZ: 4.72,
    },
    {
      id: "sev-table-north",
      kind: "seat",
      label: "Sit at Communal Table",
      hint: "Dine & Charge",
      interactX: 4.55,
      interactZ: 2.25,
      seatX: 4.55,
      seatZ: 2.74,
      seatYaw: 0,
      tableX: 4.55,
      tableY: 0.79,
      tableZ: 3.38,
      unseatX: 4.55,
      unseatZ: 2.25,
    },
    {
      id: "sev-table-south",
      kind: "seat",
      label: "Sit at Communal Table",
      hint: "Dine & Charge",
      interactX: 4.55,
      interactZ: 5.05,
      seatX: 4.55,
      seatZ: 4.56,
      seatYaw: Math.PI,
      tableX: 4.55,
      tableY: 0.79,
      tableZ: 3.92,
      unseatX: 4.55,
      unseatZ: 5.05,
    },
    {
      id: "sev-window-bar",
      kind: "seat",
      label: "Sit at Window Bar",
      hint: "Busog Meal Stool",
      interactX: 6.65,
      interactZ: 4.35,
      seatX: 7.42,
      seatZ: 4.35,
      seatYaw: Math.PI * 0.5,
      tableX: 8.18,
      tableY: 0.86,
      tableZ: 4.35,
      unseatX: 6.65,
      unseatZ: 4.35,
    },
  ];

  return { hitboxes, stations };
}
