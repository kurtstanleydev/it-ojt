import { beforeEach, describe, expect, it } from "vitest";
import { AVATAR_RADIUS, buildWorldHitboxGrid } from "@/lib/world/layout";
import {
  getNpcRelations,
  NPC_RELATIONSHIPS,
  TOWN_NPC_BY_ID,
  TOWN_NPC_SPECS,
} from "@/lib/world/npc/town-npc-catalog";
import {
  generateNpcReplyToMessage,
  NPC_CONVERSATION_SCRIPTS,
} from "@/lib/world/npc/town-npc-dialogs";
import {
  buildInitialTownPulse,
  getNpcBond,
  getNpcFriendshipTier,
  pickNpcGossipLine,
  pickTieredNpcLine,
  recordNpcInteraction,
  resetNpcBondsForTests,
} from "@/lib/world/npc/town-npc-relationships";
import {
  buildNpcWalkWaypoints,
  getActiveTownEvent,
  resolveNpcSchedule,
  TOWN_VENUES,
} from "@/lib/world/npc/town-npc-schedules";
import type { ResolvedSkyPhase } from "@/lib/world/types";

const ALL_PHASES: readonly ResolvedSkyPhase[] = ["dawn", "day", "uwian", "night"];

describe("town NPC ecosystem", () => {
  beforeEach(() => {
    resetNpcBondsForTests();
  });

  it("defines 11 unique named locals with canon ties and favorite treats", () => {
    expect(TOWN_NPC_SPECS.length).toBe(11);
    const ids = new Set(TOWN_NPC_SPECS.map((s) => s.id));
    expect(ids.size).toBe(11);

    for (const spec of TOWN_NPC_SPECS) {
      expect(spec.ambientLines.length).toBeGreaterThanOrEqual(4);
      expect(spec.greetLines.length).toBeGreaterThanOrEqual(3);
      expect(spec.tropaLines.length).toBeGreaterThanOrEqual(2);
      expect(spec.bestieLines.length).toBeGreaterThanOrEqual(2);
      expect(spec.favoriteTreat.keywords.length).toBeGreaterThan(0);
    }

    for (const edge of NPC_RELATIONSHIPS) {
      expect(TOWN_NPC_BY_ID.has(edge.a)).toBe(true);
      expect(TOWN_NPC_BY_ID.has(edge.b)).toBe(true);
      expect(edge.a).not.toBe(edge.b);
    }
    expect(getNpcRelations("kenji-coffee").length).toBeGreaterThanOrEqual(2);
    expect(NPC_CONVERSATION_SCRIPTS.length).toBeGreaterThanOrEqual(10);
  });

  it("enforces anti-swarming venue caps (<= 3 NPCs per venue) and unique slots across all sky phases", () => {
    for (const phase of ALL_PHASES) {
      const counts = new Map<string, number>();
      const usedSlots = new Set<string>();
      for (const spec of TOWN_NPC_SPECS) {
        const { entry, venue } = resolveNpcSchedule(spec.id, phase);
        const nextCount = (counts.get(venue.id) ?? 0) + 1;
        counts.set(venue.id, nextCount);
        expect(nextCount, `${venue.id} overflowed in ${phase}`).toBeLessThanOrEqual(venue.maxCapacity);
        expect(nextCount, `${venue.id} swarmed > 3 in ${phase}`).toBeLessThanOrEqual(3);

        const slotKey = `${venue.id}#${entry.slotIndex}`;
        expect(usedSlots.has(slotKey), `duplicate slot ${slotKey} in ${phase}`).toBe(false);
        usedSlots.add(slotKey);
      }
    }
  });

  it("keeps all NPC home coordinates and scheduled venue slots clear of static world hitboxes", () => {
    const grid = buildWorldHitboxGrid([]);

    for (const spec of TOWN_NPC_SPECS) {
      expect(
        grid.overlapsCircle(spec.homeWx, spec.homeWy, AVATAR_RADIUS),
        `NPC home ${spec.id} (${spec.homeWx}, ${spec.homeWy}) overlaps static collider`,
      ).toBe(false);
    }

    for (const venue of Object.values(TOWN_VENUES)) {
      venue.slots.forEach((slot, idx) => {
        expect(
          grid.overlapsCircle(slot.wx, slot.wy, AVATAR_RADIUS),
          `Venue ${venue.id}[${idx}] (${slot.wx}, ${slot.wy}) overlaps static collider`,
        ).toBe(false);
      });
    }
  });

  it("progresses persistent friendship tiers and unlocks favorite-treat & gossip responses", () => {
    expect(getNpcFriendshipTier(getNpcBond("kenji-coffee").xp).id).toBe("stranger");

    const r1 = recordNpcInteraction("kenji-coffee", "treat");
    expect(r1.xpGained).toBe(18);
    expect(r1.nextTier.id).toBe("stranger");

    const r2 = recordNpcInteraction("kenji-coffee", "chat");
    expect(r2.leveledUp).toBe(true);
    expect(r2.nextTier.id).toBe("acquaintance");

    recordNpcInteraction("kenji-coffee", "treat");
    recordNpcInteraction("kenji-coffee", "treat");
    expect(getNpcFriendshipTier(getNpcBond("kenji-coffee").xp).id).toBe("tropa");

    for (let i = 0; i < 4; i += 1) recordNpcInteraction("kenji-coffee", "treat");
    expect(getNpcFriendshipTier(getNpcBond("kenji-coffee").xp).id).toBe("bestie");

    expect(pickTieredNpcLine("kenji-coffee", "day", 0).length).toBeGreaterThan(5);
    expect(pickNpcGossipLine("kenji-coffee", 0).length).toBeGreaterThan(5);

    const favReply = generateNpcReplyToMessage("Bengkong", "kenji-coffee", "want some latte?", "day", 1);
    expect(favReply.text.toLowerCase()).toContain("latte");
  });

  it("provides emergent town events, town pulse items, and sidewalk walk waypoints", () => {
    for (const phase of ALL_PHASES) {
      const ev = getActiveTownEvent(phase);
      expect(ev.participants.length).toBeGreaterThanOrEqual(3);
      const pulse = buildInitialTownPulse(phase);
      expect(pulse.length).toBeGreaterThanOrEqual(4);
      expect(pulse[0]?.kind).toBe("event");
    }

    const shortPath = buildNpcWalkWaypoints(1000, 1200, 1120, 1250);
    expect(shortPath.length).toBe(1);
    const longPath = buildNpcWalkWaypoints(280, 690, 2945, 1965);
    expect(longPath.length).toBe(3);
  });
});
