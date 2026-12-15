"use client";

import { CheckCircle2, UtensilsCrossed, X } from "lucide-react";
import { useMemo, useState } from "react";
import {
  JabiliPaymentView,
  JabiliReceiptView,
  JabiliReviewView,
} from "@/components/world/world-jabili-checkout-views";
import {
  JabiliCustomizeView,
  JabiliSecondaryStations,
} from "@/components/world/world-jabili-customize-view";
import {
  JabiliMenuView,
  JabiliWelcomeView,
} from "@/components/world/world-jabili-menu-views";
import { KioskStepBar, StoreModalShell } from "@/components/world/world-store-ui";
import {
  computeCartTotal,
  getCatalogByShop,
  JABILI_LOGO_IMAGE,
  type JabiliCategory,
  type StoreCartEntry,
  type StoreCatalogItem,
  type StoreDiningMode,
  type StoreSessionState,
} from "@/lib/world/store-experience";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export type JabiliModalMode =
  | "jabili-kiosk"
  | "jabili-counter"
  | "jabili-gravy"
  | "jabili-kitchen";

type KioskStep = "welcome" | "menu" | "customize" | "review" | "payment" | "receipt";

const JABILI_STEPS: ReadonlyArray<{ id: KioskStep; label: string }> = [
  { id: "welcome", label: "Dining" },
  { id: "menu", label: "Menu" },
  { id: "review", label: "Order" },
  { id: "payment", label: "Pay" },
  { id: "receipt", label: "Claim" },
];

interface WorldJabiliModalProps {
  mode: JabiliModalMode;
  session: StoreSessionState;
  isOrderReady: boolean;
  graphicsQuality?: WorldGraphicsQuality;
  onSubmitOrder: (
    cart: readonly StoreCartEntry[],
    diningMode: StoreDiningMode,
    payMethod: "cash" | "qr",
  ) => string | null;
  onClaimOrder: () => void;
  onPumpGravy: () => void;
  onToggleCondiment: (kind: "ketchup" | "utensils") => void;
  onClaygoReturn: () => void;
  onWalkToStation: (stationId: string) => void;
  onClose: () => void;
}

