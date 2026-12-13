import {
  aabbFromCenter,
  aabbFromRect,
  circleHitbox,
  resolveCircleHitboxes,
  SpatialHitboxGrid,
  type WorldBounds2D,
  type WorldHitbox,
} from "@/lib/world/hitboxes";
import type {
  WorldDeskSlot,
  WorldInteractZone,
  WorldMemberSnapshot,
  WorldRect,
  WorldShopZoneId,
} from "@/lib/world/types";

export const SHOP_ZONE_IDS: ReadonlySet<WorldShopZoneId> = new Set([
  "gym",
  "starsbak",
  "jabili",
  "seven-evelyn",
]);

export function isShopZoneId(id: string): id is WorldShopZoneId {
  return SHOP_ZONE_IDS.has(id as WorldShopZoneId);
}

export interface ShopInteriorBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly spawnX: number;
  readonly spawnZ: number;
  readonly exitMinX: number;
  readonly exitMaxX: number;
  readonly exitThresholdZ: number;
}

// Default Animal Crossing Shop Interior Room Dimensions (meters in 3D: 11.6m x 8.6m)
export const SHOP_INTERIOR_BOUNDS: ShopInteriorBounds = {
  minX: -5.25,
  maxX: 5.25,
  minZ: -3.65,
  maxZ: 3.95,
  spawnX: 0,
  spawnZ: 2.65,
  exitMinX: -1.25,
  exitMaxX: 1.25,
  exitThresholdZ: 3.68,
};

// Shared Flagship Expanded Shop Interior Dimensions (meters in 3D: 18.4m x 13.6m)
export const FLAGSHIP_INTERIOR_BOUNDS: ShopInteriorBounds = {
  minX: -8.65,
  maxX: 8.65,
  minZ: -6.15,
  maxZ: 6.35,
  spawnX: 0,
  spawnZ: 4.85,
  exitMinX: -1.45,
  exitMaxX: 1.45,
  exitThresholdZ: 6.02,
};

export const MOBY_GYM_INTERIOR_BOUNDS = FLAGSHIP_INTERIOR_BOUNDS;
export const JABILI_INTERIOR_BOUNDS = FLAGSHIP_INTERIOR_BOUNDS;
export const SEVEN_EVELYN_INTERIOR_BOUNDS = FLAGSHIP_INTERIOR_BOUNDS;
export const STARSBAK_INTERIOR_BOUNDS = FLAGSHIP_INTERIOR_BOUNDS;

export function toInteriorWorldBounds(bounds: ShopInteriorBounds): WorldBounds2D {
  return {
    minX: bounds.minX,
    maxX: bounds.maxX,
    minY: bounds.minZ,
    maxY: bounds.maxZ,
  };
}

export const SHOP_INTERIOR_WORLD_BOUNDS: WorldBounds2D = toInteriorWorldBounds(
  SHOP_INTERIOR_BOUNDS,
);

export function isOnInteriorExitMat(
  x: number,
  z: number,
  bounds: ShopInteriorBounds = SHOP_INTERIOR_BOUNDS,
): boolean {
  return (
    z >= bounds.exitThresholdZ &&
    x >= bounds.exitMinX &&
    x <= bounds.exitMaxX
  );
}

export function resolveInteriorMovement(
  x: number,
  z: number,
  dx: number,
  dz: number,
  colliders: readonly WorldRect[] | readonly WorldHitbox[] | SpatialHitboxGrid,
  radius = 0.36,
  bounds: ShopInteriorBounds = SHOP_INTERIOR_BOUNDS,
): { x: number; z: number } {
  const worldBounds =
    bounds === SHOP_INTERIOR_BOUNDS
      ? SHOP_INTERIOR_WORLD_BOUNDS
      : toInteriorWorldBounds(bounds);
  if (colliders instanceof SpatialHitboxGrid) {
    const res = colliders.resolveCircleMove(x, z, dx, dz, radius, worldBounds);
    return { x: res.x, z: res.y };
  }
  const hitboxes: WorldHitbox[] =
    colliders.length > 0 && "kind" in colliders[0]!
      ? (colliders as WorldHitbox[])
      : (colliders as readonly WorldRect[]).map((r) => aabbFromRect(r.x, r.y, r.w, r.h));
  const res = resolveCircleHitboxes(x, z, dx, dz, radius, hitboxes, worldBounds);
  return { x: res.x, z: res.y };
}

