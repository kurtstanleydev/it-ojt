"use client";

import {
  Banknote,
  CheckCircle2,
  CreditCard,
  QrCode,
  Receipt,
  ScanBarcode,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { WorldSevenAtmModal } from "@/components/world/world-seven-atm-modal";
import { WorldSevenMicrowaveView } from "@/components/world/world-seven-microwave-view";
import { StoreBarcodeGraphic, StoreProductImage } from "@/components/world/world-store-ui";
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

interface PrintedPosReceipt {
  readonly items: ReadonlyArray<{ label: string; amount: number }>;
  readonly total: number;
  readonly method: "cash" | "gcash" | "card";
  readonly tendered: number;
  readonly change: number;
  readonly orNumber: string;
}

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
  const [cashTendered, setCashTendered] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<PrintedPosReceipt | null>(null);

  if (mode === "sev-microwave") {
    return (
      <WorldSevenMicrowaveView
        session={session}
        onStartMicrowave={onStartMicrowave}
        onWalkToStation={onWalkToStation}
        onClose={onClose}
      />
    );
  }

  if (mode === "sev-atm") {
    return (
      <WorldSevenAtmModal
        walletBalance={session.walletBalance}
        onWithdrawAtm={onWithdrawAtm}
        onClose={onClose}
      />
    );
  }

  const checkoutTotal = computeCartTotal(session.basket, session.cliqqSlips);
  const vatable = Number((checkoutTotal / 1.12).toFixed(2));
  const vat12 = Number((checkoutTotal - vatable).toFixed(2));
  const effectiveTender =
    payMethod === "cash"
      ? Math.max(checkoutTotal, cashTendered ?? checkoutTotal)
      : checkoutTotal;
  const changeDue = Math.max(0, effectiveTender - checkoutTotal);

  if (receipt) {
    return (
      <div className="space-y-3">
        <div className="mx-auto max-w-sm rounded-xl border border-border bg-white p-4 font-mono text-[11px] text-zinc-900 shadow-sm">
          <div className="border-b border-dashed border-zinc-300 pb-2 text-center">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[9.5px] font-bold text-emerald-800">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              OFFICIAL POS RECEIPT
            </span>
            <p className="mt-1.5 text-xs font-black tracking-wide">
              PHILIPPINE SEVEN CORP.
            </p>
            <p className="text-[9.5px] text-zinc-500">
              STORE #0486 · OJT ISLAND · REG 01
            </p>
            <p className="text-[9.5px] text-zinc-500">OR# {receipt.orNumber}</p>
          </div>

          <div className="mt-2.5 space-y-1 border-b border-dashed border-zinc-300 pb-2.5">
            {receipt.items.map((it, idx) => (
              <div key={idx} className="flex justify-between gap-2">
                <span className="truncate">{it.label}</span>
                <span className="shrink-0 font-bold tabular-nums">
                  ₱{it.amount.toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-2 space-y-1">
            <div className="flex justify-between font-black text-zinc-950">
              <span>TOTAL ({receipt.method.toUpperCase()})</span>
              <span className="tabular-nums">₱{receipt.total.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-[10px] text-zinc-600">
              <span>TENDERED</span>
              <span className="tabular-nums">₱{receipt.tendered.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-[10px] text-zinc-600">
              <span>CHANGE</span>
              <span className="tabular-nums">₱{receipt.change.toFixed(2)}</span>
            </div>
          </div>

          <div className="mt-3 flex flex-col items-center">
            <StoreBarcodeGraphic code={receipt.orNumber} className="h-9" />
            <p className="mt-1 text-[9.5px] text-zinc-500">
              THANK YOU! OPEN 24 HOURS
            </p>
          </div>
        </div>

        <Button
          type="button"
          className="h-10 w-full bg-[#008163] font-mono text-xs font-bold text-white hover:bg-[#008163]/90"
          onClick={onClose}
        >
          Collect Bag &amp; Continue
        </Button>
      </div>
    );
  }

  function handlePay() {
    const receiptItems: Array<{ label: string; amount: number }> = [];
    for (const entry of session.basket) {
      const cat = getStoreCatalogItem(entry.itemId);
      if (cat) {
        receiptItems.push({
          label: `${entry.qty}x ${cat.shortName}`,
          amount: cat.price * entry.qty,
        });
      }
    }
    for (const slip of session.cliqqSlips) {
      receiptItems.push({
        label: `${slip.refCode} ${slip.service}`,
        amount: slip.amount,
      });
    }
    const err = onCheckout(payMethod);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setReceipt({
      items: receiptItems,
      total: checkoutTotal,
      method: payMethod,
      tendered: effectiveTender,
      change: changeDue,
      orNumber: `0486-${String(10000 + ((session.nextUid * 73 + checkoutTotal * 13) % 89999))}`,
    });
  }

  return (
    <div className="space-y-3">
      {/* Authentic 7-Eleven Green-on-Black VFD Customer Pole Display */}
      <div className="rounded-xl border-2 border-zinc-700 bg-black px-3.5 py-2.5 font-mono">
        <div className="flex items-center justify-between text-[9.5px] text-emerald-500/80">
          <span>CASHIER: KUYA JUN · POS #01</span>
          <span className="inline-flex items-center gap-1">
            <ScanBarcode className="h-3 w-3" aria-hidden="true" />
            SCANNER READY
          </span>
        </div>
        <div className="mt-1 flex items-baseline justify-between">
          <span className="text-[11px] font-bold text-emerald-400">
            {checkoutTotal > 0 ? "AMOUNT DUE" : "NEXT CUSTOMER"}
          </span>
          <span className="text-xl font-black tracking-wider text-emerald-300 tabular-nums">
            ₱{checkoutTotal.toFixed(2)}
          </span>
        </div>
      </div>

      {session.basket.length === 0 && session.cliqqSlips.length === 0 ? (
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
                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {entry.qty}× {cat.shortName}
                        {entry.note ? ` (${entry.note})` : ""}
                      </p>
                      <p className="font-mono text-[9.5px] text-muted-foreground">
                        SKU 4800711{String(idx + 12)} · ₱{cat.price} ea
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono font-bold tabular-nums">
                    ₱{(cat.price * entry.qty).toFixed(2)}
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
                  ₱{slip.amount.toFixed(2)}
                </span>
              </div>
            ))}

            <div className="space-y-0.5 border-t border-dashed border-border pt-2 font-mono text-[10.5px] text-muted-foreground">
              <div className="flex justify-between">
                <span>VATable Sales</span>
                <span className="tabular-nums">₱{vatable.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>12% VAT</span>
                <span className="tabular-nums">₱{vat12.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: "cash" as const, label: "Cash", icon: Banknote },
                { id: "gcash" as const, label: "GCash QR", icon: QrCode },
                { id: "card" as const, label: "CLiQQ/Card", icon: CreditCard },
              ] as const
            ).map(({ id, label, icon: PayIcon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setPayMethod(id)}
                className={cn(
                  "flex h-10 items-center justify-center gap-1.5 rounded-xl border-2 font-mono text-[10px] font-bold uppercase transition-colors",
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

          {payMethod === "cash" ? (
            <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-border bg-subtle/40 px-3 py-2 font-mono text-[10.5px]">
              <div className="flex flex-wrap gap-1">
                {[checkoutTotal, 100, 200, 500, 1000]
                  .filter((v, i, arr) => v >= checkoutTotal && arr.indexOf(v) === i)
                  .slice(0, 4)
                  .map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setCashTendered(amt)}
                      className={cn(
                        "rounded-md border px-2 py-0.5 font-bold tabular-nums",
                        effectiveTender === amt
                          ? "border-[#008163] bg-[#008163] text-white"
                          : "border-border bg-canvas text-foreground",
                      )}
                    >
                      {amt === checkoutTotal ? "Exact" : `₱${amt}`}
                    </button>
                  ))}
              </div>
              <span className="font-bold text-[#008163] tabular-nums">
                Change: ₱{changeDue.toFixed(2)}
              </span>
            </div>
          ) : null}

          {error ? (
            <p className="text-[11px] font-medium text-destructive">{error}</p>
          ) : null}

          <Button
            type="button"
            className="h-10 w-full bg-[#008163] font-mono text-xs font-bold text-white hover:bg-[#008163]/90"
            onClick={handlePay}
          >
            <ScanBarcode className="h-3.5 w-3.5" aria-hidden="true" />
            Scan &amp; Pay · ₱{checkoutTotal.toLocaleString()}
          </Button>
        </>
      )}
    </div>
  );
}
