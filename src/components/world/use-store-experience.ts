"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useStoreShopActions } from "@/components/world/use-store-shop-actions";
import type { JabiliModalMode } from "@/components/world/world-jabili-modal";
import type { SevenModalMode } from "@/components/world/world-seven-modal";
import type { StarsbakModalMode } from "@/components/world/world-starsbak-modal";
import type { JabiliPhotoPose } from "@/components/world/world-store-hud";
import type { WorldCanvasHandle } from "@/components/world/world-office-canvas";
import { playWorldChime } from "@/lib/world/sfx";
import {
  claimJabiliOrder,
  clearClaygoTray,
  createInitialStoreSession,
  deriveStoreCarryVisual,
  pickUpFromTable,
  placeCarriedOnTable,
  type StoreSessionState,
} from "@/lib/world/store-experience";
import type {
  StoreLiveVisualState,
  StoreRoleplayAction,
  StoreStationActionId,
  WorldEmoteId,
  WorldShopInteriorInfo,
} from "@/lib/world/types";

export type ActiveStoreModal =
  | JabiliModalMode
  | SevenModalMode
  | StarsbakModalMode
  | null;

export function useStoreExperience(options: {
  activeShop: WorldShopInteriorInfo | null;
  canvasHandleRef: React.RefObject<WorldCanvasHandle | null>;
  onStartBoxingRing?: () => void;
  onBroadcastChat: (text: string) => void;
  onBroadcastEmote: (emote: WorldEmoteId) => void;
  onBroadcastShopAction: (text: string) => void;
  onLogSelf: (kind: "shop", text: string) => void;
}) {
  const {
    activeShop,
    canvasHandleRef,
    onStartBoxingRing,
    onBroadcastChat,
    onBroadcastEmote,
    onBroadcastShopAction,
    onLogSelf,
  } = options;

  const [session, setSession] = useState<StoreSessionState | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveStoreModal>(null);
  const [isOrderReady, setIsOrderReady] = useState(false);
  const [seatedStationId, setSeatedStationId] = useState<string | null>(null);
  const [isPhotoOpMode, setIsPhotoOpMode] = useState(false);
  const [photoPose, setPhotoPose] = useState<JabiliPhotoPose>("photo-wave");

  const walletRef = useRef(1500);
  const sessionRef = useRef<StoreSessionState | null>(null);
  const isOrderReadyRef = useRef(false);
  const actionSeqRef = useRef(0);
  const [liveAction, setLiveAction] = useState<{
    action: StoreRoleplayAction | null;
    seq: number;
    slurpeeHex: string;
  }>({ action: null, seq: 0, slurpeeHex: "#38BDF8" });

  const timersRef = useRef<number[]>([]);
  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current.length = 0;
  }, []);

  const triggerTransientAction = useCallback(
    (action: StoreRoleplayAction, durationMs = 1100, slurpeeHex?: string) => {
      actionSeqRef.current += 1;
      const seq = actionSeqRef.current;
      setLiveAction((prev) => ({
        action,
        seq,
        slurpeeHex: slurpeeHex ?? prev.slurpeeHex,
      }));
      const id = window.setTimeout(() => {
        setLiveAction((prev) =>
          prev.seq === seq ? { ...prev, action: null } : prev,
        );
      }, durationMs);
      timersRef.current.push(id);
    },
    [],
  );

  // Initialize or reset store session cleanly whenever entering/leaving a shop
  const activeShopId = activeShop?.shopId ?? null;
  useEffect(() => {
    clearTimers();
    const id = window.requestAnimationFrame(() => {
      setActiveModal(null);
      setIsOrderReady(false);
      setSeatedStationId(null);
      setIsPhotoOpMode(false);
      setLiveAction({ action: null, seq: 0, slurpeeHex: "#38BDF8" });
      if (
        activeShopId === "jabili" ||
        activeShopId === "seven-evelyn" ||
        activeShopId === "starsbak"
      ) {
        setSession(createInitialStoreSession(activeShopId, walletRef.current));
      } else {
        setSession(null);
      }
    });
    return () => {
      window.cancelAnimationFrame(id);
      clearTimers();
    };
  }, [activeShopId, clearTimers]);

  // Persist wallet balance and keep stable refs for canvas callbacks
  useEffect(() => {
    sessionRef.current = session;
    if (session) walletRef.current = session.walletBalance;
  }, [session]);
  useEffect(() => {
    isOrderReadyRef.current = isOrderReady;
  }, [isOrderReady]);

  // Close store modal or exit Jabili Bee Photo-Op cleanly on Escape
  useEffect(() => {
    if (!activeModal && !isPhotoOpMode) return;
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      e.preventDefault();
      if (activeModal) setActiveModal(null);
      else if (isPhotoOpMode) setIsPhotoOpMode(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeModal, isPhotoOpMode]);

  // Push live 3D visual state (carried tray/basket, table food, FX) to engine
  useEffect(() => {
    const h = canvasHandleRef.current;
    if (!h) return;
    if (!session) {
      h.setStoreVisual(null);
      return;
    }
    const { carry, count } = deriveStoreCarryVisual(session);
    const activeSeatedLaptop =
      session.shopId === "starsbak" &&
      seatedStationId !== null &&
      session.isLaptopOpen;
    const visual: StoreLiveVisualState = {
      carry,
      carryItemCount: count,
      activeAction: isPhotoOpMode
        ? photoPose
        : liveAction.action ?? (activeSeatedLaptop ? "laptop-work" : null),
      actionProgress: 0,
      actionSeq: liveAction.seq,
      tableItems: session.tableItems.map((it) => it.prop),
      tableHasEmptyTray: session.hasEmptyTray,
      tableHasLaptop: activeSeatedLaptop,
      hasReadyClaimOrder: Boolean(session.pendingOrder && isOrderReady),
      isEspressoBrewing:
        session.shopId === "starsbak" &&
        Boolean(session.pendingOrder && !isOrderReady),
      isMicrowaving: Boolean(session.microwaveJob),
      slurpeeColorHex: liveAction.slurpeeHex,
      isPhotoOpMode,
    };
    h.setStoreVisual(visual);
  }, [
    canvasHandleRef,
    isOrderReady,
    isPhotoOpMode,
    liveAction,
    photoPose,
    seatedStationId,
    session,
  ]);

  const handleInteriorSeatChange = useCallback((stationId: string | null) => {
    setSeatedStationId(stationId);
    setSession((prev) => {
      if (!prev) return prev;
      if (stationId) return placeCarriedOnTable(prev);
      const picked = pickUpFromTable(prev);
      return picked.isLaptopOpen ? { ...picked, isLaptopOpen: false } : picked;
    });
  }, []);

  const handleClaimOrder = useCallback(() => {
    setSession((prev) => {
      if (!prev?.pendingOrder) return prev;
      const num = prev.pendingOrder.orderNumber;
      const cupName = prev.pendingOrder.cupName;
      if (prev.shopId === "starsbak") {
        canvasHandleRef.current?.say(
          `Picked up "${cupName}" at Hand-Off — time to find a table!`,
        );
        canvasHandleRef.current?.setKeeperSpeech(
          `Enjoy your crafted drink, ${cupName}! Free Wi-Fi is on!`,
        );
      } else {
        canvasHandleRef.current?.say(`Claimed Order #${num} — time to find a booth!`);
        canvasHandleRef.current?.setKeeperSpeech(`Enjoy your Jabili meal, Order #${num}!`);
      }
      playWorldChime(820);
      return claimJabiliOrder(prev);
    });
    setIsOrderReady(false);
  }, [canvasHandleRef]);

  const handleClaygoReturn = useCallback(() => {
    setSession((prev) => (prev ? clearClaygoTray(prev) : prev));
    const shopTitle =
      activeShopId === "jabili"
        ? "Jabili"
        : activeShopId === "starsbak"
          ? "Starsbak"
          : "Seven Evelyn";
    canvasHandleRef.current?.say("CLAYGO complete! Table & tray cleared.");
    canvasHandleRef.current?.setKeeperSpeech("Salamat for practicing CLAYGO!");
    onBroadcastEmote("wave");
    onLogSelf("shop", `practiced CLAYGO at ${shopTitle}`);
    playWorldChime(780);
  }, [activeShopId, canvasHandleRef, onBroadcastEmote, onLogSelf]);

  const handleStationAction = useCallback(
    (action: StoreStationActionId) => {
      if (action === "jabili-photo") {
        setIsPhotoOpMode(true);
        setPhotoPose("photo-wave");
        triggerTransientAction("photo-wave", 600);
        canvasHandleRef.current?.say("Cheese with Jabili Bee!");
        return;
      }
      if (action === "jabili-claim") {
        const cur = sessionRef.current;
        if (cur?.pendingOrder && isOrderReadyRef.current) {
          handleClaimOrder();
        } else if (cur?.pendingOrder) {
          canvasHandleRef.current?.say(
            `Order #${cur.pendingOrder.orderNumber} is still cooking...`,
          );
          playWorldChime(520);
        } else {
          canvasHandleRef.current?.say("No pending order — ordering at counter!");
          setActiveModal("jabili-counter");
        }
        return;
      }
      if (action === "starsbak-pickup") {
        const cur = sessionRef.current;
        if (cur?.pendingOrder && isOrderReadyRef.current) {
          handleClaimOrder();
        } else if (cur?.pendingOrder) {
          canvasHandleRef.current?.say(
            `Barista Bea is still crafting "${cur.pendingOrder.cupName}"...`,
          );
          playWorldChime(540);
        } else {
          canvasHandleRef.current?.say("Ordering a handcrafted drink from Barista Bea!");
          setActiveModal("starsbak-counter");
        }
        return;
      }
      if (action === "sev-claygo") {
        if (sessionRef.current?.hasEmptyTray) {
          handleClaygoReturn();
        } else {
          canvasHandleRef.current?.say("CLAYGO bin — toss wrappers here after eating!");
          playWorldChime(640);
        }
        return;
      }
      if (action === "gym-boxing-ring") {
        onStartBoxingRing?.();
        return;
      }
      setActiveModal(action);
    },
    [canvasHandleRef, handleClaimOrder, handleClaygoReturn, onStartBoxingRing, triggerTransientAction],
  );

  const handleOpenShopCounter = useCallback(() => {
    if (activeShopId === "jabili") {
      setActiveModal("jabili-counter");
      return true;
    }
    if (activeShopId === "seven-evelyn") {
      setActiveModal("sev-checkout");
      return true;
    }
    if (activeShopId === "starsbak") {
      setActiveModal("starsbak-counter");
      return true;
    }
    return false;
  }, [activeShopId]);

  const shopActions = useStoreShopActions({
    session,
    setSession,
    setIsOrderReady,
    timersRef,
    canvasHandleRef,
    triggerTransientAction,
    onBroadcastChat,
    onBroadcastEmote,
    onBroadcastShopAction,
    onLogSelf,
  });

  return {
    session,
    activeModal,
    setActiveModal,
    isOrderReady,
    isSeated: seatedStationId !== null,
    isPhotoOpMode,
    photoPose,
    setPhotoPose: (p: JabiliPhotoPose) => {
      setPhotoPose(p);
      triggerTransientAction(p, 700);
    },
    exitPhotoOp: () => setIsPhotoOpMode(false),
    handleInteriorSeatChange,
    handleStationAction,
    handleOpenShopCounter,
    handleClaimOrder,
    handleClaygoReturn,
    ...shopActions,
  };
}
