import type { TownNpcId } from "@/lib/world/npc/town-npc-catalog";
import type { ResolvedSkyPhase } from "@/lib/world/types";

export type TownVenueId =
  | "lto-post"
  | "bayan-terminal"
  | "wishing-plaza"
  | "starsbak-patio"
  | "jabili-courtyard"
  | "basketball-court"
  | "campfire-park"
  | "moby-gym-plaza"
  | "sari-sari-front"
  | "seven-evelyn-tambayan"
  | "studio-porch";

export interface VenueSlot {
  readonly wx: number;
  readonly wy: number;
  readonly yaw: number;
  readonly seated?: boolean;
}

export interface TownVenueSpec {
  readonly id: TownVenueId;
  readonly label: string;
  readonly maxCapacity: number;
  readonly slots: readonly VenueSlot[];
}

export interface NpcScheduleEntry {
  readonly venueId: TownVenueId;
  readonly slotIndex: number;
  readonly activity: string;
  readonly mood: string;
}

export interface TownCommunityEvent {
  readonly id: string;
  readonly phase: ResolvedSkyPhase;
  readonly title: string;
  readonly venueId: TownVenueId;
  readonly venueLabel: string;
  readonly summary: string;
  readonly walkWx: number;
  readonly walkWy: number;
  readonly participants: readonly TownNpcId[];
}

/**
 * Walkable, collider-cleared outdoor venue anchors with explicit 2-3 reserved slots
 * so NPCs never swarm or overlap inside a single tile.
 */
export const TOWN_VENUES: Readonly<Record<TownVenueId, TownVenueSpec>> = {
  "lto-post": {
    id: "lto-post",
    label: "North Ring LTO Post",
    maxCapacity: 2,
    slots: [
      { wx: 960, wy: 1244, yaw: Math.PI * 0.85 },
      { wx: 1012, wy: 1260, yaw: -Math.PI * 0.6 },
    ],
  },
  "bayan-terminal": {
    id: "bayan-terminal",
    label: "Bayan Jeepney Terminal",
    maxCapacity: 3,
    slots: [
      { wx: 1042, wy: 1554, yaw: 0.1 },
      { wx: 1110, wy: 1585, yaw: -0.5 },
      { wx: 1035, wy: 1608, yaw: 0.35 },
    ],
  },
  "wishing-plaza": {
    id: "wishing-plaza",
    label: "Wishing Pond Plaza",
    maxCapacity: 3,
    slots: [
      { wx: 1460, wy: 1468, yaw: 1.2 },
      { wx: 1742, wy: 1472, yaw: -1.2 },
      { wx: 1545, wy: 1690, yaw: 0.0, seated: true },
    ],
  },
  "starsbak-patio": {
    id: "starsbak-patio",
    label: "Starsbak Reserve Patio",
    maxCapacity: 3,
    slots: [
      { wx: 2770, wy: 1960, yaw: -0.6 },
      { wx: 2945, wy: 1965, yaw: 0.25 },
      { wx: 2855, wy: 1995, yaw: 0.0, seated: true },
    ],
  },
  "jabili-courtyard": {
    id: "jabili-courtyard",
    label: "Jabili Al-Fresco Plaza",
    maxCapacity: 3,
    slots: [
      { wx: 420, wy: 1960, yaw: -0.8 },
      { wx: 325, wy: 1988, yaw: 0.4, seated: true },
      { wx: 230, wy: 1978, yaw: 0.6 },
    ],
  },
  "basketball-court": {
    id: "basketball-court",
    label: "Half-Court Streetball",
    maxCapacity: 3,
    slots: [
      { wx: 1900, wy: 1910, yaw: 1.4 },
      { wx: 1938, wy: 1820, yaw: 1.2 },
      { wx: 2228, wy: 1895, yaw: -1.3 },
    ],
  },
  "campfire-park": {
    id: "campfire-park",
    label: "Sunset Campfire Park",
    maxCapacity: 3,
    slots: [
      { wx: 1490, wy: 2030, yaw: 0.7, seated: true },
      { wx: 1705, wy: 2030, yaw: -0.7, seated: true },
      { wx: 1600, wy: 2138, yaw: Math.PI, seated: true },
    ],
  },
  "moby-gym-plaza": {
    id: "moby-gym-plaza",
    label: "Moby Gym Outdoor Turf",
    maxCapacity: 3,
    slots: [
      { wx: 280, wy: 690, yaw: -0.4 },
      { wx: 210, wy: 745, yaw: 0.4 },
      { wx: 315, wy: 765, yaw: -0.9 },
    ],
  },
  "sari-sari-front": {
    id: "sari-sari-front",
    label: "Aling Nena's Sari-Sari",
    maxCapacity: 3,
    slots: [
      { wx: 2486, wy: 822, yaw: 0.0 },
      { wx: 2425, wy: 842, yaw: 0.55 },
      { wx: 2548, wy: 842, yaw: -0.55 },
    ],
  },
  "seven-evelyn-tambayan": {
    id: "seven-evelyn-tambayan",
    label: "Seven Evelyn 24/7 Tambayan",
    maxCapacity: 3,
    slots: [
      { wx: 3255, wy: 785, yaw: 0.2 },
      { wx: 3340, wy: 775, yaw: -0.45, seated: true },
      { wx: 3185, wy: 792, yaw: 0.5 },
    ],
  },
  "studio-porch": {
    id: "studio-porch",
    label: "OJT Studio Porch",
    maxCapacity: 2,
    slots: [
      { wx: 1685, wy: 745, yaw: 0.15 },
      { wx: 1515, wy: 745, yaw: -0.15 },
    ],
  },
};

