import type {
  WorldDeskSlot,
  WorldInteractZone,
  WorldMemberSnapshot,
} from "@/lib/world/types";
import {
  EMPANADA_CART_POS,
  FISHBALL_CART_POS,
  SARI_SARI_POS,
  SORBETES_CART_POS,
  TAHO_CART_POS,
} from "@/lib/world/outdoors/filipino-acnh-anchors";
import { KARTING_PIT_POS, KARTING_TRACK_POS } from "@/lib/world/outdoors/karting-track";
import { FPS_COMPOUND_POS, FPS_INTERACT_POS } from "@/lib/world/outdoors/fps-compound";
import {
  BADMINTON_COURT_POS,
  BADMINTON_INTERACT_POS,
  PICKLEBALL_COURT_POS,
  PICKLEBALL_INTERACT_POS,
} from "@/lib/world/outdoors/sports-courts";
import { PERYA_CORNER_POS } from "@/lib/world/progression/world-perya";
import {
  BASKETBALL_COURT_POS,
  CAMPFIRE_POS,
  CAMPFIRE_UNSEAT,
  JEEPNEY_TERMINAL_POS,
  SHOP_CENTERS,
  STUDIO_LOUNGE_UNSEAT,
  STUDIO_OX,
  STUDIO_OY,
  TTT_TABLE_POS,
  UNO_TABLE_POS,
  WISHING_POND_POS,
} from "./layout-anchors";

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
  // Inside OJT Studio Cottage (offset by STUDIO_OX, STUDIO_OY)
  {
    id: "corkboard",
    label: "Team Corkboard",
    shortHint: "Team Feed Updates",
    rect: { x: 560 + STUDIO_OX, y: -52 + STUDIO_OY, w: 148, h: 74 },
    interactPoint: { x: 634 + STUDIO_OX, y: 80 + STUDIO_OY },
  },
  {
    id: "whiteboard",
    label: "Standup & Reflection",
    shortHint: "Daily Standup & Weekly Log",
    rect: { x: 262 + STUDIO_OX, y: 172 + STUDIO_OY, w: 48, h: 130 },
    interactPoint: { x: 338 + STUDIO_OX, y: 237 + STUDIO_OY },
  },
  {
    id: "expedition",
    label: "486h Expedition Map",
    shortHint: "Team Journey",
    rect: { x: 1030 + STUDIO_OX, y: -52 + STUDIO_OY, w: 176, h: 74 },
    interactPoint: { x: 1118 + STUDIO_OX, y: 80 + STUDIO_OY },
  },
  {
    id: "mailbox",
    label: "Studio Mailbox",
    shortHint: "Notifications & Approvals",
    rect: { x: 1032 + STUDIO_OX, y: 686 + STUDIO_OY, w: 44, h: 36 },
    interactPoint: { x: 1054 + STUDIO_OX, y: 746 + STUDIO_OY },
  },
  {
    id: "server-rack",
    label: "Server Room",
    shortHint: "Live Telemetry",
    rect: { x: 1354 + STUDIO_OX, y: 44 + STUDIO_OY, w: 190, h: 148 },
    interactPoint: { x: 1448 + STUDIO_OX, y: 220 + STUDIO_OY },
  },
  {
    id: "coffee-bar",
    label: "Office Pantry",
    shortHint: "Brew Espresso",
    rect: { x: 266 + STUDIO_OX, y: 546 + STUDIO_OY, w: 214, h: 112 },
    interactPoint: { x: 376 + STUDIO_OX, y: 566 + STUDIO_OY },
  },
  {
    id: "lounge",
    label: "Break Lounge",
    shortHint: "Sit & Chill",
    rect: { x: 1344 + STUDIO_OX, y: 524 + STUDIO_OY, w: 194, h: 130 },
    interactPoint: { x: STUDIO_LOUNGE_UNSEAT.x, y: STUDIO_LOUNGE_UNSEAT.y },
  },
  {
    id: "playroom-uno",
    label: "UNO Card Table",
    shortHint: "2–4P Multiplayer & Bot",
    rect: { x: UNO_TABLE_POS.x - 56, y: UNO_TABLE_POS.y - 56, w: 112, h: 112 },
    interactPoint: { x: UNO_TABLE_POS.x - 66, y: UNO_TABLE_POS.y + 42 },
    interactPadding: 96,
  },
  {
    id: "playroom-ttt",
    label: "Tic-Tac-Toe Table",
    shortHint: "PvP & Infinity Bot",
    rect: { x: TTT_TABLE_POS.x - 52, y: TTT_TABLE_POS.y - 52, w: 104, h: 104 },
    interactPoint: { x: TTT_TABLE_POS.x - 66, y: TTT_TABLE_POS.y - 26 },
    interactPadding: 96,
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
    label: "Bayan Jeepney Terminal",
    shortHint: "Board Bayan Jeep & Moto Bay",
    rect: { x: JEEPNEY_TERMINAL_POS.x - 190, y: 1320, w: 380, h: 880 },
    interactPoint: { x: JEEPNEY_TERMINAL_POS.x, y: 1524 },
  },
  {
    id: "basketball-court",
    label: "Full-Court Basketball",
    shortHint: "1v1–3v3 PvP & Kuroko Bot",
    rect: { x: BASKETBALL_COURT_POS.x - 172, y: BASKETBALL_COURT_POS.y - 176, w: 344, h: 488 },
    interactPoint: { x: BASKETBALL_COURT_POS.x, y: BASKETBALL_COURT_POS.y + 56 },
    interactPadding: 96,
  },
  {
    id: "perya",
    label: "Perya Color Game",
    shortHint: "Fiesta Dice · Win up to 3×",
    rect: { x: PERYA_CORNER_POS.x - 68, y: PERYA_CORNER_POS.y - 54, w: 136, h: 108 },
    interactPoint: { x: PERYA_CORNER_POS.x, y: PERYA_CORNER_POS.y + 74 },
  },
  // 4 Widened Iconic Neighborhood Landmarks (scaled to fit the expanded 3200 x 2200 island!)
  {
    id: "gym",
    label: "Enter Moby Gym",
    shortHint: "Step Inside & Train",
    rect: { x: SHOP_CENTERS.gym.x - 161, y: SHOP_CENTERS.gym.y - 125, w: 322, h: 251 },
    interactPoint: { x: SHOP_CENTERS.gym.x, y: SHOP_CENTERS.gym.y + 168 },
  },
  {
    id: "seven-evelyn",
    label: "Enter Seven Evelyn",
    shortHint: "Step Inside 24/7",
    rect: { x: SHOP_CENTERS["seven-evelyn"].x - 161, y: SHOP_CENTERS["seven-evelyn"].y - 125, w: 322, h: 251 },
    interactPoint: { x: SHOP_CENTERS["seven-evelyn"].x, y: SHOP_CENTERS["seven-evelyn"].y + 174 },
  },
  {
    id: "jabili",
    label: "Enter Jabili",
    shortHint: "Step Inside & Order",
    rect: { x: SHOP_CENTERS.jabili.x - 164, y: SHOP_CENTERS.jabili.y - 129, w: 328, h: 258 },
    interactPoint: { x: SHOP_CENTERS.jabili.x, y: SHOP_CENTERS.jabili.y + 168 },
  },
  {
    id: "starsbak",
    label: "Enter Starsbak",
    shortHint: "Step Inside Cafe",
    rect: { x: SHOP_CENTERS.starsbak.x - 166, y: SHOP_CENTERS.starsbak.y - 132, w: 332, h: 263 },
    interactPoint: { x: SHOP_CENTERS.starsbak.x, y: SHOP_CENTERS.starsbak.y + 166 },
  },
  // Authentic Philippine Street Vendors & Neighborhood Tambayan (1-tap lightweight interactions!)
  {
    id: "sari-sari",
    label: "Aling Nena's Sari-Sari",
    shortHint: "Pabili ng Softdrinks & Merienda",
    rect: { x: SARI_SARI_POS.x - 76, y: SARI_SARI_POS.y - 58, w: 164, h: 120 },
    interactPoint: { x: SARI_SARI_POS.x, y: SARI_SARI_POS.y + 84 },
  },
  {
    id: "fishball-cart",
    label: "Fishball & Kwek-Kwek Cart",
    shortHint: "Tusok-Tusok · Sweet & Spicy",
    rect: { x: FISHBALL_CART_POS.x - 36, y: FISHBALL_CART_POS.y - 26, w: 72, h: 52 },
    interactPoint: { x: FISHBALL_CART_POS.x, y: FISHBALL_CART_POS.y + 46 },
  },
  {
    id: "taho-cart",
    label: "Manong's Taho",
    shortHint: "Mainit · Extra Arnibal & Sago",
    rect: { x: TAHO_CART_POS.x - 30, y: TAHO_CART_POS.y - 18, w: 60, h: 36 },
    interactPoint: { x: TAHO_CART_POS.x, y: TAHO_CART_POS.y + 38 },
  },
  {
    id: "sorbetes-cart",
    label: "Torbetet Cart",
    shortHint: "Cheese · Ube · Mango Cone",
    rect: { x: SORBETES_CART_POS.x - 36, y: SORBETES_CART_POS.y - 26, w: 72, h: 52 },
    interactPoint: { x: SORBETES_CART_POS.x, y: SORBETES_CART_POS.y + 46 },
  },
  {
    id: "empanada-cart",
    label: "Ilocos Empanada Cart",
    shortHint: "Crispy Orange · Sukang Iloko",
    rect: { x: EMPANADA_CART_POS.x - 36, y: EMPANADA_CART_POS.y - 26, w: 72, h: 52 },
    interactPoint: { x: EMPANADA_CART_POS.x, y: EMPANADA_CART_POS.y + 46 },
  },
  // Outer Island Sports & Racing Venues (Widened Badminton, Pickleball & Grand Prix Karting)
  {
    id: "badminton-court",
    label: "OJT Badminton Arena",
    shortHint: "Pro Court · Smash & Drop",
    rect: { x: BADMINTON_COURT_POS.x - 328, y: BADMINTON_COURT_POS.y - 460, w: 656, h: 920 },
    interactPoint: { x: BADMINTON_INTERACT_POS.x, y: BADMINTON_INTERACT_POS.y },
    interactPadding: 110,
  },
  {
    id: "pickleball-court",
    label: "OJT Pickleball Club",
    shortHint: "Resort Court · Kitchen Rules",
    rect: { x: PICKLEBALL_COURT_POS.x - 328, y: PICKLEBALL_COURT_POS.y - 392, w: 656, h: 784 },
    interactPoint: { x: PICKLEBALL_INTERACT_POS.x, y: PICKLEBALL_INTERACT_POS.y },
    interactPadding: 100,
  },
  {
    id: "karting-court",
    label: "OJT Karting Circuit",
    shortHint: "GP Track · 3-Lap Race",
    rect: { x: KARTING_TRACK_POS.x - 560, y: KARTING_TRACK_POS.y - 560, w: 1295, h: 1120 },
    interactPoint: { x: KARTING_PIT_POS.x, y: KARTING_PIT_POS.y },
    interactPadding: 80,
  },
  {
    id: "fps-arena",
    label: "OJT Deathmap Arena",
    shortHint: "FPS · 1v1 · FFA · TDM",
    rect: { x: FPS_COMPOUND_POS.x - 240, y: FPS_COMPOUND_POS.y - 280, w: 480, h: 560 },
    interactPoint: { x: FPS_INTERACT_POS.x, y: FPS_INTERACT_POS.y },
    interactPadding: 95,
  },
];

