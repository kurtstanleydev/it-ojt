"use client";

import {
  ArrowLeft,
  CheckCircle2,
  Coffee,
  CreditCard,
  Minus,
  Plus,
  QrCode,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  StoreModalShell,
  StoreProductImage,
} from "@/components/world/world-store-ui";
import {
  getStoreCatalogItem,
  STARSBAK_CONDIMENTS,
  STARSBAK_LOGO_IMAGE,
  type JabiliPendingOrder,
  type StoreCartEntry,
  type StoreDiningMode,
  type StoreSessionState,
} from "@/lib/world/store-experience";
import { cn } from "@/lib/utils";

export function StarsbakCondimentModal({
  session,
  onToggleCondiment,
  onClaygoReturn,
  onClose,
}: {
  session: StoreSessionState;
  onToggleCondiment: (condiment: string) => void;
  onClaygoReturn: () => void;
  onClose: () => void;
}) {
  return (
    <StoreModalShell
      title="Condiment Bar & CLAYGO"
      icon={Sparkles}
      iconClassName="text-[#00704A]"
      walletBalance={session.walletBalance}
      onClose={onClose}
    >
      <div className="space-y-3 p-4">
        <div className="grid grid-cols-2 gap-2">
          {STARSBAK_CONDIMENTS.map((c) => {
            const active = session.starsbakCondiments.includes(c);
            return (
              <button
                key={c}
                type="button"
                onClick={() => onToggleCondiment(c)}
                className={cn(
                  "rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors",
                  active
                    ? "border-[#00704A]/50 bg-[#00704A]/10 text-[#00704A] dark:text-emerald-400"
                    : "border-border bg-canvas hover:bg-subtle",
                )}
              >
                {active ? `Added · ${c}` : `+ ${c}`}
              </button>
            );
          })}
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
            CLAYGO · Return Empty Cup &amp; Tray
          </Button>
        ) : null}
      </div>
    </StoreModalShell>
  );
}

