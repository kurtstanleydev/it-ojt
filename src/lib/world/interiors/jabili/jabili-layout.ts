import {
  aabbFromCenter,
  aabbFromRect,
  circleHitbox,
  type WorldHitbox,
} from "@/lib/world/hitboxes";
import { FLAGSHIP_CAMERA_CONFIG } from "@/lib/world/interiors/shop-shell";
import type { ShopInteriorStation } from "@/lib/world/three-shop-interiors";

export const JABILI_META = {
  shopId: "jabili" as const,
  title: "Jabili",
  keeperName: "Chef Bee",
  greeting:
    "Welcome to Jabili! Order at the Self-Order Kiosk or Counter, pump Unli Gravy, dine in a booth, and snap a photo with Jabili Bee!",
};

export const JABILI_CAMERA_CONFIG = FLAGSHIP_CAMERA_CONFIG;

/**
 * Pure geometry-matched Jabili flagship interior hitboxes & stations (exported for deterministic tests).
 */
export function buildJabiliLayoutData(): {
  hitboxes: WorldHitbox[];
  stations: ShopInteriorStation[];
} {
  const hitboxes: WorldHitbox[] = [
    // North-Center Order & Claim Counter
    aabbFromRect(-3.2, -6.4, 6.4, 2.02),
    // NW Open Kitchen Pass: Chickenjoy Fryer, Bucket Warmer & Peach Mango Pie Oven
    aabbFromRect(-8.8, -6.45, 4.75, 1.72),
    // NE Open Kitchen Pass: Jolly Spag Vat, Yumburger Flat-Top Grill & Sundae Bar
    aabbFromRect(4.05, -6.45, 4.75, 1.72),
    // West Wing Double-Sided Family Booth 1 (center z = -1.35)
    aabbFromCenter(-7.4, -1.35, 1.82, 0.98),
    aabbFromCenter(-7.4, -2.47, 1.9, 0.24),
    aabbFromCenter(-7.4, -0.49, 1.85, 0.56),
    // West Wing Double-Sided Family Booth 2 (center z = 1.85)
    aabbFromCenter(-7.4, 1.85, 1.82, 0.98),
    aabbFromCenter(-7.4, 0.73, 1.9, 0.24),
    aabbFromCenter(-7.4, 2.71, 1.85, 0.56),
    // SW Tropical Banquette Bistro Table & Corner Planter
    circleHitbox(-6.95, 4.75, 0.52),
    aabbFromCenter(-8.55, 4.75, 0.48, 1.5),
    // Center-West Self-Order Kiosk Island (1:1 with slim twin kiosk base)
    aabbFromCenter(-2.65, 1.15, 1.64, 0.62),
    // Center-East Unlimited Gravy & Condiment Island
    aabbFromCenter(2.65, 1.15, 1.72, 0.78),
    // East Wing North: Iconic Jabili Bee Mascot Photo-Op Pedestal
    circleHitbox(7.25, -1.15, 0.88),
    // East Wing South: Jabili Kids' Birthday Party Table & Corner Tropical Planter
    circleHitbox(6.85, 2.85, 1.06),
    circleHitbox(8.35, 4.85, 0.38),
    // South Entrance Flanking Fiddle-Leaf Planters
    circleHitbox(-2.35, 5.55, 0.36),
    circleHitbox(2.35, 5.55, 0.36),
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
      label: `Order from ${JABILI_META.keeperName}`,
      hint: "Counter Order",
      interactX: -0.85,
      interactZ: -3.65,
    },
    {
      id: "jabili-claim-station",
      kind: "experience",
      experienceAction: "jabili-claim",
      label: "Order Claim Counter",
      hint: "Pick Up Food Tray",
      interactX: 1.85,
      interactZ: -3.65,
      actionX: 1.85,
      actionZ: -3.85,
      actionYaw: Math.PI,
    },
    {
      id: "jabili-kiosk-station",
      kind: "experience",
      experienceAction: "jabili-kiosk",
      label: "Self-Order Kiosk",
      hint: "Touchscreen Menu",
      interactX: -2.65,
      interactZ: 2.15,
      actionX: -2.65,
      actionZ: 1.94,
      actionYaw: Math.PI,
      unseatX: -2.65,
      unseatZ: 2.35,
    },
    {
      id: "jabili-gravy-station",
      kind: "experience",
      experienceAction: "jabili-gravy",
      label: "Unli Gravy & CLAYGO",
      hint: "Pump Gravy / Return Tray",
      interactX: 2.65,
      interactZ: 2.15,
      actionX: 2.65,
      actionZ: 1.96,
      actionYaw: Math.PI,
      unseatX: 2.65,
      unseatZ: 2.35,
    },
    {
      id: "jabili-mascot-station",
      kind: "experience",
      experienceAction: "jabili-photo",
      label: "Jabili Bee Photo-Op",
      hint: "Pose & Snap Photo",
      interactX: 5.55,
      interactZ: -1.15,
      actionX: 5.85,
      actionZ: -1.15,
      actionYaw: 0,
      unseatX: 5.45,
      unseatZ: -0.55,
    },
    {
      id: "jabili-kitchen-window",
      kind: "experience",
      experienceAction: "jabili-kitchen",
      label: "Open Kitchen Pass",
      hint: "Fresh Chickenjoy & Pies",
      interactX: -6.35,
      interactZ: -3.95,
    },
    {
      id: "jabili-booth-1",
      kind: "seat",
      label: "Sit at Family Booth",
      hint: "Dine-in Booth",
      interactX: -5.75,
      interactZ: -2.05,
      seatX: -7.25,
      seatZ: -2.14,
      seatYaw: 0,
      tableX: -7.25,
      tableY: 0.78,
      tableZ: -1.52,
      unseatX: -5.75,
      unseatZ: -2.05,
    },
    {
      id: "jabili-booth-2",
      kind: "seat",
      label: "Sit at Family Booth",
      hint: "Dine-in Booth",
      interactX: -5.75,
      interactZ: 1.15,
      seatX: -7.25,
      seatZ: 1.06,
      seatYaw: 0,
      tableX: -7.25,
      tableY: 0.78,
      tableZ: 1.68,
      unseatX: -5.75,
      unseatZ: 1.15,
    },
    {
      id: "jabili-booth-3",
      kind: "seat",
      label: "Sit at Tropical Corner",
      hint: "Window Banquette",
      interactX: -5.75,
      interactZ: 4.75,
      seatX: -7.95,
      seatZ: 4.75,
      seatYaw: Math.PI * 0.5,
      tableX: -7.12,
      tableY: 0.76,
      tableZ: 4.75,
      unseatX: -5.75,
      unseatZ: 4.75,
    },
    {
      id: "jabili-party-seat",
      kind: "seat",
      label: "Sit at Birthday Table",
      hint: "Jabili Party Zone",
      interactX: 5.45,
      interactZ: 1.65,
      seatX: 6.85,
      seatZ: 1.52,
      seatYaw: 0,
      tableX: 6.85,
      tableY: 0.79,
      tableZ: 2.15,
      unseatX: 5.45,
      unseatZ: 1.65,
    },
  ];

  return { hitboxes, stations };
}
