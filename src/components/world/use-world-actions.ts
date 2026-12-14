"use client";

import {
  useCallback,
  type Dispatch,
  type FormEvent,
  type RefObject,
  type SetStateAction,
} from "react";
import { applyShiftUpdateToMembers } from "@/components/world/use-world-session";
import type { WorldShiftBroadcast } from "@/components/world/use-world-realtime";
import type { DeskLogUpdatePayload } from "@/components/world/world-desk-panel";
import type { WorldCanvasHandle } from "@/components/world/world-office-canvas";
import { resolveInteractPanel } from "@/components/world/world-overlays";
import type { WorldShopActionPayload } from "@/components/world/world-shop-panel";
import type { BasketballMatchResult } from "@/lib/world/basketball/kuroko-types";
import type { GymMinigameResult } from "@/lib/world/gym-minigames";
import { isShopZoneId, type NearbyInteractable } from "@/lib/world/layout";
import {
  playCoffeeBrewSfx,
  playCoinSplashSfx,
  playWorldChime,
} from "@/lib/world/sfx";
import type {
  WorldActivePanel,
  WorldActivityEntry,
  WorldAvatarStyle,
  WorldCorkboardPost,
  WorldEmoteId,
  WorldMemberSnapshot,
  WorldShopInteriorInfo,
  WorldShopZoneId,
  WorldSoundscape,
  WorldZoneId,
} from "@/lib/world/types";

interface UseWorldActionsOptions {
  currentUser: WorldMemberSnapshot;
  activeShop: WorldShopInteriorInfo | null;
  soundscape: WorldSoundscape;
  chatDraft: string;
  setChatDraft: Dispatch<SetStateAction<string>>;
  chatInputRef: RefObject<HTMLInputElement | null>;
  canvasHandleRef: RefObject<WorldCanvasHandle | null>;
  focusSecondsLeft: number | null;
  setFocusSecondsLeft: Dispatch<SetStateAction<number | null>>;
  saveStyle: (next: WorldAvatarStyle) => void;
  enterShopWithTransition: (
    shopId: WorldShopZoneId,
    onEnter: () => void,
    onPreload?: () => void,
  ) => void;
  setMembers: Dispatch<SetStateAction<WorldMemberSnapshot[]>>;
  setCorkboardPosts: Dispatch<SetStateAction<WorldCorkboardPost[]>>;
  setActivePanel: Dispatch<SetStateAction<WorldActivePanel>>;
  onStartBasketball: () => void;
  setCoffeeCups: Dispatch<SetStateAction<number>>;
  setWishCount: Dispatch<SetStateAction<number>>;
  handleOpenShopCounter: () => boolean;
  broadcastChat: (text: string) => void;
  broadcastEmote: (emote: WorldEmoteId) => void;
  broadcastStyle: (style: WorldAvatarStyle) => void;
  broadcastShopAction: (text: string) => void;
  broadcastShiftUpdate: (payload: WorldShiftBroadcast) => void;
  broadcastCorkPost: (post: WorldCorkboardPost) => void;
  broadcastCorkDelete: (postId: string) => void;
  broadcastCoffeeBrew: () => void;
  broadcastWish: (fortune: string) => void;
  logSelf: (kind: WorldActivityEntry["kind"], text: string) => void;
}