/**
 * Staggered Manila-time schedules across all 11 NPCs.
 * Every phase strictly respects <= 3 NPCs per venue (zero swarming!).
 */
const NPC_DAILY_SCHEDULES: Readonly<
  Record<TownNpcId, Readonly<Record<ResolvedSkyPhase, NpcScheduleEntry>>>
> = {
  "enforcer-marco": {
    dawn: { venueId: "lto-post", slotIndex: 0, activity: "Morning rush traffic duty", mood: "Alert" },
    day: { venueId: "lto-post", slotIndex: 0, activity: "Watching for kamote riders", mood: "Focused" },
    uwian: { venueId: "bayan-terminal", slotIndex: 1, activity: "Checking uwian commuter flow", mood: "Helpful" },
    night: { venueId: "seven-evelyn-tambayan", slotIndex: 2, activity: "Late-shift coffee break", mood: "Chill" },
  },
  "barker-bong": {
    dawn: { venueId: "sari-sari-front", slotIndex: 1, activity: "Grabbing morning 3-in-1 coffee", mood: "Upbeat" },
    day: { venueId: "bayan-terminal", slotIndex: 0, activity: "Calling Bayan Jeep passengers", mood: "Lively" },
    uwian: { venueId: "bayan-terminal", slotIndex: 0, activity: "Uwian rush terminal dispatch", mood: "Energetic" },
    night: { venueId: "bayan-terminal", slotIndex: 0, activity: "Last-trip jeepney watch", mood: "Relaxed" },
  },
  "ate-lorna": {
    dawn: { venueId: "wishing-plaza", slotIndex: 0, activity: "Morning walk by the koi pond", mood: "Peaceful" },
    day: { venueId: "sari-sari-front", slotIndex: 1, activity: "Catching up with Aling Nena", mood: "Warm" },
    uwian: { venueId: "campfire-park", slotIndex: 1, activity: "Enjoying Quintana's acoustic set", mood: "Happy" },
    night: { venueId: "wishing-plaza", slotIndex: 2, activity: "Stargazing at Wishing Plaza", mood: "Serene" },
  },
  "kenji-coffee": {
    dawn: { venueId: "starsbak-patio", slotIndex: 0, activity: "Morning Iced Spanish Latte", mood: "Caffeinated" },
    day: { venueId: "starsbak-patio", slotIndex: 0, activity: "Coding on the Reserve patio", mood: "In the zone" },
    uwian: { venueId: "basketball-court", slotIndex: 1, activity: "1v1 rematch with Coach Lebron", mood: "Competitive" },
    night: { venueId: "seven-evelyn-tambayan", slotIndex: 1, activity: "Late-night Slurpee & deploy chat", mood: "Chill" },
  },
  "tricia-jabili": {
    dawn: { venueId: "moby-gym-plaza", slotIndex: 1, activity: "Reluctant warm-up with Jessa", mood: "Sleepy" },
    day: { venueId: "jabili-courtyard", slotIndex: 0, activity: "Organizing Jabili lunch squad", mood: "Excited" },
    uwian: { venueId: "jabili-courtyard", slotIndex: 1, activity: "Peach Mango Pie merienda", mood: "Content" },
    night: { venueId: "campfire-park", slotIndex: 2, activity: "Night stories by the fire pit", mood: "Cozy" },
  },
  "coach-rico": {
    dawn: { venueId: "moby-gym-plaza", slotIndex: 2, activity: "Morning mobility & turf drills", mood: "Pumped" },
    day: { venueId: "basketball-court", slotIndex: 0, activity: "Scouting hoopers at half-court", mood: "Hyped" },
    uwian: { venueId: "basketball-court", slotIndex: 0, activity: "Hosting uwian streetball run", mood: "Fired up" },
    night: { venueId: "jabili-courtyard", slotIndex: 2, activity: "Post-game protein feast", mood: "Satisfied" },
  },
  "mateo-campfire": {
    dawn: { venueId: "starsbak-patio", slotIndex: 2, activity: "Writing lyrics over hot brew", mood: "Inspired" },
    day: { venueId: "wishing-plaza", slotIndex: 1, activity: "Strumming softly by the fountain", mood: "Mellow" },
    uwian: { venueId: "campfire-park", slotIndex: 0, activity: "Leading Sunset Campfire Jam", mood: "Soulful" },
    night: { venueId: "campfire-park", slotIndex: 0, activity: "Late-night OPM acoustic session", mood: "Cozy" },
  },
  "jessa-gym": {
    dawn: { venueId: "moby-gym-plaza", slotIndex: 0, activity: "5K warm-up on Moby Gym turf", mood: "Energized" },
    day: { venueId: "jabili-courtyard", slotIndex: 1, activity: "Post-workout lunch with Ayessa", mood: "Upbeat" },
    uwian: { venueId: "basketball-court", slotIndex: 2, activity: "Conditioning drills courtside", mood: "Focused" },
    night: { venueId: "moby-gym-plaza", slotIndex: 0, activity: "Evening cooldown stretch", mood: "Refreshed" },
  },
  "aling-nena": {
    dawn: { venueId: "sari-sari-front", slotIndex: 0, activity: "Opening the Sari-Sari Store", mood: "Welcoming" },
    day: { venueId: "sari-sari-front", slotIndex: 0, activity: "Serving ice-cold merienda", mood: "Cheerful" },
    uwian: { venueId: "sari-sari-front", slotIndex: 0, activity: "Evening barangay tambayan", mood: "Warm" },
    night: { venueId: "wishing-plaza", slotIndex: 0, activity: "Evening stroll around the plaza", mood: "Peaceful" },
  },
  "barista-chloe": {
    dawn: { venueId: "starsbak-patio", slotIndex: 1, activity: "Dialing in morning espresso", mood: "Bright" },
    day: { venueId: "starsbak-patio", slotIndex: 1, activity: "Serving Starsbak Reserve patio", mood: "Friendly" },
    uwian: { venueId: "studio-porch", slotIndex: 1, activity: "Dropping off iced lattes at Studio", mood: "Thoughtful" },
    night: { venueId: "starsbak-patio", slotIndex: 1, activity: "Closing-time acoustic chill", mood: "Calm" },
  },
  "intern-paolo": {
    dawn: { venueId: "studio-porch", slotIndex: 0, activity: "Pre-standup coffee check-in", mood: "Ready" },
    day: { venueId: "jabili-courtyard", slotIndex: 2, activity: "Lunch break with the OJT squad", mood: "Hungry" },
    uwian: { venueId: "studio-porch", slotIndex: 0, activity: "Wrapping up daily OJT logs", mood: "Relieved" },
    night: { venueId: "seven-evelyn-tambayan", slotIndex: 0, activity: "24/7 Slurpee & debugging talk", mood: "Vibing" },
  },
};