export function StarsbakReviewView({
  cart,
  cartTotal,
  diningMode,
  cupName,
  hasByoTumbler,
  walletBalance,
  error,
  onChangeDiningMode,
  onChangeCupName,
  onChangeQty,
  onRemoveLine,
  onBackToMenu,
  onPlaceOrder,
}: {
  cart: readonly StoreCartEntry[];
  cartTotal: number;
  diningMode: StoreDiningMode;
  cupName: string;
  hasByoTumbler: boolean;
  walletBalance: number;
  error: string | null;
  onChangeDiningMode: (mode: StoreDiningMode) => void;
  onChangeCupName: (name: string) => void;
  onChangeQty: (index: number, delta: number) => void;
  onRemoveLine: (index: number) => void;
  onBackToMenu: () => void;
  onPlaceOrder: () => void;
}) {
  const [payChoice, setPayChoice] = useState<"card" | "qr">("card");

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackToMenu}
            className="inline-flex h-8 items-center gap-1 rounded-full border border-border bg-canvas px-3 text-xs font-semibold active:scale-[0.96]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Menu
          </button>
          <h3 className="text-sm font-bold text-foreground">Review Order</h3>
        </div>
        <div className="flex gap-1">
          {(["dine-in", "take-out"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onChangeDiningMode(m)}
              className={cn(
                "rounded-full px-2.5 py-1 font-mono text-[10px] font-bold uppercase transition-colors",
                diningMode === m
                  ? "bg-[#1E3932] text-white"
                  : "bg-subtle text-muted-foreground",
              )}
            >
              {m === "dine-in" ? "For Here" : "To Go"}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-[#F2F0EB] p-3 text-zinc-900 dark:bg-canvas dark:text-foreground">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#00704A] text-white">
              <Coffee className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#00704A] dark:text-emerald-400">
                Name Written on Cup
              </p>
              <input
                type="text"
                maxLength={14}
                value={cupName}
                onChange={(e) => onChangeCupName(e.target.value)}
                aria-label="Name written on cup"
                className="mt-1 h-8 w-36 rounded-lg border border-border bg-white px-2.5 font-mono text-xs font-bold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#00704A] dark:bg-surface dark:text-foreground"
              />
            </div>
          </div>
          {hasByoTumbler ? (
            <span className="rounded-full bg-[#00704A] px-2.5 py-1 font-mono text-[10px] font-bold text-white">
              BYO -₱10 Active
            </span>
          ) : null}
        </div>

        <div className="space-y-2">
          {cart.map((entry, idx) => {
            const cat = getStoreCatalogItem(entry.itemId);
            if (!cat) return null;
            const lineTotal = (entry.unitPriceOverride ?? cat.price) * entry.qty;
            return (
              <div
                key={`${entry.itemId}-${entry.note ?? ""}-${idx}`}
                className="flex items-center gap-3 rounded-xl border border-border bg-canvas p-2.5"
              >
                <StoreProductImage
                  src={cat.image}
                  alt={cat.name}
                  bgClassName="bg-[#F2F0EB]"
                  className="h-14 w-14 shrink-0 rounded-full"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-foreground">
                    {cat.name}
                  </p>
                  {entry.note ? (
                    <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                      {entry.note}
                    </p>
                  ) : null}
                  <p className="mt-1 font-mono text-xs font-bold text-[#00704A] dark:text-emerald-400 tabular-nums">
                    ₱{lineTotal}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onChangeQty(idx, -1)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-border bg-surface"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-5 text-center font-mono text-xs font-bold tabular-nums">
                    {entry.qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => onChangeQty(idx, 1)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#00704A] text-white"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveLine(idx)}
                    aria-label={`Remove ${cat.shortName}`}
                    className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-subtle hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {(
            [
              {
                id: "card" as const,
                label: "Starsbak Card",
                sub: `₱${walletBalance.toLocaleString()} balance`,
                icon: CreditCard,
              },
              {
                id: "qr" as const,
                label: "GCash / QRPh",
                sub: "Instant scan",
                icon: QrCode,
              },
            ] as const
          ).map(({ id, label, sub, icon: PayIcon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setPayChoice(id)}
              className={cn(
                "flex items-center gap-2.5 rounded-xl border-2 p-2.5 text-left transition-colors",
                payChoice === id
                  ? "border-[#00704A] bg-[#00704A]/8"
                  : "border-border bg-canvas",
              )}
            >
              <PayIcon className="h-4 w-4 shrink-0 text-[#00704A]" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-foreground">{label}</p>
                <p className="truncate font-mono text-[10px] text-muted-foreground tabular-nums">
                  {sub}
                </p>
              </div>
            </button>
          ))}
        </div>

        {error ? (
          <p className="rounded-lg border border-destructive/35 bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
            {error}
          </p>
        ) : null}
      </div>

      <div className="shrink-0 space-y-2 border-t border-border bg-surface px-4 py-3">
        <div className="flex items-center justify-between font-mono text-sm font-bold">
          <span className="text-muted-foreground">TOTAL</span>
          <span className="text-lg text-[#00704A] dark:text-emerald-400 tabular-nums">
            ₱{cartTotal.toLocaleString()}
          </span>
        </div>
        <button
          type="button"
          disabled={cart.length === 0}
          onClick={onPlaceOrder}
          className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#00704A] font-mono text-xs font-bold uppercase tracking-wide text-white transition-[transform,opacity] active:scale-[0.98] disabled:opacity-40"
        >
          Place Order · ₱{cartTotal.toLocaleString()}
        </button>
      </div>
    </div>
  );
}

export function StarsbakTrackerView({
  order,
  isOrderReady,
  onClaimOrder,
  onWalkToPickup,
  onClose,
}: {
  order: JabiliPendingOrder;
  isOrderReady: boolean;
  onClaimOrder: () => void;
  onWalkToPickup: () => void;
  onClose: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-between overflow-y-auto bg-[#F2F0EB]/60 p-4 dark:bg-subtle/30 sm:p-6">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-white p-5 text-zinc-900 shadow-md">
        <div className="flex items-center justify-between border-b border-dashed border-zinc-300 pb-3">
          <div className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={STARSBAK_LOGO_IMAGE}
              alt="Starsbak"
              width={26}
              height={26}
              className="h-6.5 w-6.5 shrink-0 rounded-full"
            />
            <span className="font-mono text-[11px] font-black tracking-wider text-[#00704A]">
              STARSBAK BARISTA STICKER
            </span>
          </div>
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-zinc-700">
            {order.diningMode === "dine-in" ? "For Here" : "To Go"}
          </span>
        </div>

        <div className="py-4 text-center">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
            Cup Name
          </p>
          <p className="mt-1 font-mono text-3xl font-black tracking-tight text-[#1E3932]">
            &ldquo;{order.cupName ?? `#${order.orderNumber}`}&rdquo;
          </p>

          <div className="mt-4 grid grid-cols-3 gap-1.5 text-[10px] font-semibold">
            <div className="rounded-lg bg-emerald-100 py-1.5 text-emerald-800">
              1. Sent
            </div>
            <div
              className={cn(
                "rounded-lg py-1.5",
                isOrderReady
                  ? "bg-emerald-100 text-emerald-800"
                  : "animate-pulse bg-amber-100 text-amber-800",
              )}
            >
              2. Crafting
            </div>
            <div
              className={cn(
                "rounded-lg py-1.5",
                isOrderReady
                  ? "bg-[#00704A] font-bold text-white"
                  : "bg-zinc-100 text-zinc-400",
              )}
            >
              3. Hand-Off
            </div>
          </div>
        </div>

        <div className="space-y-1.5 border-t border-dashed border-zinc-300 pt-3 text-xs">
          {order.items.map((it) => (
            <div key={it.uid} className="leading-snug">
              <p className="font-bold text-zinc-900">1× {it.shortName}</p>
              {it.note ? (
                <p className="font-mono text-[10.5px] text-zinc-500">{it.note}</p>
              ) : null}
            </div>
          ))}
          <div className="flex items-center justify-between pt-2 font-mono text-xs font-bold">
            <span>TOTAL PAID</span>
            <span className="tabular-nums">₱{order.totalPaid.toLocaleString()}</span>
          </div>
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
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#00704A] font-mono text-xs font-bold text-white active:scale-[0.98]"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Claim at Hand-Off Bar
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              onWalkToPickup();
              onClose();
            }}
            className="inline-flex h-11 flex-1 items-center justify-center rounded-full bg-[#1E3932] font-mono text-xs font-bold text-white active:scale-[0.98]"
          >
            Walk to Hand-Off Bar
          </button>
        )}
      </div>
    </div>
  );
}