export function useWorldActions(options: UseWorldActionsOptions) {
  const {
    currentUser,
    activeShop,
    soundscape,
    chatDraft,
    setChatDraft,
    chatInputRef,
    canvasHandleRef,
    focusSecondsLeft,
    setFocusSecondsLeft,
    saveStyle,
    enterShopWithTransition,
    setMembers,
    setCorkboardPosts,
    setActivePanel,
    onStartBasketball,
    setCoffeeCups,
    setWishCount,
    handleOpenShopCounter,
    broadcastChat,
    broadcastEmote,
    broadcastStyle,
    broadcastShopAction,
    broadcastShiftUpdate,
    broadcastCorkPost,
    broadcastCorkDelete,
    broadcastCoffeeBrew,
    broadcastWish,
    logSelf,
  } = options;

  const handleBasketballComplete = useCallback(
    (result: BasketballMatchResult) => {
      canvasHandleRef.current?.say(result.speech);
      broadcastEmote("cheer");
      broadcastChat(result.speech);
      broadcastShopAction(result.activityText);
      logSelf("shop", result.activityText);
    },
    [broadcastChat, broadcastEmote, broadcastShopAction, canvasHandleRef, logSelf],
  );

  const handleGymMinigameComplete = useCallback(
    (result: GymMinigameResult) => {
      canvasHandleRef.current?.say(result.speech);
      broadcastEmote("cheer");
      broadcastChat(result.speech);
      broadcastShopAction(result.activityText);
      logSelf("shop", result.activityText);
    },
    [broadcastChat, broadcastEmote, broadcastShopAction, canvasHandleRef, logSelf],
  );

  const handleTriggerEmote = useCallback(
    (emote: WorldEmoteId) => {
      canvasHandleRef.current?.emote(emote);
      broadcastEmote(emote);
      if (soundscape !== "off") playWorldChime(660);
    },
    [broadcastEmote, canvasHandleRef, soundscape],
  );

  const handleOpenCounter = useCallback(() => {
    if (!activeShop) return;
    if (handleOpenShopCounter()) return;
    setActivePanel({ kind: activeShop.shopId });
  }, [activeShop, handleOpenShopCounter, setActivePanel]);

  const handleInteract = useCallback(
    (target: NearbyInteractable) => {
      if (!activeShop && target.kind === "zone" && target.id === "basketball-court") {
        onStartBasketball();
        playWorldChime(780);
        return;
      }
      if (!activeShop && target.kind === "zone" && isShopZoneId(target.id)) {
        const shopId = target.id;
        enterShopWithTransition(
          shopId,
          () => canvasHandleRef.current?.enterShop(shopId),
          () => canvasHandleRef.current?.preloadShop(shopId),
        );
        return;
      }
      if (
        activeShop &&
        target.kind === "zone" &&
        target.id === activeShop.shopId &&
        handleOpenShopCounter()
      ) {
        return;
      }
      const next = resolveInteractPanel(target);
      if (next) setActivePanel(next);
    },
    [
      activeShop,
      canvasHandleRef,
      enterShopWithTransition,
      handleOpenShopCounter,
      onStartBasketball,
      setActivePanel,
    ],
  );

  function handleChangeStyle(next: WorldAvatarStyle) {
    saveStyle(next);
    broadcastStyle(next);
  }

  function handleToggleFocusTimer() {
    if (focusSecondsLeft !== null) {
      setFocusSecondsLeft(null);
      return;
    }
    setFocusSecondsLeft(25 * 60);
    handleTriggerEmote("focus");
    canvasHandleRef.current?.say("25m focus sprint started!");
    broadcastChat("25m focus sprint started!");
  }

  function handleSendChat(event: FormEvent) {
    event.preventDefault();
    const cleaned = chatDraft.trim();
    if (!cleaned) return;
    canvasHandleRef.current?.say(cleaned, true);
    broadcastChat(cleaned);
    logSelf("chat", cleaned);
    if (soundscape !== "off") playWorldChime(740);
    setChatDraft("");
    chatInputRef.current?.blur();
  }

  function handleDailyLogUpdated(payload: DeskLogUpdatePayload) {
    setMembers((prev) => applyShiftUpdateToMembers(prev, currentUser.id, payload));
    canvasHandleRef.current?.say(payload.actionLabel);
    canvasHandleRef.current?.emote("cheer");
    broadcastShiftUpdate({
      userId: currentUser.id,
      authorName: currentUser.firstName,
      ...payload,
    });
    logSelf("note", payload.actionLabel);
    playWorldChime(760);
  }

  function handleCorkPostCreated(post: WorldCorkboardPost) {
    setCorkboardPosts((prev) =>
      prev.some((p) => p.id === post.id) ? prev : [post, ...prev].slice(0, 12),
    );
    broadcastCorkPost(post);
    logSelf("note", `posted "${post.body.slice(0, 40)}"`);
    playWorldChime(700);
  }

  function handleCorkPostDeleted(id: string) {
    setCorkboardPosts((prev) => prev.filter((p) => p.id !== id));
    broadcastCorkDelete(id);
  }

  function handleBrewCoffee() {
    setCoffeeCups((c) => c + 1);
    setActivePanel(null);
    canvasHandleRef.current?.spawnCoffeeSteamBurst();
    canvasHandleRef.current?.playItemShowcase("espresso", "sip");
    canvasHandleRef.current?.say("Fresh espresso brewed!");
    broadcastCoffeeBrew();
    broadcastEmote("coffee");
    broadcastChat("Fresh espresso brewed!");
    logSelf("coffee", "brewed a fresh espresso");
    playCoffeeBrewSfx();
  }

  function handleTossCoin(fortune: string) {
    setWishCount((w) => w + 1);
    setActivePanel(null);
    canvasHandleRef.current?.triggerPondSplash();
    canvasHandleRef.current?.playItemShowcase("gold-coin", "present");
    canvasHandleRef.current?.say(fortune);
    broadcastWish(fortune);
    broadcastEmote("cheer");
    logSelf("wish", "tossed a coin in the wishing pond");
    playCoinSplashSfx();
  }

  function handleShopAction(payload: WorldShopActionPayload) {
    canvasHandleRef.current?.playItemShowcase(payload.prop, payload.anim);
    canvasHandleRef.current?.say(payload.speech);
    broadcastEmote(payload.emote);
    broadcastChat(payload.speech);
    broadcastShopAction(payload.activityText);
    logSelf("shop", payload.activityText);
    if (payload.sfx === "coffee") playCoffeeBrewSfx();
    else playWorldChime(700);
  }

  const handleShuttleRide = useCallback(
    (zoneId: WorldZoneId | "cruise", label: string) => {
      canvasHandleRef.current?.boardJeepney(zoneId, "jeepney-stop");
      logSelf(
        "shop",
        zoneId === "cruise"
          ? "boarded the BAYAN Jeepney ring cruise"
          : `boarded BAYAN Jeepney to ${label}`,
      );
    },
    [canvasHandleRef, logSelf],
  );

  const handleMountBike = useCallback(
    (bikeId: string, label: string) => {
      canvasHandleRef.current?.mountMotorcycle(bikeId);
      logSelf("shop", `took ${label} out for a ride`);
    },
    [canvasHandleRef, logSelf],
  );

  return {
    handleBasketballComplete,
    handleGymMinigameComplete,
    handleTriggerEmote,
    handleOpenCounter,
    handleInteract,
    handleChangeStyle,
    handleToggleFocusTimer,
    handleSendChat,
    handleDailyLogUpdated,
    handleCorkPostCreated,
    handleCorkPostDeleted,
    handleBrewCoffee,
    handleTossCoin,
    handleShopAction,
    handleShuttleRide,
    handleMountBike,
  };
}
