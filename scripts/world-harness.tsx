import React from "react";
import { createRoot, type Root } from "react-dom/client";
import * as THREE from "three";
import { WorldKartHud } from "@/components/world/world-kart-hud";
import { WorldRacquetHotbar } from "@/components/world/world-racquet-hotbar";
import type { WorldPerfTelemetry } from "@/lib/world/engine/dynamic-resolution";
import { getWorldUiFxProfile } from "@/lib/world/graphics-profile";
import { createRacquetMatch, snapshotRacquetFrame } from "@/lib/world/games/racquet-sim";
import type { RacquetLiveFrame } from "@/lib/world/games/racquet-types";
import { buildDeskSlots } from "@/lib/world/layout";
import { startThreeOfficeEngine, type World3DEngineInstance } from "@/lib/world/three-engine";
import type { WorldAvatarState, WorldGraphicsQuality, WorldMemberSnapshot } from "@/lib/world/types";
import type { KartTrackId } from "@/lib/world/vehicles/kart-gp-tracks";
import { createKartRaceState, snapshotKartRaceFrame } from "@/lib/world/vehicles/kart-physics";

declare global {
  interface Window {
    __worldHarness?: {
      isReady: () => boolean;
      getPerf: () => WorldPerfTelemetry | null;
      applyPreset: (presetId: string, compact?: boolean) => Promise<void>;
    };
  }
}

const params = new URLSearchParams(window.location.search);
const quality = (params.get("quality") as WorldGraphicsQuality | null) ?? "high";
const spawnX = Number(params.get("x") ?? "-640");
const spawnY = Number(params.get("y") ?? "1780");
const initZoom = Number(params.get("zoom") ?? "0");

const members: WorldMemberSnapshot[] = [
  {
    id: "u-verify",
    fullName: "Kurt Stanley",
    firstName: "Kurt",
    avatarUrl: null,
    headline: "Full-Stack Intern",
    role: "admin",
    totalRenderedHours: 320,
    requiredHours: 486,
    percentComplete: 66,
    deskTier: 3,
    shiftStatus: "clocked_in",
    todayTimeIn: "08:00",
    todayTimeOut: null,
    todayBreakMinutes: 60,
    todayDayStatus: "regular",
    todayRenderedHours: 4,
    todaySummary: "",
    loggedDaysCount: 40,
    preferredDeskIndex: 0,
    worldStyle: {
      genderStyle: "masculine",
      shirtColor: "#2563EB",
      skinColor: "#F1C27D",
      accessory: "headphones",
    },
  },
];

const desks = buildDeskSlots(members);
const memberById = new Map(members.map((m) => [m.id, m]));
const stage = document.getElementById("stage") as HTMLDivElement;
const labels = document.getElementById("labels") as HTMLDivElement;
const overlayRoot: Root = createRoot(document.getElementById("overlay") as HTMLDivElement);
const remoteAvatarsRef = { current: new Map<string, WorldAvatarState>() };

let latestPerf: WorldPerfTelemetry | null = null;
let engineReady = false;
let engine: World3DEngineInstance | null = null;
let activeModeKind: "island" | "badm" | "kart" = "island";

