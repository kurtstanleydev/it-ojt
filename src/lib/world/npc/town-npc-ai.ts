import type * as THREE from "three";
import {
  NPC_CONVERSATION_SCRIPTS,
  type TownNpcId,
  type TownNpcSpec,
} from "@/lib/world/npc/town-npc-dialogs";
import {
  buildNpcWalkWaypoints,
  resolveNpcSchedule,
  type TownVenueId,
} from "@/lib/world/npc/town-npc-schedules";
import type { TrafficDramaEvent } from "@/lib/world/outdoors/vehicle-traffic";
import type { ThreeAvatarRig } from "@/lib/world/three-avatar";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import type { ResolvedSkyPhase, WorldEmoteId } from "@/lib/world/types";

export interface NpcLiveSnapshot {
  readonly id: TownNpcId;
  readonly name: string;
  readonly roleTitle: string;
  readonly venueId: TownVenueId;
  readonly venueLabel: string;
  readonly activity: string;
  readonly mood: string;
  readonly isSeated: boolean;
  readonly wx: number;
  readonly wy: number;
  readonly nearbyFriends: readonly string[];
}

export interface NpcInteractionResult {
  readonly reply: string;
  readonly xpGained: number;
  readonly leveledUp: boolean;
  readonly tierLabel: string;
}

export interface LiveTownNpc {
  readonly spec: TownNpcSpec;
  readonly rig: ThreeAvatarRig;
  readonly proxy: THREE.Object3D;
  wx: number;
  wy: number;
  yaw: number;
  homeSlotWx: number;
  homeSlotWy: number;
  homeSlotYaw: number;
  slotSeated: boolean;
  venueId: TownVenueId;
  venueLabel: string;
  activity: string;
  mood: string;
  waypoints: Array<{ wx: number; wy: number }>;
  waypointIdx: number;
  targetWx: number;
  targetWy: number;
  idleTimerSec: number;
  walkPhase: number;
  isMoving: boolean;
  isSeated: boolean;
  chatText: string | null;
  chatUntilMs: number;
  emote: WorldEmoteId | null;
  emoteUntilMs: number;
  poseCooldownSec: number;
  lastEmoteBondMs: number;
  pendingSpeech: {
    text: string;
    emote: WorldEmoteId | null;
    atMs: number;
    faceWx?: number;
    faceWy?: number;
  } | null;
}

export interface SocialAiState {
  activeSkyPhase: ResolvedSkyPhase;
  scriptCursor: number;
  nextConvoSec: number;
  nextMonologueSec: number;
}

export function speakNpcNow(
  npc: LiveTownNpc,
  text: string,
  wallNowMs: number,
  durationMs = 4600,
  emote: WorldEmoteId | null = null,
  faceWx?: number,
  faceWy?: number,
): void {
  npc.chatText = text;
  npc.chatUntilMs = wallNowMs + durationMs;
  if (emote) {
    npc.emote = emote;
    npc.emoteUntilMs = wallNowMs + 2800;
  }
  if (faceWx !== undefined && faceWy !== undefined) {
    npc.yaw = Math.atan2(faceWx - npc.wx, faceWy - npc.wy);
    npc.targetWx = npc.wx;
    npc.targetWy = npc.wy;
    npc.idleTimerSec = 3.4;
  }
}

export function applyNpcScheduleForPhase(
  npcs: readonly LiveTownNpc[],
  phase: ResolvedSkyPhase,
): void {
  for (const n of npcs) {
    const sched = resolveNpcSchedule(n.spec.id, phase);
    const changedVenue = n.venueId !== sched.venue.id;
    n.venueId = sched.venue.id;
    n.venueLabel = sched.venue.label;
    n.activity = sched.entry.activity;
    n.mood = sched.entry.mood;
    n.homeSlotWx = sched.slot.wx;
    n.homeSlotWy = sched.slot.wy;
    n.homeSlotYaw = sched.slot.yaw;
    n.slotSeated = Boolean(sched.slot.seated);
    if (changedVenue || Math.hypot(n.wx - sched.slot.wx, n.wy - sched.slot.wy) > 90) {
      n.isSeated = false;
      n.waypoints = buildNpcWalkWaypoints(n.wx, n.wy, sched.slot.wx, sched.slot.wy);
      n.waypointIdx = 0;
      const firstWp = n.waypoints[0];
      if (firstWp) {
        n.targetWx = firstWp.wx;
        n.targetWy = firstWp.wy;
      }
    }
  }
}

export function handleNpcDramaReaction(
  npcs: readonly LiveTownNpc[],
  npcById: ReadonlyMap<TownNpcId, LiveTownNpc>,
  drama: TrafficDramaEvent,
  wallNowMs: number,
): void {
  if (drama.kind === "enforcer-bust" && drama.enforcerLine) {
    const marco = npcById.get("enforcer-marco");
    if (marco) speakNpcNow(marco, drama.enforcerLine, wallNowMs, 4600, "help");
    const bong = npcById.get("barker-bong");
    if (bong) {
      bong.pendingSpeech = {
        text: drama.bystanderComment,
        emote: "cheer",
        atMs: wallNowMs + 2300,
        faceWx: marco?.wx,
        faceWy: marco?.wy,
      };
    }
    return;
  }
  let closest: LiveTownNpc | null = null;
  let bestD = 22;
  for (const n of npcs) {
    const d = Math.hypot(to3dX(n.wx) - drama.x3d, to3dZ(n.wy) - drama.z3d);
    if (d < bestD) {
      bestD = d;
      closest = n;
    }
  }
  if (closest) {
    closest.pendingSpeech = {
      text: drama.bystanderComment,
      emote: "wave",
      atMs: wallNowMs + 2100,
    };
  }
}

