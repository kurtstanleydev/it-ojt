"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from "react";
import type { MinimapAvatarMarker } from "@/components/world/world-minimap-avatars";
import type { KartTouchControlPatch } from "@/components/world/world-kart-hud";
import type { WorldCanvasHandle } from "@/components/world/world-office-canvas";
import type { SavedWorldDeskStyle } from "@/lib/preferences/constants";
import { persistUserUiPreferences } from "@/lib/preferences/client";
import type { RacquetLiveFrame, RacquetSport } from "@/lib/world/games/racquet-sim";
import type { WorldGrindEventInput } from "@/lib/world/progression/world-progression";
import { resolveWorldDeskStyle } from "@/lib/world/studio/desk-catalog";
import type {
  WorldActivePanel,
  WorldActivityEntry,
  WorldAvatarState,
  WorldAvatarStyle,
  WorldMemberSnapshot,
  WorldShopInteriorInfo,
} from "@/lib/world/types";
import { getKartTrackSpec } from "@/lib/world/vehicles/kart-gp-tracks";
import type { KartRaceConfig, KartRaceLiveFrame } from "@/lib/world/vehicles/kart-physics";

interface UseWorldExtrasOptions {
  currentUser: WorldMemberSnapshot;
  playerPos: { x: number; y: number };
  selfStyle: WorldAvatarStyle;
  memberById: ReadonlyMap<string, WorldMemberSnapshot>;
  onlineUserIds: readonly string[];
  remoteAvatarsRef: RefObject<Map<string, WorldAvatarState>>;
  shopPeersVersion: number;
  activeShop: WorldShopInteriorInfo | null;
  drawerOpen: boolean;
  canvasHandleRef: RefObject<WorldCanvasHandle | null>;
  setActivePanel: (panel: WorldActivePanel) => void;
  setDrawerOpen: (open: boolean) => void;
  setMembers: Dispatch<SetStateAction<WorldMemberSnapshot[]>>;
  sendWorldEvent: (topic: string, data: Record<string, unknown>) => void;
  subscribeWorldEvent: (
    topic: string,
    handler: (payload: Record<string, unknown>) => void,
  ) => () => void;
  activeRacquet: RacquetSport | null;
  setActiveRacquet: Dispatch<SetStateAction<RacquetSport | null>>;
  setActiveKartFrame: Dispatch<SetStateAction<KartRaceLiveFrame | null>>;
  logSelf: (kind: WorldActivityEntry["kind"], text: string) => void;
  onGrindEvent?: (input: WorldGrindEventInput) => void;
}

