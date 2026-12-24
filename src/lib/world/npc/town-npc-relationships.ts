import {
  getNpcRelations,
  TOWN_NPC_BY_ID,
  TOWN_NPC_SPECS,
  type TownNpcId,
} from "@/lib/world/npc/town-npc-catalog";
import { getActiveTownEvent, resolveNpcSchedule } from "@/lib/world/npc/town-npc-schedules";
import type { ResolvedSkyPhase } from "@/lib/world/types";

export type NpcFriendshipTierId = "stranger" | "acquaintance" | "tropa" | "bestie";

export interface NpcFriendshipTierSpec {
  readonly id: NpcFriendshipTierId;
  readonly label: string;
  readonly minXp: number;
  readonly nextXp: number | null;
}

export const NPC_FRIENDSHIP_TIERS: readonly NpcFriendshipTierSpec[] = [
  { id: "stranger", label: "Stranger", minXp: 0, nextXp: 20 },
  { id: "acquaintance", label: "Acquaintance", minXp: 20, nextXp: 55 },
  { id: "tropa", label: "Tropa", minXp: 55, nextXp: 110 },
  { id: "bestie", label: "Bestie", minXp: 110, nextXp: null },
];

export interface NpcBondRecord {
  xp: number;
  talks: number;
  hangouts: number;
  treats: number;
  lastMetAt: number;
}

export type NpcBondActionKind = "chat" | "gossip" | "hangout" | "treat" | "emote";

export interface TownPulseItem {
  readonly id: string;
  readonly kind: "event" | "rumor" | "checkin";
  readonly author: string;
  readonly text: string;
  readonly venueLabel?: string;
  readonly createdAt: number;
}

const STORAGE_KEY = "it-ojt:world-npc-bonds:v1";

type BondListener = () => void;
const listeners = new Set<BondListener>();
let memoryBonds: Partial<Record<TownNpcId, NpcBondRecord>> | null = null;

function emptyBond(): NpcBondRecord {
  return { xp: 0, talks: 0, hangouts: 0, treats: 0, lastMetAt: 0 };
}

function loadBonds(): Partial<Record<TownNpcId, NpcBondRecord>> {
  if (memoryBonds) return memoryBonds;
  if (typeof window === "undefined") {
    memoryBonds = {};
    return memoryBonds;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      memoryBonds = {};
      return memoryBonds;
    }
    const parsed = JSON.parse(raw) as Record<string, Partial<NpcBondRecord>>;
    const clean: Partial<Record<TownNpcId, NpcBondRecord>> = {};
    for (const spec of TOWN_NPC_SPECS) {
      const rec = parsed[spec.id];
      if (!rec) continue;
      clean[spec.id] = {
        xp: Math.max(0, Math.min(999, Number(rec.xp) || 0)),
        talks: Math.max(0, Number(rec.talks) || 0),
        hangouts: Math.max(0, Number(rec.hangouts) || 0),
        treats: Math.max(0, Number(rec.treats) || 0),
        lastMetAt: Math.max(0, Number(rec.lastMetAt) || 0),
      };
    }
    memoryBonds = clean;
    return memoryBonds;
  } catch {
    memoryBonds = {};
    return memoryBonds;
  }
}

function saveBonds(map: Partial<Record<TownNpcId, NpcBondRecord>>): void {
  memoryBonds = map;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }
  for (const fn of listeners) fn();
}

export function resetNpcBondsForTests(): void {
  memoryBonds = {};
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}

