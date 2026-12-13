"use client";

import {
  CheckCircle2,
  Flame,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  computeCartTotal,
  getCatalogByShop,
  type JabiliCategory,
  type StoreCartEntry,
  type StoreDiningMode,
  type StoreSessionState,
} from "@/lib/world/store-experience";

export type JabiliModalMode =
  | "jabili-kiosk"
  | "jabili-counter"
  | "jabili-gravy"
  | "jabili-kitchen";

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

const JABILI_TABS: ReadonlyArray<{ id: JabiliCategory; label: string }> = [
  { id: "chicken", label: "Chickenjoy" },
  { id: "mains", label: "Spag & Burger" },
  { id: "sides", label: "Pies" },
  { id: "drinks", label: "Drinks" },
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
  const [category, setCategory] = useState<JabiliCategory>("chicken");
  const [diningMode, setDiningMode] = useState<StoreDiningMode>(session.diningMode);
  const [payMethod, setPayMethod] = useState<"cash" | "qr">("qr");
  const [cart, setCart] = useState<StoreCartEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  const items = getCatalogByShop("jabili", category);
  const cartTotal = computeCartTotal(cart);
  const cartCount = cart.reduce((acc, e) => acc + e.qty, 0);

  function updateQty(itemId: string, delta: number) {
    setError(null);
    setCart((prev) => {
      const idx = prev.findIndex((e) => e.itemId === itemId);
      if (idx < 0) {
        return delta > 0 ? [...prev, { itemId, qty: 1 }] : prev;
      }
      const nextQty = prev[idx]!.qty + delta;
      if (nextQty <= 0) return prev.filter((_, i) => i !== idx);
      const copy = [...prev];
      copy[idx] = { ...copy[idx]!, qty: Math.min(6, nextQty) };
      return copy;
    });
  }

  function handlePlaceOrder() {
    const err = onSubmitOrder(cart, diningMode, payMethod);
    if (err) {
      setError(err);
      return;
    }
    onClose();
  }

  const title =
    mode === "jabili-kiosk"
      ? "Jabili Self-Order Kiosk"
      : mode === "jabili-counter"
        ? "Jabili Counter · Chef Bee"
        : mode === "jabili-gravy"
          ? "Unli Gravy & CLAYGO Island"
          : "Open Kitchen Pass";

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-xl border border-border bg-surface text-foreground shadow-[var(--shadow-popover)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            {mode === "jabili-kitchen" ? (
              <Flame className="h-4 w-4 text-red-500" aria-hidden="true" />
            ) : (
              <UtensilsCrossed className="h-4 w-4 text-red-500" aria-hidden="true" />
            )}
            <h2 className="text-sm font-semibold">{title}</h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-subtle px-2 py-0.5 font-mono text-[10.5px] font-semibold text-foreground tabular-nums">
              ₱{session.walletBalance.toLocaleString()}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${title}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {mode === "jabili-gravy" ? (
          <div className="space-y-3 p-4">
            <div className="rounded-lg border border-border bg-canvas p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold">Unlimited Hot Gravy Dispenser</p>
                  <p className="font-mono text-[10.5px] text-muted-foreground">
                    On tray: {session.gravySaucers} saucer{session.gravySaucers === 1 ? "" : "s"}
                  </p>
                </div>
                <Button type="button" size="sm" onClick={onPumpGravy} className="h-8">
                  Pump Gravy
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onToggleCondiment("ketchup")}
                className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                  session.hasKetchup
                    ? "border-primary/50 bg-primary/10 text-primary"
                    : "border-border bg-canvas hover:bg-subtle"
                }`}
              >
                {session.hasKetchup ? "Banana Ketchup Added" : "+ Banana Ketchup"}
              </button>
              <button
                type="button"
                onClick={() => onToggleCondiment("utensils")}
                className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                  session.hasUtensils
                    ? "border-primary/50 bg-primary/10 text-primary"
                    : "border-border bg-canvas hover:bg-subtle"
                }`}
              >
                {session.hasUtensils ? "Spoon, Fork & Tissue" : "+ Spoon, Fork & Tissue"}
              </button>
            </div>

            {session.hasEmptyTray ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  onClaygoReturn();
                  onClose();
                }}
                className="h-9 w-full border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                CLAYGO · Return Empty Tray
              </Button>
            ) : null}
          </div>
        ) : mode === "jabili-kitchen" ? (
          <div className="space-y-3 p-4">
            <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
              <div className="rounded-lg border border-border bg-canvas p-2.5">
                <p className="text-[10px] text-muted-foreground">CHICKENJOY FRYER</p>
                <p className="mt-0.5 font-semibold text-amber-600">175°C · Crisp Batch</p>
              </div>
              <div className="rounded-lg border border-border bg-canvas p-2.5">
                <p className="text-[10px] text-muted-foreground">PIE DECK OVEN</p>
                <p className="mt-0.5 font-semibold text-red-500">Fresh Peach Mango</p>
              </div>
            </div>
            <div className="rounded-lg border border-border bg-subtle/50 px-3 py-2 text-xs">
              {session.pendingOrder ? (
                <p>
                  Order <span className="font-mono font-bold">#{session.pendingOrder.orderNumber}</span>{" "}
                  is {isOrderReady ? "ready at the Claim Counter!" : "freshly frying now."}
                </p>
              ) : (
                <p className="text-muted-foreground">
                  No active ticket — place an order at the Self-Order Kiosk or Counter.
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                className="h-8 flex-1"
                onClick={() => {
                  onWalkToStation("jabili-kiosk-station");
                  onClose();
                }}
              >
                Go to Self-Order Kiosk
              </Button>
              {session.pendingOrder && isOrderReady ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 flex-1"
                  onClick={() => {
                    onWalkToStation("jabili-claim-station");
                    onClose();
                  }}
                >
                  Claim Tray
                </Button>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="flex max-h-[75dvh] flex-col">
            {session.pendingOrder && isOrderReady ? (
              <div className="flex items-center justify-between gap-2 border-b border-border bg-emerald-500/10 px-4 py-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Order #{session.pendingOrder.orderNumber} is ready!</span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  className="h-7 px-2.5 text-xs"
                  onClick={() => {
                    onClaimOrder();
                    onClose();
                  }}
                >
                  Claim Tray
                </Button>
              </div>
            ) : null}

            {mode === "jabili-counter" ? (
              <div className="flex gap-1.5 overflow-x-auto border-b border-border bg-subtle/35 px-4 py-2">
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
                    className="shrink-0 rounded-md border border-border bg-canvas px-2 py-1 font-mono text-[10px] font-semibold text-foreground hover:bg-subtle"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            ) : null}

            <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2">
              <div className="flex gap-1">
                {(["dine-in", "take-out"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDiningMode(m)}
                    className={`rounded-md px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase transition-colors ${
                      diningMode === m
                        ? "bg-primary text-primary-foreground"
                        : "bg-subtle text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {m === "dine-in" ? "Dine-In" : "Take-Out"}
                  </button>
                ))}
              </div>
              <div className="flex gap-1">
                {(["qr", "cash"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPayMethod(p)}
                    className={`rounded-md px-2 py-1 font-mono text-[10px] font-semibold uppercase transition-colors ${
                      payMethod === p
                        ? "bg-foreground text-canvas"
                        : "bg-subtle text-muted-foreground"
                    }`}
                  >
                    {p === "qr" ? "Cashless QR" : "Cash"}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-1 overflow-x-auto border-b border-border px-4 py-2">
              {JABILI_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCategory(t.id)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    category === t.id
                      ? "bg-red-500 text-white"
                      : "bg-subtle text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-1.5 overflow-y-auto p-3.5">
              {items.map((item) => {
                const qty = cart.find((e) => e.itemId === item.id)?.qty ?? 0;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border bg-canvas px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {item.name}
                      </p>
                      <p className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
                        ₱{item.price}
                      </p>
                    </div>
                    {qty > 0 ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, -1)}
                          aria-label={`Remove ${item.shortName}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-surface hover:bg-subtle"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-5 text-center font-mono text-xs font-bold tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, 1)}
                          aria-label={`Add ${item.shortName}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => updateQty(item.id, 1)}
                        className="h-7 px-2.5 text-xs"
                      >
                        Add
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="space-y-2 border-t border-border bg-subtle/40 px-4 py-3">
              {error ? (
                <p className="text-[11px] font-medium text-destructive">{error}</p>
              ) : null}
              <Button
                type="button"
                disabled={cartCount === 0 || session.pendingOrder !== null}
                onClick={handlePlaceOrder}
                className="h-9 w-full font-mono text-xs font-bold"
              >
                <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                {session.pendingOrder
                  ? `Order #${session.pendingOrder.orderNumber} ${isOrderReady ? "Ready — Claim Above" : "Preparing..."}`
                  : cartCount > 0
                    ? `Place ${diningMode === "dine-in" ? "Dine-In" : "Take-Out"} Order (${cartCount}) · ₱${cartTotal}`
                    : "Select items to order"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
