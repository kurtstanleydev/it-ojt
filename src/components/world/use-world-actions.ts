"use client";

import {
  useCallback,
  type Dispatch,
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
import type { WorldGrindEventInput } from "@/lib/world/progression/world-progression";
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
  onStartRacquet: (sport: "badminton" | "pickleball") => void;
  onStartKarting: () => void;
  onStartFps: () => void;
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
  onGrindEvent?: (input: WorldGrindEventInput) => void;
}

const PH_STREET_INTERACTIONS: Partial<
  Record<
    WorldZoneId,
    {
      lines: readonly string[];
      prop?: "hotdog" | "coke-float" | "iced-coffee" | "slurpee" | "ilocos-empanada" | "malunggay-pandesal";
      anim?: "present" | "sip";
      emote?: WorldEmoteId;
      activity: string;
      freq: number;
    }
  >
> = {
  "fishball-cart": {
    lines: [
      "Manong, ₱20 fishball + kwek-kwek, sweet & spicy sauce!",
      "Bawal double dip! Sarap ng tusok-tusok!",
      "Kwek-kwek + kikiam muna bago mag-commit!",
    ],
    prop: "hotdog",
    anim: "present",
    activity: "grabbed street-side fishball & kwek-kwek",
    freq: 760,
  },
  "sari-sari": {
    lines: [
      "Pabili po! Ice-cold softdrink sa plastic na may straw!",
      "Ate Nena, isang malamig na Coke at SkyFlakes!",
      "Merienda break sa Sari-Sari Store!",
    ],
    prop: "coke-float",
    anim: "sip",
    activity: "stopped by Aling Nena's Sari-Sari Store",
    freq: 700,
  },
  "taho-cart": {
    lines: [
      "Tahooo! Extra arnibal at sago, Manong!",
      "Mainit-init na Taho bago mag-standup!",
    ],
    prop: "iced-coffee",
    anim: "sip",
    activity: "grabbed warm morning Taho",
    freq: 680,
  },
  "sorbetes-cart": {
    lines: [
      "Torbetet! Cheese, Ube & Mango sa sugar cone!",
      "Kuya, ₱20 Torbetet — puno hanggang taas!",
    ],
    prop: "slurpee",
    anim: "sip",
    activity: "grabbed a cone from the Torbetet cart",
    freq: 820,
  },
  "empanada-cart": {
    lines: [
      "Crispy orange Ilocos Empanada! Extra Sukang Iloko, Manang!",
      "Mainit-init na Ilocos Empanada w/ longganisa at itlog!",
    ],
    prop: "ilocos-empanada",
    anim: "present",
    activity: "grabbed a crispy Ilocos Empanada",
    freq: 740,
  },
  "pandesal-cart": {
    lines: [
      "Init! Init! Mainit na Malunggay Pandesal — ₱20 isang supot!",
      "Bagong hango na Malunggay Pandesal straight from the rolling bike!",
    ],
    prop: "malunggay-pandesal",
    anim: "present",
    activity: "bought hot Malunggay Pandesal from the roaming vendor",
    freq: 860,
  },
};

export function useWorldActions(options: UseWorldActionsOptions) {
  const {
    currentUser,
    activeShop,
    soundscape,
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
    onStartRacquet,
    onStartKarting,
    onStartFps,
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
    onGrindEvent,
  } = options;

  const handleBasketballComplete = useCallback(
    (result: BasketballMatchResult) => {
      canvasHandleRef.current?.say(result.speech);
      broadcastEmote("cheer");
      broadcastChat(result.speech);
      broadcastShopAction(result.activityText);
      logSelf("shop", result.activityText);
      onGrindEvent?.({
        activity: "basketball",
        won: result.winner === "player",
        performanceBonus: Math.min(40, result.perfects * 5 + result.makes * 2),
      });
    },
    [broadcastChat, broadcastEmote, broadcastShopAction, canvasHandleRef, logSelf, onGrindEvent],
  );

  const handleGymMinigameComplete = useCallback(
    (result: GymMinigameResult) => {
      canvasHandleRef.current?.say(result.speech);
      broadcastEmote("cheer");
      broadcastChat(result.speech);
      broadcastShopAction(result.activityText);
      logSelf("shop", result.activityText);
      onGrindEvent?.({
        activity: "gym",
        won: true,
        gymScore: Math.max(1, Math.round(result.scorePercent)),
      });
    },
    [broadcastChat, broadcastEmote, broadcastShopAction, canvasHandleRef, logSelf, onGrindEvent],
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
      if (!activeShop && target.kind === "zone") {
        const streetHit = PH_STREET_INTERACTIONS[target.id as WorldZoneId];
        if (streetHit) {
          const line =
            streetHit.lines[Math.floor(Date.now() / 1000) % streetHit.lines.length] ??
            streetHit.lines[0]!;
          canvasHandleRef.current?.say(line, false);
          if (streetHit.prop && streetHit.anim) {
            canvasHandleRef.current?.playItemShowcase(streetHit.prop, streetHit.anim);
          } else if (streetHit.emote) {
            canvasHandleRef.current?.emote(streetHit.emote);
            broadcastEmote(streetHit.emote);
          }
          broadcastChat(line);
          broadcastShopAction(streetHit.activity);
          logSelf("shop", streetHit.activity);
          playWorldChime(streetHit.freq);
          return;
        }
      }
      if (!activeShop && target.kind === "zone" && target.id === "basketball-court") {
        onStartBasketball();
        playWorldChime(780);
        return;
      }
      if (!activeShop && target.kind === "zone" && (target.id === "badminton-court" || target.id === "pickleball-court")) {
        onStartRacquet(target.id === "badminton-court" ? "badminton" : "pickleball");
        playWorldChime(820);
        return;
      }
      if (!activeShop && target.kind === "zone" && target.id === "karting-court") {
        onStartKarting();
        playWorldChime(880);
        return;
      }
      if (!activeShop && target.kind === "zone" && target.id === "fps-arena") {
        onStartFps();
        playWorldChime(920);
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
      broadcastChat,
      broadcastEmote,
      broadcastShopAction,
      canvasHandleRef,
      enterShopWithTransition,
      handleOpenShopCounter,
      logSelf,
      onStartBasketball,
      onStartFps,
      onStartKarting,
      onStartRacquet,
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

  const handleSendChat = useCallback(
    (text: string) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      canvasHandleRef.current?.say(cleaned, true);
      broadcastChat(cleaned);
      logSelf("chat", cleaned);
      if (soundscape !== "off") playWorldChime(740);
      chatInputRef.current?.blur();
    },
    [broadcastChat, canvasHandleRef, chatInputRef, logSelf, soundscape],
  );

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

  function handleBrewMatcha() {
    setCoffeeCups((c) => c + 1);
    setActivePanel(null);
    canvasHandleRef.current?.spawnCoffeeSteamBurst();
    canvasHandleRef.current?.playItemShowcase("matcha-frappe", "sip");
    const line = "Studio Damo Matcha! 100% bagong tabas na damo!";
    canvasHandleRef.current?.say(line);
    broadcastCoffeeBrew();
    broadcastEmote("coffee");
    broadcastChat(line);
    logSelf("coffee", "brewed a cup of Studio Damo Matcha");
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
    handleBrewMatcha,
    handleTossCoin,
    handleShopAction,
    handleShuttleRide,
    handleMountBike,
  };
}
