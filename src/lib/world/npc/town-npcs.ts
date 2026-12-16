import type * as THREE from "three";
import type { LabelAnchorData } from "@/lib/world/label-projector";
import type { NearbyInteractable } from "@/lib/world/layout";
import {
  generateNpcReplyToMessage,
  NPC_CONVERSATION_SCRIPTS,
  TOWN_NPC_SPECS,
  type TownNpcId,
  type TownNpcSpec,
} from "@/lib/world/npc/town-npc-dialogs";
import type { TrafficDramaEvent } from "@/lib/world/outdoors/vehicle-traffic";
import { playWorldChime } from "@/lib/world/sfx";
import {
  createThreeAvatarRig,
  type AvatarPoseOptions,
  type AvatarSharedKit,
  type ThreeAvatarRig,
} from "@/lib/world/three-avatar";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import type { ResolvedSkyPhase, WorldEmoteId, WorldGraphicsQuality } from "@/lib/world/types";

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
  return quality === "high" ? 72 : quality === "balanced" ? 56 : quality === "eco" ? 44 : 34;
}

interface LiveTownNpc {
  readonly spec: TownNpcSpec;
  readonly rig: ThreeAvatarRig;
  readonly proxy: THREE.Object3D;
  wx: number;
  wy: number;
  yaw: number;
  targetWx: number;
  targetWy: number;
  idleTimerSec: number;
  walkPhase: number;
  isMoving: boolean;
  chatText: string | null;
  chatUntilMs: number;
  emote: WorldEmoteId | null;
  emoteUntilMs: number;
  poseCooldownSec: number;
  pendingSpeech: {
    text: string;
    emote: WorldEmoteId | null;
    atMs: number;
    faceWx?: number;
    faceWy?: number;
  } | null;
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
  talkToNpc: (npcId: string, playerWx: number, playerWy: number, skyPhase: ResolvedSkyPhase) => void;
  handlePlayerChat: (
    text: string,
    playerWx: number,
    playerWy: number,
    skyPhase: ResolvedSkyPhase,
  ) => void;
  dispose: () => void;
}

/**
 * Spawns and orchestrates 8 living outdoor Philippine town NPCs (Traffic Enforcer,
 * Bayan Terminal Barker, Plaza Regular, Starsbak Coder, Jabili Squad, Basketball Scout,
 * Campfire Guitarist, Gym Runner) with wide random dialogs, NPC-to-NPC conversations,
 * Kamote conflict reactions, and real interactive replies to player chat!
 */