export function subscribeNpcBondChanges(listener: BondListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getNpcFriendshipTier(xp: number): NpcFriendshipTierSpec {
  for (let i = NPC_FRIENDSHIP_TIERS.length - 1; i >= 0; i -= 1) {
    const tier = NPC_FRIENDSHIP_TIERS[i]!;
    if (xp >= tier.minXp) return tier;
  }
  return NPC_FRIENDSHIP_TIERS[0]!;
}

export function getNpcBond(npcId: TownNpcId): NpcBondRecord {
  const map = loadBonds();
  return map[npcId] ?? emptyBond();
}

export function getAllNpcBonds(): Record<TownNpcId, NpcBondRecord> {
  const map = loadBonds();
  const out = {} as Record<TownNpcId, NpcBondRecord>;
  for (const spec of TOWN_NPC_SPECS) {
    out[spec.id] = map[spec.id] ?? emptyBond();
  }
  return out;
}

const ACTION_XP: Record<NpcBondActionKind, number> = {
  chat: 6,
  gossip: 7,
  hangout: 10,
  treat: 18,
  emote: 5,
};

export function recordNpcInteraction(
  npcId: TownNpcId,
  action: NpcBondActionKind,
  bonusXp = 0,
): {
  record: NpcBondRecord;
  prevTier: NpcFriendshipTierSpec;
  nextTier: NpcFriendshipTierSpec;
  leveledUp: boolean;
  xpGained: number;
} {
  const map = { ...loadBonds() };
  const prev = map[npcId] ?? emptyBond();
  const prevTier = getNpcFriendshipTier(prev.xp);
  const xpGained = ACTION_XP[action] + Math.max(0, bonusXp);
  const next: NpcBondRecord = {
    xp: Math.min(999, prev.xp + xpGained),
    talks: prev.talks + (action === "chat" || action === "gossip" ? 1 : 0),
    hangouts: prev.hangouts + (action === "hangout" || action === "emote" ? 1 : 0),
    treats: prev.treats + (action === "treat" ? 1 : 0),
    lastMetAt: Date.now(),
  };
  map[npcId] = next;
  saveBonds(map);
  const nextTier = getNpcFriendshipTier(next.xp);
  return {
    record: next,
    prevTier,
    nextTier,
    leveledUp: nextTier.id !== prevTier.id,
    xpGained,
  };
}

export function pickTieredNpcLine(
  npcId: TownNpcId,
  skyPhase: ResolvedSkyPhase,
  seed: number,
): string {
  const spec = TOWN_NPC_BY_ID.get(npcId);
  if (!spec) return "Hey there!";
  const bond = getNpcBond(npcId);
  const tier = getNpcFriendshipTier(bond.xp);
  const pick = <T,>(arr: readonly T[]): T => arr[Math.abs(Math.floor(seed)) % arr.length]!;
  if (tier.id === "bestie" && spec.bestieLines.length > 0 && seed % 2 === 0) {
    return pick(spec.bestieLines);
  }
  if ((tier.id === "tropa" || tier.id === "bestie") && spec.tropaLines.length > 0 && seed % 2 === 1) {
    return pick(spec.tropaLines);
  }
  const base = pick(spec.greetLines);
  if (skyPhase === "night" && seed % 3 === 0) return `OT mode? ${base}`;
  if (skyPhase === "uwian" && seed % 3 === 0) return `Uwian na! ${base}`;
  return base;
}

export function pickNpcGossipLine(npcId: TownNpcId, seed: number): string {
  const rels = getNpcRelations(npcId);
  if (rels.length === 0) return "Tahimik pa dito sa kanto—balitaan kita pag may ganap!";
  const rel = rels[Math.abs(Math.floor(seed)) % rels.length]!;
  return rel.gossip;
}

export function buildInitialTownPulse(skyPhase: ResolvedSkyPhase): TownPulseItem[] {
  const now = Date.now();
  const ev = getActiveTownEvent(skyPhase);
  const items: TownPulseItem[] = [
    {
      id: `event-${ev.id}`,
      kind: "event",
      author: "Town Pulse",
      text: `${ev.title}: ${ev.summary}`,
      venueLabel: ev.venueLabel,
      createdAt: now,
    },
  ];
  // Add 3 live NPC schedule / social highlights
  const featured: readonly TownNpcId[] =
    skyPhase === "dawn"
      ? ["barista-chloe", "barker-bong", "intern-paolo"]
      : skyPhase === "day"
        ? ["tricia-jabili", "aling-nena", "coach-rico"]
        : skyPhase === "uwian"
          ? ["mateo-campfire", "kenji-coffee", "ate-lorna"]
          : ["intern-paolo", "enforcer-marco", "jessa-gym"];

  featured.forEach((id, idx) => {
    const spec = TOWN_NPC_BY_ID.get(id);
    if (!spec) return;
    const sched = resolveNpcSchedule(id, skyPhase);
    items.push({
      id: `rumor-${id}-${skyPhase}`,
      kind: "rumor",
      author: spec.name,
      text: `${sched.entry.activity} (${sched.entry.mood})`,
      venueLabel: sched.venue.label,
      createdAt: now - (idx + 1) * 60_000,
    });
  });

  return items;
}
