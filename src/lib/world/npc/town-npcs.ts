import type * as THREE from "three";
import type { LabelAnchorData } from "@/lib/world/label-projector";
import type { NearbyInteractable } from "@/lib/world/layout";
import {
  buildNpcSnapshot,
  handleNpcDramaReaction,
  speakNpcNow,
  stepNpcLocomotion,
  stepNpcSocialAi,
  type LiveTownNpc,
  type NpcInteractionResult,
  type NpcLiveSnapshot,
  type SocialAiState,
} from "@/lib/world/npc/town-npc-ai";
import {
  generateNpcReplyToMessage,
  TOWN_NPC_SPECS,
  type TownNpcId,
} from "@/lib/world/npc/town-npc-dialogs";
import {
  pickNpcGossipLine,
  pickTieredNpcLine,
  recordNpcInteraction,
  type NpcBondActionKind,
} from "@/lib/world/npc/town-npc-relationships";
import { resolveNpcSchedule } from "@/lib/world/npc/town-npc-schedules";
import type { TrafficDramaEvent } from "@/lib/world/outdoors/vehicle-traffic";
import { playWorldChime } from "@/lib/world/sfx";
import {
  createThreeAvatarRig,
  type AvatarPoseOptions,
  type AvatarSharedKit,
} from "@/lib/world/three-avatar";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import type { ResolvedSkyPhase, WorldEmoteId, WorldGraphicsQuality } from "@/lib/world/types";

export type { NpcInteractionResult, NpcLiveSnapshot } from "@/lib/world/npc/town-npc-ai";

const npcPoseScratch: AvatarPoseOptions = {
  isMoving: false,
  isSprinting: false,
  walkPhase: 0,
  jumpY: 0,
  isSittingDesk: false,
  isSittingSpot: null,
  activeEmote: null,
  nowSec: 0,
  dt: 0,
  reducedMotion: false,
};

function getNpcCullRadius(quality: WorldGraphicsQuality): number {
  return quality === "high" ? 96 : quality === "balanced" ? 82 : quality === "eco" ? 68 : 40;
}

export interface TownNpcsHandles {
  interactables: THREE.Object3D[];
  initVisibility: (playerX3d: number, playerZ3d: number, quality: WorldGraphicsQuality) => void;
  animate: (
    nowSec: number,
    dt: number,
    wallNowMs: number,
    reducedMotion: boolean,
    drama: TrafficDramaEvent | null,
    playerX3d?: number,
    playerZ3d?: number,
    quality?: WorldGraphicsQuality,
    skyPhase?: ResolvedSkyPhase,
  ) => void;
  appendLabels: (
    out: LabelAnchorData[],
    wallNowMs: number,
    playerX3d: number,
    playerZ3d: number,
  ) => void;
  findNearestNpc: (px: number, py: number) => NearbyInteractable | null;
  getNpcObstacles: () => readonly { readonly wx: number; readonly wy: number }[];
  getNpcPosition: (npcId: string) => { wx: number; wy: number; name: string; roleTitle: string } | null;
  getNpcLiveState: (npcId: string) => NpcLiveSnapshot | null;
  getAllNpcLiveStates: () => NpcLiveSnapshot[];
  talkToNpc: (npcId: string, playerWx: number, playerWy: number, skyPhase: ResolvedSkyPhase) => void;
  interactWithNpc: (
    npcId: string,
    action: NpcBondActionKind,
    playerWx: number,
    playerWy: number,
    skyPhase: ResolvedSkyPhase,
  ) => NpcInteractionResult | null;
  onPlayerEmote: (emote: WorldEmoteId, playerWx: number, playerWy: number) => void;
  handlePlayerChat: (
    text: string,
    playerWx: number,
    playerWy: number,
    skyPhase: ResolvedSkyPhase,
  ) => void;
  dispose: () => void;
}

/**
 * Spawns and orchestrates 11 living Philippine town NPCs with anti-swarming Manila-time
 * daily schedules, seated hangouts, canon NPC-to-NPC conversations, persistent friendship
 * bonding, and diegetic reactions to player emotes & chat.
 */
