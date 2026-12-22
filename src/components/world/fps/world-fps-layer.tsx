"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { FpsControlsSheet } from "@/components/world/fps/fps-controls-sheet";
import { FpsHud } from "@/components/world/fps/fps-hud";
import { FpsLobbyModal } from "@/components/world/fps/fps-lobby-modal";
import { useFpsControlSettings } from "@/components/world/fps/use-fps-controls";
import type { WorldCanvasHandle } from "@/components/world/world-office-canvas";
import type { FpsLeaderboardEntry, FpsMatchResultPayload } from "@/lib/world/fps/fps-leaderboard-types";
import type {
  FpsLiveFrame,
  FpsMatchConfig,
  FpsPrimaryWeaponId,
  FpsRealtimeFireEvent,
  FpsRealtimeLeaveEvent,
  FpsRealtimeLobbyEvent,
  FpsRealtimeMoveEvent,
  FpsSecondaryWeaponId,
} from "@/lib/world/fps/fps-types";

interface WorldFpsLayerProps {
  lobbyOpen: boolean;
  onCloseLobby: () => void;
  activeFrame: FpsLiveFrame | null;
  currentUserId: string;
  currentUserName: string;
  canvasHandleRef: RefObject<WorldCanvasHandle | null>;
  sendWorldEvent: (topic: string, data: Record<string, unknown>) => void;
  subscribeWorldEvent: (
    topic: string,
    handler: (payload: Record<string, unknown>) => void,
  ) => () => void;
}