// Spacious 7-OJT studio formation (wide 3-desk North Engineering Row + symmetric 2+2 Front Squad
// Pods flanking a 230px central entrance promenade) plus 5 roomy growth slots (#08-#12).
const DESK_POSITIONS: ReadonlyArray<{ x: number; y: number }> = [
  // North Engineering Row (3 wide stations bilaterally symmetric around studioAxisX = 876 + STUDIO_OX)
  { x: 599 + STUDIO_OX, y: 178 + STUDIO_OY },
  { x: 819 + STUDIO_OX, y: 178 + STUDIO_OY },
  { x: 1039 + STUDIO_OX, y: 178 + STUDIO_OY },
  // Front West Squad Pod (paired stations #04 & #05)
  { x: 487 + STUDIO_OX, y: 356 + STUDIO_OY },
  { x: 647 + STUDIO_OX, y: 356 + STUDIO_OY },
  // Front East Squad Pod (paired stations #06 & #07)
  { x: 991 + STUDIO_OX, y: 356 + STUDIO_OY },
  { x: 1151 + STUDIO_OX, y: 356 + STUDIO_OY },
  // Growth expansion slots (#08-#12) if team exceeds 7 interns
  { x: 388 + STUDIO_OX, y: 178 + STUDIO_OY },
  { x: 580 + STUDIO_OX, y: 526 + STUDIO_OY },
  { x: 1058 + STUDIO_OX, y: 526 + STUDIO_OY },
  { x: 1326 + STUDIO_OX, y: 356 + STUDIO_OY },
  { x: 320 + STUDIO_OX, y: 356 + STUDIO_OY },
];

