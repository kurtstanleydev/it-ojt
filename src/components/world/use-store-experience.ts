"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { JabiliModalMode } from "@/components/world/world-jabili-modal";
import type { SevenModalMode } from "@/components/world/world-seven-modal";
import type { JabiliPhotoPose } from "@/components/world/world-store-hud";
import type { WorldCanvasHandle } from "@/components/world/world-office-canvas";
import {
  playBarcodeBeepSfx,
  playCameraShutterSfx,
  playCoffeeBrewSfx,
  playMicrowaveDingSfx,
  playMunchSfx,
  playWorldChime,
} from "@/lib/world/sfx";
import {
  addCliqqSlip,
  addItemToBasket,
  checkoutSevenEvelyn,
  claimJabiliOrder,
  clearClaygoTray,
  consumeTableItem,
  createInitialStoreSession,
  deriveStoreCarryVisual,
  finishMicrowaveHeat,
  getStoreCatalogItem,
  pickUpFromTable,
  placeCarriedOnTable,
  pumpJabiliGravy,
  removeItemFromBasket,
  submitJabiliOrder,
  withdrawAtmCash,
  type StoreCartEntry,
  type StoreCliqqSlip,
  type StoreDiningMode,
  type StoreSessionState,
} from "@/lib/world/store-experience";
import type {
  StoreLiveVisualState,
  StoreRoleplayAction,
  StoreStationActionId,
  WorldEmoteId,
  WorldShopInteriorInfo,
} from "@/lib/world/types";

export type ActiveStoreModal = JabiliModalMode | SevenModalMode | null;