export function buildTownNpcs(
  three: typeof THREE,
  parent: THREE.Object3D,
  avatarKit: AvatarSharedKit,
): TownNpcsHandles {
  const interactables: THREE.Object3D[] = [];
  const proxyMat = new three.MeshBasicMaterial({ visible: false });
  const proxyGeo = new three.BoxGeometry(1.1, 1.8, 1.1);

  const aiState: SocialAiState = {
    activeSkyPhase: "day",
    scriptCursor: 0,
    nextConvoSec: 18,
    nextMonologueSec: 14,
  };
  let aiTickAccumSec = 0;

  const npcs: LiveTownNpc[] = TOWN_NPC_SPECS.map((spec, idx) => {
    const initial = resolveNpcSchedule(spec.id, aiState.activeSkyPhase);
    const rig = createThreeAvatarRig(three, avatarKit, spec.style, {
      hideBackpack: true,
      staticStyle: true,
    });
    let shadowAssigned = false;
    rig.root.traverse((obj) => {
      if (obj instanceof three.Mesh && obj.castShadow) {
        if (shadowAssigned) obj.castShadow = false;
        else shadowAssigned = true;
      }
    });
    rig.root.position.set(to3dX(spec.homeWx), 0, to3dZ(spec.homeWy));
    rig.root.rotation.y = spec.baseYaw;
    parent.add(rig.root);

    const proxy = new three.Mesh(proxyGeo, proxyMat);
    proxy.position.set(to3dX(spec.homeWx), 0.9, to3dZ(spec.homeWy));
    proxy.userData.interactKind = "npc";
    proxy.userData.interactId = spec.id;
    parent.add(proxy);
    interactables.push(proxy);

    return {
      spec,
      rig,
      proxy,
      wx: spec.homeWx,
      wy: spec.homeWy,
      yaw: spec.baseYaw,
      homeSlotWx: initial.slot.wx,
      homeSlotWy: initial.slot.wy,
      homeSlotYaw: initial.slot.yaw,
      slotSeated: Boolean(initial.slot.seated),
      venueId: initial.venue.id,
      venueLabel: initial.venue.label,
      activity: initial.entry.activity,
      mood: initial.entry.mood,
      waypoints: [],
      waypointIdx: 0,
      targetWx: spec.homeWx,
      targetWy: spec.homeWy,
      idleTimerSec: 2.5 + (idx % 4) * 1.4,
      walkPhase: idx * 0.9,
      isMoving: false,
      isSeated: false,
      chatText: null,
      chatUntilMs: 0,
      emote: null,
      emoteUntilMs: 0,
      poseCooldownSec: 0,
      lastEmoteBondMs: 0,
      pendingSpeech: null,
    };
  });

  const npcById = new Map<TownNpcId, LiveTownNpc>(npcs.map((n) => [n.spec.id, n]));
  const npcObstacleBuf = npcs.map((n) => ({ wx: n.wx, wy: n.wy }));

  function animate(
    nowSec: number,
    dt: number,
    wallNowMs: number,
    reducedMotion: boolean,
    drama: TrafficDramaEvent | null,
    playerX3d?: number,
    playerZ3d?: number,
    quality: WorldGraphicsQuality = "balanced",
    skyPhase: ResolvedSkyPhase = "day",
  ) {
    if (drama) handleNpcDramaReaction(npcs, npcById, drama, wallNowMs);
    const cullR = getNpcCullRadius(quality);
    const cullSq = cullR * cullR;

    aiTickAccumSec += dt;
    if (aiTickAccumSec >= 0.25) {
      stepNpcSocialAi(npcs, npcById, aiState, wallNowMs, aiTickAccumSec, skyPhase);
      aiTickAccumSec = 0;
    }

    for (let i = 0; i < npcs.length; i += 1) {
      const n = npcs[i]!;
      if (n.pendingSpeech && wallNowMs >= n.pendingSpeech.atMs) {
        const p = n.pendingSpeech;
        n.pendingSpeech = null;
        speakNpcNow(n, p.text, wallNowMs, 4500, p.emote, p.faceWx, p.faceWy);
      }
      if (!reducedMotion) stepNpcLocomotion(n, i, nowSec, dt);

      const x3 = to3dX(n.wx);
      const z3 = to3dZ(n.wy);
      const distSq =
        playerX3d !== undefined && playerZ3d !== undefined
          ? (x3 - playerX3d) * (x3 - playerX3d) + (z3 - playerZ3d) * (z3 - playerZ3d)
          : 0;
      const visible = distSq <= cullSq;
      n.rig.root.visible = visible;
      if (!visible) continue;
      n.rig.root.position.set(x3, 0, z3);
      n.rig.root.rotation.y = n.yaw;
      n.proxy.position.set(x3, 0.9, z3);
      if (distSq > 40 * 40) {
        n.poseCooldownSec -= dt;
        if (n.poseCooldownSec > 0) continue;
        n.poseCooldownSec = 0.16;
      } else {
        n.poseCooldownSec = 0;
      }
      npcPoseScratch.isMoving = n.isMoving;
      npcPoseScratch.walkPhase = n.walkPhase;
      npcPoseScratch.isSittingSpot = n.isSeated ? "lounge" : null;
      npcPoseScratch.activeEmote = n.emote && wallNowMs < n.emoteUntilMs ? n.emote : null;
      npcPoseScratch.nowSec = nowSec;
      npcPoseScratch.dt = dt;
      npcPoseScratch.reducedMotion = reducedMotion;
      n.rig.updatePose(npcPoseScratch);
    }
  }

  function initVisibility(playerX3d: number, playerZ3d: number, quality: WorldGraphicsQuality) {
    const cullSq = getNpcCullRadius(quality) ** 2;
    for (const n of npcs) {
      const dx = to3dX(n.wx) - playerX3d;
      const dz = to3dZ(n.wy) - playerZ3d;
      n.rig.root.visible = dx * dx + dz * dz <= cullSq;
    }
  }

  function interactWithNpc(
    npcId: string,
    action: NpcBondActionKind,
    playerWx: number,
    playerWy: number,
    skyPhase: ResolvedSkyPhase,
  ): NpcInteractionResult | null {
    const npc = npcById.get(npcId as TownNpcId);
    if (!npc) return null;
    const nowMs = Date.now();
    const res = recordNpcInteraction(npc.spec.id, action);
    let reply = "";
    let emote: WorldEmoteId = "wave";

    if (action === "gossip") {
      reply = pickNpcGossipLine(npc.spec.id, aiState.scriptCursor++);
      emote = "cheer";
    } else if (action === "hangout") {
      reply = res.leveledUp
        ? `Solid tambay! Officially ${res.nextTier.label} na tayo!`
        : `Sarap tumambay dito sa ${npc.venueLabel}! Balik ka lang anytime!`;
      emote = "dance";
    } else if (action === "treat") {
      reply = res.leveledUp
        ? `Uy ${npc.spec.favoriteTreat.label}?! Salamat — ${res.nextTier.label} na tayo!`
        : `Grabe, paborito ko yung ${npc.spec.favoriteTreat.label}! Thank you intern!`;
      emote = "coffee";
    } else {
      reply = pickTieredNpcLine(npc.spec.id, skyPhase, aiState.scriptCursor++);
    }

    speakNpcNow(npc, reply, nowMs, 5200, emote, playerWx, playerWy);
    playWorldChime(res.leveledUp ? 880 : 720);
    return { reply, xpGained: res.xpGained, leveledUp: res.leveledUp, tierLabel: res.nextTier.label };
  }

  return {
    interactables,
    initVisibility,
    animate,
    appendLabels(out: LabelAnchorData[], wallNowMs: number, playerX3d: number, playerZ3d: number) {
      for (const n of npcs) {
        const x3 = to3dX(n.wx);
        const z3 = to3dZ(n.wy);
        const dist = Math.hypot(x3 - playerX3d, z3 - playerZ3d);
        const hasSpeech = Boolean(n.chatText && wallNowMs < n.chatUntilMs);
        if (!hasSpeech && dist > 11) continue;
        if (hasSpeech && dist > 16) continue;
        out.push({
          id: `npc-${n.spec.id}`,
          worldX: x3,
          worldY: n.isSeated ? 1.56 : 1.84,
          worldZ: z3,
          firstName: n.spec.name,
          avatarUrl: null,
          isSelf: false,
          isOnline: false,
          isClockedIn: false,
          isNpc: true,
          chatText: hasSpeech ? n.chatText : null,
          emote: n.emote && wallNowMs < n.emoteUntilMs ? n.emote : null,
        });
      }
    },
    findNearestNpc(px: number, py: number): NearbyInteractable | null {
      let best: NearbyInteractable | null = null;
      for (const n of npcs) {
        const d = Math.hypot(px - n.wx, py - n.wy);
        if (d <= 88 && (!best || d < best.dist)) {
          best = {
            kind: "npc",
            id: n.spec.id,
            label: `Talk to ${n.spec.name}`,
            hint: `${n.spec.roleTitle} · ${n.mood}`,
            dist: d,
          };
        }
      }
      return best;
    },
    getNpcObstacles() {
      for (let i = 0; i < npcs.length; i += 1) {
        const n = npcs[i]!;
        npcObstacleBuf[i]!.wx = n.wx;
        npcObstacleBuf[i]!.wy = n.wy;
      }
      return npcObstacleBuf;
    },
    getNpcPosition(npcId: string) {
      const n = npcById.get(npcId as TownNpcId);
      return n ? { wx: n.wx, wy: n.wy, name: n.spec.name, roleTitle: n.spec.roleTitle } : null;
    },
    getNpcLiveState(npcId: string) {
      const n = npcById.get(npcId as TownNpcId);
      return n ? buildNpcSnapshot(n, npcs) : null;
    },
    getAllNpcLiveStates() {
      return npcs.map((n) => buildNpcSnapshot(n, npcs));
    },
    talkToNpc(npcId: string, playerWx: number, playerWy: number, skyPhase: ResolvedSkyPhase) {
      interactWithNpc(npcId, "chat", playerWx, playerWy, skyPhase);
      const npc = npcById.get(npcId as TownNpcId);
      if (!npc) return;
      const nowMs = Date.now();
      for (const other of npcs) {
        if (other === npc) continue;
        if (Math.hypot(other.wx - npc.wx, other.wy - npc.wy) < 280) {
          other.pendingSpeech = {
            text: other.spec.ambientLines[aiState.scriptCursor++ % other.spec.ambientLines.length]!,
            emote: "cheer",
            atMs: nowMs + 2300,
            faceWx: playerWx,
            faceWy: playerWy,
          };
          break;
        }
      }
    },
    interactWithNpc,
    onPlayerEmote(emote: WorldEmoteId, playerWx: number, playerWy: number) {
      const nowMs = Date.now();
      for (const n of npcs) {
        if (Math.hypot(n.wx - playerWx, n.wy - playerWy) > 240) continue;
        if (nowMs - n.lastEmoteBondMs < 15_000) continue;
        n.lastEmoteBondMs = nowMs;
        recordNpcInteraction(n.spec.id, "emote");
        const reply =
          emote === "coffee"
            ? "Uy kape vibes! Cheers!"
            : emote === "dance"
              ? "Haha solid moves intern!"
              : emote === "cheer"
                ? "Apir! Good vibes!"
                : "Uy hello! Ingat sa shift!";
        n.pendingSpeech = {
          text: reply,
          emote: emote === "wave" ? "wave" : "cheer",
          atMs: nowMs + 420,
          faceWx: playerWx,
          faceWy: playerWy,
        };
        break;
      }
    },
    handlePlayerChat(text: string, playerWx: number, playerWy: number, skyPhase: ResolvedSkyPhase) {
      const nowMs = Date.now();
      const candidates = npcs
        .map((n) => ({ npc: n, dist: Math.hypot(n.wx - playerWx, n.wy - playerWy) }))
        .filter((e) => e.dist <= 720)
        .sort((a, b) => a.dist - b.dist);
      const first = candidates[0]?.npc;
      if (!first) return;
      recordNpcInteraction(first.spec.id, "chat");
      const r1 = generateNpcReplyToMessage(first.spec.name, first.spec.id, text, skyPhase, aiState.scriptCursor++);
      first.pendingSpeech = { text: r1.text, emote: r1.emote, atMs: nowMs + 650, faceWx: playerWx, faceWy: playerWy };
      const second = candidates[1]?.npc;
      if (second && candidates[1]!.dist <= 440) {
        const r2 = generateNpcReplyToMessage(second.spec.name, second.spec.id, text, skyPhase, aiState.scriptCursor++);
        second.pendingSpeech = { text: r2.text, emote: r2.emote, atMs: nowMs + 2250, faceWx: playerWx, faceWy: playerWy };
      }
    },
    dispose() {
      for (const n of npcs) n.rig.dispose();
      proxyGeo.dispose();
      proxyMat.dispose();
    },
  };
}
