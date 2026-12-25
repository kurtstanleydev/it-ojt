"use client";

import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStoreExperience } from "@/components/world/use-store-experience";
import { useWorldActions } from "@/components/world/use-world-actions";
import { useWorldControlSettings } from "@/components/world/use-world-control-settings";
import { useWorldExtras } from "@/components/world/use-world-extras";
import { useWorldChallenges, type ChallengeGameId } from "@/components/world/use-world-challenges";
import { useWorldProgression } from "@/components/world/use-world-progression";
import { WorldGrindLayer } from "@/components/world/world-grind-modal";
import { useWorldRealtime, type WorldShiftBroadcast } from "@/components/world/use-world-realtime";
import { useWorldOnboarding, useWorldViewport } from "@/components/world/use-world-viewport";
import {
  applyShiftUpdateToMembers, createFallbackWorldMember, deriveWorldStats, useWorldSessionEffects,
} from "@/components/world/use-world-session";
import { WorldFloatingBottomHud, WorldFloatingTopHud } from "@/components/world/world-hud";
import { countUnreadChatEntries } from "@/components/world/world-live-chatbox";
import { WorldOfficeCanvas, type WorldCanvasHandle } from "@/components/world/world-office-canvas";
import { WorldActiveModal, WorldViewportControls } from "@/components/world/world-overlays";
import type { WorldMenuTab } from "@/components/world/world-roster-drawer";
import { WorldShopInteriorHud } from "@/components/world/world-shop-interior-hud";
import { WorldStoreOverlay } from "@/components/world/world-store-overlay";
import type { FullCourtLiveFrame } from "@/lib/world/basketball/fullcourt-types";
import type { BasketballLivePose, BasketballShotLaunch } from "@/lib/world/basketball/kuroko-types";
import { snapshotBoxingPose, type BoxingLivePose, type BoxingSimState } from "@/lib/world/games/boxing-sim";
import type { RacquetSport } from "@/lib/world/games/racquet-sim";
import type { FpsLiveFrame, FpsRealtimeFireEvent, FpsRealtimeLeaveEvent, FpsRealtimeMoveEvent } from "@/lib/world/fps/fps-types";
import type { KartRaceLiveFrame } from "@/lib/world/vehicles/kart-physics";
import { buildDeskSlots, STUDIO_OX, STUDIO_OY, type NearbyInteractable } from "@/lib/world/layout";
import { playWorldChime } from "@/lib/world/sfx";
import type {
  GymMinigameId, GymWorkoutLiveState, WorldActivePanel, WorldActivityEntry, WorldAvatarActivity, WorldCameraMode,
  WorldCorkboardPost, WorldEmoteId, WorldInitialData, WorldMemberSnapshot, WorldMotoMontageState,
  WorldShopInteriorInfo, WorldSkyMood, WorldSoundscape, WorldVehicleHudState, WorldZoneId,
} from "@/lib/world/types";

const SKY_ORDER: readonly WorldSkyMood[] = ["live", "dawn", "day", "uwian", "night"];
const CAMERA_ORDER: readonly WorldCameraMode[] = ["follow", "close", "first-person", "orbit"];
const SOUND_ORDER: readonly WorldSoundscape[] = ["lofi", "rain", "campfire", "off"];

const WorldOnboardingOverlay = dynamic(() => import("@/components/world/world-onboarding-overlay").then((m) => m.WorldOnboardingOverlay), { ssr: false });
const WorldVehicleHud = dynamic(() => import("@/components/world/world-vehicle-hud").then((m) => m.WorldVehicleHud), { ssr: false });
const WorldMotoMontageOverlay = dynamic(() => import("@/components/world/world-moto-montage-overlay").then((m) => m.WorldMotoMontageOverlay), { ssr: false });
const WorldFpsLayer = dynamic(() => import("@/components/world/fps/world-fps-layer").then((m) => m.WorldFpsLayer), { ssr: false });

interface WorldWorkspaceProps {
  initialData: WorldInitialData;
}

