"use client";

import { useTheme } from "next-themes";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { useWorldRealtime } from "@/components/world/use-world-realtime";
import {
  createFallbackWorldMember,
  useWorldSessionEffects,
} from "@/components/world/use-world-session";
import {
  WorldFloatingBottomHud,
  WorldFloatingTopHud,
} from "@/components/world/world-hud";
import {
  WorldOfficeCanvas,
  type WorldCanvasHandle,
} from "@/components/world/world-office-canvas";
import {
  resolveInteractPanel,
  WorldActiveModal,
  WorldViewportControls,
} from "@/components/world/world-overlays";
import { WorldShopInteriorHud } from "@/components/world/world-shop-interior-hud";
import type { WorldShopActionPayload } from "@/components/world/world-shop-panel";
import {
  buildDeskSlots,
  isShopZoneId,
  type NearbyInteractable,
} from "@/lib/world/layout";
import {
  EMPTY_WORLD_NOTES,
  readWorldNotesSnapshot,
  subscribeWorldNotes,
  writeWorldNotes,
} from "@/lib/world/notes-store";
import {
  playCoffeeBrewSfx,
  playCoinSplashSfx,
  playWorldChime,
} from "@/lib/world/sfx";
import type {
  WorldActivePanel,
  WorldActivityEntry,
  WorldAvatarStyle,
  WorldCameraMode,
  WorldEmoteId,
  WorldInitialData,
  WorldMemberSnapshot,
  WorldShopInteriorInfo,
  WorldSkyMood,
  WorldSoundscape,
  WorldStickyNote,
} from "@/lib/world/types";

const SKY_ORDER: readonly WorldSkyMood[] = ["live", "dawn", "day", "uwian", "night"];
const CAMERA_ORDER: readonly WorldCameraMode[] = ["follow", "close", "first-person", "orbit"];
const SOUND_ORDER: readonly WorldSoundscape[] = ["off", "rain", "campfire", "lofi"];

interface WorldWorkspaceProps {
  initialData: WorldInitialData;
}

