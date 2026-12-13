"use client";

import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import {
  StoreBarcodeGraphic,
  StoreProductImage,
} from "@/components/world/world-store-ui";
import {
  getStoreCatalogItem,
  JABILI_LOGO_IMAGE,
  type JabiliPendingOrder,
  type StoreCartEntry,
  type StoreCatalogItem,
  type StoreDiningMode,
} from "@/lib/world/store-experience";
import { cn } from "@/lib/utils";

export function JabiliReviewView({
  cart,
  diningMode,
  cartTotal,
  onChangeQty,
  onRemoveLine,
  onQuickAddUpsell,
  onBackToMenu,
  onProceedToPayment,
}: {
  cart: readonly StoreCartEntry[];
  diningMode: StoreDiningMode;
  cartTotal: number;
  onChangeQty: (index: number, delta: number) => void;
  onRemoveLine: (index: number) => void;
  onQuickAddUpsell: (item: StoreCatalogItem) => void;
  onBackToMenu: () => void;
  onProceedToPayment: () => void;
}) {
  const upsellCandidates = ["jab-pie", "jab-coke-float", "jab-yum"]
    .map((id) => getStoreCatalogItem(id))
    .filter(
      (item): item is StoreCatalogItem =>
        item !== null && !cart.some((c) => c.itemId === item.id),
    )
    .slice(0, 2);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackToMenu}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-canvas px-2.5 text-xs font-semibold text-foreground active:scale-[0.96]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Menu
          </button>
          <h3 className="text-sm font-bold text-foreground">My Order</h3>
        </div>
        <span className="rounded-full bg-[#E31837]/12 px-2.5 py-0.5 font-mono text-[10.5px] font-bold uppercase text-[#E31837]">
          {diningMode === "dine-in" ? "Dine-In" : "Take-Out"}
        </span>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {cart.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-12 text-center">
            <ShoppingBag className="h-6 w-6 text-muted-foreground/60" />
            <p className="mt-2 text-xs font-semibold text-foreground">
              Your tray is empty
            </p>
            <button
              type="button"
              onClick={onBackToMenu}
              className="mt-3 rounded-lg bg-[#E31837] px-4 py-2 font-mono text-xs font-bold text-white"
            >
              Browse Menu
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {cart.map((entry, idx) => {
              const cat = getStoreCatalogItem(entry.itemId);
              if (!cat) return null;
              const linePrice = (entry.unitPriceOverride ?? cat.price) * entry.qty;
              return (
                <div
                  key={`${entry.itemId}-${entry.note ?? ""}-${idx}`}
                  className="flex items-center gap-3 rounded-xl border border-border bg-canvas p-2.5"
                >
                  <StoreProductImage
                    src={cat.image}
                    alt={cat.name}
                    className="h-14 w-14 shrink-0 rounded-lg border border-border/60"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-foreground">
                      {cat.name}
                    </p>
                    {entry.note ? (
                      <p className="mt-0.5 text-[11px] leading-tight text-muted-foreground">
                        {entry.note}
                      </p>
                    ) : null}
                    <p className="mt-1 font-mono text-xs font-bold text-[#E31837] tabular-nums">
                      ₱{linePrice}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onChangeQty(idx, -1)}
                      aria-label={`Decrease ${cat.shortName}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-surface active:scale-[0.94]"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-5 text-center font-mono text-xs font-bold tabular-nums">
                      {entry.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeQty(idx, 1)}
                      aria-label={`Increase ${cat.shortName}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#E31837] text-white active:scale-[0.94]"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveLine(idx)}
                      aria-label={`Remove ${cat.shortName}`}
                      className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {upsellCandidates.length > 0 && cart.length > 0 ? (
          <section className="space-y-2 border-t border-border pt-3.5">
            <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
              Complete Your Meal
            </p>
            <div className="grid grid-cols-2 gap-2">
              {upsellCandidates.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onQuickAddUpsell(item)}
                  className="group flex items-center gap-2.5 rounded-xl border border-border bg-canvas p-2 text-left transition-[transform,border-color] active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#E31837]/50"
                >
                  <StoreProductImage
                    src={item.image}
                    alt={item.shortName}
                    className="h-12 w-12 shrink-0 rounded-lg"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-bold text-foreground">
                      {item.shortName}
                    </p>
                    <p className="font-mono text-[10.5px] font-bold text-[#E31837] tabular-nums">
                      + ₱{item.price}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        ) : null}
      </div>

      <div className="shrink-0 space-y-2.5 border-t border-border bg-surface px-4 py-3">
        <div className="flex items-center justify-between font-mono text-sm font-bold">
          <span className="text-muted-foreground">TOTAL</span>
          <span className="text-lg text-[#E31837] tabular-nums">
            ₱{cartTotal.toLocaleString()}
          </span>
        </div>
        <button
          type="button"
          disabled={cart.length === 0}
          onClick={onProceedToPayment}
          className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#E31837] font-mono text-xs font-bold uppercase tracking-wide text-white transition-[transform,opacity] active:scale-[0.98] disabled:opacity-40"
        >
          Proceed to Payment
        </button>
      </div>
    </div>
  );
}

export function JabiliPaymentView({
  cartTotal,
  walletBalance,
  diningMode,
  error,
  onBack,
  onConfirmPay,
}: {
  cartTotal: number;
  walletBalance: number;
  diningMode: StoreDiningMode;
  error: string | null;
  onBack: () => void;
  onConfirmPay: (method: "qr" | "cash") => void;
}) {
  const [selected, setSelected] = useState<"qr" | "card" | "cash">("qr");

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b border-border px-4 py-2.5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-canvas px-2.5 text-xs font-semibold text-foreground active:scale-[0.96]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Order
        </button>
        <h3 className="text-sm font-bold text-foreground">
          How would you like to pay?
        </h3>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <div className="rounded-2xl border border-border bg-canvas p-4 text-center">
          <p className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
            {diningMode === "dine-in" ? "Dine-In" : "Take-Out"} Amount Due
          </p>
          <p className="mt-1 font-mono text-3xl font-extrabold text-[#E31837] tabular-nums">
            ₱{cartTotal.toLocaleString()}
          </p>
          <p className="mt-1 font-mono text-[11px] text-muted-foreground tabular-nums">
            OJT Wallet: ₱{walletBalance.toLocaleString()}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {(
            [
              { id: "qr" as const, title: "E-Wallet / QRPh", sub: "GCash · Maya", icon: QrCode },
              { id: "card" as const, title: "Card Terminal", sub: "Tap / Insert", icon: CreditCard },
              { id: "cash" as const, title: "Pay at Counter", sub: "Cash Slip", icon: Banknote },
            ] as const
          ).map(({ id, title, sub, icon: Icon }) => {
            const active = selected === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelected(id)}
                className={cn(
                  "flex flex-row items-center gap-3 rounded-2xl border-2 p-3.5 text-left transition-[transform,border-color,background-color] duration-150 active:scale-[0.97] sm:flex-col sm:text-center",
                  active
                    ? "border-[#E31837] bg-[#E31837]/8"
                    : "border-border bg-canvas [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle",
                )}
              >
                <span
                  className={cn(
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
                    active ? "bg-[#E31837] text-white" : "bg-subtle text-foreground",
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-bold text-foreground">{title}</p>
                  <p className="mt-0.5 font-mono text-[10.5px] text-muted-foreground">
                    {sub}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="rounded-xl border border-border bg-subtle/40 px-3.5 py-2.5 text-center font-mono text-[11px] text-muted-foreground">
          {selected === "qr"
            ? "Scan QRPh with GCash / Maya or confirm below to pay directly from OJT Wallet."
            : selected === "card"
              ? "Tap or insert Visa / Mastercard on the terminal beside the kiosk."
              : "A counter order slip will print — settle cash with Chef Bee at Counter 1."}
        </div>

        {error ? (
          <p className="rounded-lg border border-destructive/35 bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
            {error}
          </p>
        ) : null}
      </div>

      <div className="shrink-0 border-t border-border bg-surface px-4 py-3">
        <button
          type="button"
          onClick={() => onConfirmPay(selected === "cash" ? "cash" : "qr")}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#E31837] font-mono text-xs font-bold uppercase tracking-wide text-white transition-[transform,opacity] active:scale-[0.98]"
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {selected === "cash"
            ? `Print Order Slip · ₱${cartTotal}`
            : `Confirm & Pay · ₱${cartTotal}`}
        </button>
      </div>
    </div>
  );
}

export function JabiliReceiptView({
  order,
  isOrderReady,
  onClaimOrder,
  onWalkToClaim,
  onClose,
}: {
  order: JabiliPendingOrder;
  isOrderReady: boolean;
  onClaimOrder: () => void;
  onWalkToClaim: () => void;
  onClose: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-between overflow-y-auto bg-subtle/40 p-4 sm:p-6">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-white p-5 text-zinc-900 shadow-md">
        <div className="flex items-center justify-between border-b border-dashed border-zinc-300 pb-3">
          <div className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={JABILI_LOGO_IMAGE}
              alt="Jabili"
              width={24}
              height={24}
              className="h-6 w-6 shrink-0 rounded-full"
            />
            <span className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#E31837]">
              Jabili Queue Ticket
            </span>
          </div>
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-zinc-700">
            {order.diningMode === "dine-in" ? "Dine-In" : "Take-Out"}
          </span>
        </div>

        <div className="py-4 text-center">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
            Your Order Number
          </p>
          <p className="mt-1 font-mono text-5xl font-black tracking-tight text-[#E31837] tabular-nums">
            #{order.orderNumber}
          </p>
          <div
            className={cn(
              "mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-bold",
              isOrderReady
                ? "bg-emerald-100 text-emerald-800"
                : "bg-amber-100 text-amber-800",
            )}
          >
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                isOrderReady ? "bg-emerald-600" : "animate-pulse bg-amber-500",
              )}
            />
            {isOrderReady
              ? "NOW SERVING · Claim Counter"
              : "Preparing in kitchen..."}
          </div>
        </div>

        <div className="space-y-1.5 border-y border-dashed border-zinc-300 py-3 text-xs">
          {order.items.map((it) => (
            <div key={it.uid}>
              <p className="font-semibold text-zinc-900">1× {it.shortName}</p>
              {it.note ? (
                <p className="text-[10.5px] text-zinc-500">{it.note}</p>
              ) : null}
            </div>
          ))}
          <div className="flex items-center justify-between pt-2 font-mono text-xs font-bold">
            <span>TOTAL PAID</span>
            <span className="tabular-nums">₱{order.totalPaid.toLocaleString()}</span>
          </div>
        </div>

        <div className="mt-3 flex flex-col items-center">
          <StoreBarcodeGraphic code={`JAB-${order.orderNumber}`} />
          <p className="mt-1 font-mono text-[10px] text-zinc-500 tabular-nums">
            JAB-{String(order.orderNumber).padStart(4, "0")}
          </p>
        </div>
      </div>

      <div className="mt-4 flex w-full max-w-sm gap-2">
        {isOrderReady ? (
          <button
            type="button"
            onClick={() => {
              onClaimOrder();
              onClose();
            }}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 font-mono text-xs font-bold text-white transition-transform active:scale-[0.98]"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Claim Tray Now
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              onWalkToClaim();
              onClose();
            }}
            className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-[#E31837] font-mono text-xs font-bold text-white transition-transform active:scale-[0.98]"
          >
            Walk to Claim Counter
          </button>
        )}
      </div>
    </div>
  );
}
