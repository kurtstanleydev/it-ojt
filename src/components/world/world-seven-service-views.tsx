"use client";

import { Banknote, CreditCard, Flame, QrCode, Receipt } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { StoreProductImage } from "@/components/world/world-store-ui";
import {
  computeCartTotal,
  getStoreCatalogItem,
  type StoreSessionState,
} from "@/lib/world/store-experience";
import { cn } from "@/lib/utils";

export type SevenServiceMode =
  | "sev-microwave"
  | "sev-cliqq"
  | "sev-atm"
  | "sev-checkout";

interface WorldSevenServiceViewsProps {
  mode: Exclude<SevenServiceMode, "sev-cliqq">;
  session: StoreSessionState;
  onStartMicrowave: (uid: string) => void;
  onWithdrawAtm: (amount: number) => void;
  onCheckout: (method: "cash" | "gcash" | "card") => string | null;
  onWalkToStation: (stationId: string) => void;
  onClose: () => void;
}

const QUICK_SECTIONS = [
  { id: "sev-fresh-station", label: "Busog Meals" },
  { id: "sev-slurpee-station", label: "Slurpee Bar" },
  { id: "sev-siopao-station", label: "Siopao & Big Bite" },
  { id: "sev-citycafe-station", label: "City Café" },
  { id: "sev-snacks-station", label: "Snack Aisles" },
  { id: "sev-cliqq-station", label: "CLiQQ Kiosk" },
] as const;