function waitFrames(count: number): Promise<void> {
  return new Promise((resolve) => {
    let left = Math.max(1, count);
    const tick = () => {
      left -= 1;
      if (left <= 0) resolve();
      else window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
  });
}

function buildBadmFrame(withBubble: boolean): RacquetLiveFrame {
  const sim = createRacquetMatch("badminton", "bot", "pro", "slam");
  sim.phase = "rally";
  sim.status = "playing";
  sim.playerScore = 6;
  sim.opponentScore = 5;
  sim.rallyCount = 11;
  sim.tension = 78;
  sim.playerStamina = 82;
  sim.playerX = 0.25;
  sim.playerZ = 3.9;
  sim.opponentX = -1.1;
  sim.opponentZ = -5.2;
  sim.ballX = 0.4;
  sim.ballY = 2.35;
  sim.ballZ = 2.9;
  sim.ballVx = -2.4;
  sim.ballVy = 1.2;
  sim.ballVz = -12.2;
  sim.targetX = -1.8;
  sim.targetZ = -5.8;
  sim.playerAimX = -1.8;
  sim.playerAimZ = -6.2;
  sim.playerJumpY = 0.45;
  sim.playerSwing = 0.78;
  sim.playerSwingKind = "smash";
  sim.playerCharge = 0.62;
  sim.playerBubbleTimer = withBubble ? 0.65 : 0;
  sim.bubbleCooldown = withBubble ? 6.2 : 0;
  sim.awakening = 100;
  sim.spiritArmed = true;
  sim.impactSeq = 1;
  sim.timingGrade = "perfect";
  return snapshotRacquetFrame(sim, undefined, "player", "dynamic");
}

function renderKartOverlay(trackId: KartTrackId, compact: boolean): void {
  const st = createKartRaceState({ mode: "gp", difficulty: "apex", trackId });
  st.status = "racing";
  st.lap = 1;
  st.totalRaceSec = 14.2;
  st.speedKph = 112;
  st.heldItem = "nitro";
  st.itemLockSeq = 1;
  st.nextItem = "shield";
  st.nextItemLockSeq = 1;
  const kf = snapshotKartRaceFrame(st);
  overlayRoot.render(
    React.createElement(WorldKartHud, {
      frame: kf,
      paused: false,
      isCompactLandscape: compact,
      graphicsQuality: quality,
      onSetPaused: () => {},
      onRestart: () => {},
      onExit: () => {},
      onKartControl: () => {},
    }),
  );
}

function renderBadmOverlay(frame: RacquetLiveFrame, withBubble: boolean): void {
  const uiFx = getWorldUiFxProfile(quality);
  overlayRoot.render(
    React.createElement(WorldRacquetHotbar, {
      activeMode: "bot",
      oppLabel: "PRO BOT",
      cameraLabel: "Action Cam",
      cameraMode: "dynamic",
      hud: frame,
      uiFx,
      callout: {
        seq: 1,
        text: withBubble ? "BUBBLE GUARD!" : "JUMP SPIKE!",
        tone: "cyan",
        grade: "perfect",
      },
      padKnob: { x: 0.3, z: -0.25 },
      padRef: { current: null },
      onCycleCamera: () => {},
      onOpenMenu: () => {},
      onExit: () => {},
      onFireShot: () => {},
      onFireJump: () => {},
      onFireDash: () => {},
      onFireSpirit: () => {},
      onFireAwaken: () => {},
      onFireBubble: () => {},
      onFireEmote: () => {},
      onStartCharge: () => {},
      onReleaseCharge: () => {},
      onCancelCharge: () => {},
      onPadDown: () => {},
      onPadMove: () => {},
      onPadReset: () => {},
    }),
  );
}

async function applyPreset(presetId: string, compact = false): Promise<void> {
  if (!engine) return;
  if (activeModeKind === "kart") {
    engine.handle.stopKartRace();
  }
  if (activeModeKind === "badm") {
    engine.handle.setRacquetFrame(null);
  }
  overlayRoot.render(null);

  if (presetId.startsWith("badm")) {
    activeModeKind = "badm";
    const withBubble = presetId === "badm-desktop" || presetId === "badm-potato";
    const frame = buildBadmFrame(withBubble);
    const seed: RacquetLiveFrame = { ...frame, playerSwing: 0, impactSeq: 0 };
    engine.handle.setRacquetFrame(seed);
    renderBadmOverlay(frame, withBubble);
    await waitFrames(1);
    engine.handle.setRacquetFrame(frame);
    await waitFrames(2);
    return;
  }

  if (presetId.startsWith("kart-")) {
    activeModeKind = "kart";
    const trackId: KartTrackId = presetId.includes("mayon")
      ? "mayon-volcano-caldera"
      : presetId.includes("bgc")
        ? "bgc-neon-midnight"
        : "ojt-international";
    engine.handle.startKartRace({ mode: "gp", difficulty: "apex", trackId });
    renderKartOverlay(trackId, compact);
    await waitFrames(2);
    return;
  }

  activeModeKind = "island";
  engine.handle.resetCamera();
  if (presetId === "island-jabili") {
    engine.handle.teleportToZone("jabili");
    engine.handle.zoomBy(-3);
  } else if (presetId === "island-plaza") {
    engine.handle.teleportToZone("fountain");
    engine.handle.zoomBy(-2);
  } else if (presetId === "island-town" || presetId === "island-potato") {
    engine.handle.teleportToZone("jeepney-stop");
    engine.handle.zoomBy(-3);
  } else if (presetId.startsWith("zone:")) {
    engine.handle.teleportToZone(presetId.slice(5));
    engine.handle.zoomBy(-3);
  } else if (initZoom !== 0) {
    engine.handle.zoomBy(initZoom);
  }
  await waitFrames(2);
}

engine = startThreeOfficeEngine({
  three: THREE,
  container: stage,
  labelsHost: labels,
  currentUser: members[0]!,
  initialSpawn: {
    x: Number.isFinite(spawnX) ? spawnX : -640,
    y: Number.isFinite(spawnY) ? spawnY : 1780,
  },
  remoteAvatarsRef,
  initialState: {
    members,
    desks,
    memberById,
    corkboardCount: 2,
    unreadNotificationsCount: 0,
    pendingReviewCount: 0,
    isAdmin: true,
    isModalOpen: false,
    skyMood: "day",
    soundscape: "off",
    cameraMode: "follow",
    renderSettings: { fpsCap: 60, quality, showFps: false, autoQuality: false },
    isDarkUi: true,
    selfStyle: {
      genderStyle: "masculine",
      shirtColor: "#2563EB",
      skinColor: "#F1C27D",
      accessory: "headphones",
    },
    onReady: () => {
      engineReady = true;
    },
    onPerfSample: (t) => {
      latestPerf = t;
    },
    onBroadcastMove: () => {},
    onNearbyChange: () => {},
    onInteract: () => {},
    onSittingChange: () => {},
  },
});

window.__worldHarness = {
  isReady: () => engineReady,
  getPerf: () => latestPerf,
  applyPreset,
};