// Expanded Spacious Animal Crossing IT OJT Island Town (2600 x 1840 -> 65m x 46m in 3D, >2.1x area!)
export const WORLD_WIDTH = 2600;
export const WORLD_HEIGHT = 1840;

// Uniform studio origin offset keeping the 7-OJT cottage interior & 1:1 hitboxes locked together
export const STUDIO_OX = 400; // shifts cottage center x=900 -> x=1300
export const STUDIO_OY = 50; // shifts cottage top y=110 -> y=160 (spacious north garden)

// Centered North OJT Studio Cottage footprint (1040 x 484)
export const OFFICE_LEFT = 380 + STUDIO_OX;
export const OFFICE_RIGHT = 1420 + STUDIO_OX;
export const OFFICE_TOP = 110 + STUDIO_OY;
export const OFFICE_BOTTOM = 594 + STUDIO_OY;
export const WALL_TOP = 64;
export const WALL_THICKNESS = 48;
export const AVATAR_RADIUS = 15;
export const WALK_SPEED = 255;
export const SPRINT_MULTIPLIER = 1.55;

// Single source of truth for major outdoor landmark anchors (shared by 3D builders, hitboxes & engine)
export const TOWN_CENTER_X = 1300;
export const WISHING_POND_POS = { x: 1300, y: 1040 } as const;
export const CAMPFIRE_POS = { x: 1300, y: 1460 } as const;
export const CAMPFIRE_SEAT = { x: 1300, y: 1395 } as const;
export const CAMPFIRE_UNSEAT = { x: 1300, y: 1356 } as const;
export const JEEPNEY_TERMINAL_POS = { x: 845, y: 1100 } as const;
export const BASKETBALL_COURT_POS = { x: 1755, y: 1086 } as const;
export const BASKETBALL_HOOP_POS = { x: 1755, y: 966 } as const;
export const SHOP_CENTERS = {
  gym: { x: 260, y: 340 },
  "seven-evelyn": { x: 2340, y: 340 },
  jabili: { x: 330, y: 1080 },
  starsbak: { x: 2270, y: 1080 },
} as const;

// Unified floor heights (eliminates all floating glitches & shadow acne!)
export const GROUND_Y = 0;
export const OFFICE_FLOOR_Y = 0.1;
export const PORCH_FLOOR_Y = 0.06;

export function getGroundElevation(wx: number, wy: number): number {
  if (
    wx >= OFFICE_LEFT &&
    wx <= OFFICE_RIGHT &&
    wy >= OFFICE_TOP &&
    wy <= OFFICE_BOTTOM
  ) {
    return OFFICE_FLOOR_Y;
  }
  // Raised wooden porch deck right outside the south studio doorway
  if (
    wx >= 760 + STUDIO_OX &&
    wx <= 1040 + STUDIO_OX &&
    wy > OFFICE_BOTTOM &&
    wy <= 658 + STUDIO_OY
  ) {
    return PORCH_FLOOR_Y;
  }
  return GROUND_Y;
}

export interface WorldExpeditionMilestone {
  hours: number;
  percent: number;
  name: string;
  subtitle: string;
}

export const EXPEDITION_MILESTONES: readonly WorldExpeditionMilestone[] = [
  { hours: 0, percent: 0, name: "Orientation Gate", subtitle: "Day 1 lanyard" },
  { hours: 60, percent: 12, name: "Cable Marsh", subtitle: "First crimps & tickets" },
  { hours: 150, percent: 31, name: "Ticket Valley", subtitle: "Daily rhythm locked" },
  { hours: 243, percent: 50, name: "Halfway Campfire", subtitle: "50% milestone" },
  { hours: 350, percent: 72, name: "Server Room Peaks", subtitle: "Trusted intern" },
  { hours: 440, percent: 90, name: "Clearance Bridge", subtitle: "Final stretch" },
  { hours: 486, percent: 100, name: "Graduation Citadel", subtitle: "Hours complete" },
];

export const DESK_TIER_LABELS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "Starter Laptop",
  1: "External Monitor",
  2: "Dual Monitors + Lamp",
  3: "Ultrawide + Plant",
  4: "486h Crown Battlestation",
};

