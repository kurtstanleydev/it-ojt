"use client";

import { useTheme } from "next-themes";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useStoreExperience } from "@/components/world/use-store-experience";
import { useWorldRealtime, type WorldShiftBroadcast } from "@/components/world/use-world-realtime";
import { applyShiftUpdateToMembers, createFallbackWorldMember, deriveWorldStats, useWorldSessionEffects } from "@/components/world/use-world-session";
import type { DeskLogUpdatePayload } from "@/components/world/world-desk-panel";
import { WorldFloatingBottomHud, WorldFloatingTopHud } from "@/components/world/world-hud";
import { WorldOfficeCanvas, type WorldCanvasHandle } from "@/components/world/world-office-canvas";
import { resolveInteractPanel, WorldActiveModal, WorldViewportControls } from "@/components/world/world-overlays";
import type { WorldMenuTab } from "@/components/world/world-roster-drawer";
import { WorldShopInteriorHud } from "@/components/world/world-shop-interior-hud";
import type { WorldShopActionPayload } from "@/components/world/world-shop-panel";
import { WorldStoreOverlay } from "@/components/world/world-store-overlay";
import type { GymMinigameResult } from "@/lib/world/gym-minigames";
import { buildDeskSlots, isShopZoneId, STUDIO_OX, STUDIO_OY, type NearbyInteractable } from "@/lib/world/layout";
import { playCoffeeBrewSfx, playCoinSplashSfx, playWorldChime } from "@/lib/world/sfx";
import type { GymMinigameId, GymWorkoutLiveState, WorldActivePanel, WorldActivityEntry, WorldAvatarStyle, WorldCameraMode, WorldCorkboardPost, WorldEmoteId, WorldInitialData, WorldMemberSnapshot, WorldShopInteriorInfo, WorldSkyMood, WorldSoundscape, WorldZoneId } from "@/lib/world/types";