export function buildTownNpcs(
  three: typeof THREE,
  parent: THREE.Object3D,
  avatarKit: AvatarSharedKit,
): TownNpcsHandles {
  const interactables: THREE.Object3D[] = [];
  const proxyMat = new three.MeshBasicMaterial({ visible: false });
  const proxyGeo = new three.BoxGeometry(1.1, 1.8, 1.1);

  const npcs: LiveTownNpc[] = TOWN_NPC_SPECS.map((spec, idx) => {
    const rig = createThreeAvatarRig(three, avatarKit, spec.style, {
      hideBackpack: true,
      staticStyle: true,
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
      targetWx: spec.homeWx,
      targetWy: spec.homeWy,
      idleTimerSec: 2 + (idx % 4) * 1.4,
      walkPhase: idx * 0.9,
      isMoving: false,
      chatText: null,
      chatUntilMs: 0,
      emote: null,
      emoteUntilMs: 0,
      poseCooldownSec: 0,
      pendingSpeech: null,
    };
  });

  const npcById = new Map<TownNpcId, LiveTownNpc>(npcs.map((n) => [n.spec.id, n]));
  const npcObstacleBuf = npcs.map((n) => ({ wx: n.wx, wy: n.wy }));
  let scriptCursor = 0;
  let nextConvoSec = 20;
  let nextMonologueSec = 15;

  function speakNow(
    npc: LiveTownNpc,
    text: string,
    wallNowMs: number,
    durationMs = 4600,
    emote: WorldEmoteId | null = null,
    faceWx?: number,
    faceWy?: number,
  ) {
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
      npc.idleTimerSec = 3.2;
    }
  }

  function handleDramaReaction(drama: TrafficDramaEvent, wallNowMs: number) {
    if (drama.kind === "enforcer-bust" && drama.enforcerLine) {
      const marco = npcById.get("enforcer-marco");
      if (marco) {
        speakNow(marco, drama.enforcerLine, wallNowMs, 4600, "help");
      }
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
    // Nearest bystander NPC comments on a road clash!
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

  function animate(
    nowSec: number,
    dt: number,
    wallNowMs: number,
    reducedMotion: boolean,
    drama: TrafficDramaEvent | null,
    playerX3d?: number,
    playerZ3d?: number,
    quality: WorldGraphicsQuality = "balanced",
  ) {
    if (drama) handleDramaReaction(drama, wallNowMs);
    const cullR = getNpcCullRadius(quality);
    const cullSq = cullR * cullR;

    // 1. Scheduled multi-turn NPC-to-NPC neighborhood conversations
    nextConvoSec -= dt;
    if (nextConvoSec <= 0) {
      nextConvoSec = 48 + (scriptCursor % 4) * 8;
      const sc = NPC_CONVERSATION_SCRIPTS[scriptCursor % NPC_CONVERSATION_SCRIPTS.length]!;
      scriptCursor += 1;
      const a = npcById.get(sc.speakerA);
      const b = npcById.get(sc.speakerB);
      if (a && b && wallNowMs > a.chatUntilMs && wallNowMs > b.chatUntilMs) {
        speakNow(a, sc.lineA, wallNowMs, 3400, "wave", b.wx, b.wy);
        b.pendingSpeech = {
          text: sc.lineB,
          emote: "cheer",
          atMs: wallNowMs + 2150,
          faceWx: a.wx,
          faceWy: a.wy,
        };
        if (sc.followA) {
          a.pendingSpeech = {
            text: sc.followA,
            emote: null,
            atMs: wallNowMs + 4550,
            faceWx: b.wx,
            faceWy: b.wy,
          };
        }
      }
    }

    // 2. Ambient random wide monologues across the island
    nextMonologueSec -= dt;
    if (nextMonologueSec <= 0) {
      nextMonologueSec = 30 + (scriptCursor % 3) * 7;
      const npc = npcs[scriptCursor % npcs.length]!;
      scriptCursor += 1;
      if (wallNowMs > npc.chatUntilMs && !npc.pendingSpeech) {
        const line = npc.spec.ambientLines[scriptCursor % npc.spec.ambientLines.length]!;
        speakNow(npc, line, wallNowMs, 3400);
      }
    }

    // 3. Step gentle NPC patrol movement, facing & avatar pose
    for (let i = 0; i < npcs.length; i += 1) {
      const n = npcs[i]!;
      if (n.pendingSpeech && wallNowMs >= n.pendingSpeech.atMs) {
        const p = n.pendingSpeech;
        n.pendingSpeech = null;
        speakNow(n, p.text, wallNowMs, 4500, p.emote, p.faceWx, p.faceWy);
      }

      if (!reducedMotion) {
        const dx = n.targetWx - n.wx;
        const dy = n.targetWy - n.wy;
        const dist = Math.hypot(dx, dy);
        if (dist > 4) {
          const step = Math.min(dist, 58 * dt);
          n.wx += (dx / dist) * step;
          n.wy += (dy / dist) * step;
          n.isMoving = true;
          n.walkPhase += dt * 7.8;
          const desiredYaw = Math.atan2(dx, dy);
          let diff = desiredYaw - n.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          n.yaw += diff * Math.min(1, dt * 8);
        } else {
          n.isMoving = false;
          n.idleTimerSec -= dt;
          if (n.idleTimerSec <= 0) {
            n.idleTimerSec = 3.5 + ((i * 7 + Math.floor(nowSec)) % 5);
            const ang = ((nowSec * 0.7 + i * 2.1) % (Math.PI * 2));
            const r = n.spec.patrolRadiusPx * (0.45 + ((i * 3 + Math.floor(nowSec)) % 5) * 0.11);
            n.targetWx = n.spec.homeWx + Math.cos(ang) * r;
            n.targetWy = n.spec.homeWy + Math.sin(ang) * r;
          }
        }
      }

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
      const liveEmote = n.emote && wallNowMs < n.emoteUntilMs ? n.emote : null;
      npcPoseScratch.isMoving = n.isMoving;
      npcPoseScratch.walkPhase = n.walkPhase;
      npcPoseScratch.activeEmote = liveEmote;
      npcPoseScratch.nowSec = nowSec;
      npcPoseScratch.dt = dt;
      npcPoseScratch.reducedMotion = reducedMotion;
      n.rig.updatePose(npcPoseScratch);
    }
  }

  function initVisibility(playerX3d: number, playerZ3d: number, quality: WorldGraphicsQuality) {
    const cullR = getNpcCullRadius(quality);
    const cullSq = cullR * cullR;
    for (let i = 0; i < npcs.length; i += 1) {
      const n = npcs[i]!;
      const dx = to3dX(n.wx) - playerX3d;
      const dz = to3dZ(n.wy) - playerZ3d;
      n.rig.root.visible = dx * dx + dz * dz <= cullSq;
    }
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
        // Project speaking NPCs within 16m and quiet nearby NPCs within 11m so screen stays clean
        if (!hasSpeech && dist > 11) continue;
        if (hasSpeech && dist > 16) continue;
        out.push({
          id: `npc-${n.spec.id}`,
          worldX: x3,
          worldY: 1.84,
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
            hint: n.spec.roleTitle,
            dist: d,
          };
        }
      }
      return best;
    },
    getNpcObstacles() {
      for (let i = 0; i < npcs.length; i += 1) {
        const n = npcs[i]!;
        const slot = npcObstacleBuf[i]!;
        slot.wx = n.wx;
        slot.wy = n.wy;
      }
      return npcObstacleBuf;
    },
    getNpcPosition(npcId: string) {
      const n = npcById.get(npcId as TownNpcId);
      return n ? { wx: n.wx, wy: n.wy, name: n.spec.name, roleTitle: n.spec.roleTitle } : null;
    },
    talkToNpc(npcId: string, playerWx: number, playerWy: number, skyPhase: ResolvedSkyPhase) {
      const npc = npcById.get(npcId as TownNpcId);
      if (!npc) return;
      const nowMs = Date.now();
      const baseLine = npc.spec.greetLines[scriptCursor++ % npc.spec.greetLines.length]!;
      const line =
        skyPhase === "night" && scriptCursor % 2 === 0
          ? `OT mode? ${baseLine}`
          : skyPhase === "uwian" && scriptCursor % 2 === 0
            ? `Uwian na! ${baseLine}`
            : baseLine;
      speakNow(npc, line, nowMs, 5200, "wave", playerWx, playerWy);
      playWorldChime(720);

      // If another NPC is within conversation distance, they may chime in!
      for (const other of npcs) {
        if (other === npc) continue;
        if (Math.hypot(other.wx - npc.wx, other.wy - npc.wy) < 280) {
          const chimeLine = other.spec.ambientLines[scriptCursor++ % other.spec.ambientLines.length]!;
          other.pendingSpeech = {
            text: chimeLine,
            emote: "cheer",
            atMs: nowMs + 2300,
            faceWx: playerWx,
            faceWy: playerWy,
          };
          break;
        }
      }
    },
    handlePlayerChat(text: string, playerWx: number, playerWy: number, skyPhase: ResolvedSkyPhase) {
      const nowMs = Date.now();
      // Find up to 2 nearby NPCs within earshot (720px = 18m) who actually answer your message!
      const candidates = npcs
        .map((n) => ({ npc: n, dist: Math.hypot(n.wx - playerWx, n.wy - playerWy) }))
        .filter((e) => e.dist <= 720)
        .sort((a, b) => a.dist - b.dist);

      const first = candidates[0]?.npc;
      if (!first) return;
      const reply1 = generateNpcReplyToMessage(first.spec.name, first.spec.id, text, skyPhase, scriptCursor++);
      first.pendingSpeech = {
        text: reply1.text,
        emote: reply1.emote,
        atMs: nowMs + 650,
        faceWx: playerWx,
        faceWy: playerWy,
      };

      const second = candidates[1]?.npc;
      if (second && candidates[1]!.dist <= 440) {
        const reply2 = generateNpcReplyToMessage(second.spec.name, second.spec.id, text, skyPhase, scriptCursor++);
        second.pendingSpeech = {
          text: reply2.text,
          emote: reply2.emote,
          atMs: nowMs + 2250,
          faceWx: playerWx,
          faceWy: playerWy,
        };
      }
    },
    dispose() {
      for (const n of npcs) n.rig.dispose();
      proxyGeo.dispose();
      proxyMat.dispose();
    },
  };
}