export const OJT_FORTUNES = [
  "Your DTR will be signed on the very first try this week.",
  "Zero merge conflicts await you before 5:00 PM.",
  "A surprise free iced coffee approaches from Starsbak.",
  "The office printer senses your calm aura and will not jam today.",
  "An easy ticket will turn into a 10/10 documentation photo.",
  "Traffic on the way home will somehow be green lights all the way.",
  "Your supervisor is quietly impressed with your daily logs.",
  "486 hours feels far, yet you're closer than you think.",
  "Remember to stretch, hydrate, and commit before clocking out.",
] as const;

export function pickOjtFortune(seed: number): string {
  const index = Math.abs(Math.floor(seed)) % OJT_FORTUNES.length;
  return OJT_FORTUNES[index] ?? OJT_FORTUNES[0];
}

export function computeDeskTier(
  renderedHours: number,
  requiredHours: number,
): 0 | 1 | 2 | 3 | 4 {
  const safeReq = requiredHours > 0 ? requiredHours : 486;
  const pct = (renderedHours / safeReq) * 100;
  if (pct >= 100) return 4;
  if (pct >= 62) return 3;
  if (pct >= 30) return 2;
  if (pct >= 10) return 1;
  return 0;
}

export const STUDIO_LOUNGE_SEAT = { x: 1304 + STUDIO_OX, y: 478 + STUDIO_OY } as const;
export const STUDIO_LOUNGE_UNSEAT = { x: 1304 + STUDIO_OX, y: 516 + STUDIO_OY } as const;

export const WORLD_ZONES: readonly WorldInteractZone[] = [
  // Inside OJT Studio Cottage (offset by STUDIO_OX, STUDIO_OY)
  {
    id: "corkboard",
    label: "Team Corkboard",
    shortHint: "Team Feed Updates",
    rect: { x: 628 + STUDIO_OX, y: 18 + STUDIO_OY, w: 148, h: 74 },
    interactPoint: { x: 702 + STUDIO_OX, y: 146 + STUDIO_OY },
  },
  {
    id: "whiteboard",
    label: "Standup & Reflection",
    shortHint: "Daily Standup & Weekly Log",
    rect: { x: 382 + STUDIO_OX, y: 172 + STUDIO_OY, w: 48, h: 130 },
    interactPoint: { x: 458 + STUDIO_OX, y: 237 + STUDIO_OY },
  },
  {
    id: "expedition",
    label: "486h Expedition Map",
    shortHint: "Team Journey",
    rect: { x: 968 + STUDIO_OX, y: 18 + STUDIO_OY, w: 176, h: 74 },
    interactPoint: { x: 1056 + STUDIO_OX, y: 146 + STUDIO_OY },
  },
  {
    id: "mailbox",
    label: "Studio Mailbox",
    shortHint: "Notifications & Approvals",
    rect: { x: 1020 + STUDIO_OX, y: 616 + STUDIO_OY, w: 44, h: 36 },
    interactPoint: { x: 1042 + STUDIO_OX, y: 676 + STUDIO_OY },
  },
  {
    id: "server-rack",
    label: "Server Room",
    shortHint: "Live Telemetry",
    rect: { x: 1224 + STUDIO_OX, y: 114 + STUDIO_OY, w: 190, h: 148 },
    interactPoint: { x: 1318 + STUDIO_OX, y: 290 + STUDIO_OY },
  },
  {
    id: "coffee-bar",
    label: "Office Pantry",
    shortHint: "Brew Espresso",
    rect: { x: 386 + STUDIO_OX, y: 476 + STUDIO_OY, w: 214, h: 112 },
    interactPoint: { x: 496 + STUDIO_OX, y: 496 + STUDIO_OY },
  },
  {
    id: "lounge",
    label: "Break Lounge",
    shortHint: "Sit & Chill",
    rect: { x: 1214 + STUDIO_OX, y: 454 + STUDIO_OY, w: 194, h: 130 },
    interactPoint: { x: STUDIO_LOUNGE_UNSEAT.x, y: STUDIO_LOUNGE_UNSEAT.y },
  },
  // Central Island Grand Plaza, Transit & Park Districts
  {
    id: "fountain",
    label: "Wishing Pond",
    shortHint: "Toss Coin for Fortune",
    rect: { x: WISHING_POND_POS.x - 74, y: WISHING_POND_POS.y - 58, w: 148, h: 118 },
    interactPoint: { x: WISHING_POND_POS.x, y: WISHING_POND_POS.y - 108 },
  },
  {
    id: "campfire",
    label: "Park Campfire",
    shortHint: "Sit & Toast",
    rect: { x: CAMPFIRE_POS.x - 65, y: CAMPFIRE_POS.y - 46, w: 130, h: 96 },
    interactPoint: { x: CAMPFIRE_UNSEAT.x, y: CAMPFIRE_UNSEAT.y },
  },
  {
    id: "jeepney-stop",
    label: "OJT Jeepney Terminal",
    shortHint: "Shuttle Fast-Travel",
    rect: { x: 760, y: 936, w: 170, h: 224 },
    interactPoint: { x: JEEPNEY_TERMINAL_POS.x, y: 1030 },
  },
  {
    id: "basketball-court",
    label: "Half-Court Basketball",
    shortHint: "Shoot a 3-Pointer!",
    rect: { x: 1645, y: 961, w: 220, h: 250 },
    interactPoint: { x: BASKETBALL_COURT_POS.x, y: 1106 },
  },
  // 4 Iconic Neighborhood Landmarks (Spacious corner quadrants with generous lawns & avenues!)
  {
    id: "gym",
    label: "Enter Moby Gym",
    shortHint: "Step Inside & Train",
    rect: { x: SHOP_CENTERS.gym.x - 122, y: SHOP_CENTERS.gym.y - 98, w: 244, h: 196 },
    interactPoint: { x: SHOP_CENTERS.gym.x, y: SHOP_CENTERS.gym.y + 128 },
  },
  {
    id: "seven-evelyn",
    label: "Enter Seven Evelyn",
    shortHint: "Step Inside 24/7",
    rect: { x: SHOP_CENTERS["seven-evelyn"].x - 122, y: SHOP_CENTERS["seven-evelyn"].y - 98, w: 244, h: 196 },
    interactPoint: { x: SHOP_CENTERS["seven-evelyn"].x, y: SHOP_CENTERS["seven-evelyn"].y + 136 },
  },
  {
    id: "jabili",
    label: "Enter Jabili",
    shortHint: "Step Inside & Order",
    rect: { x: SHOP_CENTERS.jabili.x - 132, y: SHOP_CENTERS.jabili.y - 104, w: 264, h: 208 },
    interactPoint: { x: SHOP_CENTERS.jabili.x, y: SHOP_CENTERS.jabili.y + 134 },
  },
  {
    id: "starsbak",
    label: "Enter Starsbak",
    shortHint: "Step Inside Cafe",
    rect: { x: SHOP_CENTERS.starsbak.x - 134, y: SHOP_CENTERS.starsbak.y - 106, w: 268, h: 212 },
    interactPoint: { x: SHOP_CENTERS.starsbak.x, y: SHOP_CENTERS.starsbak.y + 132 },
  },
];

