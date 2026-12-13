"use client";

import { CheckCircle2, Plus, ShoppingBag, UtensilsCrossed, X } from "lucide-react";
import { useState } from "react";
import { JabiliPaymentView, JabiliReceiptView, JabiliReviewView } from "@/components/world/world-jabili-checkout-views";
import { JabiliCustomizeView, JabiliSecondaryStations } from "@/components/world/world-jabili-customize-view";
import { StoreModalShell, StoreProductImage } from "@/components/world/world-store-ui";
import {
  computeCartTotal,
  getCatalogByShop,
  JABILI_HERO_IMAGE,
  JABILI_LOGO_IMAGE,
  type JabiliCategory,
  type StoreCartEntry,
  type StoreCatalogItem,
  type StoreDiningMode,
  type StoreSessionState,
} from "@/lib/world/store-experience";
import { cn } from "@/lib/utils";

export type JabiliModalMode =
  | "jabili-kiosk"
  | "jabili-counter"
  | "jabili-gravy"
  | "jabili-kitchen";

type KioskStep = "welcome" | "menu" | "customize" | "review" | "payment" | "receipt";

interface WorldJabiliModalProps {
  mode: JabiliModalMode;
  session: StoreSessionState;
  isOrderReady: boolean;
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

const JABILI_CATEGORIES: ReadonlyArray<{
  id: "all" | JabiliCategory;
  label: string;
  thumb: string;
}> = [
  { id: "all", label: "Best Sellers", thumb: "/images/world/products/jab-1pc.webp" },
  { id: "chicken", label: "Chickenjoy", thumb: "/images/world/products/jab-2pc.webp" },
  { id: "mains", label: "Spag & Burger", thumb: "/images/world/products/jab-spag.webp" },
  { id: "sides", label: "Pies", thumb: "/images/world/products/jab-pie.webp" },
  { id: "drinks", label: "Drinks", thumb: "/images/world/products/jab-coke-float.webp" },
];

export function WorldJabiliModal({
  mode,
  session,
  isOrderReady,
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

  const items =
    category === "all"
      ? getCatalogByShop("jabili")
      : getCatalogByShop("jabili", category);
  const cartTotal = computeCartTotal(cart);
  const cartCount = cart.reduce((acc, e) => acc + e.qty, 0);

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
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <div className="relative h-48 w-full shrink-0 overflow-hidden bg-[#E31837] sm:h-56">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={JABILI_HERO_IMAGE}
              alt="Jabili Chickenjoy and Jolly Spaghetti feast"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#E31837] via-[#E31837]/30 to-transparent" />
            <div className="absolute inset-x-4 bottom-4 flex items-end gap-3 text-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={JABILI_LOGO_IMAGE}
                alt=""
                width={48}
                height={48}
                className="h-12 w-12 shrink-0 rounded-full ring-2 ring-white/80 shadow-md"
              />
              <div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#FFB81C]">
                  Bida ang Saya
                </p>
                <h3 className="mt-0.5 text-2xl font-black tracking-tight sm:text-3xl">
                  Where will you eat today?
                </h3>
              </div>
            </div>
          </div>

          <div className="grid flex-1 grid-cols-2 gap-3 p-4 sm:gap-4 sm:p-6">
            <button
              type="button"
              onClick={() => {
                setDiningMode("dine-in");
                setStep("menu");
              }}
              className="group flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-border bg-canvas p-5 text-center transition-[transform,border-color,background-color] duration-150 active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#E31837] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#E31837]/5"
            >
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E31837] text-white shadow-sm">
                <UtensilsCrossed className="h-8 w-8" aria-hidden="true" />
              </span>
              <div>
                <p className="text-base font-extrabold text-foreground sm:text-lg">
                  Dine-In
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">Eat here</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setDiningMode("take-out");
                setStep("menu");
              }}
              className="group flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-border bg-canvas p-5 text-center transition-[transform,border-color,background-color] duration-150 active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#FF9E1B] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FF9E1B]/8"
            >
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FF9E1B] text-white shadow-sm">
                <ShoppingBag className="h-8 w-8" aria-hidden="true" />
              </span>
              <div>
                <p className="text-base font-extrabold text-foreground sm:text-lg">
                  Take-Out
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Packed to go
                </p>
              </div>
            </button>
          </div>
        </div>
      ) : null}

      {step === "menu" ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
            <nav
              aria-label="Jabili menu categories"
              className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-border bg-subtle/40 p-2 sm:w-[134px] sm:flex-col sm:overflow-y-auto sm:border-r sm:border-b-0 sm:p-2"
            >
              {JABILI_CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={cn(
                      "flex shrink-0 items-center gap-2 rounded-xl border p-1.5 text-left transition-[transform,background-color,border-color] duration-150 active:scale-[0.97] sm:w-full sm:flex-col sm:p-2 sm:text-center",
                      active
                        ? "border-[#E31837] bg-[#E31837]/10 text-[#E31837]"
                        : "border-transparent bg-canvas text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle",
                    )}
                  >
                    <StoreProductImage
                      src={cat.thumb}
                      alt={cat.label}
                      className="h-8 w-8 shrink-0 rounded-lg sm:h-12 sm:w-12"
                    />
                    <span className="text-[11px] font-bold leading-tight">
                      {cat.label}
                    </span>
                  </button>
                );
              })}
            </nav>

            <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {items.map((item) => {
                  const inBagQty = cart
                    .filter((e) => e.itemId === item.id)
                    .reduce((sum, e) => sum + e.qty, 0);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedItem(item);
                        setStep("customize");
                      }}
                      className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-canvas text-left transition-[transform,border-color] duration-150 active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#E31837]/50"
                    >
                      <div className="relative aspect-square w-full overflow-hidden bg-white">
                        <StoreProductImage
                          src={item.image}
                          alt={item.name}
                          className="h-full w-full"
                        />
                        {item.badge ? (
                          <span className="absolute top-2 left-2 rounded-full bg-[#E31837] px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-white shadow-sm">
                            {item.badge}
                          </span>
                        ) : null}
                        {inBagQty > 0 ? (
                          <span className="absolute top-2 right-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-[#FFB81C] px-1.5 font-mono text-[11px] font-black text-zinc-950 shadow-sm tabular-nums">
                            {inBagQty}
                          </span>
                        ) : null}
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-2.5">
                        <p className="line-clamp-2 text-xs font-bold leading-snug text-foreground">
                          {item.name}
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="font-mono text-xs font-extrabold text-[#E31837] tabular-nums">
                            ₱{item.price}
                          </span>
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E31837] text-white">
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-surface px-4 py-2.5">
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-semibold uppercase text-muted-foreground">
                My Order ({cartCount} item{cartCount === 1 ? "" : "s"})
              </p>
              <p className="font-mono text-base font-black text-foreground tabular-nums">
                ₱{cartTotal.toLocaleString()}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {cartCount > 0 ? (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="rounded-lg px-2.5 py-2 font-mono text-[11px] font-semibold text-muted-foreground hover:bg-subtle hover:text-foreground"
                >
                  Clear
                </button>
              ) : null}
              <button
                type="button"
                disabled={cartCount === 0}
                onClick={() => setStep("review")}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E31837] px-4 font-mono text-xs font-bold text-white transition-[transform,opacity] active:scale-[0.97] disabled:opacity-40"
              >
                <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                View My Order
              </button>
            </div>
          </div>
        </div>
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