export function useWorldExtras({
  currentUser,
  playerPos,
  selfStyle,
  memberById,
  onlineUserIds,
  remoteAvatarsRef,
  shopPeersVersion,
  activeShop,
  drawerOpen,
  canvasHandleRef,
  setActivePanel,
  setDrawerOpen,
  setMembers,
  sendWorldEvent,
  subscribeWorldEvent,
  activeRacquet,
  setActiveRacquet,
  setActiveKartFrame,
  logSelf,
  onGrindEvent,
}: UseWorldExtrasOptions) {
  const [kartPaused, setKartPaused] = useState(false);
  const [kartSetupOpen, setKartSetupOpen] = useState(false);
  const [kartConfig, setKartConfig] = useState<KartRaceConfig>({
    mode: "gp",
    difficulty: "club",
    trackId: "ojt-international",
    kartId: "apex-f1",
  });
  const [remoteMarkers, setRemoteMarkers] = useState<readonly MinimapAvatarMarker[]>([]);
  const deskSaveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const unsub = subscribeWorldEvent("desk_style", (payload) => {
      const uid = typeof payload.userId === "string" ? payload.userId : null;
      const raw = payload.deskStyle;
      if (!uid || uid === currentUser.id || !raw || typeof raw !== "object" || Array.isArray(raw)) return;
      setMembers((prev) =>
        prev.map((m) =>
          m.id === uid
            ? { ...m, deskStyle: resolveWorldDeskStyle(raw as Partial<SavedWorldDeskStyle>, m.deskTier) }
            : m,
        ),
      );
    });
    return () => {
      unsub();
      if (deskSaveTimerRef.current !== null) window.clearTimeout(deskSaveTimerRef.current);
    };
  }, [currentUser.id, setMembers, subscribeWorldEvent]);

  const handleChangeDeskStyle = useCallback(
    (next: SavedWorldDeskStyle) => {
      setMembers((prev) =>
        prev.map((m) => (m.id === currentUser.id ? { ...m, deskStyle: next } : m)),
      );
      if (deskSaveTimerRef.current !== null) window.clearTimeout(deskSaveTimerRef.current);
      deskSaveTimerRef.current = window.setTimeout(() => {
        deskSaveTimerRef.current = null;
        persistUserUiPreferences({ worldDeskStyle: next });
        sendWorldEvent("desk_style", { userId: currentUser.id, deskStyle: next });
      }, 220);
    },
    [currentUser.id, sendWorldEvent, setMembers],
  );

  // Snapshot live remote teammate positions outside render for minimap & City Map avatar pins.
  useEffect(() => {
    const syncRemote = () => {
      const next: MinimapAvatarMarker[] = [];
      for (const r of remoteAvatarsRef.current.values()) {
        if (r.userId === currentUser.id) continue;
        const member = memberById.get(r.userId);
        next.push({
          id: r.userId,
          firstName: r.firstName,
          avatarUrl: member?.avatarUrl ?? null,
          shirtColor: r.style.shirtColor,
          x: r.x,
          y: r.y,
          isSelf: false,
        });
      }
      setRemoteMarkers(next);
    };
    const initId = window.setTimeout(syncRemote, 0);
    if (onlineUserIds.length <= 1 || (activeShop && !drawerOpen)) {
      return () => window.clearTimeout(initId);
    }
    const id = window.setInterval(syncRemote, 1200);
    return () => {
      window.clearTimeout(initId);
      window.clearInterval(id);
    };
  }, [currentUser.id, memberById, onlineUserIds.length, remoteAvatarsRef, shopPeersVersion, activeShop, drawerOpen]);

  const avatarMarkers = useMemo<readonly MinimapAvatarMarker[]>(
    () => [
      {
        id: currentUser.id,
        firstName: currentUser.firstName,
        avatarUrl: currentUser.avatarUrl,
        shirtColor: selfStyle.shirtColor,
        x: playerPos.x,
        y: playerPos.y,
        isSelf: true,
      },
      ...remoteMarkers,
    ],
    [currentUser, selfStyle.shirtColor, playerPos.x, playerPos.y, remoteMarkers],
  );

  const onlineChatMembers = useMemo(
    () => avatarMarkers.map((m) => ({ id: m.id, firstName: m.firstName, x: m.x, y: m.y })),
    [avatarMarkers],
  );

  const handleWalkToMember = useCallback(
    (memberId: string) => {
      const remote = remoteAvatarsRef.current.get(memberId);
      if (remote) {
        canvasHandleRef.current?.walkToPoint(remote.x, remote.y);
      } else {
        canvasHandleRef.current?.focusMemberDesk(memberId);
      }
    },
    [canvasHandleRef, remoteAvatarsRef],
  );

  const handleStartRacquet = useCallback(
    (sport: RacquetSport) => {
      setActivePanel(null);
      setDrawerOpen(false);
      setActiveRacquet(sport);
    },
    [setActivePanel, setActiveRacquet, setDrawerOpen],
  );

  const handleRacquetFrame = useCallback(
    (frame: RacquetLiveFrame | null) => canvasHandleRef.current?.setRacquetFrame(frame),
    [canvasHandleRef],
  );

  const handleRacquetComplete = useCallback(
    (summary: string) => {
      logSelf("shop", summary);
      canvasHandleRef.current?.emote("cheer");
      onGrindEvent?.({
        activity: activeRacquet ?? "badminton",
        won: /\b(won|beat|victory|champ|defeated)\b/i.test(summary),
      });
    },
    [activeRacquet, canvasHandleRef, logSelf, onGrindEvent],
  );

  const handleExitRacquet = useCallback(() => {
    setActiveRacquet(null);
    canvasHandleRef.current?.setRacquetFrame(null);
  }, [canvasHandleRef, setActiveRacquet]);

  const handleStartKarting = useCallback(() => {
    setActivePanel(null);
    setDrawerOpen(false);
    setKartSetupOpen(true);
  }, [setActivePanel, setDrawerOpen]);

  const handleLaunchKartRace = useCallback(
    (config: KartRaceConfig) => {
      setKartConfig(config);
      setKartSetupOpen(false);
      setKartPaused(false);
      canvasHandleRef.current?.startKartRace(config);
      const track = getKartTrackSpec(config.trackId);
      logSelf(
        "shop",
        config.mode === "time-trial"
          ? `started a ${track.shortName} Time Trial`
          : `entered ${track.name} (${config.difficulty === "apex" ? "Apex" : config.difficulty === "pro" ? "Pro GP" : "Club"})`,
      );
    },
    [canvasHandleRef, logSelf],
  );

  const handleChangeKartMode = useCallback(() => {
    setKartPaused(false);
    setActiveKartFrame(null);
    canvasHandleRef.current?.stopKartRace();
    setKartSetupOpen(true);
  }, [canvasHandleRef, setActiveKartFrame]);

  const handleRestartKarting = useCallback(() => {
    setKartPaused(false);
    canvasHandleRef.current?.restartKartRace();
  }, [canvasHandleRef]);

  const handleExitKarting = useCallback(() => {
    setKartPaused(false);
    setKartSetupOpen(false);
    setActiveKartFrame(null);
    canvasHandleRef.current?.stopKartRace();
  }, [canvasHandleRef, setActiveKartFrame]);

  const handleKartControl = useCallback(
    (patch: KartTouchControlPatch) => canvasHandleRef.current?.setKartControl(patch),
    [canvasHandleRef],
  );

  return {
    kartPaused,
    setKartPaused,
    kartSetupOpen,
    setKartSetupOpen,
    kartConfig,
    avatarMarkers,
    onlineChatMembers,
    handleWalkToMember,
    handleStartRacquet,
    handleRacquetFrame,
    handleRacquetComplete,
    handleExitRacquet,
    handleStartKarting,
    handleLaunchKartRace,
    handleChangeKartMode,
    handleRestartKarting,
    handleExitKarting,
    handleKartControl,
    handleChangeDeskStyle,
  };
}