// Organized 7-OJT studio formation (3-desk North Engineering Row + symmetric 2+2 Front Squad
// Pods flanking a 108px central entrance promenade) plus 5 clean growth slots (#08-#12).
const DESK_POSITIONS: ReadonlyArray<{ x: number; y: number }> = [
  // North Engineering Row (3 stations aligned with Corkboard, Center Window & Expedition Map)
  { x: 651 + STUDIO_OX, y: 196 + STUDIO_OY },
  { x: 819 + STUDIO_OX, y: 196 + STUDIO_OY },
  { x: 987 + STUDIO_OX, y: 196 + STUDIO_OY },
  // Front West Squad Pod (paired stations #04 & #05)
  { x: 576 + STUDIO_OX, y: 338 + STUDIO_OY },
  { x: 708 + STUDIO_OX, y: 338 + STUDIO_OY },
  // Front East Squad Pod (paired stations #06 & #07)
  { x: 930 + STUDIO_OX, y: 338 + STUDIO_OY },
  { x: 1062 + STUDIO_OX, y: 338 + STUDIO_OY },
  // Growth expansion slots (#08-#12) if team exceeds 7 interns
  { x: 502 + STUDIO_OX, y: 196 + STUDIO_OY },
  { x: 640 + STUDIO_OX, y: 468 + STUDIO_OY },
  { x: 1006 + STUDIO_OX, y: 468 + STUDIO_OY },
  { x: 1212 + STUDIO_OX, y: 338 + STUDIO_OY },
  { x: 432 + STUDIO_OX, y: 338 + STUDIO_OY },
];

export const DESK_W = 114;
export const DESK_H = 54;

