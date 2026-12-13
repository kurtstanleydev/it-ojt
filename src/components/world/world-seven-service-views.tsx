"use client";

import { CreditCard } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  computeCartTotal,
  getStoreCatalogItem,
  type StoreCliqqSlip,
  type StoreSessionState,
} from "@/lib/world/store-experience";

export type SevenServiceMode =
  | "sev-microwave"
  | "sev-cliqq"
  | "sev-atm"
  | "sev-checkout";

interface WorldSevenServiceViewsProps {
  mode: SevenServiceMode;
  session: StoreSessionState;
  onStartMicrowave: (uid: string) => void;
  onPrintCliqqSlip: (
    service: StoreCliqqSlip["service"],
    detail: string,
    amount: number,
  ) => void;
  onWithdrawAtm: (amount: number) => void;
  onCheckout: (method: "cash" | "gcash" | "card") => string | null;
  onWalkToStation: (stationId: string) => void;
  onClose: () => void;
}

const CLIQQ_OPTIONS: Record<
  StoreCliqqSlip["service"],
  ReadonlyArray<{ label: string; amount: number }>
> = {
  "E-Load": [
    { label: "Globe / TM Regular Load", amount: 50 },
    { label: "Smart / TNT Giga Promo", amount: 99 },
    { label: "DITO Level-Up Data", amount: 199 },
  ],
  "GCash Cash-In": [
    { label: "GCash Cash-In · ₱200", amount: 200 },
    { label: "GCash Cash-In · ₱500", amount: 500 },
  ],
  "Bills Payment": [
    { label: "Meralco Electric Bill", amount: 450 },
    { label: "Fiber Internet Monthly", amount: 650 },
  ],
};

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
  onPrintCliqqSlip,
  onWithdrawAtm,
  onCheckout,
  onWalkToStation,
  onClose,
}: WorldSevenServiceViewsProps) {
  const [cliqqTab, setCliqqTab] = useState<StoreCliqqSlip["service"]>("E-Load");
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
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs font-semibold text-amber-700 dark:text-amber-400">
            Heating {session.microwaveJob.itemName}... wait for the DING!
          </div>
        ) : coldPaidMeals.length > 0 ? (
          coldPaidMeals.map((meal) => (
            <div
              key={meal.uid}
              className="flex items-center justify-between rounded-lg border border-border bg-canvas px-3 py-2.5"
            >
              <div>
                <p className="text-xs font-semibold">{meal.name}</p>
                <p className="font-mono text-[10px] text-muted-foreground">
                  Paid · Ready to reheat
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                className="h-8"
                onClick={() => {
                  onStartMicrowave(meal.uid);
                  onClose();
                }}
              >
                Heat 45s
              </Button>
            </div>
          ))
        ) : unpaidColdMeals.length > 0 ? (
          <div className="space-y-2 rounded-lg border border-border bg-canvas p-3">
            <p className="text-xs font-medium">
              Pay for your Busog Meal / Cup Noodles at Kuya Jun&apos;s counter first before microwaving!
            </p>
            <Button
              type="button"
              size="sm"
              className="h-8 w-full"
              onClick={() => {
                onWalkToStation("shop-counter");
                onClose();
              }}
            >
              Walk to Checkout
            </Button>
          </div>
        ) : (
          <div className="space-y-2 rounded-lg border border-border bg-canvas p-3">
            <p className="text-xs text-muted-foreground">
              No chilled Busog Meals in hand. Grab one from the Fresh Island first!
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 w-full"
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

  if (mode === "sev-cliqq") {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-1">
          {(["E-Load", "GCash Cash-In", "Bills Payment"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setCliqqTab(tab)}
              className={`rounded-md py-1.5 font-mono text-[10px] font-semibold transition-colors ${
                cliqqTab === tab
                  ? "bg-emerald-600 text-white"
                  : "bg-subtle text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="space-y-1.5">
          {CLIQQ_OPTIONS[cliqqTab].map((opt) => (
            <div
              key={opt.label}
              className="flex items-center justify-between rounded-lg border border-border bg-canvas px-3 py-2"
            >
              <div>
                <p className="text-xs font-semibold">{opt.label}</p>
                <p className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
                  ₱{opt.amount}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 px-2.5 text-xs"
                onClick={() => {
                  onPrintCliqqSlip(cliqqTab, opt.label, opt.amount);
                  onClose();
                }}
              >
                Print Slip
              </Button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === "sev-atm") {
    return (
      <div className="space-y-3">
        <div className="rounded-lg border border-border bg-canvas p-3 text-center">
          <p className="font-mono text-[10px] text-muted-foreground">OJT CASH WALLET</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
            ₱{session.walletBalance.toLocaleString()}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[200, 500, 1000].map((amt) => (
            <Button
              key={amt}
              type="button"
              variant="outline"
              className="h-10 font-mono text-xs font-bold tabular-nums"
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
            Your basket is empty. Walk the aisles to pick items or jump straight to a section:
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {QUICK_SECTIONS.map((s) => (
              <Button
                key={s.id}
                type="button"
                size="sm"
                variant="outline"
                className="h-8 justify-start text-xs"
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
          <div className="space-y-1.5 rounded-lg border border-border bg-canvas p-3">
            {session.basket.map((entry, idx) => {
              const cat = getStoreCatalogItem(entry.itemId);
              if (!cat) return null;
              return (
                <div
                  key={`${entry.itemId}-${idx}`}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="truncate">
                    {entry.qty}x {cat.shortName}
                    {entry.note ? ` (${entry.note})` : ""}
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    ₱{cat.price * entry.qty}
                  </span>
                </div>
              );
            })}
            {session.cliqqSlips.map((slip) => (
              <div
                key={slip.refCode}
                className="flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400"
              >
                <span className="truncate">
                  {slip.refCode} · {slip.detail}
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  ₱{slip.amount}
                </span>
              </div>
            ))}
            <div className="flex items-center justify-between border-t border-border pt-2 font-mono text-xs font-bold">
              <span>TOTAL DUE</span>
              <span className="tabular-nums">₱{checkoutTotal}</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(["cash", "gcash", "card"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setPayMethod(m)}
                className={`rounded-md py-1.5 font-mono text-[10.5px] font-semibold uppercase transition-colors ${
                  payMethod === m
                    ? "bg-primary text-primary-foreground"
                    : "bg-subtle text-muted-foreground"
                }`}
              >
                {m === "gcash" ? "GCash QR" : m}
              </button>
            ))}
          </div>

          {error ? (
            <p className="text-[11px] font-medium text-destructive">{error}</p>
          ) : null}

          <Button
            type="button"
            className="h-9 w-full font-mono text-xs font-bold"
            onClick={() => {
              const err = onCheckout(payMethod);
              if (err) setError(err);
              else onClose();
            }}
          >
            <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
            Scan &amp; Pay · ₱{checkoutTotal}
          </Button>
        </>
      )}
    </div>
  );
}