export function WorldFpsLayer({
  lobbyOpen,
  onCloseLobby,
  activeFrame,
  currentUserId,
  currentUserName,
  canvasHandleRef,
  sendWorldEvent,
  subscribeWorldEvent,
}: WorldFpsLayerProps) {
  const [controlsOpen, setControlsOpen] = useState(false);
  const [liveRooms, setLiveRooms] = useState<FpsRealtimeLobbyEvent[]>([]);
  const [leaderboardEntries, setLeaderboardEntries] = useState<FpsLeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [statsSaved, setStatsSaved] = useState(false);
  const [isTouchDevice] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
  });
  const lastConfigRef = useRef<FpsMatchConfig | null>(null);
  const submittedFinishRef = useRef(false);

  const fetchLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    try {
      const res = await fetch("/api/world/fps-leaderboard", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { entries?: FpsLeaderboardEntry[] };
      if (Array.isArray(data.entries)) setLeaderboardEntries(data.entries);
    } catch {
      // Ignore transient network errors
    } finally {
      setLeaderboardLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!lobbyOpen) return;
    let cancelled = false;
    void fetch("/api/world/fps-leaderboard", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { entries?: FpsLeaderboardEntry[] };
        if (!cancelled && Array.isArray(data.entries)) setLeaderboardEntries(data.entries);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [lobbyOpen]);

  // Auto-submit completed match results once to the workspace player leaderboard
  const matchPhase = activeFrame?.phase ?? null;
  useEffect(() => {
    if (matchPhase !== "finished" || !activeFrame) {
      submittedFinishRef.current = false;
      return;
    }
    if (submittedFinishRef.current) return;
    submittedFinishRef.current = true;

    const { self, config, combatants, alphaScore, bravoScore } = activeFrame;
    const sorted = [...combatants].sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);
    const won =
      config.mode === "tdm" || config.ruleset === "elimination"
        ? self.team === "alpha"
          ? alphaScore >= bravoScore
          : bravoScore > alphaScore
        : sorted[0]?.id === self.id;

    const payload: FpsMatchResultPayload = {
      mode: config.mode,
      won,
      kills: self.kills,
      deaths: self.deaths,
      headshots: self.headshots,
      bestStreak: self.bestStreak,
      favoriteWeapon: self.loadout.primary,
    };

    void fetch("/api/world/fps-leaderboard", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as { entries?: FpsLeaderboardEntry[] };
        if (Array.isArray(data.entries)) setLeaderboardEntries(data.entries);
        setStatsSaved(true);
      })
      .catch(() => undefined);
  }, [matchPhase, activeFrame]);

  const syncControlsToEngine = useCallback(
    (next: Parameters<WorldCanvasHandle["setFpsControlSettings"]>[0]) => {
      canvasHandleRef.current?.setFpsControlSettings(next);
    },
    [canvasHandleRef],
  );

  const fpsControls = useFpsControlSettings(syncControlsToEngine);

  // Sync control settings whenever a match starts
  const isActive = Boolean(activeFrame?.active);
  useEffect(() => {
    if (isActive) {
      canvasHandleRef.current?.setFpsControlSettings(fpsControls.settings);
    }
  }, [isActive, canvasHandleRef, fpsControls.settings]);

  // Subscribe to multiplayer FPS lobby + realtime move/fire events
  useEffect(() => {
    const unsubLobby = subscribeWorldEvent("fps_lobby", (raw) => {
      const ev = raw as unknown as FpsRealtimeLobbyEvent;
      if (!ev || ev.type !== "fps_lobby" || !ev.roomId || ev.hostUserId === currentUserId) return;
      setLiveRooms((prev) => {
        const filtered = prev.filter((r) => r.roomId !== ev.roomId);
        return [ev, ...filtered].slice(0, 6);
      });
    });

    const unsubCombat = subscribeWorldEvent("fps_combat", (raw) => {
      const ev = raw as unknown as FpsRealtimeMoveEvent | FpsRealtimeFireEvent | FpsRealtimeLeaveEvent;
      if (!ev || (ev.type !== "fps_move" && ev.type !== "fps_fire" && ev.type !== "fps_leave")) return;
      if (ev.userId === currentUserId) return;
      canvasHandleRef.current?.applyFpsRemoteEvent(ev);
    });

    return () => {
      unsubLobby();
      unsubCombat();
    };
  }, [canvasHandleRef, currentUserId, subscribeWorldEvent]);

  // Periodic lobby heartbeat while hosting an active multiplayer match so late joiners see the room
  const hostRoomId = activeFrame?.active && activeFrame.config.isMultiplayer && activeFrame.config.isHost ? activeFrame.config.roomId : null;
  const hostMode = activeFrame?.config.mode ?? "ffa";
  const hostRuleset = activeFrame?.config.ruleset ?? "deathmatch";
  const hostMapId = activeFrame?.config.mapId ?? "cs_deathmap";
  useEffect(() => {
    if (!hostRoomId) return;
    const emit = () => {
      const lobbyEv: FpsRealtimeLobbyEvent = {
        type: "fps_lobby",
        roomId: hostRoomId,
        hostUserId: currentUserId,
        hostName: currentUserName,
        mode: hostMode,
        ruleset: hostRuleset,
        mapId: hostMapId,
        playerIds: [currentUserId],
        started: true,
      };
      sendWorldEvent("fps_lobby", lobbyEv as unknown as Record<string, unknown>);
    };
    const id = window.setInterval(emit, 4000);
    return () => window.clearInterval(id);
  }, [currentUserId, currentUserName, hostMapId, hostMode, hostRoomId, hostRuleset, sendWorldEvent]);

  const handleDeploy = useCallback(
    (config: FpsMatchConfig) => {
      lastConfigRef.current = config;
      setStatsSaved(false);
      onCloseLobby();
      canvasHandleRef.current?.setFpsControlSettings(fpsControls.settings);
      canvasHandleRef.current?.startFpsMatch(config);
      if (!isTouchDevice) {
        const el = canvasHandleRef.current?.getCanvasElement();
        if (el && typeof el.requestPointerLock === "function") {
          try { el.requestPointerLock(); } catch { /* ignore */ }
        }
      }
    },
    [canvasHandleRef, fpsControls.settings, isTouchDevice, onCloseLobby],
  );

  const handleHostRoom = useCallback(
    (config: FpsMatchConfig) => {
      if (config.roomId) {
        const lobbyEv: FpsRealtimeLobbyEvent = {
          type: "fps_lobby",
          roomId: config.roomId,
          hostUserId: currentUserId,
          hostName: currentUserName,
          mode: config.mode,
          ruleset: config.ruleset,
          mapId: config.mapId ?? "cs_deathmap",
          playerIds: [currentUserId],
          started: true,
        };
        sendWorldEvent("fps_lobby", lobbyEv as unknown as Record<string, unknown>);
      }
      handleDeploy(config);
    },
    [currentUserId, currentUserName, handleDeploy, sendWorldEvent],
  );

  const handleJoinRoom = useCallback(
    (room: FpsRealtimeLobbyEvent, primary: FpsPrimaryWeaponId, secondary: FpsSecondaryWeaponId = "deagle") => {
      handleDeploy({
        mode: room.mode,
        ruleset: room.ruleset,
        mapId: room.mapId ?? "cs_deathmap",
        difficulty: "veteran",
        botCount: room.mode === "1v1" ? 1 : 4,
        targetScore: room.mode === "1v1" ? (room.ruleset === "elimination" ? 7 : 10) : room.mode === "tdm" ? 30 : 20,
        timeLimitSec: room.mode === "1v1" ? 180 : 240,
        loadout: { primary, secondary },
        isMultiplayer: true,
        isHost: false,
        roomId: room.roomId,
      });
    },
    [handleDeploy],
  );

  const handleRequestPointerLock = useCallback(() => {
    const el = canvasHandleRef.current?.getCanvasElement();
    if (el && typeof el.requestPointerLock === "function") {
      try {
        el.requestPointerLock();
      } catch {
        // Ignore pointer lock rejection
      }
    }
  }, [canvasHandleRef]);

  return (
    <>
      <FpsLobbyModal
        open={lobbyOpen && !activeFrame?.active}
        onClose={onCloseLobby}
        onDeploy={handleDeploy}
        onOpenControls={() => setControlsOpen(true)}
        liveRooms={liveRooms}
        onJoinRoom={handleJoinRoom}
        onHostRoom={handleHostRoom}
        leaderboardEntries={leaderboardEntries}
        leaderboardLoading={leaderboardLoading}
        currentUserId={currentUserId}
        onRefreshLeaderboard={() => void fetchLeaderboard()}
      />

      <FpsControlsSheet
        open={controlsOpen}
        onClose={() => setControlsOpen(false)}
        isTouchDevice={isTouchDevice}
        settings={fpsControls.settings}
        onUpdate={fpsControls.updateSettings}
        onUpdateKeybind={fpsControls.updateKeybind}
        onReset={fpsControls.resetDefaults}
      />

      {activeFrame?.active && (
        <FpsHud
          frame={activeFrame}
          isTouchDevice={isTouchDevice}
          controls={fpsControls.settings}
          leaderboardEntries={leaderboardEntries}
          currentUserId={currentUserId}
          statsSaved={statsSaved}
          onUpdateControls={fpsControls.updateSettings}
          onUpdateKeybind={fpsControls.updateKeybind}
          onUpdateMobileSlotOffset={fpsControls.updateMobileSlotOffset}
          onResetControls={fpsControls.resetDefaults}
          onRequestPointerLock={handleRequestPointerLock}
          onBuyItem={(itemId) => canvasHandleRef.current?.buyFpsItem(itemId)}
          onLookDelta={(dx, dy) => canvasHandleRef.current?.pushFpsLookDelta(dx, dy)}
          onControlPatch={(patch) => canvasHandleRef.current?.setFpsControl(patch)}
          onRematch={() => {
            setStatsSaved(false);
            canvasHandleRef.current?.startFpsMatch(lastConfigRef.current ?? activeFrame.config);
          }}
          onExit={() => canvasHandleRef.current?.stopFpsMatch()}
        />
      )}
    </>
  );
}