export function buildDeskSlots(
  members: readonly WorldMemberSnapshot[],
): WorldDeskSlot[] {
  const count = Math.min(DESK_POSITIONS.length, Math.max(4, members.length));
  const slots: WorldDeskSlot[] = [];

  for (let i = 0; i < count; i += 1) {
    const pos = DESK_POSITIONS[i]!;
    const member = members[i] ?? null;
    slots.push({
      index: i,
      memberId: member?.id ?? null,
      x: pos.x,
      y: pos.y,
      w: DESK_W,
      h: DESK_H,
      seatX: pos.x + DESK_W * 0.5,
      seatY: pos.y + DESK_H + 14,
      interactX: pos.x + DESK_W * 0.5,
      interactY: pos.y + DESK_H + 36,
    });
  }
  return slots;
}

export const OUTDOOR_WORLD_BOUNDS: WorldBounds2D = {
  minX: WALL_THICKNESS + AVATAR_RADIUS,
  maxX: WORLD_WIDTH - WALL_THICKNESS - AVATAR_RADIUS,
  minY: WALL_TOP + AVATAR_RADIUS,
  maxY: WORLD_HEIGHT - WALL_THICKNESS - AVATAR_RADIUS,
};

/**
 * Geometry-matched outdoor hitbox registry (exact AABBs + true circles for round props).
 * Every 3D wall, fence, bench, lamppost, pond, campfire, shop base, patio table & mascot
 * aligns 1:1 with its rendered Three.js mesh.
 */