export const TOWN_COMMUNITY_EVENTS: Readonly<Record<ResolvedSkyPhase, TownCommunityEvent>> = {
  dawn: {
    id: "morning-coffee-rush",
    phase: "dawn",
    title: "Starsbak Morning Rush",
    venueId: "starsbak-patio",
    venueLabel: "Starsbak Reserve Patio",
    summary: "Bengkong, Chloe, and Quintana kick off the morning with fresh espresso and quiet coding.",
    walkWx: 2845,
    walkWy: 1995,
    participants: ["kenji-coffee", "barista-chloe", "mateo-campfire"],
  },
  day: {
    id: "jabili-lunch-squad",
    phase: "day",
    title: "Jabili Lunch Squad",
    venueId: "jabili-courtyard",
    venueLabel: "Jabili Al-Fresco Plaza",
    summary: "Ayessa, Jessa, and Paolo are holding down the al-fresco tables for Chickenjoy & extra gravy.",
    walkWx: 345,
    walkWy: 2010,
    participants: ["tricia-jabili", "jessa-gym", "intern-paolo"],
  },
  uwian: {
    id: "sunset-campfire-jam",
    phase: "uwian",
    title: "Sunset Campfire & Court Run",
    venueId: "campfire-park",
    venueLabel: "Campfire Park & Half-Court",
    summary: "Quintana and Ate Ubang are jamming by the fire while Coach Lebron runs 1v1s nearby.",
    walkWx: 1600,
    walkWy: 1970,
    participants: ["mateo-campfire", "ate-lorna", "coach-rico", "kenji-coffee"],
  },
  night: {
    id: "seven-evelyn-tambayan",
    phase: "night",
    title: "Late-Night 7-Evelyn Tambayan",
    venueId: "seven-evelyn-tambayan",
    venueLabel: "Seven Evelyn 24/7 Tambayan",
    summary: "Paolo, Bengkong, and Officer Johnny Sins are chilling over Slurpees and late-shift stories.",
    walkWx: 3255,
    walkWy: 820,
    participants: ["intern-paolo", "kenji-coffee", "enforcer-marco"],
  },
};