export const DESK_W = 114;
export const DESK_H = 54;

export function buildDeskSlots(
  members: readonly WorldMemberSnapshot[],
): WorldDeskSlot[] {
  const deskMembers = members.filter((m) => m.hasDesk !== false);
  const maxPreferred = deskMembers.reduce((maxIdx, m) => {
    const idx = m.preferredDeskIndex;
    return typeof idx === "number" && idx >= 0 && idx < DESK_POSITIONS.length
      ? Math.max(maxIdx, idx + 1)
      : maxIdx;
  }, 0);
  const count = Math.min(
    DESK_POSITIONS.length,
    Math.max(8, deskMembers.length, maxPreferred),
  );
  const assigned: Array<string | null> = Array.from({ length: count }, () => null);
  const unassignedMembers: WorldMemberSnapshot[] = [];

  // Pass 1: Honor each OJT member's explicit chosen desk slot first (no collisions).
  for (const member of deskMembers) {
    const pref = member.preferredDeskIndex;
    if (
      typeof pref === "number" &&
      Number.isInteger(pref) &&
      pref >= 0 &&
      pref < count &&
      assigned[pref] === null
    ) {
      assigned[pref] = member.id;
    } else {
      unassignedMembers.push(member);
    }
  }

  // Pass 2: Place remaining members into the earliest available desks.
  let nextSlot = 0;
  for (const member of unassignedMembers) {
    while (nextSlot < count && assigned[nextSlot] !== null) nextSlot += 1;
    if (nextSlot >= count) break;
    assigned[nextSlot] = member.id;
    nextSlot += 1;
  }

  const slots: WorldDeskSlot[] = [];
  for (let i = 0; i < count; i += 1) {
    const pos = DESK_POSITIONS[i]!;
    slots.push({
      index: i,
      memberId: assigned[i] ?? null,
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

export interface NearbyInteractable {
  kind: "zone" | "desk" | "bike" | "jeepney" | "npc";
  id: string;
  label: string;
  hint: string;
  dist: number;
}

export function getZoneInteractDistance(
  x: number,
  y: number,
  zone: WorldInteractZone,
  defaultLimit = 104,
): { dist: number; limit: number } {
  if (zone.interactPadding !== undefined) {
    const r = zone.rect;
    const dx = x < r.x ? r.x - x : x > r.x + r.w ? x - (r.x + r.w) : 0;
    const dy = y < r.y ? r.y - y : y > r.y + r.h ? y - (r.y + r.h) : 0;
    return { dist: Math.hypot(dx, dy), limit: zone.interactPadding };
  }
  return {
    dist: Math.hypot(x - zone.interactPoint.x, y - zone.interactPoint.y),
    limit: defaultLimit,
  };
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
    const { dist, limit } = getZoneInteractDistance(x, y, zone, maxDistance);
    if (dist <= limit && (!best || dist < best.dist)) {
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