export function buildWorldHitboxes(desks: readonly WorldDeskSlot[]): WorldHitbox[] {
  const ox = STUDIO_OX;
  const oy = STUDIO_OY;
  const gym = SHOP_CENTERS.gym;
  const sev = SHOP_CENTERS["seven-evelyn"];
  const jab = SHOP_CENTERS.jabili;
  const sb = SHOP_CENTERS.starsbak;

  const hitboxes: WorldHitbox[] = [
    // OJT Studio Cottage exterior walls & wide central south doorway (x: 1200..1400)
    aabbFromRect(OFFICE_LEFT - 12, OFFICE_TOP - 16, OFFICE_RIGHT - OFFICE_LEFT + 24, 18),
    aabbFromRect(OFFICE_LEFT - 14, OFFICE_TOP, 18, OFFICE_BOTTOM - OFFICE_TOP),
    aabbFromRect(OFFICE_RIGHT - 2, OFFICE_TOP, 16, OFFICE_BOTTOM - OFFICE_TOP),
    aabbFromRect(OFFICE_LEFT, OFFICE_BOTTOM - 6, 420, 16),
    aabbFromRect(1000 + ox, OFFICE_BOTTOM - 6, OFFICE_RIGHT - (1000 + ox), 16),
    // Interior studio furniture (Server Room, Bookshelf, L-Shaped Pantry, Print Credenza, Break Lounge, Plants, Umbrella Stand)
    aabbFromRect(1224 + ox, 114 + oy, 190, 148),
    aabbFromRect(384 + ox, 342 + oy, 26, 64),
    aabbFromRect(384 + ox, 476 + oy, 60, 112),
    aabbFromRect(444 + ox, 530 + oy, 156, 58),
    aabbFromRect(1354 + ox, 304 + oy, 58, 92),
    aabbFromRect(1230 + ox, 454 + oy, 148, 38),
    aabbFromRect(1254 + ox, 540 + oy, 100, 32),
    circleHitbox(1394 + ox, 468 + oy, 10),
    circleHitbox(414 + ox, 142 + oy, 12),
    circleHitbox(1386 + ox, 418 + oy, 12),
    circleHitbox(1184 + ox, 562 + oy, 12),
    circleHitbox(778 + ox, 574 + oy, 9),
    // Studio Porch Signboard, Studio Mailbox & White Garden Picket Fences
    aabbFromCenter(744 + ox, 615 + oy, 70, 12),
    circleHitbox(1042 + ox, 634 + oy, 14),
    aabbFromRect(412 + ox, 630 + oy, 286, 12),
    aabbFromRect(1102 + ox, 630 + oy, 286, 12),
    // Central Grand Plaza Benches, Town Signpost, Circular Wishing Pond & Campfire Pit/Stumps/Log Bench
    aabbFromCenter(1115, WISHING_POND_POS.y, 24, 72),
    aabbFromCenter(1485, WISHING_POND_POS.y, 24, 72),
    circleHitbox(1096, 906, 12),
    circleHitbox(WISHING_POND_POS.x, WISHING_POND_POS.y, 74),
    circleHitbox(CAMPFIRE_POS.x, CAMPFIRE_POS.y, 35),
    aabbFromCenter(CAMPFIRE_SEAT.x, CAMPFIRE_SEAT.y, 76, 18),
    circleHitbox(1238, 1446, 14),
    circleHitbox(1362, 1446, 14),
    // 12 Ornate Vintage Street Lamps + 2 Cycling Traffic Signal Poles
    circleHitbox(460, 724, 9),
    circleHitbox(760, 724, 9),
    circleHitbox(1080, 724, 9),
    circleHitbox(1520, 724, 9),
    circleHitbox(1840, 724, 9),
    circleHitbox(2140, 724, 9),
    circleHitbox(460, 1364, 9),
    circleHitbox(760, 1364, 9),
    circleHitbox(1055, 1364, 9),
    circleHitbox(1545, 1364, 9),
    circleHitbox(1840, 1364, 9),
    circleHitbox(2140, 1364, 9),
    circleHitbox(662, 854, 8),
    circleHitbox(1938, 854, 8),
    // West Block: OJT Commuter Waiting Shed, Parked PH Jeepney & Scooter/Bike Rack
    aabbFromRect(785, 940, 120, 46),
    aabbFromRect(780, 1080, 130, 60),
    aabbFromRect(790, 1214, 110, 26),
    // East Block: Half-Court Basketball Hoop Stanchion & Spectator Bleacher Bench
    aabbFromCenter(BASKETBALL_HOOP_POS.x, BASKETBALL_HOOP_POS.y, 22, 16),
    aabbFromRect(1709, 1256, 92, 20),
    // NW Staff Parking (Parked Compact Sedan + Municipal Power Transformer) & NE 24/7 Guardhouse
    aabbFromRect(552, 514, 76, 94),
    aabbFromRect(565, 456, 50, 28),
    aabbFromRect(2182, 534, 68, 68),
    // South Seaside Waterfront Boardwalk Viewing Benches & Coastal Telescopes
    aabbFromCenter(420, 1692, 68, 20),
    aabbFromCenter(840, 1692, 68, 20),
    aabbFromCenter(1760, 1692, 68, 20),
    aabbFromCenter(2180, 1692, 68, 20),
    circleHitbox(630, 1694, 10),
    circleHitbox(1970, 1694, 10),
    // Moby Gym (exact pad + Dumbbell Rack + Pull-Up Rig + Bushes)
    aabbFromCenter(gym.x, gym.y, 244, 196),
    aabbFromCenter(gym.x - 73, gym.y + 110, 52, 22),
    aabbFromCenter(gym.x + 78, gym.y + 110, 48, 14),
    circleHitbox(gym.x - 122, gym.y + 76, 18),
    circleHitbox(gym.x + 122, gym.y + 76, 18),
    // Seven Evelyn (exact pad + Yellow Bench + Giant Big Gulp + Bollards + Bush)
    aabbFromCenter(sev.x, sev.y, 244, 196),
    aabbFromCenter(sev.x - 62, sev.y + 110, 72, 22),
    circleHitbox(sev.x + 74, sev.y + 108, 14),
    circleHitbox(sev.x - 29, sev.y + 115, 6),
    circleHitbox(sev.x + 29, sev.y + 115, 6),
    circleHitbox(sev.x + 122, sev.y + 76, 18),
    // Jabili (exact stone base + Bee Mascot + Patio Tables + Trash Bin + Pylon + Drive-Thru + Bush)
    aabbFromCenter(jab.x, jab.y, 264, 208),
    circleHitbox(jab.x - 54, jab.y + 118, 22),
    circleHitbox(jab.x - 106, jab.y + 130, 26),
    circleHitbox(jab.x + 94, jab.y + 130, 26),
    aabbFromCenter(jab.x + 50, jab.y + 107, 24, 20),
    aabbFromCenter(jab.x + 142, jab.y + 88, 32, 32),
    circleHitbox(jab.x - 168, jab.y - 50, 8),
    aabbFromCenter(jab.x - 156, jab.y + 38, 52, 16),
    circleHitbox(jab.x - 138, jab.y + 72, 18),
    // Starsbak (exact deck + Patio Tables + Chalkboard + Cedar Planters + Mint Bike + Bushes)
    aabbFromCenter(sb.x, sb.y, 268, 212),
    circleHitbox(sb.x - 102, sb.y + 130, 26),
    circleHitbox(sb.x + 102, sb.y + 130, 26),
    aabbFromCenter(sb.x + 43, sb.y + 117, 24, 16),
    aabbFromCenter(sb.x - 50, sb.y + 101, 34, 18),
    aabbFromCenter(sb.x + 69, sb.y + 101, 34, 18),
    aabbFromCenter(sb.x - 146, sb.y + 22, 22, 54),
    circleHitbox(sb.x - 136, sb.y + 72, 18),
    circleHitbox(sb.x + 136, sb.y + 72, 18),
  ];

  for (const desk of desks) {
    hitboxes.push(aabbFromRect(desk.x + 2, desk.y + 2, desk.w - 4, desk.h - 4));
  }
  return hitboxes;
}

