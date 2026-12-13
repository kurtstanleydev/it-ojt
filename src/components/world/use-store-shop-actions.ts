"use client";

import { useCallback, type Dispatch, type RefObject, type SetStateAction } from "react";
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
  buyStarsbakMerch,
  checkoutSevenEvelyn,
  consumeTableItem,
  finishMicrowaveHeat,
  getStoreCatalogItem,
  pumpJabiliGravy,
  removeItemFromBasket,
  submitJabiliOrder,
  submitStarsbakOrder,
  toggleStarsbakCondiment,
  toggleStarsbakLaptop,
  withdrawAtmCash,
  type StoreCartEntry,
  type StoreCliqqSlip,
  type StoreDiningMode,
  type StoreSessionState,
} from "@/lib/world/store-experience";
import type { StoreRoleplayAction, WorldEmoteId } from "@/lib/world/types";

interface UseStoreShopActionsOptions {
  session: StoreSessionState | null;
  setSession: Dispatch<SetStateAction<StoreSessionState | null>>;
  setIsOrderReady: Dispatch<SetStateAction<boolean>>;
  timersRef: RefObject<number[]>;
  canvasHandleRef: RefObject<WorldCanvasHandle | null>;
  triggerTransientAction: (
    action: StoreRoleplayAction,
    durationMs?: number,
    slurpeeHex?: string,
  ) => void;
  onBroadcastChat: (text: string) => void;
  onBroadcastEmote: (emote: WorldEmoteId) => void;
  onBroadcastShopAction: (text: string) => void;
  onLogSelf: (kind: "shop", text: string) => void;
}