export function stepNpcSocialAi(
  npcs: readonly LiveTownNpc[],
  npcById: ReadonlyMap<TownNpcId, LiveTownNpc>,
  state: SocialAiState,
  wallNowMs: number,
  dtTick: number,
  skyPhase: ResolvedSkyPhase,
): void {
  if (skyPhase !== state.activeSkyPhase) {
    state.activeSkyPhase = skyPhase;
    applyNpcScheduleForPhase(npcs, skyPhase);
  }

  state.nextConvoSec -= dtTick;
  if (state.nextConvoSec <= 0) {
    state.nextConvoSec = 42 + (state.scriptCursor % 4) * 7;
    let chosen = NPC_CONVERSATION_SCRIPTS[state.scriptCursor % NPC_CONVERSATION_SCRIPTS.length]!;
    for (let k = 0; k < NPC_CONVERSATION_SCRIPTS.length; k += 1) {
      const cand = NPC_CONVERSATION_SCRIPTS[(state.scriptCursor + k) % NPC_CONVERSATION_SCRIPTS.length]!;
      const ca = npcById.get(cand.speakerA);
      const cb = npcById.get(cand.speakerB);
      if (ca && cb && (ca.venueId === cb.venueId || Math.hypot(ca.wx - cb.wx, ca.wy - cb.wy) < 520)) {
        chosen = cand;
        break;
      }
    }
    state.scriptCursor += 1;
    const a = npcById.get(chosen.speakerA);
    const b = npcById.get(chosen.speakerB);
    if (a && b && wallNowMs > a.chatUntilMs && wallNowMs > b.chatUntilMs) {
      speakNpcNow(a, chosen.lineA, wallNowMs, 3500, "wave", b.wx, b.wy);
      b.pendingSpeech = {
        text: chosen.lineB,
        emote: "cheer",
        atMs: wallNowMs + 2150,
        faceWx: a.wx,
        faceWy: a.wy,
      };
      if (chosen.followA) {
        a.pendingSpeech = {
          text: chosen.followA,
          emote: null,
          atMs: wallNowMs + 4550,
          faceWx: b.wx,
          faceWy: b.wy,
        };
      }
    }
  }

  state.nextMonologueSec -= dtTick;
  if (state.nextMonologueSec <= 0) {
    state.nextMonologueSec = 28 + (state.scriptCursor % 3) * 6;
    const npc = npcs[state.scriptCursor % npcs.length]!;
    state.scriptCursor += 1;
    if (wallNowMs > npc.chatUntilMs && !npc.pendingSpeech) {
      const line = npc.spec.ambientLines[state.scriptCursor % npc.spec.ambientLines.length]!;
      speakNpcNow(npc, line, wallNowMs, 3400);
    }
  }
}

export function stepNpcLocomotion(
  n: LiveTownNpc,
  idx: number,
  nowSec: number,
  dt: number,
): void {
  const dx = n.targetWx - n.wx;
  const dy = n.targetWy - n.wy;
  const dist = Math.hypot(dx, dy);
  if (dist > 4) {
    const speed = n.waypoints.length > 0 ? 74 : 52;
    const step = Math.min(dist, speed * dt);
    n.wx += (dx / dist) * step;
    n.wy += (dy / dist) * step;
    n.isMoving = true;
    n.isSeated = false;
    n.walkPhase += dt * (n.waypoints.length > 0 ? 8.6 : 7.2);
    const desiredYaw = Math.atan2(dx, dy);
    let diff = desiredYaw - n.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    n.yaw += diff * Math.min(1, dt * 8);
  } else if (n.waypoints.length > 0 && n.waypointIdx + 1 < n.waypoints.length) {
    n.waypointIdx += 1;
    const nextWp = n.waypoints[n.waypointIdx]!;
    n.targetWx = nextWp.wx;
    n.targetWy = nextWp.wy;
  } else {
    if (n.waypoints.length > 0) {
      n.waypoints = [];
      n.waypointIdx = 0;
      n.yaw = n.homeSlotYaw;
    }
    n.isMoving = false;
    n.isSeated = n.slotSeated && Math.hypot(n.wx - n.homeSlotWx, n.wy - n.homeSlotWy) < 16;
    n.idleTimerSec -= dt;
    if (n.idleTimerSec <= 0) {
      n.idleTimerSec = n.slotSeated
        ? 8.5 + (idx % 4) * 2.2
        : 4.2 + ((idx * 7 + Math.floor(nowSec)) % 5);
      if (!n.slotSeated) {
        const ang = (nowSec * 0.65 + idx * 2.1) % (Math.PI * 2);
        const r = Math.min(n.spec.patrolRadiusPx, 24) * (0.4 + ((idx * 3 + Math.floor(nowSec)) % 5) * 0.12);
        n.targetWx = n.homeSlotWx + Math.cos(ang) * r;
        n.targetWy = n.homeSlotWy + Math.sin(ang) * r;
      }
    }
  }
}

export function buildNpcSnapshot(n: LiveTownNpc, all: readonly LiveTownNpc[]): NpcLiveSnapshot {
  const nearbyFriends: string[] = [];
  for (const other of all) {
    if (other !== n && other.venueId === n.venueId) nearbyFriends.push(other.spec.name);
  }
  return {
    id: n.spec.id,
    name: n.spec.name,
    roleTitle: n.spec.roleTitle,
    venueId: n.venueId,
    venueLabel: n.venueLabel,
    activity: n.activity,
    mood: n.mood,
    isSeated: n.isSeated,
    wx: n.wx,
    wy: n.wy,
    nearbyFriends,
  };
}
