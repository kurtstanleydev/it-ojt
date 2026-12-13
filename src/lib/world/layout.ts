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

// Cozy Animal Crossing Shop Interior Room Dimensions (meters in 3D: x in [-5.3..5.3], z in [-3.7..4.0])
export const SHOP_INTERIOR_BOUNDS = {
  minX: -5.25,
  maxX: 5.25,
  minZ: -3.65,
  maxZ: 3.95,
  spawnX: 0,
  spawnZ: 2.65,
  exitMinX: -1.25,
  exitMaxX: 1.25,
  exitThresholdZ: 3.68,
} as const;

export function isOnInteriorExitMat(x: number, z: number): boolean {
  return (
    z >= SHOP_INTERIOR_BOUNDS.exitThresholdZ &&
    x >= SHOP_INTERIOR_BOUNDS.exitMinX &&
    x <= SHOP_INTERIOR_BOUNDS.exitMaxX
  );
}

export function resolveInteriorMovement(
  x: number,
  z: number,
  dx: number,
  dz: number,
  colliders: readonly WorldRect[],
  radius = 0.36,
): { x: number; z: number } {
  const tryX = Math.max(
    SHOP_INTERIOR_BOUNDS.minX,
    Math.min(SHOP_INTERIOR_BOUNDS.maxX, x + dx),
  );
  let finalX = x;
  if (!colliders.some((rect) => circleIntersectsRect(tryX, z, radius, rect))) {
    finalX = tryX;
  }

  const tryZ = Math.max(
    SHOP_INTERIOR_BOUNDS.minZ,
    Math.min(SHOP_INTERIOR_BOUNDS.maxZ, z + dz),
  );
  let finalZ = z;
  if (!colliders.some((rect) => circleIntersectsRect(finalX, tryZ, radius, rect))) {
    finalZ = tryZ;
  }

  return { x: finalX, z: finalZ };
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

export const WORLD_ZONES: readonly WorldInteractZone[] = [
  // Inside OJT Studio Cottage
  {
    id: "corkboard",
    label: "Team Corkboard",
    shortHint: "Team Feed Updates",
    rect: { x: 638, y: 18, w: 148, h: 74 },
    interactPoint: { x: 712, y: 138 },
  },
  {
    id: "whiteboard",
    label: "Standup & Reflection",
    shortHint: "Daily Standup & Weekly Log",
    rect: { x: 382, y: 184, w: 48, h: 128 },
    interactPoint: { x: 454, y: 248 },
  },
  {
    id: "expedition",
    label: "486h Expedition Map",
    shortHint: "Team Journey",
    rect: { x: 966, y: 18, w: 176, h: 74 },
    interactPoint: { x: 1054, y: 138 },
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
    rect: { x: 1222, y: 120, w: 164, h: 126 },
    interactPoint: { x: 1196, y: 188 },
  },
  {
    id: "coffee-bar",
    label: "Office Pantry",
    shortHint: "Brew Espresso",
    rect: { x: 418, y: 454, w: 186, h: 114 },
    interactPoint: { x: 528, y: 432 },
  },
  {
    id: "lounge",
    label: "Break Lounge",
    shortHint: "Sit & Chill",
    rect: { x: 1184, y: 438, w: 196, h: 130 },
    interactPoint: { x: 1278, y: 474 },
  },
  // Central Island Plaza & Park
  {
    id: "fountain",
    label: "Wishing Pond",
    shortHint: "Toss Coin for Fortune",
    rect: { x: 826, y: 760, w: 148, h: 118 },
    interactPoint: { x: 900, y: 734 },
  },
  {
    id: "campfire",
    label: "Park Campfire",
    shortHint: "Sit & Toast",
    rect: { x: 835, y: 1004, w: 130, h: 96 },
    interactPoint: { x: 900, y: 972 },
  },
  // 4 Iconic Neighborhood Landmarks (Walk right inside, Animal Crossing style!)
  {
    id: "gym",
    label: "Enter OJT Gym",
    shortHint: "Step Inside & Train",
    rect: { x: 92, y: 236, w: 224, h: 184 },
    interactPoint: { x: 204, y: 446 },
  },
  {
    id: "seven-evelyn",
    label: "Enter Seven Evelyn",
    shortHint: "Step Inside 24/7",
    rect: { x: 1484, y: 236, w: 224, h: 184 },
    interactPoint: { x: 1596, y: 446 },
  },
  {
    id: "jabili",
    label: "Enter Jabili",
    shortHint: "Step Inside & Order",
    rect: { x: 158, y: 768, w: 244, h: 184 },
    interactPoint: { x: 280, y: 984 },
  },
  {
    id: "starsbak",
    label: "Enter Starsbak",
    shortHint: "Step Inside Cafe",
    rect: { x: 1398, y: 768, w: 244, h: 184 },
    interactPoint: { x: 1520, y: 984 },
  },
];

// Up to 12 cozy workstation coordinates inside the OJT Cottage Studio
const DESK_POSITIONS: ReadonlyArray<{ x: number; y: number }> = [
  { x: 504, y: 184 },
  { x: 674, y: 184 },
  { x: 844, y: 184 },
  { x: 1014, y: 184 },
  { x: 504, y: 318 },
  { x: 674, y: 318 },
  { x: 844, y: 318 },
  { x: 1014, y: 318 },
  { x: 674, y: 454 },
  { x: 844, y: 454 },
  { x: 1014, y: 454 },
  { x: 1222, y: 308 },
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

export function buildStaticColliders(desks: readonly WorldDeskSlot[]): WorldRect[] {
  const colliders: WorldRect[] = [
    // OJT Cottage North, West & East exterior walls
    { x: OFFICE_LEFT, y: OFFICE_TOP - 16, w: OFFICE_RIGHT - OFFICE_LEFT, h: 18 },
    { x: OFFICE_LEFT - 14, y: OFFICE_TOP, w: 18, h: OFFICE_BOTTOM - OFFICE_TOP },
    { x: OFFICE_RIGHT - 4, y: OFFICE_TOP, w: 18, h: OFFICE_BOTTOM - OFFICE_TOP },
    // South cottage porch rails with wide 220px central doorway (x: 790..1010)
    { x: OFFICE_LEFT, y: OFFICE_BOTTOM - 6, w: 410, h: 16 },
    { x: 1010, y: OFFICE_BOTTOM - 6, w: OFFICE_RIGHT - 1010, h: 16 },
    // Interior studio furniture
    { x: 1228, y: 122, w: 156, h: 112 },
    { x: 422, y: 472, w: 174, h: 92 },
    { x: 1222, y: 526, w: 112, h: 32 },
    // Central Plaza Wishing Pond & Campfire pit
    { x: 844, y: 774, w: 112, h: 92 },
    { x: 878, y: 1030, w: 44, h: 44 },
    // 4 Town Shop Buildings (solid exteriors so villagers walk cleanly around storefronts!)
    { x: 96, y: 240, w: 216, h: 174 }, // OJT Gym
    { x: 1488, y: 240, w: 216, h: 174 }, // Seven Evelyn
    { x: 158, y: 768, w: 244, h: 184 }, // Jabili
    { x: 1398, y: 768, w: 244, h: 184 }, // Starsbak
  ];
  for (const desk of desks) {
    colliders.push({ x: desk.x + 2, y: desk.y + 2, w: desk.w - 4, h: desk.h - 4 });
  }
  return colliders;
}

function circleIntersectsRect(
  cx: number,
  cy: number,
  r: number,
  rect: WorldRect,
): boolean {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < r * r;
}

export function resolveAvatarMovement(
  x: number,
  y: number,
  dx: number,
  dy: number,
  colliders: readonly WorldRect[],
): { x: number; y: number } {
  const minX = WALL_THICKNESS + AVATAR_RADIUS;
  const maxX = WORLD_WIDTH - WALL_THICKNESS - AVATAR_RADIUS;
  const minY = WALL_TOP + AVATAR_RADIUS;
  const maxY = WORLD_HEIGHT - WALL_THICKNESS - AVATAR_RADIUS;

  const tryX = Math.max(minX, Math.min(maxX, x + dx));
  let finalX = x;
  if (!colliders.some((rect) => circleIntersectsRect(tryX, y, AVATAR_RADIUS, rect))) {
    finalX = tryX;
  }

  const tryY = Math.max(minY, Math.min(maxY, y + dy));
  let finalY = y;
  if (!colliders.some((rect) => circleIntersectsRect(finalX, tryY, AVATAR_RADIUS, rect))) {
    finalY = tryY;
  }

  return { x: finalX, y: finalY };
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