/** Pre-baked uniform spatial hash grid (128px cells -> O(1) broadphase collision checks!). */
export function buildWorldHitboxGrid(desks: readonly WorldDeskSlot[]): SpatialHitboxGrid {
  return new SpatialHitboxGrid(
    buildWorldHitboxes(desks),
    { minX: 0, maxX: WORLD_WIDTH, minY: 0, maxY: WORLD_HEIGHT },
    128,
  );
}

/** @deprecated Kept for compatibility; prefer `buildWorldHitboxGrid` for O(1) spatial queries. */
export function buildStaticColliders(desks: readonly WorldDeskSlot[]): WorldHitbox[] {
  return buildWorldHitboxes(desks);
}

export function resolveAvatarMovement(
  x: number,
  y: number,
  dx: number,
  dy: number,
  colliders: readonly WorldRect[] | readonly WorldHitbox[] | SpatialHitboxGrid,
): { x: number; y: number } {
  if (colliders instanceof SpatialHitboxGrid) {
    return colliders.resolveCircleMove(
      x,
      y,
      dx,
      dy,
      AVATAR_RADIUS,
      OUTDOOR_WORLD_BOUNDS,
    );
  }
  const hitboxes: WorldHitbox[] =
    colliders.length > 0 && "kind" in colliders[0]!
      ? (colliders as WorldHitbox[])
      : (colliders as readonly WorldRect[]).map((r) => aabbFromRect(r.x, r.y, r.w, r.h));
  return resolveCircleHitboxes(
    x,
    y,
    dx,
    dy,
    AVATAR_RADIUS,
    hitboxes,
    OUTDOOR_WORLD_BOUNDS,
  );
}

export interface NearbyInteractable {
  kind: "zone" | "desk";
  id: string;
  label: string;
  hint: string;
  dist: number;
}

export function findNearestInteractable(
  x: number,
  y: number,
  desks: readonly WorldDeskSlot[],
  memberById: ReadonlyMap<string, WorldMemberSnapshot>,
  maxDistance = 104,
): NearbyInteractable | null {
  let best: NearbyInteractable | null = null;

  for (const zone of WORLD_ZONES) {
    const dist = Math.hypot(
      x - zone.interactPoint.x,
      y - zone.interactPoint.y,
    );
    if (dist <= maxDistance && (!best || dist < best.dist)) {
      best = {
        kind: "zone",
        id: zone.id,
        label: zone.label,
        hint: zone.shortHint,
        dist,
      };
    }
  }

  for (const desk of desks) {
    if (!desk.memberId) continue;
    const member = memberById.get(desk.memberId);
    if (!member) continue;
    const dist = Math.hypot(x - desk.seatX, y - desk.seatY);
    if (dist <= 72 && (!best || dist < best.dist)) {
      best = {
        kind: "desk",
        id: desk.memberId,
        label: `${member.firstName}'s Desk`,
        hint: `${member.totalRenderedHours.toFixed(1)}h / ${member.requiredHours}h`,
        dist,
      };
    }
  }

  return best;
}

export function getMemberAccentColor(seed: string): string {
  const palette = [
    "#5B8DEF",
    "#47B881",
    "#F59E56",
    "#9F7AEA",
    "#EC6B99",
    "#38B2AC",
    "#E96B56",
    "#6B7EEA",
  ] as const;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return palette[Math.abs(hash) % palette.length] ?? palette[0];
}
