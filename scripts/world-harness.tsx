import React from "react";
import { createRoot, type Root } from "react-dom/client";
import * as THREE from "three";
import { FullCourtControlsOverlay, FullCourtScorebug } from "@/components/world/world-basketball-fullcourt-hud";
import { BasketballDesktopActionBar, BasketballScorebug } from "@/components/world/world-basketball-scorebug";
import { BasketballStyleDock } from "@/components/world/world-basketball-style-bar";
import { BoxingActiveHud } from "@/components/world/world-boxing-controls";
import { WorldFloatingBottomHud, WorldFloatingTopHud } from "@/components/world/world-hud";
import { WorldKartHud } from "@/components/world/world-kart-hud";
import { WorldLiveChatbox } from "@/components/world/world-live-chatbox";
import { WorldMiniMap } from "@/components/world/world-minimap";
import { WorldRacquetHotbar } from "@/components/world/world-racquet-hotbar";
import { createFullCourtMatch, snapshotFullCourtFrame } from "@/lib/world/basketball/fullcourt-sim";
import { createBasketballMatchState, snapshotBasketballDisplay } from "@/lib/world/basketball/kuroko-engine";
import { KUROKO_STYLES } from "@/lib/world/basketball/kuroko-styles";
import type { WorldPerfTelemetry } from "@/lib/world/engine/dynamic-resolution";
import { createBoxingSim } from "@/lib/world/games/boxing-sim";
import { getWorldUiFxProfile } from "@/lib/world/graphics-profile";
import { createRacquetMatch, snapshotRacquetFrame } from "@/lib/world/games/racquet-sim";
import type { RacquetLiveFrame } from "@/lib/world/games/racquet-types";
import { buildDeskSlots } from "@/lib/world/layout";
import { startThreeOfficeEngine, type World3DEngineInstance, type World3DEngineState } from "@/lib/world/three-engine";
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