export function resolveNpcSchedule(
  npcId: TownNpcId,
  skyPhase: ResolvedSkyPhase,
): { entry: NpcScheduleEntry; venue: TownVenueSpec; slot: VenueSlot } {
  const entry = NPC_DAILY_SCHEDULES[npcId][skyPhase];
  const venue = TOWN_VENUES[entry.venueId];
  const slot = venue.slots[entry.slotIndex % venue.slots.length]!;
  return { entry, venue, slot };
}

export function getActiveTownEvent(skyPhase: ResolvedSkyPhase): TownCommunityEvent {
  return TOWN_COMMUNITY_EVENTS[skyPhase];
}

/**
 * Lightweight zero-A* sidewalk corridor router so NPCs walk cleanly along the
 * North/South boulevard corridors instead of cutting diagonally through shop walls.
 */
export function buildNpcWalkWaypoints(
  fromWx: number,
  fromWy: number,
  toWx: number,
  toWy: number,
): Array<{ wx: number; wy: number }> {
  const directDist = Math.hypot(toWx - fromWx, toWy - fromWy);
  if (directDist <= 340) {
    return [{ wx: toWx, wy: toWy }];
  }
  // Route along the nearest clean horizontal pedestrian promenade (North y=870 or Mid y=1230 or South y=2320)
  const midY = (fromWy + toWy) * 0.5;
  const corridorY = midY < 1050 ? 870 : midY < 1850 ? 1230 : 2320;
  return [
    { wx: fromWx, wy: corridorY },
    { wx: toWx, wy: corridorY },
    { wx: toWx, wy: toWy },
  ];
}