export function WorldSevenServiceViews({
  mode,
  session,
  onStartMicrowave,
  onWithdrawAtm,
  onCheckout,
  onWalkToStation,
  onClose,
}: WorldSevenServiceViewsProps) {
  const [payMethod, setPayMethod] = useState<"cash" | "gcash" | "card">("cash");
  const [error, setError] = useState<string | null>(null);

  const checkoutTotal = computeCartTotal(session.basket, session.cliqqSlips);
  const coldPaidMeals = session.carriedItems.filter(
    (it) => it.needsMicrowave && !it.isHeated,
  );
  const unpaidColdMeals = session.basket.filter(
    (e) => getStoreCatalogItem(e.itemId)?.needsMicrowave,
  );

  if (mode === "sev-microwave") {
    return (
      <div className="space-y-2.5">
        {session.microwaveJob ? (
          <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs font-semibold text-amber-700 dark:text-amber-400">
            <Flame className="h-4 w-4 shrink-0 animate-pulse" aria-hidden="true" />
            <span>Heating {session.microwaveJob.itemName}... wait for the DING!</span>
          </div>
        ) : coldPaidMeals.length > 0 ? (
          coldPaidMeals.map((meal) => {
            const cat = getStoreCatalogItem(meal.itemId);
            return (
              <div
                key={meal.uid}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-canvas p-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  {cat ? (
                    <StoreProductImage
                      src={cat.image}
                      alt={meal.name}
                      className="h-12 w-12 shrink-0 rounded-lg border border-border/60"
                    />
                  ) : null}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold">{meal.name}</p>
                    <p className="font-mono text-[10px] text-muted-foreground">
                      Paid · Ready to reheat
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  className="h-8 shrink-0 bg-[#F48120] text-white hover:bg-[#F48120]/90"
                  onClick={() => {
                    onStartMicrowave(meal.uid);
                    onClose();
                  }}
                >
                  Heat 45s
                </Button>
              </div>
            );
          })
        ) : unpaidColdMeals.length > 0 ? (
          <div className="space-y-2.5 rounded-xl border border-border bg-canvas p-3.5">
            <p className="text-xs font-medium">
              Pay for your Busog Meal / Cup Noodles at Kuya Jun&apos;s counter first before microwaving.
            </p>
            <Button
              type="button"
              size="sm"
              className="h-9 w-full bg-[#008163] text-white hover:bg-[#008163]/90"
              onClick={() => {
                onWalkToStation("shop-counter");
                onClose();
              }}
            >
              Walk to Checkout
            </Button>
          </div>
        ) : (
          <div className="space-y-2.5 rounded-xl border border-border bg-canvas p-3.5">
            <p className="text-xs text-muted-foreground">
              No chilled Busog Meals in hand. Grab one from the Fresh Island first.
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-9 w-full"
              onClick={() => {
                onWalkToStation("sev-fresh-station");
                onClose();
              }}
            >
              Walk to Fresh Busog Meals
            </Button>
          </div>
        )}
      </div>
    );
  }

  if (mode === "sev-atm") {
    return (
      <div className="space-y-3">
        <div className="rounded-2xl border border-border bg-canvas p-4 text-center">
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#008163]">
            OJT Cash Wallet Balance
          </p>
          <p className="mt-1 font-mono text-3xl font-black tabular-nums">
            ₱{session.walletBalance.toLocaleString()}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[200, 500, 1000].map((amt) => (
            <Button
              key={amt}
              type="button"
              variant="outline"
              className="h-11 font-mono text-xs font-bold tabular-nums"
              onClick={() => {
                onWithdrawAtm(amt);
                onClose();
              }}
            >
              +₱{amt}
            </Button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {session.basket.length === 0 && session.cliqqSlips.length === 0 ? (
        <div className="space-y-2.5">
          <p className="text-xs text-muted-foreground">
            Your basket is empty. Jump straight to a section or the CLiQQ Kiosk:
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {QUICK_SECTIONS.map((s) => (
              <Button
                key={s.id}
                type="button"
                size="sm"
                variant="outline"
                className="h-9 justify-start text-xs font-semibold"
                onClick={() => {
                  onWalkToStation(s.id);
                  onClose();
                }}
              >
                {s.label}
              </Button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="space-y-2 rounded-xl border border-border bg-canvas p-3">
            {session.basket.map((entry, idx) => {
              const cat = getStoreCatalogItem(entry.itemId);
              if (!cat) return null;
              return (
                <div
                  key={`${entry.itemId}-${idx}`}
                  className="flex items-center justify-between gap-2.5 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <StoreProductImage
                      src={cat.image}
                      alt={cat.shortName}
                      className="h-9 w-9 shrink-0 rounded-md border border-border/60"
                    />
                    <span className="truncate font-medium">
                      {entry.qty}× {cat.shortName}
                      {entry.note ? ` (${entry.note})` : ""}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono font-bold tabular-nums">
                    ₱{cat.price * entry.qty}
                  </span>
                </div>
              );
            })}

            {session.cliqqSlips.map((slip) => (
              <div
                key={slip.refCode}
                className="flex items-center justify-between gap-2 rounded-lg border border-[#008163]/30 bg-[#008163]/8 px-2.5 py-2 text-xs text-[#008163] dark:text-emerald-400"
              >
                <span className="flex min-w-0 items-center gap-1.5 font-medium">
                  <Receipt className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {slip.refCode} · {slip.detail}
                  </span>
                </span>
                <span className="shrink-0 font-mono font-bold tabular-nums">
                  ₱{slip.amount}
                </span>
              </div>
            ))}

            <div className="flex items-center justify-between border-t border-border pt-2.5 font-mono text-sm font-black">
              <span>TOTAL DUE</span>
              <span className="text-[#EE2526] tabular-nums">
                ₱{checkoutTotal.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: "cash" as const, label: "Cash", icon: Banknote },
                { id: "gcash" as const, label: "GCash QR", icon: QrCode },
                { id: "card" as const, label: "Card", icon: CreditCard },
              ] as const
            ).map(({ id, label, icon: PayIcon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setPayMethod(id)}
                className={cn(
                  "flex h-10 items-center justify-center gap-1.5 rounded-xl border-2 font-mono text-[10.5px] font-bold uppercase transition-colors",
                  payMethod === id
                    ? "border-[#008163] bg-[#008163] text-white"
                    : "border-border bg-canvas text-muted-foreground hover:text-foreground",
                )}
              >
                <PayIcon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>

          {error ? (
            <p className="text-[11px] font-medium text-destructive">{error}</p>
          ) : null}

          <Button
            type="button"
            className="h-10 w-full bg-[#008163] font-mono text-xs font-bold text-white hover:bg-[#008163]/90"
            onClick={() => {
              const err = onCheckout(payMethod);
              if (err) setError(err);
              else onClose();
            }}
          >
            <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
            Scan &amp; Pay · ₱{checkoutTotal.toLocaleString()}
          </Button>
        </>
      )}
    </div>
  );
}