export function useStoreExperience(options: {
  activeShop: WorldShopInteriorInfo | null;
  canvasHandleRef: React.RefObject<WorldCanvasHandle | null>;
  onBroadcastChat: (text: string) => void;
  onBroadcastEmote: (emote: WorldEmoteId) => void;
  onBroadcastShopAction: (text: string) => void;
  onLogSelf: (kind: "shop", text: string) => void;
}) {
  const {
    activeShop,
    canvasHandleRef,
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

  // Initialize or reset store session cleanly whenever entering/leaving Jabili or Seven Evelyn
  const activeShopId = activeShop?.shopId ?? null;
  useEffect(() => {
    clearTimers();
    const id = window.requestAnimationFrame(() => {
      setActiveModal(null);
      setIsOrderReady(false);
      setSeatedStationId(null);
      setIsPhotoOpMode(false);
      setLiveAction({ action: null, seq: 0, slurpeeHex: "#38BDF8" });
      if (activeShopId === "jabili" || activeShopId === "seven-evelyn") {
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

  // Push live 3D visual state (carried tray/basket, table food, gravy/slurpee/microwave/photo FX) to engine
  useEffect(() => {
    const h = canvasHandleRef.current;
    if (!h) return;
    if (!session) {
      h.setStoreVisual(null);
      return;
    }
    const { carry, count } = deriveStoreCarryVisual(session);
    const visual: StoreLiveVisualState = {
      carry,
      carryItemCount: count,
      activeAction: isPhotoOpMode ? photoPose : liveAction.action,
      actionProgress: 0,
      actionSeq: liveAction.seq,
      tableItems: session.tableItems.map((it) => it.prop),
      tableHasEmptyTray: session.hasEmptyTray,
      hasReadyClaimOrder: Boolean(session.pendingOrder && isOrderReady),
      isMicrowaving: Boolean(session.microwaveJob),
      slurpeeColorHex: liveAction.slurpeeHex,
      isPhotoOpMode,
    };
    h.setStoreVisual(visual);
  }, [canvasHandleRef, isOrderReady, isPhotoOpMode, liveAction, photoPose, session]);

  const handleInteriorSeatChange = useCallback((stationId: string | null) => {
    setSeatedStationId(stationId);
    setSession((prev) => {
      if (!prev) return prev;
      return stationId ? placeCarriedOnTable(prev) : pickUpFromTable(prev);
    });
  }, []);

  const handleClaimOrder = useCallback(() => {
    setSession((prev) => {
      if (!prev?.pendingOrder) return prev;
      const num = prev.pendingOrder.orderNumber;
      canvasHandleRef.current?.say(`Claimed Order #${num} — time to find a booth!`);
      canvasHandleRef.current?.setKeeperSpeech(`Enjoy your Jabili meal, Order #${num}!`);
      playWorldChime(820);
      return claimJabiliOrder(prev);
    });
    setIsOrderReady(false);
  }, [canvasHandleRef]);

  const handleClaygoReturn = useCallback(() => {
    setSession((prev) => (prev ? clearClaygoTray(prev) : prev));
    const shopTitle = activeShopId === "jabili" ? "Jabili" : "Seven Evelyn";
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
      if (action === "sev-claygo") {
        if (sessionRef.current?.hasEmptyTray) {
          handleClaygoReturn();
        } else {
          canvasHandleRef.current?.say("CLAYGO bin — toss wrappers here after eating!");
          playWorldChime(640);
        }
        return;
      }
      setActiveModal(action);
    },
    [
      canvasHandleRef,
      handleClaimOrder,
      handleClaygoReturn,
      triggerTransientAction,
    ],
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
    return false;
  }, [activeShopId]);

  const handleSubmitJabiliOrder = useCallback(
    (
      cart: readonly StoreCartEntry[],
      diningMode: StoreDiningMode,
      payMethod: "cash" | "qr",
    ): string | null => {
      if (!session) return "Not inside Jabili.";
      const res = submitJabiliOrder(session, cart, diningMode, Date.now(), 3200);
      if (res.error || !res.order) return res.error ?? "Could not place order.";
      const orderNum = res.order.orderNumber;
      const summary = `${res.order.items.length} item${res.order.items.length === 1 ? "" : "s"}`;
      setSession(res.state);
      setIsOrderReady(false);
      playWorldChime(740);
      canvasHandleRef.current?.say(
        `Ordered #${orderNum} (${payMethod === "qr" ? "QR" : "Cash"})!`,
      );
      canvasHandleRef.current?.setKeeperSpeech(
        `Order #${orderNum} received! Preparing ${summary}...`,
      );
      onBroadcastShopAction(`placed Order #${orderNum} at Jabili`);
      onLogSelf("shop", `ordered ${summary} (#${orderNum}) at Jabili`);

      const t = window.setTimeout(() => {
        setIsOrderReady(true);
        playWorldChime(988);
        canvasHandleRef.current?.setKeeperSpeech(
          `Now serving Order #${orderNum} at the Claim Counter!`,
        );
      }, 3200);
      timersRef.current.push(t);
      return null;
    },
    [canvasHandleRef, onBroadcastShopAction, onLogSelf, session],
  );

  const handlePumpGravy = useCallback(() => {
    setSession((prev) => (prev ? pumpJabiliGravy(prev) : prev));
    triggerTransientAction("pump-gravy", 950);
    canvasHandleRef.current?.say("Pumped hot unlimited Jabili gravy!");
    playWorldChime(660);
  }, [canvasHandleRef, triggerTransientAction]);

  const handleToggleCondiment = useCallback((kind: "ketchup" | "utensils") => {
    setSession((prev) =>
      prev
        ? {
            ...prev,
            hasKetchup: kind === "ketchup" ? !prev.hasKetchup : prev.hasKetchup,
            hasUtensils: kind === "utensils" ? !prev.hasUtensils : prev.hasUtensils,
          }
        : prev,
    );
    playWorldChime(620);
  }, []);

  const handleAddBasket = useCallback(
    (itemId: string, opts?: { note?: string; flavorHex?: string }) => {
      setSession((prev) => (prev ? addItemToBasket(prev, itemId, opts) : prev));
      playWorldChime(680);
    },
    [],
  );

  const handleRemoveBasket = useCallback((itemId: string) => {
    setSession((prev) => (prev ? removeItemFromBasket(prev, itemId) : prev));
  }, []);

  const handleDispenseSlurpee = useCallback(
    (flavorLabel: string, flavorHex: string) => {
      setSession((prev) =>
        prev
          ? addItemToBasket(prev, "sev-slurpee-cup", {
              note: flavorLabel,
              flavorHex,
            })
          : prev,
      );
      triggerTransientAction("dispense-slurpee", 1100, flavorHex);
      canvasHandleRef.current?.say(`Swirled a ${flavorLabel} Slurpee!`);
      playWorldChime(780);
    },
    [canvasHandleRef, triggerTransientAction],
  );

  const handleBrewCityCafe = useCallback(
    (itemId: string) => {
      const cat = getStoreCatalogItem(itemId);
      setSession((prev) => (prev ? addItemToBasket(prev, itemId) : prev));
      triggerTransientAction("brew-cafe", 1150);
      canvasHandleRef.current?.say(`Brewing ${cat?.shortName ?? "City Café"}!`);
      playCoffeeBrewSfx();
    },
    [canvasHandleRef, triggerTransientAction],
  );

  const handleStartMicrowave = useCallback(
    (uid: string) => {
      const meal = session?.carriedItems.find((it) => it.uid === uid);
      if (!meal) return;
      setSession((prev) =>
        prev
          ? {
              ...prev,
              microwaveJob: {
                uid,
                itemName: meal.shortName,
                finishAtMs: Date.now() + 2800,
              },
            }
          : prev,
      );
      triggerTransientAction("microwave", 2800);
      canvasHandleRef.current?.say(`Microwaving ${meal.shortName} (45s)...`);
      const t = window.setTimeout(() => {
        setSession((prev) => (prev ? finishMicrowaveHeat(prev, uid) : prev));
        playMicrowaveDingSfx();
        canvasHandleRef.current?.say(`${meal.shortName} is piping hot! DING!`);
      }, 2800);
      timersRef.current.push(t);
    },
    [canvasHandleRef, session, triggerTransientAction],
  );

  const handlePrintCliqqSlip = useCallback(
    (service: StoreCliqqSlip["service"], detail: string, amount: number) => {
      setSession((prev) => {
        if (!prev) return prev;
        const { state, slip } = addCliqqSlip(prev, service, detail, amount);
        canvasHandleRef.current?.say(
          `Printed CLiQQ slip ${slip.refCode} — pay at Kuya Jun!`,
        );
        return state;
      });
      playBarcodeBeepSfx();
    },
    [canvasHandleRef],
  );

  const handleWithdrawAtm = useCallback(
    (amount: number) => {
      setSession((prev) => (prev ? withdrawAtmCash(prev, amount) : prev));
      canvasHandleRef.current?.say(`Withdrew ₱${amount} from 24/7 Bank ATM!`);
      playWorldChime(880);
    },
    [canvasHandleRef],
  );

  const handleSevenCheckout = useCallback(
    (method: "cash" | "gcash" | "card"): string | null => {
      if (!session) return "Not inside Seven Evelyn.";
      const res = checkoutSevenEvelyn(session);
      if (res.error) return res.error;
      setSession(res.state);
      triggerTransientAction("checkout-scan", 1000);
      playBarcodeBeepSfx();
      const t = window.setTimeout(() => playBarcodeBeepSfx(), 160);
      timersRef.current.push(t);
      const label = `${res.itemCount} item${res.itemCount === 1 ? "" : "s"}${res.slipCount > 0 ? ` + ${res.slipCount} CLiQQ` : ""}`;
      canvasHandleRef.current?.say(`Paid ₱${res.totalPaid} (${method.toUpperCase()})!`);
      canvasHandleRef.current?.setKeeperSpeech("Thank you po! Enjoy your 24/7 fuel!");
      onBroadcastShopAction(`checked out ${label} at Seven Evelyn`);
      onLogSelf("shop", `checked out ${label} at Seven Evelyn`);
      return null;
    },
    [
      canvasHandleRef,
      onBroadcastShopAction,
      onLogSelf,
      session,
      triggerTransientAction,
    ],
  );

  const handleEatTableItem = useCallback(
    (uid: string) => {
      if (!session) return;
      const res = consumeTableItem(session, uid);
      if (!res) return;
      setSession(res.state);
      triggerTransientAction(res.kind === "sip" ? "sip" : "eat", 950);
      canvasHandleRef.current?.say(res.speech);
      if (res.kind === "sip") playWorldChime(700);
      else playMunchSfx();
      if (res.finishedItem) {
        onBroadcastChat(res.speech);
      }
    },
    [canvasHandleRef, onBroadcastChat, session, triggerTransientAction],
  );

  const handleSnapMascotPhoto = useCallback(() => {
    playCameraShutterSfx();
    canvasHandleRef.current?.capturePostcard("Jabili Bee Photo-Op");
    canvasHandleRef.current?.say("Snapped a souvenir photo with Jabili Bee!");
    onBroadcastEmote("cheer");
    onBroadcastShopAction("snapped a photo with Jabili Bee at Jabili");
    onLogSelf("shop", "snapped a photo with Jabili Bee at Jabili");
  }, [canvasHandleRef, onBroadcastEmote, onBroadcastShopAction, onLogSelf]);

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
    handleSubmitJabiliOrder,
    handleClaimOrder,
    handlePumpGravy,
    handleToggleCondiment,
    handleClaygoReturn,
    handleAddBasket,
    handleRemoveBasket,
    handleDispenseSlurpee,
    handleBrewCityCafe,
    handleStartMicrowave,
    handlePrintCliqqSlip,
    handleWithdrawAtm,
    handleSevenCheckout,
    handleEatTableItem,
    handleSnapMascotPhoto,
  };
}