export function WorldWorkspace({ initialData }: WorldWorkspaceProps) {
  const { resolvedTheme } = useTheme();
  const isDarkUi = resolvedTheme === "dark";

  const memberById = useMemo(
    () => new Map(initialData.members.map((m) => [m.id, m])),
    [initialData.members],
  );
  const desks = useMemo(() => buildDeskSlots(initialData.members), [initialData.members]);
  const currentUser: WorldMemberSnapshot = useMemo(
    () => memberById.get(initialData.currentUserId) ?? createFallbackWorldMember(initialData.currentUserId),
    [memberById, initialData.currentUserId],
  );
  const initialSpawn = useMemo(() => {
    const myDesk = desks.find((d) => d.memberId === currentUser.id);
    return myDesk ? { x: myDesk.interactX, y: myDesk.interactY } : { x: 900, y: 290 };
  }, [desks, currentUser.id]);

  const [skyMood, setSkyMood] = useState<WorldSkyMood>("live");
  const [cameraMode, setCameraMode] = useState<WorldCameraMode>("follow");
  const [soundscape, setSoundscape] = useState<WorldSoundscape>("off");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [hasUnreadActivity, setHasUnreadActivity] = useState(false);
  const [activePanel, setActivePanel] = useState<WorldActivePanel>(null);
  const [activeShop, setActiveShop] = useState<WorldShopInteriorInfo | null>(null);
  const [nearby, setNearby] = useState<NearbyInteractable | null>(null);
  const [isSitting, setIsSitting] = useState(false);
  const [chatDraft, setChatDraft] = useState("");
  const [coffeeCups, setCoffeeCups] = useState(3);
  const [wishCount, setWishCount] = useState(2);
  const [fpsReadout, setFpsReadout] = useState<number | null>(null);
  const [activity, setActivity] = useState<WorldActivityEntry[]>([]);

  const notes = useSyncExternalStore(
    subscribeWorldNotes,
    readWorldNotesSnapshot,
    () => EMPTY_WORLD_NOTES,
  );

  const canvasHandleRef = useRef<WorldCanvasHandle | null>(null);
  const chatInputRef = useRef<HTMLInputElement | null>(null);
  const coffeeRef = useRef(coffeeCups);
  const drawerOpenRef = useRef(drawerOpen);

  useEffect(() => {
    coffeeRef.current = coffeeCups;
  }, [coffeeCups]);

  useEffect(() => {
    drawerOpenRef.current = drawerOpen;
  }, [drawerOpen]);

  const registerHandle = useCallback((handle: WorldCanvasHandle | null) => {
    canvasHandleRef.current = handle;
  }, []);

  const pushActivity = useCallback((entry: WorldActivityEntry) => {
    setActivity((prev) => [entry, ...prev].slice(0, 30));
    if (!drawerOpenRef.current) setHasUnreadActivity(true);
  }, []);

  const logSelf = useCallback(
    (kind: WorldActivityEntry["kind"], text: string) => {
      pushActivity({
        id: `${Date.now()}-${kind}`,
        authorName: currentUser.firstName,
        text,
        kind,
        timestampMs: Date.now(),
      });
    },
    [currentUser.firstName, pushActivity],
  );

  const handleRemoteNoteAdd = useCallback((note: WorldStickyNote) => {
    const prev = readWorldNotesSnapshot();
    if (prev.some((n) => n.id === note.id)) return;
    writeWorldNotes([note, ...prev]);
  }, []);

  const handleRemoteNoteDelete = useCallback((noteId: string) => {
    writeWorldNotes(readWorldNotesSnapshot().filter((n) => n.id !== noteId));
  }, []);

  const handleRemoteCoffeeBrew = useCallback(() => {
    setCoffeeCups((c) => c + 1);
    canvasHandleRef.current?.spawnCoffeeSteamBurst();
  }, []);

  const handleRemoteWish = useCallback(() => {
    setWishCount((w) => w + 1);
    canvasHandleRef.current?.triggerPondSplash();
  }, []);

  const handleSyncStateReceived = useCallback(
    (payload: { notes: WorldStickyNote[]; coffeeCups: number }) => {
      const current = readWorldNotesSnapshot();
      const merged = [...current];
      for (const note of payload.notes) {
        if (!merged.some((n) => n.id === note.id)) merged.push(note);
      }
      if (merged.length !== current.length) writeWorldNotes(merged);
      if (payload.coffeeCups > coffeeRef.current) {
        setCoffeeCups(payload.coffeeCups);
      }
    },
    [],
  );

  const getLocalSyncPayload = useCallback(
    () => ({ notes: readWorldNotesSnapshot(), coffeeCups: coffeeRef.current }),
    [],
  );

  const emoteBridgeRef = useRef<(emote: WorldEmoteId) => void>(() => {});
  const closePanel = useCallback(() => setActivePanel(null), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const handleFocusComplete = useCallback(() => {
    canvasHandleRef.current?.emote("cheer");
    canvasHandleRef.current?.say("Focus sprint complete!");
  }, []);
  const handleShortcutEmote = useCallback((emote: WorldEmoteId) => {
    emoteBridgeRef.current(emote);
  }, []);

  const handleToggleFirstPerson = useCallback(() => {
    setCameraMode((prev) => (prev === "first-person" ? "follow" : "first-person"));
  }, []);

  const exitShopBridgeRef = useRef<() => void>(() => {});
  const handleExitShopBridge = useCallback(() => exitShopBridgeRef.current(), []);

  const session = useWorldSessionEffects({
    userId: currentUser.id,
    graduated: currentUser.percentComplete >= 100,
    soundscape,
    activePanel,
    activeShop,
    drawerOpenRef,
    chatInputRef,
    onClosePanel: closePanel,
    onCloseDrawer: closeDrawer,
    onRequestExitShop: handleExitShopBridge,
    onEmote: handleShortcutEmote,
    onToggleFirstPerson: handleToggleFirstPerson,
    onFocusComplete: handleFocusComplete,
  });

  const { enterShopWithTransition, exitShopWithTransition } = session;

  const handleRequestExitShop = useCallback(() => {
    setActivePanel(null);
    exitShopWithTransition(() => canvasHandleRef.current?.exitShop());
  }, [exitShopWithTransition]);

  useEffect(() => {
    exitShopBridgeRef.current = handleRequestExitShop;
  }, [handleRequestExitShop]);

  const realtime = useWorldRealtime({
    currentUser,
    initialPos: initialSpawn,
    selfStyle: session.selfStyle,
    memberById,
    getLocalSyncPayload,
    onRemoteNoteAdd: handleRemoteNoteAdd,
    onRemoteNoteDelete: handleRemoteNoteDelete,
    onRemoteCoffeeBrew: handleRemoteCoffeeBrew,
    onRemoteWish: handleRemoteWish,
    onSyncStateReceived: handleSyncStateReceived,
    onActivity: pushActivity,
  });

  const handleTriggerEmote = useCallback(
    (emote: WorldEmoteId) => {
      canvasHandleRef.current?.emote(emote);
      realtime.broadcastEmote(emote);
      if (soundscape !== "off") playWorldChime(660);
    },
    [soundscape, realtime],
  );

  useEffect(() => {
    emoteBridgeRef.current = handleTriggerEmote;
  }, [handleTriggerEmote]);

  const handleInteract = useCallback(
    (target: NearbyInteractable) => {
      if (!activeShop && target.kind === "zone" && isShopZoneId(target.id)) {
        const shopId = target.id;
        enterShopWithTransition(shopId, () => canvasHandleRef.current?.enterShop(shopId));
        return;
      }
      const next = resolveInteractPanel(target);
      if (next) setActivePanel(next);
    },
    [activeShop, enterShopWithTransition],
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

  function handleAddNote(body: string, color: WorldStickyNote["color"]) {
    const note: WorldStickyNote = {
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      authorId: currentUser.id,
      authorName: currentUser.firstName,
      body,
      color,
      createdAt: new Date().toISOString(),
    };
    writeWorldNotes([note, ...readWorldNotesSnapshot()]);
    realtime.broadcastNoteAdd(note);
    logSelf("note", `pinned "${body.slice(0, 40)}"`);
  }

  function handleDeleteNote(id: string) {
    writeWorldNotes(readWorldNotesSnapshot().filter((n) => n.id !== id));
    realtime.broadcastNoteDelete(id);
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

  return (
    <div className="relative h-[calc(100dvh-9.2rem)] min-h-[460px] w-full overflow-hidden rounded-xl border border-border bg-surface md:h-[calc(100dvh-2.25rem)]">
      <WorldOfficeCanvas
        currentUser={currentUser}
        members={initialData.members}
        desks={desks}
        memberById={memberById}
        notes={notes}
        skyMood={skyMood}
        cameraMode={cameraMode}
        renderSettings={session.renderSettings}
        isDarkUi={isDarkUi}
        selfStyle={session.selfStyle}
        remoteAvatarsRef={realtime.remoteAvatarsRef}
        initialSpawn={initialSpawn}
        onFpsSample={setFpsReadout}
        onShopInteriorChange={setActiveShop}
        onRequestExitShop={handleRequestExitShop}
        onBroadcastMove={realtime.broadcastMove}
        onNearbyChange={setNearby}
        onInteract={handleInteract}
        onSittingChange={setIsSitting}
        onRegisterHandle={registerHandle}
      />

      <WorldShopInteriorHud
        activeShop={activeShop}
        transitionPhase={session.shopTransition.phase}
        transitionLabel={session.shopTransition.label}
        onOpenCounter={() => {
          if (activeShop) setActivePanel({ kind: activeShop.shopId });
        }}
        onExitShop={handleRequestExitShop}
      />

      <WorldFloatingTopHud
        onlineCount={realtime.onlineCount}
        fpsReadout={session.renderSettings.showFps ? fpsReadout : null}
        skyMood={skyMood}
        cameraMode={cameraMode}
        soundscape={soundscape}
        focusSecondsLeft={session.focusSecondsLeft}
        drawerOpen={drawerOpen}
        hasUnreadActivity={hasUnreadActivity}
        onCycleSkyMood={() => setSkyMood(SKY_ORDER[(SKY_ORDER.indexOf(skyMood) + 1) % SKY_ORDER.length]!)}
        onCycleCamera={() => setCameraMode(CAMERA_ORDER[(CAMERA_ORDER.indexOf(cameraMode) + 1) % CAMERA_ORDER.length]!)}
        onCycleSoundscape={() => setSoundscape(SOUND_ORDER[(SOUND_ORDER.indexOf(soundscape) + 1) % SOUND_ORDER.length]!)}
        onToggleFocusTimer={handleToggleFocusTimer}
        onToggleDrawer={() =>
          setDrawerOpen((prev) => {
            if (!prev) setHasUnreadActivity(false);
            return !prev;
          })
        }
      />

      <WorldViewportControls
        nearby={nearby}
        drawerOpen={drawerOpen}
        members={initialData.members}
        onlineUserIds={realtime.onlineUserIds}
        currentUserId={currentUser.id}
        clockText={session.clockText}
        focusActive={session.focusSecondsLeft !== null}
        selfStyle={session.selfStyle}
        renderSettings={session.renderSettings}
        activity={activity}
        onZoom={(delta) => canvasHandleRef.current?.zoomBy(delta)}
        onResetCamera={() => canvasHandleRef.current?.resetCamera()}
        onJump={() => canvasHandleRef.current?.jump()}
        onVirtualMove={(dx, dy) => canvasHandleRef.current?.setVirtualMove(dx, dy)}
        onTriggerNearby={() => canvasHandleRef.current?.triggerNearbyInteract()}
        onChangeStyle={handleChangeStyle}
        onChangeRenderSettings={session.saveRenderSettings}
        onWalkToDesk={(memberId) => canvasHandleRef.current?.focusMemberDesk(memberId)}
        onWalkToZone={(zoneId) => canvasHandleRef.current?.walkToZone(zoneId)}
        onOpenExpedition={() => setActivePanel({ kind: "expedition" })}
        onOpenCorkboard={() => setActivePanel({ kind: "corkboard" })}
        onOpenServerRack={() => setActivePanel({ kind: "server-rack" })}
        onToggleFocusTimer={handleToggleFocusTimer}
        onSnapPostcard={() => canvasHandleRef.current?.capturePostcard(initialData.workspaceName)}
        onCloseDrawer={closeDrawer}
      />

      <WorldFloatingBottomHud
        chatDraft={chatDraft}
        chatInputRef={chatInputRef}
        isSitting={isSitting}
        onChatChange={setChatDraft}
        onChatSubmit={handleSendChat}
        onEmote={handleTriggerEmote}
        onToggleSit={() => canvasHandleRef.current?.toggleSitAtMyDesk()}
      />

      <WorldActiveModal
        activePanel={activePanel}
        initialData={initialData}
        memberById={memberById}
        currentUserId={currentUser.id}
        currentUserFirstName={currentUser.firstName}
        isSitting={isSitting}
        notes={notes}
        onlineCount={realtime.onlineCount}
        coffeeCups={coffeeCups}
        wishCount={wishCount}
        soundscape={soundscape}
        onToggleSit={() => canvasHandleRef.current?.toggleSitAtMyDesk()}
        onSitCampfire={() => canvasHandleRef.current?.sitAtCampfire()}
        onToastMarshmallow={() => {
          setActivePanel(null);
          canvasHandleRef.current?.playItemShowcase("marshmallow", "present");
          canvasHandleRef.current?.say("Toasting marshmallows!");
          realtime.broadcastEmote("cheer");
          realtime.broadcastChat("Toasting marshmallows!");
        }}
        onEnableCampfireAudio={() => setSoundscape("campfire")}
        onTossCoin={handleTossCoin}
        onShopAction={handleShopAction}
        onWaveAt={(member) => {
          handleTriggerEmote("wave");
          canvasHandleRef.current?.say(`Hey ${member.firstName}!`);
          realtime.broadcastChat(`Hey ${member.firstName}!`);
        }}
        onWalkToDesk={(memberId) =>
          canvasHandleRef.current?.focusMemberDesk(memberId)
        }
        onAddNote={handleAddNote}
        onDeleteNote={handleDeleteNote}
        onBrewCoffee={handleBrewCoffee}
        onClose={closePanel}
      />
    </div>
  );
}