export function useStoreShopActions(options: UseStoreShopActionsOptions) {
  const {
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
  } = options;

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
    [
      canvasHandleRef,
      onBroadcastShopAction,
      onLogSelf,
      session,
      setIsOrderReady,
      setSession,
      timersRef,
    ],
  );

  const handlePumpGravy = useCallback(() => {
    setSession((prev) => (prev ? pumpJabiliGravy(prev) : prev));
    triggerTransientAction("pump-gravy", 950);
    canvasHandleRef.current?.say("Pumped hot unlimited Jabili gravy!");
    playWorldChime(660);
  }, [canvasHandleRef, setSession, triggerTransientAction]);

  const handleToggleCondiment = useCallback(
    (kind: "ketchup" | "utensils") => {
      setSession((prev) =>
        prev
          ? {
              ...prev,
              hasKetchup: kind === "ketchup" ? !prev.hasKetchup : prev.hasKetchup,
              hasUtensils:
                kind === "utensils" ? !prev.hasUtensils : prev.hasUtensils,
            }
          : prev,
      );
      playWorldChime(620);
    },
    [setSession],
  );

  const handleAddBasket = useCallback(
    (itemId: string, opts?: { note?: string; flavorHex?: string }) => {
      setSession((prev) => (prev ? addItemToBasket(prev, itemId, opts) : prev));
      playWorldChime(680);
    },
    [setSession],
  );

  const handleRemoveBasket = useCallback(
    (itemId: string) => {
      setSession((prev) => (prev ? removeItemFromBasket(prev, itemId) : prev));
    },
    [setSession],
  );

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
    [canvasHandleRef, setSession, triggerTransientAction],
  );

  const handleBrewCityCafe = useCallback(
    (itemId: string) => {
      const cat = getStoreCatalogItem(itemId);
      setSession((prev) => (prev ? addItemToBasket(prev, itemId) : prev));
      triggerTransientAction("brew-cafe", 1150);
      canvasHandleRef.current?.say(`Brewing ${cat?.shortName ?? "City Café"}!`);
      playCoffeeBrewSfx();
    },
    [canvasHandleRef, setSession, triggerTransientAction],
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
    [canvasHandleRef, session, setSession, timersRef, triggerTransientAction],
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
    [canvasHandleRef, setSession],
  );

  const handleWithdrawAtm = useCallback(
    (amount: number) => {
      setSession((prev) => (prev ? withdrawAtmCash(prev, amount) : prev));
      canvasHandleRef.current?.say(`Withdrew ₱${amount} from 24/7 Bank ATM!`);
      playWorldChime(880);
    },
    [canvasHandleRef, setSession],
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
      setSession,
      timersRef,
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
    [canvasHandleRef, onBroadcastChat, session, setSession, triggerTransientAction],
  );

  const handleSubmitStarsbakOrder = useCallback(
    (
      cart: readonly StoreCartEntry[],
      cupName: string,
      diningMode: StoreDiningMode,
    ): string | null => {
      if (!session) return "Not inside Starsbak.";
      const res = submitStarsbakOrder(session, cart, cupName, diningMode, Date.now(), 3000);
      if (res.error || !res.order) return res.error ?? "Could not craft order.";
      const finalCup = res.order.cupName ?? "Internh";
      const summary = `${res.order.items.length} item${res.order.items.length === 1 ? "" : "s"}`;
      setSession(res.state);
      setIsOrderReady(false);
      playCoffeeBrewSfx();
      canvasHandleRef.current?.say(`Ordered for "${finalCup}" at Starsbak!`);
      canvasHandleRef.current?.setKeeperSpeech(
        `Got it! Pulling fresh espresso for "${finalCup}"...`,
      );
      onBroadcastShopAction(`ordered ${summary} at Starsbak ("${finalCup}")`);
      onLogSelf("shop", `ordered ${summary} at Starsbak`);

      const t = window.setTimeout(() => {
        setIsOrderReady(true);
        playWorldChime(988);
        canvasHandleRef.current?.setKeeperSpeech(
          `Order up for "${finalCup}" at the Hand-Off Pickup Bar!`,
        );
      }, 3000);
      timersRef.current.push(t);
      return null;
    },
    [
      canvasHandleRef,
      onBroadcastShopAction,
      onLogSelf,
      session,
      setIsOrderReady,
      setSession,
      timersRef,
    ],
  );

  const handleToggleStarsbakCondiment = useCallback(
    (condiment: string) => {
      setSession((prev) => (prev ? toggleStarsbakCondiment(prev, condiment) : prev));
      triggerTransientAction("condiment", 850);
      canvasHandleRef.current?.say(`Customized drink with ${condiment}!`);
      playWorldChime(660);
    },
    [canvasHandleRef, setSession, triggerTransientAction],
  );

  const handleBuyStarsbakMerch = useCallback(
    (merchId: string): string | null => {
      if (!session) return "Not inside Starsbak.";
      const res = buyStarsbakMerch(session, merchId);
      if (res.error || !res.item) return res.error ?? "Could not buy item.";
      setSession(res.state);
      playWorldChime(860);
      canvasHandleRef.current?.say(
        res.item.grantsByoDiscount
          ? `Got the ${res.item.name} (-₱10 BYO discount active)!`
          : `Picked up ${res.item.name}!`,
      );
      onLogSelf("shop", `bought ${res.item.name} at Starsbak`);
      return null;
    },
    [canvasHandleRef, onLogSelf, session, setSession],
  );

  const handleToggleStarsbakLaptop = useCallback(() => {
    setSession((prev) => {
      if (!prev) return prev;
      const next = toggleStarsbakLaptop(prev);
      canvasHandleRef.current?.say(
        next.isLaptopOpen
          ? "Connected to Starsbak_Free_WiFi_5G — OJT deep work mode!"
          : "Closed laptop — enjoying the café vibe.",
      );
      return next;
    });
    playWorldChime(720);
  }, [canvasHandleRef, setSession]);

  const handleSnapMascotPhoto = useCallback(() => {
    playCameraShutterSfx();
    canvasHandleRef.current?.capturePostcard("Jabili Bee Photo-Op");
    canvasHandleRef.current?.say("Snapped a souvenir photo with Jabili Bee!");
    onBroadcastEmote("cheer");
    onBroadcastShopAction("snapped a photo with Jabili Bee at Jabili");
    onLogSelf("shop", "snapped a photo with Jabili Bee at Jabili");
  }, [canvasHandleRef, onBroadcastEmote, onBroadcastShopAction, onLogSelf]);

  return {
    handleSubmitJabiliOrder,
    handlePumpGravy,
    handleToggleCondiment,
    handleAddBasket,
    handleRemoveBasket,
    handleDispenseSlurpee,
    handleBrewCityCafe,
    handleStartMicrowave,
    handlePrintCliqqSlip,
    handleWithdrawAtm,
    handleSevenCheckout,
    handleSubmitStarsbakOrder,
    handleToggleStarsbakCondiment,
    handleBuyStarsbakMerch,
    handleToggleStarsbakLaptop,
    handleEatTableItem,
    handleSnapMascotPhoto,
  };
}
