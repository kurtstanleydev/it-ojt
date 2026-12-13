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

// Expanded Animal Crossing IT OJT Island Town (1800 x 1240 -> 45m x 31m in 3D!)
export const WORLD_WIDTH = 1800;
export const WORLD_HEIGHT = 1240;

// Centered North OJT Studio Cottage footprint (1040 x 484)
export const OFFICE_LEFT = 380;
export const OFFICE_RIGHT = 1420;
export const OFFICE_TOP = 110;
export const OFFICE_BOTTOM = 594;
export const WALL_TOP = 64;
export const WALL_THICKNESS = 48;
export const AVATAR_RADIUS = 15;
export const WALK_SPEED = 225;
export const SPRINT_MULTIPLIER = 1.5;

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
  if (wx >= 760 && wx <= 1040 && wy > OFFICE_BOTTOM && wy <= 658) {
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

export const STUDIO_LOUNGE_SEAT = { x: 1304, y: 478 } as const;
export const STUDIO_LOUNGE_UNSEAT = { x: 1304, y: 516 } as const;

export const WORLD_ZONES: readonly WorldInteractZone[] = [
  // Inside OJT Studio Cottage
  {
    id: "corkboard",
    label: "Team Corkboard",
    shortHint: "Team Feed Updates",
    rect: { x: 628, y: 18, w: 148, h: 74 },
    interactPoint: { x: 702, y: 146 },
  },
  {
    id: "whiteboard",
    label: "Standup & Reflection",
    shortHint: "Daily Standup & Weekly Log",
    rect: { x: 382, y: 172, w: 48, h: 130 },
    interactPoint: { x: 458, y: 237 },
  },
  {
    id: "expedition",
    label: "486h Expedition Map",
    shortHint: "Team Journey",
    rect: { x: 968, y: 18, w: 176, h: 74 },
    interactPoint: { x: 1056, y: 146 },
  },
  {
    id: "mailbox",
    label: "Studio Mailbox",
    shortHint: "Notifications & Approvals",
    rect: { x: 1020, y: 616, w: 44, h: 36 },
    interactPoint: { x: 1042, y: 676 },
  },
  {
    id: "server-rack",
    label: "Server Room",
    shortHint: "Live Telemetry",
    rect: { x: 1224, y: 114, w: 190, h: 148 },
    interactPoint: { x: 1318, y: 290 },
  },
  {
    id: "coffee-bar",
    label: "Office Pantry",
    shortHint: "Brew Espresso",
    rect: { x: 386, y: 476, w: 214, h: 112 },
    interactPoint: { x: 496, y: 496 },
  },
  {
    id: "lounge",
    label: "Break Lounge",
    shortHint: "Sit & Chill",
    rect: { x: 1214, y: 454, w: 194, h: 130 },
    interactPoint: { x: STUDIO_LOUNGE_UNSEAT.x, y: STUDIO_LOUNGE_UNSEAT.y },
  },
  // Central Island Plaza & Park
  {
    id: "fountain",
    label: "Wishing Pond",
    shortHint: "Toss Coin for Fortune",
    rect: { x: 826, y: 760, w: 148, h: 118 },
    interactPoint: { x: 900, y: 722 },
  },
  {
    id: "campfire",
    label: "Park Campfire",
    shortHint: "Sit & Toast",
    rect: { x: 835, y: 1004, w: 130, h: 96 },
    interactPoint: { x: 900, y: 954 },
  },
  {
    id: "jeepney-stop",
    label: "OJT Jeepney Terminal",
    shortHint: "Shuttle Fast-Travel",
    rect: { x: 556, y: 756, w: 128, h: 162 },
    interactPoint: { x: 622, y: 830 },
  },
  {
    id: "basketball-court",
    label: "Half-Court Basketball",
    shortHint: "Shoot a 3-Pointer!",
    rect: { x: 1102, y: 762, w: 156, h: 176 },
    interactPoint: { x: 1180, y: 856 },
  },
  // 4 Iconic Neighborhood Landmarks (Walk right inside, Animal Crossing style!)
  {
    id: "gym",
    label: "Enter Moby Gym",
    shortHint: "Step Inside & Train",
    rect: { x: 82, y: 230, w: 244, h: 196 },
    interactPoint: { x: 204, y: 456 },
  },
  {
    id: "seven-evelyn",
    label: "Enter Seven Evelyn",
    shortHint: "Step Inside 24/7",
    rect: { x: 1474, y: 230, w: 244, h: 196 },
    interactPoint: { x: 1596, y: 464 },
  },
  {
    id: "jabili",
    label: "Enter Jabili",
    shortHint: "Step Inside & Order",
    rect: { x: 148, y: 756, w: 264, h: 208 },
    interactPoint: { x: 280, y: 992 },
  },
  {
    id: "starsbak",
    label: "Enter Starsbak",
    shortHint: "Step Inside Cafe",
    rect: { x: 1386, y: 754, w: 268, h: 212 },
    interactPoint: { x: 1520, y: 992 },
  },
];

// Organized 7-OJT studio formation (3-desk North Engineering Row + symmetric 2+2 Front Squad
// Pods flanking a 108px central entrance promenade) plus 5 clean growth slots (#08-#12).
const DESK_POSITIONS: ReadonlyArray<{ x: number; y: number }> = [
  // North Engineering Row (3 stations aligned with Corkboard, Center Window & Expedition Map)
  { x: 651, y: 196 },
  { x: 819, y: 196 },
  { x: 987, y: 196 },
  // Front West Squad Pod (paired stations #04 & #05)
  { x: 576, y: 338 },
  { x: 708, y: 338 },
  // Front East Squad Pod (paired stations #06 & #07)
  { x: 930, y: 338 },
  { x: 1062, y: 338 },
  // Growth expansion slots (#08-#12) if team exceeds 7 interns
  { x: 502, y: 196 },
  { x: 640, y: 468 },
  { x: 1006, y: 468 },
  { x: 1212, y: 338 },
  { x: 432, y: 338 },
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
  const hitboxes: WorldHitbox[] = [
    // OJT Studio Cottage exterior walls & wide central south doorway (x: 800..1000)
    aabbFromRect(OFFICE_LEFT - 12, OFFICE_TOP - 16, OFFICE_RIGHT - OFFICE_LEFT + 24, 18),
    aabbFromRect(OFFICE_LEFT - 14, OFFICE_TOP, 18, OFFICE_BOTTOM - OFFICE_TOP),
    aabbFromRect(OFFICE_RIGHT - 2, OFFICE_TOP, 16, OFFICE_BOTTOM - OFFICE_TOP),
    aabbFromRect(OFFICE_LEFT, OFFICE_BOTTOM - 6, 420, 16),
    aabbFromRect(1000, OFFICE_BOTTOM - 6, OFFICE_RIGHT - 1000, 16),
    // Interior studio furniture (Server Room, Bookshelf, L-Shaped Pantry, Print Credenza, Break Lounge, Plants, Umbrella Stand)
    aabbFromRect(1224, 114, 190, 148),
    aabbFromRect(384, 342, 26, 64),
    aabbFromRect(384, 476, 60, 112),
    aabbFromRect(444, 530, 156, 58),
    aabbFromRect(1354, 304, 58, 92),
    aabbFromRect(1230, 454, 148, 38),
    aabbFromRect(1254, 540, 100, 32),
    circleHitbox(1394, 468, 10),
    circleHitbox(414, 142, 12),
    circleHitbox(1386, 418, 12),
    circleHitbox(1184, 562, 12),
    circleHitbox(778, 574, 9),
    // Studio Porch Signboard, Studio Mailbox & White Garden Picket Fences
    aabbFromCenter(744, 615, 70, 12),
    circleHitbox(1042, 634, 14),
    aabbFromRect(412, 630, 286, 12),
    aabbFromRect(1102, 630, 286, 12),
    // Central Plaza Benches, Town Signpost, Circular Wishing Pond & Campfire Pit/Stumps/Log Bench
    aabbFromCenter(755, 820, 24, 72),
    aabbFromCenter(1045, 820, 24, 72),
    circleHitbox(734, 754, 12),
    circleHitbox(900, 818, 74),
    circleHitbox(900, 1050, 35),
    aabbFromCenter(900, 985, 76, 18),
    circleHitbox(838, 1036, 14),
    circleHitbox(962, 1036, 14),
    // 8 Ornate Vintage Street Lamps + 2 Cycling Traffic Signal Poles
    circleHitbox(698, 650, 9),
    circleHitbox(1102, 650, 9),
    circleHitbox(430, 650, 9),
    circleHitbox(1370, 650, 9),
    circleHitbox(690, 940, 9),
    circleHitbox(1110, 940, 9),
    circleHitbox(535, 982, 9),
    circleHitbox(1265, 982, 9),
    circleHitbox(534, 750, 8),
    circleHitbox(1266, 750, 8),
    // West Block: OJT Commuter Waiting Shed, Parked PH Jeepney & Scooter/Bike Rack
    aabbFromRect(562, 756, 120, 46),
    aabbFromRect(556, 858, 128, 60),
    aabbFromRect(566, 946, 108, 26),
    // East Block: Half-Court Basketball Hoop Stanchion & Spectator Bleacher Bench
    aabbFromCenter(1180, 768, 22, 16),
    aabbFromRect(1134, 954, 92, 20),
    // NW Staff Parking (Parked Compact Sedan + Municipal Power Transformer) & NE 24/7 Guardhouse
    aabbFromRect(272, 516, 76, 94),
    aabbFromRect(290, 462, 50, 28),
    aabbFromRect(1456, 514, 68, 68),
    // South Seaside Waterfront Boardwalk Viewing Benches & Coastal Binoculars
    aabbFromCenter(320, 1156, 68, 20),
    aabbFromCenter(610, 1156, 68, 20),
    aabbFromCenter(1190, 1156, 68, 20),
    aabbFromCenter(1480, 1156, 68, 20),
    circleHitbox(465, 1158, 10),
    circleHitbox(1335, 1158, 10),
    // Moby Gym (exact pad + Dumbbell Rack + Pull-Up Rig + Bushes)
    aabbFromCenter(204, 328, 244, 196),
    aabbFromCenter(131, 438, 52, 22),
    aabbFromCenter(282, 438, 48, 14),
    circleHitbox(82, 404, 18),
    circleHitbox(326, 404, 18),
    // Seven Evelyn (exact pad + Yellow Bench + Giant Big Gulp + Bollards + Bush)
    aabbFromCenter(1596, 328, 244, 196),
    aabbFromCenter(1534, 438, 72, 22),
    circleHitbox(1670, 436, 14),
    circleHitbox(1567, 443, 6),
    circleHitbox(1625, 443, 6),
    circleHitbox(1718, 404, 18),
    // Jabili (exact stone base + Bee Mascot + Patio Tables + Trash Bin + Pylon + Drive-Thru + Bush)
    aabbFromCenter(280, 860, 264, 208),
    circleHitbox(226, 978, 22),
    circleHitbox(174, 990, 26),
    circleHitbox(374, 990, 26),
    aabbFromCenter(330, 967, 24, 20),
    aabbFromCenter(422, 948, 32, 32),
    circleHitbox(112, 810, 8),
    aabbFromCenter(124, 898, 52, 16),
    circleHitbox(142, 932, 18),
    // Starsbak (exact deck + Patio Tables + Chalkboard + Cedar Planters + Mint Bike + Bushes)
    aabbFromCenter(1520, 860, 268, 212),
    circleHitbox(1418, 990, 26),
    circleHitbox(1622, 990, 26),
    aabbFromCenter(1563, 977, 24, 16),
    aabbFromCenter(1470, 961, 34, 18),
    aabbFromCenter(1589, 961, 34, 18),
    aabbFromCenter(1374, 882, 22, 54),
    circleHitbox(1384, 932, 18),
    circleHitbox(1656, 932, 18),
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