function buildBadmFrame(withBubble: boolean, calm = false): RacquetLiveFrame {
  const sim = createRacquetMatch("badminton", "bot", calm ? "casual" : "pro", calm ? "curve" : "slam");
  sim.phase = "rally";
  sim.status = "playing";
  sim.playerScore = calm ? 2 : 6;
  sim.opponentScore = calm ? 3 : 5;
  sim.rallyCount = calm ? 1 : 11;
  sim.tension = calm ? 12 : 78;
  sim.playerStamina = calm ? 92 : 82;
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
  sim.playerJumpY = calm ? 0 : 0.45;
  sim.playerSwing = calm ? 0 : 0.78;
  sim.playerSwingKind = calm ? "drive" : "smash";
  sim.playerCharge = calm ? 0 : 0.62;
  sim.playerBubbleTimer = !calm && withBubble ? 0.65 : 0;
  sim.bubbleCooldown = !calm && withBubble ? 6.2 : 0;
  sim.awakening = calm ? 26 : 100;
  sim.spiritArmed = !calm;
  sim.impactSeq = calm ? 0 : 1;
  sim.timingGrade = calm ? "none" : "perfect";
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

function renderBadmOverlay(frame: RacquetLiveFrame, withBubble: boolean, calm = false): void {
  const uiFx = getWorldUiFxProfile(quality);
  overlayRoot.render(
    React.createElement(WorldRacquetHotbar, {
      activeMode: "bot",
      oppLabel: calm ? "BOT" : "PRO BOT",
      cameraLabel: "Action Cam",
      cameraMode: "dynamic",
      hud: frame,
      uiFx,
      callout: calm
        ? null
        : {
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

function renderBoxingOverlay(): void {
  const uiFx = getWorldUiFxProfile(quality);
  const snap = createBoxingSim({ hostId: "u-verify", hostName: "Kurt", mode: "bot", difficulty: "pro", roundsToWin: 2 });
  snap.status = "fighting";
  snap.blue.hp = 74;
  snap.blue.special = 65;
  snap.red.hp = 52;
  snap.red.special = 100;
  snap.roundTimeLeftSec = 47;
  overlayRoot.render(
    React.createElement(BoxingActiveHud, {
      snap,
      myCorner: "blue",
      isHost: true,
      flashBadge: "COUNTER!",
      uiFx,
      onApplyMoveDir: () => {},
      onPerformMove: () => {},
      onJoinRed: () => {},
      onSparBot: () => {},
      onNextRound: () => {},
      onOpenSetup: () => {},
      onExit: () => {},
    }),
  );
}

function renderHoopsOverlay(): void {
  const uiFx = getWorldUiFxProfile(quality);
  const sim = createBasketballMatchState("aomine");
  sim.playerScore = 12;
  sim.botScore = 9;
  sim.stamina = 78;
  sim.zoneGauge = 64;
  const display = snapshotBasketballDisplay(sim);
  const spec = KUROKO_STYLES[display.styleId];
  overlayRoot.render(
    React.createElement(
      React.Fragment,
      null,
      React.createElement(BasketballScorebug, {
        display,
        uiFx,
        onCycleStyle: () => {},
        onToggleCam: () => {},
        onOpenMenu: () => {},
        onExit: () => {},
      }),
      React.createElement(
        "div",
        { className: "pointer-events-none absolute inset-x-4 bottom-4 z-30 flex items-end justify-between gap-4" },
        React.createElement(BasketballStyleDock, {
          display,
          accentHex: spec.accentHex,
          uiFx,
          onSelectStyle: () => {},
          onEnterZone: () => {},
        }),
        React.createElement(BasketballDesktopActionBar, {
          display,
          accentHex: spec.accentHex,
          uiFx,
          onCrossoverOrSteal: () => {},
          onPumpFake: () => {},
          onPrimaryDown: () => {},
          onPrimaryUp: () => {},
          onEnterZone: () => {},
        }),
      ),
    ),
  );
}

function renderFullCourtOverlay(): void {
  const uiFx = getWorldUiFxProfile(quality);
  const sim = createFullCourtMatch("3v3", "solo", "u-verify", "Kurt");
  sim.blueScore = 10;
  sim.redScore = 8;
  const frame = snapshotFullCourtFrame(sim);
  overlayRoot.render(
    React.createElement(
      React.Fragment,
      null,
      React.createElement(FullCourtScorebug, {
        frame,
        uiFx,
        mode: "solo",
        onOpenMenu: () => {},
        onExit: () => {},
      }),
      React.createElement(FullCourtControlsOverlay, {
        frame,
        uiFx,
        onStickChange: () => {},
        onShootDown: () => {},
        onShootUp: () => {},
        onPassOrSwitch: () => {},
        onDriveDown: () => {},
        onDriveUp: () => {},
      }),
    ),
  );
}

function renderRoamOverlay(): void {
  overlayRoot.render(
    React.createElement(
      React.Fragment,
      null,
      React.createElement(WorldFloatingTopHud, {
        onlineCount: 4,
        fpsReadout: null,
        skyMood: "day",
        cameraMode: "follow",
        soundscape: "off",
        focusSecondsLeft: null,
        drawerOpen: false,
        hasUnreadActivity: false,
        isFullView: false,
        isLandscapeMode: false,
        onCycleSkyMood: () => {},
        onCycleCamera: () => {},
        onCycleSoundscape: () => {},
        onToggleFocusTimer: () => {},
        onToggleFullView: () => {},
        onToggleLandscapeView: () => {},
        onOpenTeam: () => {},
        onToggleDrawer: () => {},
      }),
      React.createElement(
        "div",
        { className: "pointer-events-auto absolute top-[46px] right-2.5 z-20" },
        React.createElement(WorldMiniMap, {
          playerPos: { x: -640, y: 1780 },
          hidden: false,
          graphicsQuality: quality,
          onWalkToPoint: () => {},
          onOpenFullMap: () => {},
        }),
      ),
      React.createElement(WorldLiveChatbox, {
        activity: [],
        onlineMembers: [{ id: "u-verify", firstName: "Kurt" }],
        currentUserName: "Kurt",
        graphicsQuality: quality,
        onSendChat: () => {},
      }),
      React.createElement(WorldFloatingBottomHud, {
        isSitting: false,
        onEmote: () => {},
        onToggleSit: () => {},
      }),
    ),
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
    const calm = presetId === "badm-calm";
    const withBubble = presetId === "badm-desktop" || presetId === "badm-potato";
    const frame = buildBadmFrame(withBubble, calm);
    const seed: RacquetLiveFrame = { ...frame, playerSwing: 0, impactSeq: 0 };
    engine.handle.setRacquetFrame(seed);
    renderBadmOverlay(frame, withBubble, calm);
    await waitFrames(1);
    engine.handle.setRacquetFrame(frame);
    await waitFrames(2);
    return;
  }

  if (presetId === "boxing-desktop") {
    activeModeKind = "island";
    engine.handle.resetCamera();
    engine.handle.teleportToZone("gym");
    renderBoxingOverlay();
    await waitFrames(2);
    return;
  }

  if (presetId === "hoops-desktop" || presetId === "fullcourt-desktop") {
    activeModeKind = "island";
    engine.handle.resetCamera();
    engine.handle.teleportToZone("basketball-court");
    if (presetId === "hoops-desktop") renderHoopsOverlay();
    else renderFullCourtOverlay();
    await waitFrames(2);
    return;
  }

  if (presetId === "roam-desktop") {
    activeModeKind = "island";
    engine.handle.resetCamera();
    engine.handle.teleportToZone("fountain");
    renderRoamOverlay();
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

  if (presetId.startsWith("sky-")) {
    activeModeKind = "badm";
    const mood = presetId === "sky-dawn" ? "dawn" : presetId === "sky-uwian" ? "uwian" : presetId === "sky-night" ? "night" : "day";
    engine.updateState({ ...baseEngineState, skyMood: mood });
    const frame = buildBadmFrame(false, true);
    engine.handle.setRacquetFrame(frame);
    overlayRoot.render(null);
    await waitFrames(2);
    return;
  }

  activeModeKind = "island";
  engine.updateState({ ...baseEngineState, skyMood: "day" });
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

const baseEngineState: World3DEngineState = {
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
};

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
  initialState: baseEngineState,
});

window.__worldHarness = {
  isReady: () => engineReady,
  getPerf: () => latestPerf,
  applyPreset,
};