const SKY_ORDER: readonly WorldSkyMood[] = ["live", "dawn", "day", "uwian", "night"];
const CAMERA_ORDER: readonly WorldCameraMode[] = ["follow", "close", "first-person", "orbit"];
const SOUND_ORDER: readonly WorldSoundscape[] = ["off", "rain", "campfire", "lofi"];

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
  const [soundscape, setSoundscape] = useState<WorldSoundscape>("off");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuTab, setMenuTab] = useState<WorldMenuTab>("map");
  const [hasUnreadActivity, setHasUnreadActivity] = useState(false);
  const [activePanel, setActivePanel] = useState<WorldActivePanel>(null);
  const [activeShop, setActiveShop] = useState<WorldShopInteriorInfo | null>(null);
  const [activeGymMinigame, setActiveGymMinigame] = useState<GymMinigameId | null>(null);
  const [nearby, setNearby] = useState<NearbyInteractable | null>(null);
  const [isSitting, setIsSitting] = useState(false);
  const [chatDraft, setChatDraft] = useState("");
  const [coffeeCups, setCoffeeCups] = useState(3);
  const [wishCount, setWishCount] = useState(2);
  const [fpsReadout, setFpsReadout] = useState<number | null>(null);
  const [playerPos, setPlayerPos] = useState(initialSpawn);
  const [activity, setActivity] = useState<WorldActivityEntry[]>([]);

  const canvasHandleRef = useRef<WorldCanvasHandle | null>(null);
  const chatInputRef = useRef<HTMLInputElement | null>(null);
  const coffeeRef = useRef(coffeeCups);
  const drawerOpenRef = useRef(drawerOpen);
  const menuTabRef = useRef(menuTab);

  useEffect(() => {
    coffeeRef.current = coffeeCups;
    drawerOpenRef.current = drawerOpen;
    menuTabRef.current = menuTab;
  }, [coffeeCups, drawerOpen, menuTab]);

  const registerHandle = useCallback((handle: WorldCanvasHandle | null) => {
    canvasHandleRef.current = handle;
  }, []);

  const pushActivity = useCallback((entry: WorldActivityEntry) => {
    setActivity((prev) => [entry, ...prev].slice(0, 30));
    if (!(drawerOpenRef.current && menuTabRef.current === "log")) {
      setHasUnreadActivity(true);
    }
  }, []);

  const logSelf = useCallback(
    (kind: WorldActivityEntry["kind"], text: string) => {
      pushActivity({ id: `${Date.now()}-${kind}`, authorName: currentUser.firstName, text, kind, timestampMs: Date.now() });
    },
    [currentUser.firstName, pushActivity],
  );

  const handleRemoteCorkPost = useCallback((post: WorldCorkboardPost) => {
    setCorkboardPosts((prev) => (prev.some((p) => p.id === post.id) ? prev : [post, ...prev].slice(0, 12)));
  }, []);
  const handleRemoteCorkDelete = useCallback((postId: string) => {
    setCorkboardPosts((prev) => prev.filter((p) => p.id !== postId));
  }, []);
  const handleRemoteShiftUpdate = useCallback((payload: WorldShiftBroadcast) => {
    setMembers((prev) => applyShiftUpdateToMembers(prev, payload.userId, payload));
  }, []);
  const handleRemoteCoffeeBrew = useCallback(() => {
    setCoffeeCups((c) => c + 1);
    canvasHandleRef.current?.spawnCoffeeSteamBurst();
  }, []);
  const handleRemoteWish = useCallback(() => {
    setWishCount((w) => w + 1);
    canvasHandleRef.current?.triggerPondSplash();
  }, []);
  const handleSyncStateReceived = useCallback((payload: { coffeeCups: number }) => {
    if (payload.coffeeCups > coffeeRef.current) setCoffeeCups(payload.coffeeCups);
  }, []);
  const getLocalSyncPayload = useCallback(() => ({ coffeeCups: coffeeRef.current }), []);

  const emoteBridgeRef = useRef<(emote: WorldEmoteId) => void>(() => {});
  const closePanel = useCallback(() => setActivePanel(null), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const handleChangeMenuTab = useCallback((tab: WorldMenuTab) => {
    setMenuTab(tab);
    if (tab === "log") setHasUnreadActivity(false);
  }, []);
  const handleToggleDrawer = useCallback(() => {
    setDrawerOpen((prev) => {
      if (!prev && menuTabRef.current === "log") setHasUnreadActivity(false);
      return !prev;
    });
  }, []);
  const handleOpenTeamTab = useCallback(() => {
    if (drawerOpenRef.current && menuTabRef.current === "team") { setDrawerOpen(false); return; }
    setMenuTab("team");
    setDrawerOpen(true);
  }, []);
  const handleFocusComplete = useCallback(() => {
    canvasHandleRef.current?.emote("cheer");
    canvasHandleRef.current?.say("Focus sprint complete!");
  }, []);
  const handleShortcutEmote = useCallback((emote: WorldEmoteId) => emoteBridgeRef.current(emote), []);
  const handleToggleFirstPerson = useCallback(() => {
    setCameraMode((prev) => (prev === "first-person" ? "follow" : "first-person"));
  }, []);

  const exitShopBridgeRef = useRef<() => void>(() => {});
  const handleExitShopBridge = useCallback(() => exitShopBridgeRef.current(), []);
  const storeOverlayRef = useRef(false);

  const session = useWorldSessionEffects({
    userId: currentUser.id,
    graduated: currentUser.percentComplete >= 100,
    initialWorldStyle: initialData.initialWorldStyle,
    soundscape,
    activePanel,
    activeShop,
    activeMinigame: activeGymMinigame !== null,
    drawerOpenRef,
    storeOverlayRef,
    chatInputRef,
    onClosePanel: closePanel,
    onCloseDrawer: closeDrawer,
    onToggleDrawer: handleToggleDrawer,
    onRequestExitShop: handleExitShopBridge,
    onEmote: handleShortcutEmote,
    onToggleFirstPerson: handleToggleFirstPerson,
    onFocusComplete: handleFocusComplete,
  });

  const { enterShopWithTransition, exitShopWithTransition } = session;

  const handleRequestExitShop = useCallback(() => {
    setActivePanel(null);
    setActiveGymMinigame(null);
    exitShopWithTransition(() => canvasHandleRef.current?.exitShop());
  }, [exitShopWithTransition]);

  const handleGymPoseUpdate = useCallback((pose: GymWorkoutLiveState) => {
    canvasHandleRef.current?.setGymWorkoutPose(pose);
  }, []);
  const handleExitGymMinigame = useCallback(() => {
    setActiveGymMinigame(null);
    canvasHandleRef.current?.finishGymWorkout();
  }, []);

  useEffect(() => {
    exitShopBridgeRef.current = handleRequestExitShop;
  }, [handleRequestExitShop]);

  const realtime = useWorldRealtime({
    currentUser,
    initialPos: initialSpawn,
    selfStyle: session.selfStyle,
    memberById,
    getLocalSyncPayload,
    onRemoteCorkPost: handleRemoteCorkPost,
    onRemoteCorkDelete: handleRemoteCorkDelete,
    onRemoteShiftUpdate: handleRemoteShiftUpdate,
    onRemoteCoffeeBrew: handleRemoteCoffeeBrew,
    onRemoteWish: handleRemoteWish,
    onSyncStateReceived: handleSyncStateReceived,
    onActivity: pushActivity,
  });

  const storeExp = useStoreExperience({
    activeShop,
    canvasHandleRef,
    onBroadcastChat: realtime.broadcastChat,
    onBroadcastEmote: realtime.broadcastEmote,
    onBroadcastShopAction: realtime.broadcastShopAction,
    onLogSelf: logSelf,
  });
  const isStoreBusy = storeExp.activeModal !== null || storeExp.isPhotoOpMode;
  useEffect(() => { storeOverlayRef.current = isStoreBusy; }, [isStoreBusy]);

  const { broadcastChat, broadcastEmote, broadcastShopAction } = realtime;
  const { handleOpenShopCounter } = storeExp;

  const handleGymMinigameComplete = useCallback(
    (result: GymMinigameResult) => {
      canvasHandleRef.current?.say(result.speech);
      broadcastEmote("cheer");
      broadcastChat(result.speech);
      broadcastShopAction(result.activityText);
      logSelf("shop", result.activityText);
    },
    [broadcastChat, broadcastEmote, broadcastShopAction, logSelf],
  );

  const handleTriggerEmote = useCallback(
    (emote: WorldEmoteId) => {
      canvasHandleRef.current?.emote(emote);
      broadcastEmote(emote);
      if (soundscape !== "off") playWorldChime(660);
    },
    [broadcastEmote, soundscape],
  );

  useEffect(() => {
    emoteBridgeRef.current = handleTriggerEmote;
  }, [handleTriggerEmote]);

  const handleOpenCounter = useCallback(() => {
    if (!activeShop) return;
    if (handleOpenShopCounter()) return;
    setActivePanel({ kind: activeShop.shopId });
  }, [activeShop, handleOpenShopCounter]);

  const handleInteract = useCallback(
    (target: NearbyInteractable) => {
      if (!activeShop && target.kind === "zone" && target.id === "basketball-court") {
        const res = canvasHandleRef.current?.shootBasketball();
        if (!res) return;
        const msg = res.made
          ? `SWISH! +${res.points} pts${res.streak > 1 ? ` · Streak x${res.streak}!` : "!"}`
          : "Off the rim! Shoot again!";
        canvasHandleRef.current?.say(msg);
        broadcastChat(msg);
        if (res.made) {
          broadcastEmote("cheer");
          logSelf("emote", `drained a ${res.points}-pointer at Half-Court`);
        }
        playWorldChime(res.made ? 880 : 440);
        return;
      }
      if (!activeShop && target.kind === "zone" && isShopZoneId(target.id)) {
        const shopId = target.id;
        enterShopWithTransition(shopId, () => canvasHandleRef.current?.enterShop(shopId), () => canvasHandleRef.current?.preloadShop(shopId));
        return;
      }
      if (activeShop && target.kind === "zone" && target.id === activeShop.shopId && handleOpenShopCounter()) return;
      const next = resolveInteractPanel(target);
      if (next) setActivePanel(next);
    },
    [activeShop, broadcastChat, broadcastEmote, enterShopWithTransition, handleOpenShopCounter, logSelf],
  );

  function handleChangeStyle(next: WorldAvatarStyle) {
    session.saveStyle(next);
    realtime.broadcastStyle(next);
  }

  function handleToggleFocusTimer() {
    if (session.focusSecondsLeft !== null) {
      session.setFocusSecondsLeft(null);
      return;
    }
    session.setFocusSecondsLeft(25 * 60);
    handleTriggerEmote("focus");
    canvasHandleRef.current?.say("25m focus sprint started!");
    realtime.broadcastChat("25m focus sprint started!");
  }

  function handleSendChat(event: FormEvent) {
    event.preventDefault();
    const cleaned = chatDraft.trim();
    if (!cleaned) return;
    canvasHandleRef.current?.say(cleaned);
    realtime.broadcastChat(cleaned);
    logSelf("chat", cleaned);
    if (soundscape !== "off") playWorldChime(740);
    setChatDraft("");
    chatInputRef.current?.blur();
  }

  function handleDailyLogUpdated(payload: DeskLogUpdatePayload) {
    setMembers((prev) => applyShiftUpdateToMembers(prev, currentUser.id, payload));
    canvasHandleRef.current?.say(payload.actionLabel);
    canvasHandleRef.current?.emote("cheer");
    realtime.broadcastShiftUpdate({ userId: currentUser.id, authorName: currentUser.firstName, ...payload });
    logSelf("note", payload.actionLabel);
    playWorldChime(760);
  }

  function handleCorkPostCreated(post: WorldCorkboardPost) {
    setCorkboardPosts((prev) => (prev.some((p) => p.id === post.id) ? prev : [post, ...prev].slice(0, 12)));
    realtime.broadcastCorkPost(post);
    logSelf("note", `posted "${post.body.slice(0, 40)}"`);
    playWorldChime(700);
  }

  function handleCorkPostDeleted(id: string) {
    setCorkboardPosts((prev) => prev.filter((p) => p.id !== id));
    realtime.broadcastCorkDelete(id);
  }

  function handleBrewCoffee() {
    setCoffeeCups((c) => c + 1);
    setActivePanel(null);
    canvasHandleRef.current?.spawnCoffeeSteamBurst();
    canvasHandleRef.current?.playItemShowcase("espresso", "sip");
    canvasHandleRef.current?.say("Fresh espresso brewed!");
    realtime.broadcastCoffeeBrew();
    realtime.broadcastEmote("coffee");
    realtime.broadcastChat("Fresh espresso brewed!");
    logSelf("coffee", "brewed a fresh espresso");
    playCoffeeBrewSfx();
  }

  function handleTossCoin(fortune: string) {
    setWishCount((w) => w + 1);
    setActivePanel(null);
    canvasHandleRef.current?.triggerPondSplash();
    canvasHandleRef.current?.playItemShowcase("gold-coin", "present");
    canvasHandleRef.current?.say(fortune);
    realtime.broadcastWish(fortune);
    realtime.broadcastEmote("cheer");
    logSelf("wish", "tossed a coin in the wishing pond");
    playCoinSplashSfx();
  }

  function handleShopAction(payload: WorldShopActionPayload) {
    canvasHandleRef.current?.playItemShowcase(payload.prop, payload.anim);
    canvasHandleRef.current?.say(payload.speech);
    realtime.broadcastEmote(payload.emote);
    realtime.broadcastChat(payload.speech);
    realtime.broadcastShopAction(payload.activityText);
    logSelf("shop", payload.activityText);
    if (payload.sfx === "coffee") playCoffeeBrewSfx();
    else playWorldChime(700);
  }

  function runOutdoors(action: (h: WorldCanvasHandle) => void) {
    if (activeShop) {
      exitShopWithTransition(() => {
        const h = canvasHandleRef.current;
        if (!h) return;
        h.exitShop();
        action(h);
      });
      return;
    }
    if (canvasHandleRef.current) action(canvasHandleRef.current);
  }

  const handleWalkToDesk = (memberId: string) => runOutdoors((h) => h.focusMemberDesk(memberId));
  const handleWalkToZone = (zoneId: WorldZoneId) => runOutdoors((h) => h.walkToZone(zoneId));
  const handleWalkToPoint = useCallback((wx: number, wy: number) => canvasHandleRef.current?.walkToPoint(wx, wy), []);
  const handleShuttleRide = useCallback((zoneId: WorldZoneId, label: string) => {
    canvasHandleRef.current?.teleportToZone(zoneId);
    canvasHandleRef.current?.say(`Para po! Arrived at ${label}`);
    logSelf("shop", `rode OJT Jeepney to ${label}`);
    playWorldChime(780);
  }, [logSelf]);
  const handleToggleSit = () => activeShop && isSitting ? canvasHandleRef.current?.toggleSitAtMyDesk() : runOutdoors((h) => h.toggleSitAtMyDesk());
  const handleWalkInterior = useCallback((stationId: string) => canvasHandleRef.current?.walkToInteriorStation(stationId), []);
  const anyOverlayOpen = activePanel !== null || activeGymMinigame !== null || isStoreBusy;

  return (
    <div className="relative h-[calc(100dvh-9.2rem)] min-h-[460px] w-full overflow-hidden rounded-xl border border-border bg-surface md:h-[calc(100dvh-2.25rem)]">
      <WorldOfficeCanvas
        currentUser={currentUser} members={members} desks={desks} memberById={memberById}
        corkboardCount={corkboardPosts.length} unreadNotificationsCount={notifications.unreadCount}
        pendingReviewCount={stats.pendingReviewCount} isAdmin={initialData.isAdmin}
        isModalOpen={anyOverlayOpen} skyMood={skyMood} cameraMode={cameraMode}
        renderSettings={session.renderSettings} isDarkUi={isDarkUi} selfStyle={session.selfStyle}
        remoteAvatarsRef={realtime.remoteAvatarsRef} initialSpawn={initialSpawn}
        onFpsSample={setFpsReadout} onShopInteriorChange={setActiveShop}
        onRequestExitShop={handleRequestExitShop} onStartGymMinigame={setActiveGymMinigame}
        onStoreStationAction={storeExp.handleStationAction}
        onInteriorSeatChange={storeExp.handleInteriorSeatChange}
        onBroadcastMove={realtime.broadcastMove} onNearbyChange={setNearby}
        onInteract={handleInteract} onSittingChange={setIsSitting}
        onPlayerPosChange={setPlayerPos} onRegisterHandle={registerHandle}
      />

      <WorldShopInteriorHud
        activeShop={activeShop} transitionPhase={session.shopTransition.phase}
        transitionLabel={session.shopTransition.label} onOpenCounter={handleOpenCounter}
        onExitShop={handleRequestExitShop}
      />

      <WorldStoreOverlay store={storeExp} firstName={currentUser.firstName} onWalkToStation={handleWalkInterior} onStandUp={handleToggleSit} />

      <WorldFloatingTopHud
        onlineCount={realtime.onlineCount} fpsReadout={session.renderSettings.showFps ? fpsReadout : null}
        skyMood={skyMood} cameraMode={cameraMode} soundscape={soundscape}
        focusSecondsLeft={session.focusSecondsLeft} drawerOpen={drawerOpen}
        hasUnreadActivity={hasUnreadActivity || notifications.unreadCount > 0 || (initialData.isAdmin && stats.pendingReviewCount > 0)}
        onCycleSkyMood={() => setSkyMood(SKY_ORDER[(SKY_ORDER.indexOf(skyMood) + 1) % SKY_ORDER.length]!)}
        onCycleCamera={() => setCameraMode(CAMERA_ORDER[(CAMERA_ORDER.indexOf(cameraMode) + 1) % CAMERA_ORDER.length]!)}
        onCycleSoundscape={() => setSoundscape(SOUND_ORDER[(SOUND_ORDER.indexOf(soundscape) + 1) % SOUND_ORDER.length]!)}
        onToggleFocusTimer={handleToggleFocusTimer}
        onOpenTeam={handleOpenTeamTab}
        onToggleDrawer={handleToggleDrawer}
      />

      <WorldViewportControls
        nearby={nearby} playerPos={playerPos} isInShop={activeShop !== null}
        drawerOpen={drawerOpen} menuTab={menuTab} hideMobileControls={anyOverlayOpen}
        activeGymMinigame={activeGymMinigame} members={members} onlineUserIds={realtime.onlineUserIds}
        currentUserId={currentUser.id} isAdmin={initialData.isAdmin}
        unreadNotificationsCount={notifications.unreadCount} pendingReviewCount={stats.pendingReviewCount}
        hasUnreadActivity={hasUnreadActivity} clockText={session.clockText}
        focusSecondsLeft={session.focusSecondsLeft} skyMood={skyMood} cameraMode={cameraMode}
        soundscape={soundscape} selfStyle={session.selfStyle}
        renderSettings={session.renderSettings} activity={activity}
        onChangeMenuTab={handleChangeMenuTab} onSelectSkyMood={setSkyMood}
        onSelectCamera={setCameraMode} onSelectSoundscape={setSoundscape}
        onZoom={(delta) => canvasHandleRef.current?.zoomBy(delta)}
        onResetCamera={() => canvasHandleRef.current?.resetCamera()}
        onJump={() => canvasHandleRef.current?.jump()}
        onVirtualMove={(dx, dy) => canvasHandleRef.current?.setVirtualMove(dx, dy)}
        onTriggerNearby={() => canvasHandleRef.current?.triggerNearbyInteract()}
        onChangeStyle={handleChangeStyle} onChangeRenderSettings={session.saveRenderSettings}
        onWalkToDesk={handleWalkToDesk} onWalkToZone={handleWalkToZone} onWalkToPoint={handleWalkToPoint}
        onOpenPanel={setActivePanel} onToggleFocusTimer={handleToggleFocusTimer}
        onSnapPostcard={() => canvasHandleRef.current?.capturePostcard(initialData.workspaceName)}
        onGymPoseUpdate={handleGymPoseUpdate} onGymMinigameComplete={handleGymMinigameComplete}
        onExitGymMinigame={handleExitGymMinigame} onCloseDrawer={closeDrawer}
      />

      {!activeGymMinigame && !storeExp.isPhotoOpMode ? (
        <WorldFloatingBottomHud
          chatDraft={chatDraft} chatInputRef={chatInputRef} isSitting={isSitting}
          onChatChange={setChatDraft} onChatSubmit={handleSendChat}
          onEmote={handleTriggerEmote} onToggleSit={handleToggleSit}
        />
      ) : null}

      <WorldActiveModal
        activePanel={activePanel} initialData={initialData} members={members} stats={stats}
        memberById={memberById} currentUserId={currentUser.id} currentUserFirstName={currentUser.firstName}
        isSitting={isSitting} corkboardPosts={corkboardPosts} weeklyReflection={weeklyReflection}
        notifications={notifications} onlineCount={realtime.onlineCount} coffeeCups={coffeeCups}
        wishCount={wishCount} soundscape={soundscape} onToggleSit={handleToggleSit}
        onSitCampfire={() => canvasHandleRef.current?.sitAtCampfire()}
        onToastMarshmallow={() => {
          setActivePanel(null);
          canvasHandleRef.current?.playItemShowcase("marshmallow", "present");
          canvasHandleRef.current?.say("Toasting marshmallows!");
          realtime.broadcastEmote("cheer");
          realtime.broadcastChat("Toasting marshmallows!");
        }}
        onEnableCampfireAudio={() => setSoundscape("campfire")}
        onTossCoin={handleTossCoin} onShuttleRide={handleShuttleRide} onShopAction={handleShopAction}
        onWalkToInteriorStation={handleWalkInterior}
        onWaveAt={(member) => { handleTriggerEmote("wave"); canvasHandleRef.current?.say(`Hey ${member.firstName}!`); realtime.broadcastChat(`Hey ${member.firstName}!`); }}
        onWalkToDesk={handleWalkToDesk} onDailyLogUpdated={handleDailyLogUpdated}
        onPostCreated={handleCorkPostCreated} onPostDeleted={handleCorkPostDeleted}
        onReflectionSaved={(next) => { setWeeklyReflection(next); logSelf("note", "saved weekly reflection"); playWorldChime(740); }}
        onNotificationsUpdated={setNotifications} onBrewCoffee={handleBrewCoffee} onClose={closePanel}
      />
    </div>
  );
}