export function WorldWorkspace({ initialData }: WorldWorkspaceProps) {
  const { resolvedTheme } = useTheme();
  const isDarkUi = resolvedTheme === "dark";

  const [members, setMembers] = useState(initialData.members);
  const [corkboardPosts, setCorkboardPosts] = useState(initialData.corkboardPosts);
  const [weeklyReflection, setWeeklyReflection] = useState(initialData.weeklyReflection);
  const [notifications, setNotifications] = useState(initialData.initialNotifications);

  const memberById = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);
  const desks = useMemo(() => buildDeskSlots(members), [members]);
  const stats = useMemo(() => deriveWorldStats(initialData.stats, members), [initialData.stats, members]);
  const currentUser: WorldMemberSnapshot = useMemo(
    () => memberById.get(initialData.currentUserId) ?? createFallbackWorldMember(initialData.currentUserId),
    [memberById, initialData.currentUserId],
  );
  const initialSpawn = useMemo(() => {
    const myDesk = buildDeskSlots(initialData.members).find((d) => d.memberId === initialData.currentUserId);
    return myDesk ? { x: myDesk.interactX, y: myDesk.interactY } : { x: 876 + STUDIO_OX, y: 472 + STUDIO_OY };
  }, [initialData.members, initialData.currentUserId]);

  const [skyMood, setSkyMood] = useState<WorldSkyMood>("live");
  const [cameraMode, setCameraMode] = useState<WorldCameraMode>("follow");
  const [soundscape, setSoundscape] = useState<WorldSoundscape>("lofi");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [controlsEditorOpen, setControlsEditorOpen] = useState(false);
  const [menuTab, setMenuTab] = useState<WorldMenuTab>("map");
  const [settingsSubTab, setSettingsSubTab] = useState<"graphics" | "display" | "controls" | "shortcuts">("graphics");
  const [hasUnreadActivity, setHasUnreadActivity] = useState(false);
  const [activePanel, setActivePanel] = useState<WorldActivePanel>(null);
  const [activeShop, setActiveShop] = useState<WorldShopInteriorInfo | null>(null);
  const [activeGymMinigame, setActiveGymMinigame] = useState<GymMinigameId | null>(null);
  const [activeBoxing, setActiveBoxing] = useState(false);
  const [activeBasketball, setActiveBasketball] = useState(false);
  const [activeRacquet, setActiveRacquet] = useState<RacquetSport | null>(null);
  const [activeKartFrame, setActiveKartFrame] = useState<KartRaceLiveFrame | null>(null);
  const [activeFpsFrame, setActiveFpsFrame] = useState<FpsLiveFrame | null>(null);
  const [fpsLobbyOpen, setFpsLobbyOpen] = useState(false);
  const [activeVehicle, setActiveVehicle] = useState<WorldVehicleHudState | null>(null);
  const [motoMontage, setMotoMontage] = useState<WorldMotoMontageState | null>(null);
  const [nearby, setNearby] = useState<NearbyInteractable | null>(null);
  const [isSitting, setIsSitting] = useState(false);
  const [coffeeCups, setCoffeeCups] = useState(3);
  const [wishCount, setWishCount] = useState(2);
  const [fpsReadout, setFpsReadout] = useState<number | null>(null);
  const [playerPos, setPlayerPos] = useState(initialSpawn);
  const [activity, setActivity] = useState<WorldActivityEntry[]>([]);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [mobileChatSeenId, setMobileChatSeenId] = useState<string | null>(null);

  const worldRootRef = useRef<HTMLDivElement | null>(null);
  const canvasHandleRef = useRef<WorldCanvasHandle | null>(null);
  const chatInputRef = useRef<HTMLInputElement | null>(null);
  const coffeeRef = useRef(coffeeCups);
  const drawerOpenRef = useRef(drawerOpen);
  const menuTabRef = useRef(menuTab);
  const activeShopRef = useRef(activeShop);
  const playerPosRef = useRef(initialSpawn);
  const deliveryPosRef = useRef<(pos: { x: number; y: number }) => void>(() => {});
  const viewport = useWorldViewport(worldRootRef);
  const controls = useWorldControlSettings(initialData.initialWorldControlSettings);

  useEffect(() => {
    coffeeRef.current = coffeeCups; drawerOpenRef.current = drawerOpen; menuTabRef.current = menuTab; activeShopRef.current = activeShop;
  }, [coffeeCups, drawerOpen, menuTab, activeShop]);

  const handlePlayerPosChange = useCallback((pos: { x: number; y: number }) => {
    playerPosRef.current = pos;
    deliveryPosRef.current(pos);
    const miniMapVisible = !activeShopRef.current && typeof window !== "undefined" && window.innerWidth >= 768 && window.innerHeight > 540;
    if (drawerOpenRef.current || miniMapVisible) setPlayerPos(pos);
  }, []);

  const registerHandle = useCallback((handle: WorldCanvasHandle | null) => { canvasHandleRef.current = handle; }, []);
  const pushActivity = useCallback((entry: WorldActivityEntry) => {
    setActivity((prev) => [entry, ...prev].slice(0, 30));
    if (!(drawerOpenRef.current && menuTabRef.current === "log")) setHasUnreadActivity(true);
  }, []);
  const logSelf = useCallback(
    (kind: WorldActivityEntry["kind"], text: string) => pushActivity({ id: `${Date.now()}-${kind}`, authorName: currentUser.firstName, text, kind, timestampMs: Date.now() }),
    [currentUser.firstName, pushActivity],
  );

  const handleRemoteCorkPost = useCallback((post: WorldCorkboardPost) => setCorkboardPosts((prev) => (prev.some((p) => p.id === post.id) ? prev : [post, ...prev].slice(0, 12))), []);
  const handleRemoteCorkDelete = useCallback((postId: string) => setCorkboardPosts((prev) => prev.filter((p) => p.id !== postId)), []);
  const handleRemoteShiftUpdate = useCallback((payload: WorldShiftBroadcast) => setMembers((prev) => applyShiftUpdateToMembers(prev, payload.userId, payload)), []);
  const handleRemoteCoffeeBrew = useCallback(() => { setCoffeeCups((c) => c + 1); canvasHandleRef.current?.spawnCoffeeSteamBurst(); }, []);
  const handleRemoteWish = useCallback(() => { setWishCount((w) => w + 1); canvasHandleRef.current?.triggerPondSplash(); }, []);
  const handleSyncStateReceived = useCallback((payload: { coffeeCups: number }) => { if (payload.coffeeCups > coffeeRef.current) setCoffeeCups(payload.coffeeCups); }, []);
  const getLocalSyncPayload = useCallback(() => ({ coffeeCups: coffeeRef.current }), []);
  const getSelfLiveSnapshot = useCallback(() => canvasHandleRef.current?.getLiveBroadcastSnapshot() ?? null, []);

  const emoteBridgeRef = useRef<(emote: WorldEmoteId) => void>(() => {});
  const closePanel = useCallback(() => setActivePanel(null), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const handleChangeMenuTab = useCallback((tab: WorldMenuTab) => { setMenuTab(tab); if (tab === "log") setHasUnreadActivity(false); }, []);
  const handleToggleDrawer = useCallback(() => setDrawerOpen((prev) => {
    if (!prev) { setPlayerPos(playerPosRef.current); if (menuTabRef.current === "log") setHasUnreadActivity(false); }
    return !prev;
  }), []);
  const handleOpenMapTab = useCallback(() => { setPlayerPos(playerPosRef.current); setMenuTab("map"); setDrawerOpen(true); }, []);
  const handleOpenTeamTab = useCallback(() => {
    if (drawerOpenRef.current && menuTabRef.current === "team") { setDrawerOpen(false); return; }
    setPlayerPos(playerPosRef.current); setMenuTab("team"); setDrawerOpen(true);
  }, []);
  const handleCycleSkyMood = useCallback(() => setSkyMood((prev) => SKY_ORDER[(SKY_ORDER.indexOf(prev) + 1) % SKY_ORDER.length]!), []);
  const handleCycleCamera = useCallback(() => setCameraMode((prev) => CAMERA_ORDER[(CAMERA_ORDER.indexOf(prev) + 1) % CAMERA_ORDER.length]!), []);
  const handleCycleSoundscape = useCallback(() => setSoundscape((prev) => SOUND_ORDER[(SOUND_ORDER.indexOf(prev) + 1) % SOUND_ORDER.length]!), []);
  const handleAvatarSay = useCallback((text: string) => { canvasHandleRef.current?.say(text); }, []);
  const handleSpeedTrapLog = useCallback((text: string) => { logSelf("shop", text); }, [logSelf]);
  const progression = useWorldProgression({ currentUserId: currentUser.id, hasLocalShiftToday: currentUser.shiftStatus === "clocked_in" || currentUser.shiftStatus === "completed", initialPos: initialSpawn, activeKartFrame, activeFpsFrame, onAvatarSay: handleAvatarSay, onSpeedTrapLog: handleSpeedTrapLog });
  useEffect(() => { deliveryPosRef.current = progression.delivery.handlePlayerPos; }, [progression.delivery.handlePlayerPos]);
  const handlePlayroomWin = useCallback((game: "uno" | "ttt") => { logSelf("shop", `won a Playroom ${game === "uno" ? "UNO" : "Tic-Tac-Toe"} match`); canvasHandleRef.current?.emote("cheer"); progression.recordActivity({ activity: game, won: true }); }, [logSelf, progression]);
  const handleFocusComplete = useCallback(() => { canvasHandleRef.current?.emote("cheer"); canvasHandleRef.current?.say("Focus sprint complete!"); }, []);
  const handleShortcutEmote = useCallback((emote: WorldEmoteId) => emoteBridgeRef.current(emote), []);
  const handleToggleFirstPerson = useCallback(() => setCameraMode((prev) => (prev === "first-person" ? "follow" : "first-person")), []);

  const exitShopBridgeRef = useRef<() => void>(() => {});
  const handleExitShopBridge = useCallback(() => exitShopBridgeRef.current(), []);
  const storeOverlayRef = useRef(false);

  const session = useWorldSessionEffects({
    userId: currentUser.id, graduated: currentUser.percentComplete >= 100,
    initialWorldStyle: initialData.initialWorldStyle, initialWorldRenderSettings: initialData.initialWorldRenderSettings,
    soundscape, activePanel, activeShop,
    activeMinigame: activeGymMinigame !== null || activeBoxing || activeBasketball || activeRacquet !== null || activeKartFrame !== null || activeFpsFrame !== null,
    isRidingVehicle: activeVehicle !== null, drawerOpenRef, storeOverlayRef, chatInputRef,
    onClosePanel: closePanel, onCloseDrawer: closeDrawer, onToggleDrawer: handleToggleDrawer,
    onRequestExitShop: handleExitShopBridge, onEmote: handleShortcutEmote,
    onToggleFirstPerson: handleToggleFirstPerson, onToggleFullView: viewport.toggleFullView, onFocusComplete: handleFocusComplete,
  });

  const { enterShopWithTransition, exitShopWithTransition, handleEngineFpsSample } = session;
  const onFpsSample = useCallback((fps: number) => handleEngineFpsSample(fps, setFpsReadout), [handleEngineFpsSample]);

  const handleRequestExitShop = useCallback(() => {
    setActivePanel(null); setActiveGymMinigame(null); setActiveBoxing(false);
    exitShopWithTransition(() => canvasHandleRef.current?.exitShop());
  }, [exitShopWithTransition]);

  const handleGymPoseUpdate = useCallback((pose: GymWorkoutLiveState) => canvasHandleRef.current?.setGymWorkoutPose(pose), []);
  const handleBoxingPoseUpdate = useCallback((pose: BoxingLivePose | null) => canvasHandleRef.current?.setBoxingPose(pose), []);
  const handleExitGymMinigame = useCallback(() => { setActiveGymMinigame(null); canvasHandleRef.current?.finishGymWorkout(); }, []);
  const handleStartBoxing = useCallback(() => { setActivePanel(null); setActiveGymMinigame(null); setActiveBoxing(true); }, []);
  const handleExitBoxing = useCallback(() => { setActiveBoxing(false); canvasHandleRef.current?.setBoxingPose(null); canvasHandleRef.current?.finishGymWorkout(); }, []);
  const handleBoxingComplete = useCallback((summary: string) => { logSelf("shop", summary); canvasHandleRef.current?.emote("cheer"); progression.recordActivity({ activity: "boxing", won: /\b(won|ko|victory|champ|beat|defeated)\b/i.test(summary) }); }, [logSelf, progression]);
  const handleStartBasketball = useCallback(() => { setActivePanel(null); setDrawerOpen(false); setActiveBasketball(true); }, []);
  const handleBasketballPoseUpdate = useCallback((pose: BasketballLivePose) => canvasHandleRef.current?.setBasketballPose(pose), []);
  const handleFullCourtFrame = useCallback((frame: FullCourtLiveFrame | null) => canvasHandleRef.current?.setFullCourtFrame(frame), []);
  const handleBasketballLaunchShot = useCallback((shot: BasketballShotLaunch) => canvasHandleRef.current?.launchKurokoShot(shot), []);
  const handleBasketballCallout = useCallback((text: string) => canvasHandleRef.current?.say(text), []);
  const handleStartFps = useCallback(() => setFpsLobbyOpen(true), []);
  const handleExitBasketball = useCallback(() => { setActiveBasketball(false); canvasHandleRef.current?.finishBasketballMatch(); }, []);
  useEffect(() => { exitShopBridgeRef.current = handleRequestExitShop; }, [handleRequestExitShop]);

  const realtime = useWorldRealtime({
    currentUser, initialPos: initialSpawn, selfStyle: session.selfStyle, memberById,
    getLocalSyncPayload, getSelfLiveSnapshot,
    onRemoteCorkPost: handleRemoteCorkPost, onRemoteCorkDelete: handleRemoteCorkDelete,
    onRemoteShiftUpdate: handleRemoteShiftUpdate, onRemoteCoffeeBrew: handleRemoteCoffeeBrew,
    onRemoteWish: handleRemoteWish, onSyncStateReceived: handleSyncStateReceived, onActivity: pushActivity,
  });

  const storeExp = useStoreExperience({
    activeShop, canvasHandleRef, onStartBoxingRing: handleStartBoxing,
    onBroadcastChat: realtime.broadcastChat, onBroadcastEmote: realtime.broadcastEmote,
    onBroadcastShopAction: realtime.broadcastShopAction, onLogSelf: logSelf,
  });
  const isStoreBusy = storeExp.activeModal !== null || storeExp.isPhotoOpMode;
  useEffect(() => { storeOverlayRef.current = isStoreBusy; }, [isStoreBusy]);

  const extras = useWorldExtras({
    currentUser, playerPos, selfStyle: session.selfStyle, memberById,
    onlineUserIds: realtime.onlineUserIds, remoteAvatarsRef: realtime.remoteAvatarsRef,
    shopPeersVersion: realtime.shopPeersVersion, activeShop, drawerOpen,
    canvasHandleRef, setActivePanel, setDrawerOpen, setMembers,
    sendWorldEvent: realtime.sendWorldEvent, subscribeWorldEvent: realtime.subscribeWorldEvent,
    activeRacquet, setActiveRacquet, setActiveKartFrame, logSelf, onGrindEvent: progression.recordActivity,
  });

  const actions = useWorldActions({
    currentUser, activeShop, soundscape, chatInputRef, canvasHandleRef,
    focusSecondsLeft: session.focusSecondsLeft, setFocusSecondsLeft: session.setFocusSecondsLeft,
    saveStyle: session.saveStyle, enterShopWithTransition, setMembers, setCorkboardPosts, setActivePanel,
    onStartBasketball: handleStartBasketball, onStartRacquet: extras.handleStartRacquet, onStartKarting: extras.handleStartKarting, onStartFps: handleStartFps,
    setCoffeeCups, setWishCount, handleOpenShopCounter: storeExp.handleOpenShopCounter,
    broadcastChat: realtime.broadcastChat, broadcastEmote: realtime.broadcastEmote,
    broadcastStyle: realtime.broadcastStyle, broadcastShopAction: realtime.broadcastShopAction,
    broadcastShiftUpdate: realtime.broadcastShiftUpdate, broadcastCorkPost: realtime.broadcastCorkPost,
    broadcastCorkDelete: realtime.broadcastCorkDelete, broadcastCoffeeBrew: realtime.broadcastCoffeeBrew,
    broadcastWish: realtime.broadcastWish, logSelf, onGrindEvent: progression.recordActivity,
  });

  useEffect(() => { emoteBridgeRef.current = actions.handleTriggerEmote; }, [actions.handleTriggerEmote]);
  const handleLaunchChallengeGame = useCallback((game: ChallengeGameId) => { setDrawerOpen(false); progression.setModalOpen(false); setActivePanel(null); if (game === "badminton") extras.handleStartRacquet("badminton"); else if (game === "kart") extras.handleStartKarting(); else if (game === "basketball") handleStartBasketball(); else if (game === "boxing") { if (activeShopRef.current?.shopId === "gym") handleStartBoxing(); else enterShopWithTransition("gym", () => { void canvasHandleRef.current?.enterShop("gym"); }); } }, [enterShopWithTransition, extras, handleStartBasketball, handleStartBoxing, progression]);
  const challenges = useWorldChallenges({ currentUserId: currentUser.id, currentUserName: currentUser.firstName, sendWorldEvent: realtime.sendWorldEvent, subscribeWorldEvent: realtime.subscribeWorldEvent, onLaunchGame: handleLaunchChallengeGame, onLogSelf: logSelf });
  const handleDispatchStoreDelivery = useCallback((vendorId: "jabili" | "starsbak" | "seven-evelyn" | "gym") => { handleRequestExitShop(); progression.delivery.startDelivery(vendorId); }, [handleRequestExitShop, progression.delivery]);

  const runOutdoors = useCallback((action: (h: WorldCanvasHandle) => void) => {
    if (activeShopRef.current) { exitShopWithTransition(() => { const h = canvasHandleRef.current; if (h) { h.exitShop(); action(h); } }); return; }
    if (canvasHandleRef.current) action(canvasHandleRef.current);
  }, [exitShopWithTransition]);
  const handleWalkToDesk = useCallback((memberId: string) => runOutdoors((h) => h.focusMemberDesk(memberId)), [runOutdoors]);
  const handleWalkToZone = useCallback((zoneId: WorldZoneId) => runOutdoors((h) => h.walkToZone(zoneId)), [runOutdoors]);
  const handleWalkToPoint = useCallback((wx: number, wy: number) => canvasHandleRef.current?.walkToPoint(wx, wy), []);
  const handleToggleSit = useCallback(() => (activeShopRef.current && isSitting ? canvasHandleRef.current?.toggleSitAtMyDesk() : runOutdoors((h) => h.toggleSitAtMyDesk())), [isSitting, runOutdoors]);
  const handleWalkInterior = useCallback((stationId: string) => canvasHandleRef.current?.walkToInteriorStation(stationId), []);
  const handleFinishOnboardingSpawn = useCallback((deskIndex: number) => { canvasHandleRef.current?.spawnAtDeskIndex(deskIndex); canvasHandleRef.current?.emote("wave"); }, []);

  const onboarding = useWorldOnboarding({
    userId: currentUser.id, initialOnboardedAt: initialData.worldOnboardedAt, desks, selfStyle: session.selfStyle,
    setMembers, sendWorldEvent: realtime.sendWorldEvent, subscribeWorldEvent: realtime.subscribeWorldEvent,
    onFinishSpawn: handleFinishOnboardingSpawn,
  });

  const handleMobileChatOpenChange = useCallback((open: boolean) => { setMobileChatOpen(open); setMobileChatSeenId(activity[0]?.id ?? null); }, [activity]);
  const unreadMobileChat = mobileChatOpen ? 0 : countUnreadChatEntries(activity, mobileChatSeenId, currentUser.firstName);
  const isMontageActive = Boolean(motoMontage?.active);
  const isKartRacing = activeKartFrame !== null;
  const isFpsActive = activeFpsFrame !== null;
  const { sendWorldEvent } = realtime;
  const handleFpsRealtimeSend = useCallback((ev: FpsRealtimeMoveEvent | FpsRealtimeFireEvent | FpsRealtimeLeaveEvent) => { sendWorldEvent("fps_combat", ev as unknown as Record<string, unknown>); }, [sendWorldEvent]);
  const anyOverlayOpen = onboarding.open || drawerOpen || controlsEditorOpen || progression.modalOpen || activePanel !== null || activeGymMinigame !== null || activeBoxing || activeBasketball || activeRacquet !== null || extras.kartPaused || (extras.kartSetupOpen && !isKartRacing) || fpsLobbyOpen || isFpsActive || isStoreBusy;
  const isBackgroundOccluded = drawerOpen || onboarding.open || activePanel?.kind === "playroom-uno" || activePanel?.kind === "playroom-ttt";
  const selfActivity: WorldAvatarActivity | null = activeBoxing ? "boxing" : activeGymMinigame ? "workout" : activeBasketball ? "basketball" : activeRacquet ?? (isKartRacing ? "karting" : activePanel?.kind === "playroom-uno" ? "uno" : activePanel?.kind === "playroom-ttt" ? "ttt" : storeExp.activeModal ? "kiosk" : null);
  const shopMateNames = useMemo(() => {
    if (!activeShop) return [];
    void realtime.shopPeersVersion;
    const names: string[] = [];
    for (const r of realtime.remoteAvatarsRef.current.values()) if (r.activeShopId === activeShop.shopId) names.push(r.firstName);
    return names;
  }, [activeShop, realtime.remoteAvatarsRef, realtime.shopPeersVersion]);

  const { subscribeWorldEvent } = realtime;
  useEffect(() => {
    if (activeShop?.shopId !== "gym" || activeBoxing) return;
    let clearId: number | null = null;
    let spectatedMatchId: string | null = null;
    const unsub = subscribeWorldEvent("moby_boxing", (data) => {
      if (data.kind === "leave") {
        const leaveMatchId = typeof data.matchId === "string" ? data.matchId : null;
        if (!leaveMatchId || !spectatedMatchId || leaveMatchId === spectatedMatchId) {
          spectatedMatchId = null; canvasHandleRef.current?.setBoxingPose(null);
        }
        return;
      }
      if (data.kind !== "state" || !data.state || typeof data.state !== "object") return;
      const st = data.state as BoxingSimState;
      spectatedMatchId = st.status === "lobby" ? null : st.matchId;
      canvasHandleRef.current?.setBoxingPose(st.status === "lobby" ? null : snapshotBoxingPose(st, true));
      if (clearId !== null) window.clearTimeout(clearId);
      clearId = window.setTimeout(() => { spectatedMatchId = null; canvasHandleRef.current?.setBoxingPose(null); clearId = null; }, 3200);
    });
    return () => { unsub(); if (clearId !== null) window.clearTimeout(clearId); canvasHandleRef.current?.setBoxingPose(null); };
  }, [activeShop?.shopId, activeBoxing, subscribeWorldEvent]);

  return (
    <div
      ref={worldRootRef}
      onContextMenu={(e) => { const t = e.target as HTMLElement | null; if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return; e.preventDefault(); }}
      className={viewport.isFullView ? "world-viewport fixed inset-0 z-50 h-[100dvh] w-[100dvw] overflow-hidden bg-surface" : "world-viewport relative h-[calc(100dvh-7.75rem)] min-h-[360px] w-full overflow-hidden bg-surface md:h-[100dvh] [@media(max-height:540px)_and_(orientation:landscape)]:h-[100dvh] [@media(max-height:540px)_and_(orientation:landscape)]:min-h-[240px]"}
    >
      {viewport.showRotateHint || session.autoDowngradeNotice ? (
        <div className="pointer-events-none absolute top-14 right-3 left-3 z-40 flex justify-center">
          <button type="button" onClick={session.autoDowngradeNotice ? session.dismissAutoDowngradeNotice : viewport.dismissRotateHint} className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-primary/40 bg-surface/96 px-3.5 py-1.5 font-mono text-[11px] font-semibold text-foreground shadow-[var(--shadow-popover)]">
            <span>{session.autoDowngradeNotice ?? "Rotate device sideways for full landscape view"}</span>
            <span className="text-muted-foreground">×</span>
          </button>
        </div>
      ) : null}
      <WorldOfficeCanvas
        currentUser={currentUser} members={members} desks={desks} memberById={memberById}
        corkboardCount={corkboardPosts.length} unreadNotificationsCount={notifications.unreadCount}
        pendingReviewCount={stats.pendingReviewCount} isAdmin={initialData.isAdmin}
        isModalOpen={anyOverlayOpen} isBackgroundOccluded={isBackgroundOccluded} isOnboarding={onboarding.open} skyMood={skyMood} soundscape={soundscape} cameraMode={cameraMode}
        renderSettings={session.renderSettings} isDarkUi={isDarkUi} selfStyle={session.selfStyle} selfActivity={selfActivity}
        remoteAvatarsRef={realtime.remoteAvatarsRef} initialSpawn={initialSpawn}
        graphicsReady={session.graphicsReady} detectedGraphics={session.detectedGraphics}
        onFpsSample={onFpsSample} onShopInteriorChange={setActiveShop}
        onRequestExitShop={handleRequestExitShop} onRequestPeerSync={realtime.requestPeerSync} onStartGymMinigame={setActiveGymMinigame}
        onStoreStationAction={storeExp.handleStationAction} onInteriorSeatChange={storeExp.handleInteriorSeatChange}
        onBroadcastMove={realtime.broadcastMove} onNearbyChange={setNearby}
        onInteract={actions.handleInteract} onSittingChange={setIsSitting}
        onVehicleChange={setActiveVehicle} onMotoMontageChange={setMotoMontage} onKartRaceChange={setActiveKartFrame} onFpsFrameChange={setActiveFpsFrame} onFpsRealtimeSend={handleFpsRealtimeSend} onPlayerPosChange={handlePlayerPosChange}
        onToggleFirstPerson={handleToggleFirstPerson} onRegisterHandle={registerHandle}
      />

      {!activeBoxing && !isFpsActive ? (
        <WorldShopInteriorHud activeShop={activeShop} shopMateNames={shopMateNames} graphicsQuality={session.renderSettings.quality} transitionPhase={session.shopTransition.phase} transitionTarget={session.shopTransition.targetId} transitionLabel={session.shopTransition.label} onOpenCounter={actions.handleOpenCounter} onExitShop={handleRequestExitShop} />
      ) : null}

      <WorldStoreOverlay store={storeExp} firstName={currentUser.firstName} graphicsQuality={session.renderSettings.quality} pesos={progression.profile.pesos} activeBuff={progression.profile.activeBuff} busyAction={progression.busyAction} onBuyStoreBuff={progression.buyItem} onDispatchStoreDelivery={handleDispatchStoreDelivery} onWalkToStation={handleWalkInterior} onStandUp={handleToggleSit} />

      {!activeBasketball && !activeBoxing && !activeRacquet && !isKartRacing && !isFpsActive && !extras.kartSetupOpen && !isMontageActive ? (
        <WorldFloatingTopHud onlineCount={realtime.onlineCount} fpsReadout={session.renderSettings.showFps ? fpsReadout : null} skyMood={skyMood} cameraMode={cameraMode} soundscape={soundscape} focusSecondsLeft={session.focusSecondsLeft} drawerOpen={drawerOpen} isInShop={activeShop !== null} hasUnreadActivity={hasUnreadActivity || notifications.unreadCount > 0 || (initialData.isAdmin && stats.pendingReviewCount > 0)} isFullView={viewport.isFullView} isLandscapeMode={viewport.isLandscapeMode} isCompactLandscape={viewport.isCompactLandscape} onCycleSkyMood={handleCycleSkyMood} onCycleCamera={handleCycleCamera} onResetCamera={() => canvasHandleRef.current?.resetCamera()} onCycleSoundscape={handleCycleSoundscape} onSelectSoundscape={setSoundscape} onToggleFocusTimer={actions.handleToggleFocusTimer} onToggleFullView={viewport.toggleFullView} onToggleLandscapeView={viewport.toggleLandscapeView} onOpenMap={handleOpenMapTab} onOpenTeam={handleOpenTeamTab} onToggleDrawer={handleToggleDrawer} grindSummary={{ pesos: progression.profile.pesos, level: progression.levelState.level, winStreak: progression.profile.winStreak, readyCount: progression.readyBountiesCount }} onOpenGrind={() => progression.setModalOpen(true)} />
      ) : null}
      <WorldGrindLayer progression={progression} challenges={challenges} onlineUserIds={realtime.onlineUserIds} hideDeliveryHud={activeShop !== null || anyOverlayOpen || isMontageActive || isKartRacing || isFpsActive || activeBasketball || activeBoxing || activeRacquet !== null} />

      <WorldViewportControls
        nearby={storeExp.isSeated || storeExp.isPhotoOpMode || activePanel?.kind === "npc" ? null : nearby} playerPos={playerPos} avatarMarkers={extras.avatarMarkers} onlineChatMembers={extras.onlineChatMembers} isInShop={activeShop !== null}
        drawerOpen={drawerOpen} menuTab={menuTab} initialSettingsTab={settingsSubTab}
        hideMobileControls={anyOverlayOpen || mobileChatOpen || isMontageActive || isKartRacing || activeVehicle?.kind === "motorcycle"}
        hideMiniMap={anyOverlayOpen || isMontageActive || isKartRacing}
        hideCameraControls={activeVehicle?.kind === "motorcycle"}
        chatInputRef={chatInputRef}
        mobileChatOpen={mobileChatOpen && !anyOverlayOpen && !isMontageActive && !isKartRacing && activeVehicle?.kind !== "motorcycle"}
        onMobileChatOpenChange={handleMobileChatOpenChange}
        onOpenFullMap={handleOpenMapTab}
        activeGymMinigame={activeGymMinigame} activeBoxing={activeBoxing} activeBasketball={activeBasketball}
        activeRacquet={activeRacquet} activeKartFrame={activeKartFrame} kartPaused={extras.kartPaused}
        kartSetupOpen={extras.kartSetupOpen} kartConfig={extras.kartConfig}
        members={members} onlineUserIds={realtime.onlineUserIds}
        currentUserId={currentUser.id} currentUserName={currentUser.firstName}
        sendWorldEvent={realtime.sendWorldEvent} subscribeWorldEvent={realtime.subscribeWorldEvent}
        isAdmin={initialData.isAdmin}
        unreadNotificationsCount={notifications.unreadCount} pendingReviewCount={stats.pendingReviewCount}
        hasUnreadActivity={hasUnreadActivity} clockText={session.clockText}
        focusSecondsLeft={session.focusSecondsLeft} skyMood={skyMood} cameraMode={cameraMode}
        soundscape={soundscape} selfStyle={session.selfStyle}
        renderSettings={session.renderSettings} controlSettings={controls.controlSettings}
        controlSaveStatus={controls.controlSaveStatus} controlsEditorOpen={controlsEditorOpen}
        hasUnsavedRenderChanges={session.hasUnsavedRenderChanges}
        renderSaveStatus={session.renderSaveStatus} detectedGraphics={session.detectedGraphics}
        isFullView={viewport.isFullView} isLandscapeMode={viewport.isLandscapeMode}
        isCompactLandscape={viewport.isCompactLandscape} activity={activity}
        onChangeMenuTab={handleChangeMenuTab} onSelectSkyMood={setSkyMood}
        onSelectCamera={setCameraMode} onSelectSoundscape={setSoundscape}
        onZoom={(delta) => canvasHandleRef.current?.zoomBy(delta)}
        onResetCamera={() => canvasHandleRef.current?.resetCamera()}
        onJump={() => canvasHandleRef.current?.jump()}
        onVirtualMove={(dx, dy) => canvasHandleRef.current?.setVirtualMove(dx, dy)}
        onTriggerNearby={() => canvasHandleRef.current?.triggerNearbyInteract()}
        onChangeStyle={actions.handleChangeStyle} onChangeRenderSettings={session.previewRenderSettings}
        onSaveRenderSettings={() => session.saveRenderSettings()} onRevertRenderSettings={session.revertRenderSettings}
        onChangeControlSettings={controls.saveControlSettings} onResetControlSettings={controls.resetControlSettings}
        onOpenControlsEditor={() => { setSettingsSubTab("controls"); setDrawerOpen(false); setControlsEditorOpen(true); }}
        onCloseControlsEditor={() => { setControlsEditorOpen(false); setSettingsSubTab("controls"); setMenuTab("prefs"); setDrawerOpen(true); }}
        onToggleFullView={viewport.toggleFullView} onToggleLandscapeView={viewport.toggleLandscapeView}
        onWalkToDesk={handleWalkToDesk} onWalkToZone={handleWalkToZone} onWalkToPoint={handleWalkToPoint}
        onOpenPanel={setActivePanel} onToggleFocusTimer={actions.handleToggleFocusTimer}
        onSnapPostcard={() => canvasHandleRef.current?.capturePostcard(initialData.workspaceName)}
        onOpenOnboarding={onboarding.reopen}
        onGymPoseUpdate={handleGymPoseUpdate} onGymMinigameComplete={actions.handleGymMinigameComplete}
        onExitGymMinigame={handleExitGymMinigame}
        onBoxingPoseUpdate={handleBoxingPoseUpdate} onBoxingComplete={handleBoxingComplete} onExitBoxing={handleExitBoxing}
        onBasketballPoseUpdate={handleBasketballPoseUpdate} onFullCourtFrame={handleFullCourtFrame}
        onBasketballLaunchShot={handleBasketballLaunchShot}
        onBasketballCallout={handleBasketballCallout}
        onBasketballComplete={actions.handleBasketballComplete}
        onExitBasketball={handleExitBasketball} onRacquetFrame={extras.handleRacquetFrame}
        onRacquetComplete={extras.handleRacquetComplete} onExitRacquet={extras.handleExitRacquet}
        onSetKartPaused={extras.setKartPaused} onKartLaunch={extras.handleLaunchKartRace}
        onKartCloseSetup={() => extras.setKartSetupOpen(false)} onKartChangeMode={extras.handleChangeKartMode}
        onKartRestart={extras.handleRestartKarting} onKartExit={extras.handleExitKarting} onKartControl={extras.handleKartControl}
        onSendChat={actions.handleSendChat} onWalkToMember={extras.handleWalkToMember} onCloseDrawer={closeDrawer}
      />

      {activeVehicle && !activeShop && !anyOverlayOpen && !isMontageActive ? (
        <WorldVehicleHud
          vehicle={activeVehicle} cameraMode={cameraMode} isCompactLandscape={viewport.isCompactLandscape}
          graphicsQuality={session.renderSettings.quality} controlSettings={controls.controlSettings}
          onSelectJeepStop={(dest) => canvasHandleRef.current?.setJeepneyDestination(dest)}
          onCycleJeepLivery={() => canvasHandleRef.current?.cycleJeepneyLivery()}
          onHonk={() => canvasHandleRef.current?.honkVehicle()} onDismount={() => canvasHandleRef.current?.dismountVehicle()}
          onSetDriveMode={(mode) => canvasHandleRef.current?.setVehicleDriveMode(mode)}
          onShiftGear={(delta) => canvasHandleRef.current?.shiftVehicleGear(delta)}
          onToggleShiftAssist={() => canvasHandleRef.current?.toggleVehicleShiftAssist()}
          onToggleFeature={() => canvasHandleRef.current?.toggleVehicleFeature()}
          onToggleSignal={(dir) => canvasHandleRef.current?.toggleVehicleSignal(dir)}
          onToggleHighBeam={() => canvasHandleRef.current?.toggleVehicleHighBeam()}
          onTogglePov={handleToggleFirstPerson} onToggleMontage={() => canvasHandleRef.current?.toggleMotoMontage()}
          onMotoControl={(patch) => canvasHandleRef.current?.setMotoControl(patch)}
        />
      ) : null}

      {motoMontage?.active ? (
        <WorldMotoMontageOverlay
          montage={motoMontage} graphicsQuality={session.renderSettings.quality} isCompactLandscape={viewport.isCompactLandscape}
          getCanvasElement={() => canvasHandleRef.current?.getCanvasElement() ?? null}
          onNextCut={() => canvasHandleRef.current?.nextMotoMontageShot()}
          onToggleMute={() => canvasHandleRef.current?.toggleMotoMontageMute()}
          onExit={() => canvasHandleRef.current?.stopMotoMontage()}
        />
      ) : null}

      {!anyOverlayOpen && !isMontageActive && !isKartRacing && !storeExp.isPhotoOpMode && !(activeVehicle?.kind === "motorcycle" && (cameraMode === "first-person" || viewport.isCompactLandscape)) ? (
        <div className={activeVehicle?.kind === "motorcycle" ? "hidden [@media(hover:hover)_and_(pointer:fine)]:block" : undefined}>
          <WorldFloatingBottomHud
            isSitting={isSitting}
            mobileChatOpen={mobileChatOpen}
            unreadChatCount={unreadMobileChat}
            onToggleMobileChat={() => handleMobileChatOpenChange(!mobileChatOpen)}
            onEmote={actions.handleTriggerEmote} onToggleSit={handleToggleSit}
          />
        </div>
      ) : null}

      {onboarding.open ? (
        <WorldOnboardingOverlay
          workspaceName={initialData.workspaceName} currentUserId={currentUser.id}
          desks={desks} memberById={memberById} selectedDeskIndex={onboarding.selectedDeskIndex}
          selfStyle={session.selfStyle} renderSettings={session.renderSettings}
          detectedGraphics={session.detectedGraphics} isCompactLandscape={viewport.isCompactLandscape}
          isFirstVisit={onboarding.isFirstVisit} onSelectDesk={onboarding.selectDesk}
          onChangeStyle={actions.handleChangeStyle} onChangeRenderSettings={session.saveRenderSettings}
          onComplete={onboarding.complete}
        />
      ) : null}

      <WorldActiveModal
        activePanel={activePanel} initialData={initialData} members={members} stats={stats}
        memberById={memberById} currentUserId={currentUser.id} currentUserFirstName={currentUser.firstName}
        isSitting={isSitting} corkboardPosts={corkboardPosts} weeklyReflection={weeklyReflection}
        notifications={notifications} onlineCount={realtime.onlineCount} coffeeCups={coffeeCups}
        wishCount={wishCount} soundscape={soundscape} skyMood={skyMood} graphicsQuality={session.renderSettings.quality} onToggleSit={handleToggleSit}
        getNpcLiveStates={() => canvasHandleRef.current?.getNpcLiveStates() ?? []}
        onInteractNpc={(npcId, action) => { const res = canvasHandleRef.current?.interactNpc(npcId, action) ?? null; if (res) progression.recordActivity({ activity: "npc", won: true }); if (res?.leveledUp) logSelf("note", `reached ${res.tierLabel} friendship!`); return res; }}
        onWalkToPoint={(wx, wy) => canvasHandleRef.current?.walkToPoint(wx, wy)}
        onSitCampfire={() => canvasHandleRef.current?.sitAtCampfire()}
        onToastMarshmallow={() => { setActivePanel(null); canvasHandleRef.current?.playItemShowcase("marshmallow", "present"); canvasHandleRef.current?.say("Toasting marshmallows!"); realtime.broadcastEmote("cheer"); realtime.broadcastChat("Toasting marshmallows!"); }}
        onEnableCampfireAudio={() => setSoundscape("campfire")}
        onTossCoin={actions.handleTossCoin} onShuttleRide={actions.handleShuttleRide}
        onMountBike={actions.handleMountBike} onShopAction={actions.handleShopAction}
        onWalkToInteriorStation={handleWalkInterior}
        onWaveAt={(member) => { actions.handleTriggerEmote("wave"); canvasHandleRef.current?.say(`Hey ${member.firstName}!`); realtime.broadcastChat(`Hey ${member.firstName}!`); }}
        onWalkToDesk={handleWalkToDesk} onDailyLogUpdated={actions.handleDailyLogUpdated}
        onChangeDeskStyle={extras.handleChangeDeskStyle}
        onDeskShowcaseChange={(opts) => canvasHandleRef.current?.setDeskShowcase(opts)}
        onBoopDesk={(id) => canvasHandleRef.current?.boopMemberDesk(id)}
        onPostCreated={actions.handleCorkPostCreated} onPostDeleted={actions.handleCorkPostDeleted}
        onReflectionSaved={(next) => { setWeeklyReflection(next); logSelf("note", "saved weekly reflection"); playWorldChime(740); }}
        onNotificationsUpdated={setNotifications} onBrewCoffee={actions.handleBrewCoffee}
        onBrewMatcha={actions.handleBrewMatcha} onPlayroomWin={handlePlayroomWin}
        peryaPesos={progression.profile.pesos} onPlayPeryaBet={progression.playPeryaBet}
        sendWorldEvent={realtime.sendWorldEvent} subscribeWorldEvent={realtime.subscribeWorldEvent}
        onClose={closePanel}
      />
      {(fpsLobbyOpen || isFpsActive) && (
        <WorldFpsLayer lobbyOpen={fpsLobbyOpen} onCloseLobby={() => setFpsLobbyOpen(false)} activeFrame={activeFpsFrame} currentUserId={currentUser.id} currentUserName={currentUser.firstName} canvasHandleRef={canvasHandleRef} sendWorldEvent={realtime.sendWorldEvent} subscribeWorldEvent={realtime.subscribeWorldEvent} />
      )}
    </div>
  );
}
