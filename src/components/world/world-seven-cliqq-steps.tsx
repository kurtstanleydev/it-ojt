"use client";

import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Delete,
  Printer,
  ShoppingBasket,
} from "lucide-react";
import { useEffect, useState } from "react";
import type {
  CliqqProvider,
  PrintedSlipMeta,
} from "@/components/world/world-seven-cliqq-data";
import { StoreBarcodeGraphic } from "@/components/world/world-store-ui";
import type { StoreCliqqSlip } from "@/lib/world/store-experience";
import { cn } from "@/lib/utils";

export function CliqqInputView({
  provider,
  accountNumber,
  selectedPreset,
  onChangeAccount,
  onSelectPreset,
  onPressKeypad,
  onBack,
  onNext,
}: {
  provider: CliqqProvider;
  accountNumber: string;
  selectedPreset: { label: string; amount: number } | null;
  onChangeAccount: (val: string) => void;
  onSelectPreset: (p: { label: string; amount: number }) => void;
  onPressKeypad: (key: string) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b border-border px-4 py-2.5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-canvas px-2.5 text-xs font-semibold active:scale-[0.96]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>
        <h3 className="truncate text-sm font-bold text-foreground">
          {provider.name} · Enter Details
        </h3>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto p-3.5 [@media(max-height:520px)]:grid [@media(max-height:520px)]:grid-cols-2 [@media(max-height:520px)]:gap-3">
        <div className="space-y-3">
          <div>
            <label className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
              {provider.fieldLabel}
            </label>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={13}
              value={accountNumber}
              onChange={(e) => onChangeAccount(e.target.value.replace(/\D/g, ""))}
              className="mt-1 h-11 w-full rounded-xl border-2 border-[#008163]/60 bg-canvas px-3 font-mono text-base font-bold tracking-wider text-foreground tabular-nums focus:outline-none focus:ring-2 focus:ring-[#008163]"
            />
          </div>

          <div className="space-y-1.5">
            <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
              Select Amount / Promo
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {provider.presets.map((preset) => {
                const active = selectedPreset?.label === preset.label;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onSelectPreset(preset)}
                    className={cn(
                      "flex flex-col items-start rounded-xl border-2 px-2.5 py-2 text-left transition-[transform,border-color] active:scale-[0.98]",
                      active
                        ? "border-[#008163] bg-[#008163]/10"
                        : "border-border bg-canvas [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle",
                    )}
                  >
                    <span className="line-clamp-1 text-[11px] font-bold text-foreground">
                      {preset.label}
                    </span>
                    <span className="mt-0.5 font-mono text-xs font-extrabold text-[#008163] tabular-nums">
                      ₱{preset.amount}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-border bg-subtle/50 p-2.5">
          <div className="grid grid-cols-3 gap-1.5">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "CLR", "0", "DEL"].map(
              (key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => onPressKeypad(key)}
                  className={cn(
                    "flex h-10 items-center justify-center rounded-xl border border-border bg-canvas font-mono text-sm font-bold text-foreground shadow-xs transition-transform active:scale-[0.94] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface",
                    key === "CLR" ? "text-xs text-[#EE2526]" : "",
                  )}
                >
                  {key === "DEL" ? (
                    <Delete className="h-4 w-4" aria-label="Backspace" />
                  ) : (
                    key
                  )}
                </button>
              ),
            )}
          </div>

          <button
            type="button"
            disabled={accountNumber.length < 8 || !selectedPreset}
            onClick={onNext}
            className="mt-2.5 inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#008163] font-mono text-xs font-bold uppercase tracking-wide text-white transition-[transform,opacity] active:scale-[0.98] disabled:opacity-40"
          >
            Next · Review Details
          </button>
        </div>
      </div>
    </div>
  );
}

