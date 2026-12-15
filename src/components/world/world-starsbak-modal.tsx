"use client";

import { CheckCircle2, Coffee, Croissant, Plus, ShoppingBag, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { StarsbakCondimentModal, StarsbakReviewView, StarsbakTrackerView } from "@/components/world/world-starsbak-checkout-views";
import { StarsbakCustomizeView } from "@/components/world/world-starsbak-customize-view";
import { KioskStepBar, StoreModalShell, StoreProductImage } from "@/components/world/world-store-ui";
import {
  computeCartTotal, getCatalogByShop, misspellStarsbakName, STARSBAK_LOGO_IMAGE, STARSBAK_MERCH_ITEMS,
  type StarsbakCategory, type StoreCartEntry, type StoreCatalogItem, type StoreDiningMode, type StoreSessionState,
} from "@/lib/world/store-experience";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import { cn } from "@/lib/utils";

export type StarsbakModalMode = "starsbak-counter" | "starsbak-pastry" | "starsbak-condiment" | "starsbak-merch";

type StarsbakStep = "menu" | "customize" | "review" | "tracker";
type MenuTab = "all" | StarsbakCategory | "merch";

const STARSBAK_STEPS: ReadonlyArray<{ id: StarsbakStep; label: string }> = [
  { id: "menu", label: "Menu" },
  { id: "customize", label: "Customize" },
  { id: "review", label: "Order" },
  { id: "tracker", label: "Hand-Off" },
];

interface WorldStarsbakModalProps {
  mode: StarsbakModalMode;
  firstName: string;
  session: StoreSessionState;
  isOrderReady: boolean;
  graphicsQuality?: WorldGraphicsQuality;
  onSubmitOrder: (
    cart: readonly StoreCartEntry[],
    cupName: string,
    diningMode: StoreDiningMode,
  ) => string | null;
  onClaimOrder: () => void;
  onToggleCondiment: (condiment: string) => void;
  onBuyMerch: (merchId: string) => string | null;
  onClaygoReturn: () => void;
  onWalkToStation: (stationId: string) => void;
  onClose: () => void;
}

const STARSBAK_TABS: ReadonlyArray<{ id: MenuTab; label: string }> = [
  { id: "all", label: "Featured" },
  { id: "espresso", label: "Espresso" },
  { id: "frappe", label: "Frappe" },
  { id: "bakery", label: "Bakery" },
  { id: "merch", label: "Merch" },
];

export function WorldStarsbakModal({
  mode,
  firstName,
  session,
  isOrderReady,
  graphicsQuality = "balanced",
  onSubmitOrder,
  onClaimOrder,
  onToggleCondiment,
  onBuyMerch,
  onClaygoReturn,
  onWalkToStation,
  onClose,
}: WorldStarsbakModalProps) {
  const [step, setStep] = useState<StarsbakStep>(() =>
    session.pendingOrder ? "tracker" : "menu",
  );
  const [category, setCategory] = useState<MenuTab>(() =>
    mode === "starsbak-pastry"
      ? "bakery"
      : mode === "starsbak-merch"
        ? "merch"
        : "all",
  );
  const [diningMode, setDiningMode] = useState<StoreDiningMode>(session.diningMode);
  const [cupName, setCupName] = useState(() => misspellStarsbakName(firstName));
  const [selectedItem, setSelectedItem] = useState<StoreCatalogItem | null>(null);
  const [cart, setCart] = useState<StoreCartEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  const items = useMemo(
    () => (category === "all" ? getCatalogByShop("starsbak") : category === "merch" ? [] : getCatalogByShop("starsbak", category)),
    [category],
  );
  const cartTotal = useMemo(() => computeCartTotal(cart), [cart]);
  const cartCount = useMemo(() => cart.reduce((acc, e) => acc + e.qty, 0), [cart]);
  const cartQtyById = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of cart) map.set(e.itemId, (map.get(e.itemId) ?? 0) + e.qty);
    return map;
  }, [cart]);

  if (mode === "starsbak-condiment") {
    return (
      <StarsbakCondimentModal
        session={session}
        onToggleCondiment={onToggleCondiment}
        onClaygoReturn={onClaygoReturn}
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
        copy[idx] = { ...cur, qty: Math.min(6, cur.qty + entry.qty) };
        return copy;
      }
      return [...prev, entry];
    });
  }

  function changeCartQty(index: number, delta: number) {
    setError(null);
    setCart((prev) => {
      const cur = prev[index];
      if (!cur) return prev;
      const nextQty = cur.qty + delta;
      if (nextQty <= 0) return prev.filter((_, i) => i !== index);
      const copy = [...prev];
      copy[index] = { ...cur, qty: Math.min(6, nextQty) };
      return copy;
    });
  }

  function handlePlaceOrder() {
    const err = onSubmitOrder(cart, cupName, diningMode);
    if (err) {
      setError(err);
      return;
    }
    setCart([]);
    setError(null);
    setStep("tracker");
  }

  return (
    <StoreModalShell
      title="Starsbak Reserve · Digital Order"
      icon={mode === "starsbak-pastry" ? Croissant : Coffee}
      iconClassName="text-[#00704A]"
      walletBalance={session.walletBalance}
      graphicsQuality={graphicsQuality}
      onClose={onClose}
      size="kiosk"
      hideHeader
    >
      <header className="flex shrink-0 items-center justify-between gap-2 bg-[#1E3932] px-4 py-2.5 text-white">
        <div className="flex min-w-0 items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={STARSBAK_LOGO_IMAGE}
            alt="Starsbak logo"
            width={32}
            height={32}
            className="h-8 w-8 shrink-0 rounded-full ring-1 ring-white/30"
          />
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold tracking-tight">
              STARSBAK
            </h2>
            <p className="font-mono text-[10px] text-[#D4E9E2]/85">
              Mobile Order &amp; Reserve Bar
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {session.hasByoTumbler ? (
            <span className="hidden rounded-full bg-[#00704A] px-2 py-0.5 font-mono text-[10px] font-bold text-white sm:inline-flex">
              BYO -₱10
            </span>
          ) : null}
          <span className="rounded-full bg-white/12 px-2.5 py-1 font-mono text-[10.5px] font-bold tabular-nums">
            ₱{session.walletBalance.toLocaleString()}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Starsbak Order"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/12 text-white transition-transform active:scale-[0.94] hover:bg-white/22"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      <KioskStepBar
        steps={STARSBAK_STEPS}
        activeStep={step}
        accentClass="bg-[#00704A] text-white"
        doneClass="bg-[#1E3932] text-white"
        onSelectStep={(nextStep) => {
          if (nextStep === "menu" || nextStep === "review") setStep(nextStep);
        }}
      />

      {session.pendingOrder && isOrderReady && step !== "tracker" ? (
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-emerald-500/30 bg-[#D4E9E2]/60 px-4 py-2 text-[#1E3932] dark:bg-emerald-500/15 dark:text-emerald-300">
          <div className="flex items-center gap-2 text-xs font-bold">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Order for &ldquo;{session.pendingOrder.cupName}&rdquo; is ready!
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onClaimOrder();
              onClose();
            }}
            className="rounded-full bg-[#00704A] px-3 py-1 font-mono text-[11px] font-bold text-white"
          >
            Claim
          </button>
        </div>
      ) : null}

      {step === "menu" ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="shrink-0 space-y-2 border-b border-border bg-surface px-4 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1 overflow-x-auto no-scrollbar">
                {STARSBAK_TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setError(null);
                      setCategory(t.id);
                    }}
                    className={cn(
                      "shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                      category === t.id
                        ? "bg-[#00704A] text-white"
                        : "bg-subtle text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex shrink-0 gap-1">
                {(["dine-in", "take-out"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDiningMode(m)}
                    className={cn(
                      "rounded-full px-2 py-1 font-mono text-[9.5px] font-bold uppercase sm:px-2.5 sm:text-[10px]",
                      diningMode === m
                        ? "bg-[#1E3932] text-white"
                        : "bg-subtle text-muted-foreground",
                    )}
                  >
                    {m === "dine-in" ? "Here" : "To Go"}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { id: "starsbak-pickup-station", label: "Hand-Off Bar" },
                { id: "starsbak-condiment-station", label: "Condiment Bar" },
                { id: "starsbak-community-north", label: "Coworking Table" },
                { id: "starsbak-lounge-north", label: "Sofa Lounge" },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    onWalkToStation(s.id);
                    onClose();
                  }}
                  className="shrink-0 rounded-full border border-border bg-canvas px-2.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground hover:bg-subtle hover:text-foreground"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-3.5 sm:p-4">
            {error ? (
              <p className="mb-3 rounded-lg border border-destructive/35 bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
                {error}
              </p>
            ) : null}

            {category === "merch" ? (
              <div className="grid grid-cols-2 gap-2.5">
                {STARSBAK_MERCH_ITEMS.map((m) => {
                  const owned = session.purchasedMerchIds.includes(m.id);
                  return (
                    <div
                      key={m.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-border bg-canvas"
                    >
                      <StoreProductImage
                        src={m.image}
                        alt={m.name}
                        bgClassName="bg-[#F2F0EB]"
                        className="aspect-square w-full"
                      />
                      <div className="flex flex-1 flex-col justify-between p-3">
                        <div>
                          <p className="text-xs font-bold leading-snug text-foreground">
                            {m.name}
                          </p>
                          <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                            {m.perk}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          disabled={owned}
                          variant={owned ? "outline" : "default"}
                          onClick={() => {
                            const err = onBuyMerch(m.id);
                            if (err) setError(err);
                          }}
                          className={cn(
                            "mt-3 h-8 w-full rounded-full font-mono text-xs font-bold tabular-nums",
                            !owned ? "bg-[#00704A] text-white hover:bg-[#00704A]/90" : "",
                          )}
                        >
                          {owned ? "Owned" : `Buy · ₱${m.price}`}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 [@media(max-height:520px)]:grid-cols-3">
                {items.map((item) => {
                  const qty = cartQtyById.get(item.id) ?? 0;
                  return (
                    <div
                      key={item.id}
                      className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-canvas text-left transition-[transform,border-color] duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#00704A]/60"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedItem(item);
                          setStep("customize");
                        }}
                        className="relative flex aspect-[4/3] w-full items-center justify-center bg-[#F2F0EB] p-2.5 sm:aspect-square sm:p-3"
                      >
                        <StoreProductImage
                          src={item.image}
                          alt={item.name}
                          bgClassName="bg-[#F2F0EB]"
                          className="h-full w-full rounded-full"
                        />
                        {item.badge ? (
                          <span className="absolute top-2 left-2 rounded-full bg-[#1E3932] px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-[#D4E9E2]">
                            {item.badge}
                          </span>
                        ) : null}
                        {qty > 0 ? (
                          <span className="absolute top-2 right-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-[#00704A] px-1.5 font-mono text-[11px] font-bold text-white shadow-sm tabular-nums">
                            {qty}
                          </span>
                        ) : null}
                      </button>

                      <div className="flex flex-1 flex-col justify-between p-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedItem(item);
                            setStep("customize");
                          }}
                          className="line-clamp-2 text-left text-xs font-bold leading-snug text-foreground hover:text-[#00704A]"
                        >
                          {item.name}
                        </button>
                        <div className="mt-2 flex items-center justify-between gap-1.5">
                          <span className="font-mono text-xs font-bold text-[#00704A] dark:text-emerald-400 tabular-nums">
                            from ₱{item.price}
                          </span>
                          <button
                            type="button"
                            onClick={() => addEntryToCart({ itemId: item.id, qty: 1 })}
                            aria-label={`Quick add ${item.shortName}`}
                            title="Quick add 1 to order"
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-[#00704A] text-white transition-transform active:scale-90 hover:bg-[#005a3b]"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center justify-between gap-3 bg-[#1E3932] px-4 py-2.5 text-white">
            <div className="min-w-0">
              <p className="font-mono text-[10px] text-[#D4E9E2]/80">
                Cup: &ldquo;{cupName}&rdquo; · {cartCount} item{cartCount === 1 ? "" : "s"}
              </p>
              <p className="font-mono text-base font-bold tabular-nums">
                ₱{cartTotal.toLocaleString()}
              </p>
            </div>
            <button
              type="button"
              disabled={cartCount === 0}
              onClick={() => setStep("review")}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#00704A] px-4 font-mono text-xs font-bold text-white transition-[transform,opacity] active:scale-[0.97] disabled:opacity-40"
            >
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              Review Order
            </button>
          </div>
        </div>
      ) : null}

      {step === "customize" && selectedItem ? (
        <StarsbakCustomizeView
          item={selectedItem}
          hasByoTumbler={session.hasByoTumbler}
          onBack={() => setStep("menu")}
          onAddConfigured={(entry) => {
            addEntryToCart(entry);
            setStep("menu");
          }}
        />
      ) : null}

      {step === "review" ? (
        <StarsbakReviewView
          cart={cart}
          cartTotal={cartTotal}
          diningMode={diningMode}
          cupName={cupName}
          hasByoTumbler={session.hasByoTumbler}
          walletBalance={session.walletBalance}
          error={error}
          onChangeDiningMode={setDiningMode}
          onChangeCupName={setCupName}
          onChangeQty={changeCartQty}
          onRemoveLine={(idx) => setCart((p) => p.filter((_, i) => i !== idx))}
          onBackToMenu={() => setStep("menu")}
          onPlaceOrder={handlePlaceOrder}
        />
      ) : null}

      {step === "tracker" && session.pendingOrder ? (
        <StarsbakTrackerView
          order={session.pendingOrder}
          isOrderReady={isOrderReady}
          onClaimOrder={onClaimOrder}
          onWalkToPickup={() => onWalkToStation("starsbak-pickup-station")}
          onClose={onClose}
        />
      ) : null}
    </StoreModalShell>
  );
}