export function WorldJabiliModal({
  mode,
  session,
  isOrderReady,
  graphicsQuality = "balanced",
  onSubmitOrder,
  onClaimOrder,
  onPumpGravy,
  onToggleCondiment,
  onClaygoReturn,
  onWalkToStation,
  onClose,
}: WorldJabiliModalProps) {
  const [step, setStep] = useState<KioskStep>(() =>
    session.pendingOrder ? "receipt" : "welcome",
  );
  const [category, setCategory] = useState<"all" | JabiliCategory>("all");
  const [diningMode, setDiningMode] = useState<StoreDiningMode>(session.diningMode);
  const [selectedItem, setSelectedItem] = useState<StoreCatalogItem | null>(null);
  const [cart, setCart] = useState<StoreCartEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  const items = useMemo(
    () => (category === "all" ? getCatalogByShop("jabili") : getCatalogByShop("jabili", category)),
    [category],
  );
  const cartTotal = useMemo(() => computeCartTotal(cart), [cart]);
  const cartCount = useMemo(() => cart.reduce((acc, e) => acc + e.qty, 0), [cart]);

  if (mode === "jabili-gravy" || mode === "jabili-kitchen") {
    return (
      <JabiliSecondaryStations
        mode={mode}
        session={session}
        isOrderReady={isOrderReady}
        onPumpGravy={onPumpGravy}
        onToggleCondiment={onToggleCondiment}
        onClaygoReturn={onClaygoReturn}
        onWalkToStation={onWalkToStation}
        onClose={onClose}
      />
    );
  }

  function addEntryToCart(entry: StoreCartEntry) {
    setError(null);
    setCart((prev) => {
      const idx = prev.findIndex(
        (e) =>
          e.itemId === entry.itemId &&
          e.note === entry.note &&
          e.unitPriceOverride === entry.unitPriceOverride,
      );
      if (idx >= 0) {
        const copy = [...prev];
        const cur = copy[idx]!;
        copy[idx] = { ...cur, qty: Math.min(8, cur.qty + entry.qty) };
        return copy;
      }
      return [...prev, entry];
    });
  }

  function changeCartQty(index: number, delta: number) {
    setError(null);
    setCart((prev) => {
      const target = prev[index];
      if (!target) return prev;
      const nextQty = target.qty + delta;
      if (nextQty <= 0) return prev.filter((_, i) => i !== index);
      const copy = [...prev];
      copy[index] = { ...target, qty: Math.min(8, nextQty) };
      return copy;
    });
  }

  function handleConfirmPay(method: "qr" | "cash") {
    const err = onSubmitOrder(cart, diningMode, method);
    if (err) {
      setError(err);
      return;
    }
    setCart([]);
    setError(null);
    setStep("receipt");
  }

  return (
    <StoreModalShell
      title={mode === "jabili-kiosk" ? "Jabili Self-Order Kiosk" : "Jabili Counter · Chef Bee"}
      icon={UtensilsCrossed}
      iconClassName="text-[#E31837]"
      walletBalance={session.walletBalance}
      graphicsQuality={graphicsQuality}
      onClose={onClose}
      size="kiosk"
      hideHeader
    >
      <header className="flex shrink-0 items-center justify-between gap-2 bg-[#E31837] px-4 py-2.5 text-white">
        <div className="flex min-w-0 items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={JABILI_LOGO_IMAGE}
            alt="Jabili logo"
            width={32}
            height={32}
            className="h-8 w-8 shrink-0 rounded-full ring-1 ring-white/40"
          />
          <div className="min-w-0">
            <h2 className="truncate text-sm font-extrabold tracking-tight">
              JABILI
            </h2>
            <p className="font-mono text-[10px] text-white/85">
              {mode === "jabili-kiosk" ? "Self-Order Kiosk" : "Counter · Chef Bee"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {step !== "welcome" && step !== "receipt" ? (
            <button
              type="button"
              onClick={() =>
                setDiningMode((m) => (m === "dine-in" ? "take-out" : "dine-in"))
              }
              className="rounded-full bg-white/18 px-2.5 py-1 font-mono text-[10.5px] font-bold uppercase text-white hover:bg-white/28"
            >
              {diningMode === "dine-in" ? "Dine-In" : "Take-Out"}
            </button>
          ) : null}
          <span className="rounded-full bg-black/22 px-2.5 py-1 font-mono text-[10.5px] font-bold tabular-nums">
            ₱{session.walletBalance.toLocaleString()}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Jabili Kiosk"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white transition-transform active:scale-[0.94] hover:bg-white/25"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      <KioskStepBar
        steps={JABILI_STEPS}
        activeStep={step === "customize" ? "menu" : step}
        accentClass="bg-[#E31837] text-white"
        doneClass="bg-[#FFB81C] text-zinc-950"
        onSelectStep={(nextStep) => {
          if (nextStep !== "receipt") setStep(nextStep);
        }}
      />

      {session.pendingOrder && isOrderReady && step !== "receipt" ? (
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-emerald-500/30 bg-emerald-500/12 px-4 py-2">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Order #{session.pendingOrder.orderNumber} is ready!</span>
          </div>
          <button
            type="button"
            onClick={() => {
              onClaimOrder();
              onClose();
            }}
            className="rounded-lg bg-emerald-600 px-3 py-1 font-mono text-[11px] font-bold text-white"
          >
            Claim Tray
          </button>
        </div>
      ) : null}

      {mode === "jabili-counter" && step === "menu" ? (
        <div className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-border bg-subtle/40 px-4 py-1.5">
          {[
            { id: "jabili-kiosk-station", label: "Self-Order Kiosk" },
            { id: "jabili-gravy-station", label: "Unli Gravy" },
            { id: "jabili-mascot-station", label: "Mascot Photo" },
            { id: "jabili-booth-1", label: "Family Booth" },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                onWalkToStation(s.id);
                onClose();
              }}
              className="shrink-0 rounded-full border border-border bg-canvas px-2.5 py-1 font-mono text-[10px] font-semibold text-foreground hover:bg-subtle"
            >
              {s.label}
            </button>
          ))}
        </div>
      ) : null}

      {step === "welcome" ? (
        <JabiliWelcomeView
          onSelectDiningMode={(nextMode) => {
            setDiningMode(nextMode);
            setStep("menu");
          }}
        />
      ) : null}

      {step === "menu" ? (
        <JabiliMenuView
          category={category}
          items={items}
          cart={cart}
          cartCount={cartCount}
          cartTotal={cartTotal}
          onSelectCategory={setCategory}
          onSelectItem={(item) => {
            setSelectedItem(item);
            setStep("customize");
          }}
          onQuickAdd={(item) => addEntryToCart({ itemId: item.id, qty: 1 })}
          onClearCart={() => setCart([])}
          onViewOrder={() => setStep("review")}
        />
      ) : null}

      {step === "customize" && selectedItem ? (
        <JabiliCustomizeView
          item={selectedItem}
          onBack={() => setStep("menu")}
          onAddConfigured={(entry) => {
            addEntryToCart(entry);
            setStep("menu");
          }}
        />
      ) : null}

      {step === "review" ? (
        <JabiliReviewView
          cart={cart}
          diningMode={diningMode}
          cartTotal={cartTotal}
          onChangeQty={changeCartQty}
          onRemoveLine={(idx) => setCart((p) => p.filter((_, i) => i !== idx))}
          onQuickAddUpsell={(item) => addEntryToCart({ itemId: item.id, qty: 1 })}
          onBackToMenu={() => setStep("menu")}
          onProceedToPayment={() => {
            setError(null);
            setStep("payment");
          }}
        />
      ) : null}

      {step === "payment" ? (
        <JabiliPaymentView
          cartTotal={cartTotal}
          walletBalance={session.walletBalance}
          diningMode={diningMode}
          error={error}
          onBack={() => setStep("review")}
          onConfirmPay={handleConfirmPay}
        />
      ) : null}

      {step === "receipt" && session.pendingOrder ? (
        <JabiliReceiptView
          order={session.pendingOrder}
          isOrderReady={isOrderReady}
          onClaimOrder={onClaimOrder}
          onWalkToClaim={() => onWalkToStation("jabili-claim-station")}
          onClose={onClose}
        />
      ) : null}
    </StoreModalShell>
  );
}