export function CliqqConfirmView({
  service,
  provider,
  accountNumber,
  preset,
  onEdit,
  onConfirmPrint,
}: {
  service: StoreCliqqSlip["service"];
  provider: CliqqProvider;
  accountNumber: string;
  preset: { label: string; amount: number };
  onEdit: () => void;
  onConfirmPrint: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between overflow-y-auto p-4">
      <div className="space-y-3">
        <div className="rounded-2xl border border-border bg-canvas p-4">
          <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#008163]">
            Confirm Transaction Summary
          </p>
          <dl className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Service</dt>
              <dd className="font-bold text-foreground">{service}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Provider</dt>
              <dd className="font-bold text-foreground">{provider.name}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Account / Mobile</dt>
              <dd className="font-mono font-bold text-foreground tabular-nums">
                {accountNumber}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Item</dt>
              <dd className="font-semibold text-foreground">{preset.label}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Convenience Fee</dt>
              <dd className="font-mono font-semibold text-emerald-600">
                ₱0 (Promo)
              </dd>
            </div>
            <div className="flex justify-between border-t border-border pt-2.5 font-mono text-sm font-black">
              <dt>AMOUNT DUE AT COUNTER</dt>
              <dd className="text-[#EE2526] tabular-nums">
                ₱{preset.amount.toLocaleString()}
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-[#EE2526]/30 bg-[#EE2526]/8 p-3 text-xs text-[#EE2526]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="font-medium leading-snug">
            Double-check your mobile or account number. Transactions cannot be reversed once paid at the counter.
          </p>
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={onEdit}
          className="h-11 rounded-xl border border-border bg-canvas px-4 font-mono text-xs font-bold text-foreground active:scale-[0.97]"
        >
          Edit
        </button>
        <button
          type="button"
          onClick={onConfirmPrint}
          className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#008163] font-mono text-xs font-bold uppercase tracking-wide text-white active:scale-[0.98]"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          Confirm &amp; Print Barcode Slip
        </button>
      </div>
    </div>
  );
}

export function CliqqSlipView({
  printedMeta,
  refCode,
  onNewSlip,
  onWalkToCounter,
}: {
  printedMeta: PrintedSlipMeta;
  refCode: string;
  onNewSlip: () => void;
  onWalkToCounter: () => void;
}) {
  const [printing, setPrinting] = useState(true);

  useEffect(() => {
    const id = window.setTimeout(() => setPrinting(false), 420);
    return () => window.clearTimeout(id);
  }, [refCode]);

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-between overflow-y-auto bg-subtle/40 p-4 sm:p-5">
      {/* Hardware Thermal Printer Slot Housing */}
      <div className="w-full max-w-sm">
        <div className="mx-auto flex h-5 w-4/5 items-center justify-center rounded-t-lg border border-b-0 border-zinc-700 bg-zinc-900 px-3">
          <span className="h-1.5 w-full rounded-full bg-black" />
        </div>
        <div
          className={cn(
            "rounded-b-2xl border border-border bg-white p-5 text-zinc-900 shadow-md transition-[transform,opacity] duration-300 ease-[var(--ease-out)]",
            printing ? "-translate-y-4 opacity-50" : "translate-y-0 opacity-100",
          )}
        >
          <div className="text-center">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              {printing ? "PRINTING THERMAL SLIP..." : "BARCODE SLIP PRINTED"}
            </span>
            <p className="mt-2 font-mono text-xs font-black tracking-widest text-zinc-800">
              7-ELEVEN · CLiQQ KIOSK
            </p>
            <p className="font-mono text-[9.5px] text-zinc-500">
              STORE #0486 · OJT ISLAND BRANCH
            </p>
          </div>

          <div className="mt-3 space-y-1.5 border-y border-dashed border-zinc-300 py-3 font-mono text-[11px]">
            <div className="flex justify-between">
              <span className="text-zinc-500">REF NO.</span>
              <span className="font-bold">{refCode}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">SERVICE</span>
              <span className="font-bold">{printedMeta.service}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">PROVIDER</span>
              <span className="font-bold">{printedMeta.providerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">ACCOUNT</span>
              <span className="font-bold tabular-nums">{printedMeta.account}</span>
            </div>
            <div className="flex justify-between pt-1.5 text-sm font-black text-[#EE2526]">
              <span>PAY AT COUNTER</span>
              <span className="tabular-nums">
                ₱{printedMeta.amount.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="mt-3 flex flex-col items-center">
            <StoreBarcodeGraphic code={refCode} />
            <p className="mt-1 font-mono text-[10px] text-zinc-500">
              Valid for 24 hours · Present slip to Kuya Jun
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 flex w-full max-w-sm gap-2">
        <button
          type="button"
          onClick={onNewSlip}
          className="h-11 rounded-xl border border-border bg-surface px-3.5 font-mono text-xs font-bold text-foreground active:scale-[0.97]"
        >
          New Slip
        </button>
        <button
          type="button"
          onClick={onWalkToCounter}
          className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#F48120] font-mono text-xs font-bold text-white active:scale-[0.98]"
        >
          <ShoppingBasket className="h-4 w-4" aria-hidden="true" />
          Walk to Kuya Jun (Pay)
        </button>
      </div>
    </div>
  );
}
