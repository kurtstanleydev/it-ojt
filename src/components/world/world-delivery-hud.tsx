"use client";

import { ArrowRight, Clock, Navigation, Package, Truck, X, Zap } from "lucide-react";
import type { DeliveryChainOffer } from "@/components/world/use-world-delivery";
import { PesoAmount } from "@/components/world/world-peso-mark";
import {
  getDeliveryComboMultiplier,
  type ActiveDeliveryRun,
  type DeliverySpot,
} from "@/lib/world/progression/world-delivery";
import { cn } from "@/lib/utils";

interface WorldDeliveryHudProps {
  activeRun: ActiveDeliveryRun | null;
  navMetrics: {
    target: DeliverySpot;
    distanceMeters: number;
    distanceWx: number;
    compassDeg: number;
    cardinal: string;
  } | null;
  chainOffer: DeliveryChainOffer | null;
  expiredMessage: string | null;
  hasToastAbove: boolean;
  onCancel: () => void;
  onChainNext: () => void;
  onDismissChain: () => void;
}

function formatSec(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function WorldDeliveryHud({
  activeRun,
  navMetrics,
  chainOffer,
  expiredMessage,
  hasToastAbove,
  onCancel,
  onChainNext,
  onDismissChain,
}: WorldDeliveryHudProps) {
  if (!activeRun && !chainOffer && !expiredMessage) return null;

  const topClass = hasToastAbove
    ? "top-26 [@media(max-height:520px)]:top-20"
    : "top-13 [@media(max-height:520px)]:top-10";

  if (activeRun && navMetrics) {
    const isPickup = activeRun.phase === "pickup";
    const urgent = activeRun.remainingSec <= 10;
    const comboMult = getDeliveryComboMultiplier(activeRun.combo);
    return (
      <div className={cn("pointer-events-none absolute right-3 left-3 z-30 flex justify-center", topClass)}>
        <div className="pointer-events-auto flex max-w-[min(32rem,calc(100vw-1.5rem))] items-center gap-2.5 rounded-xl border border-white/14 bg-[#0B0F18]/96 px-3 py-2 text-zinc-100 shadow-2xl [@media(max-height:520px)]:py-1.5">
          {/* Compass Arrow */}
          <div
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:w-8",
              isPickup
                ? "border-amber-400/45 bg-amber-400/15 text-amber-300"
                : "border-emerald-400/45 bg-emerald-400/15 text-emerald-300",
            )}
            title={`Head ${navMetrics.cardinal}`}
          >
            <Navigation
              className="h-4 w-4 transition-transform duration-120"
              style={{ transform: `rotate(${Math.round(navMetrics.compassDeg)}deg)` }}
              aria-hidden="true"
            />
          </div>

          {/* Target & Order */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider">
              <span
                className={cn(
                  "rounded px-1.5 py-0.5 text-[9.5px]",
                  isPickup
                    ? "bg-amber-400/20 text-amber-300"
                    : "bg-emerald-400/20 text-emerald-300",
                )}
              >
                {isPickup ? "Pickup" : "Dropoff"}
              </span>
              <span className="truncate text-white">{navMetrics.target.label}</span>
              {activeRun.combo >= 2 ? (
                <span className="shrink-0 rounded bg-orange-500/20 px-1.5 py-0.5 text-[9.5px] text-orange-300 tabular-nums">
                  {activeRun.combo}× · {comboMult.toFixed(2).replace(/\.00$/, "")}×
                </span>
              ) : null}
            </div>
            <div className="mt-0.5 flex items-center gap-2 font-mono text-[10.5px] text-zinc-300">
              <span className="inline-flex min-w-0 items-center gap-1 truncate">
                <Package className="h-3 w-3 shrink-0 text-zinc-400" aria-hidden="true" />
                <span className="truncate">
                  {activeRun.contract.orderName}
                  {!isPickup ? ` → ${activeRun.contract.customerName}` : ""}
                </span>
              </span>
              <span className="shrink-0 font-bold text-sky-300 tabular-nums">
                {navMetrics.distanceMeters}m {navMetrics.cardinal}
              </span>
            </div>
          </div>

          {/* Timer */}
          <div
            className={cn(
              "flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 font-mono text-xs font-black tabular-nums",
              urgent
                ? "border-red-500/60 bg-red-500/20 text-red-300"
                : "border-white/10 bg-white/[0.04] text-white",
            )}
          >
            <Clock className="h-3 w-3" aria-hidden="true" />
            <span>{formatSec(activeRun.remainingSec)}</span>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel delivery"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/[0.04] text-zinc-400 transition-colors hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  if (chainOffer) {
    const nextMult = getDeliveryComboMultiplier(chainOffer.nextCombo);
    return (
      <div className={cn("pointer-events-none absolute right-3 left-3 z-30 flex justify-center", topClass)}>
        <div className="pointer-events-auto flex max-w-[min(30rem,calc(100vw-1.5rem))] items-center gap-2.5 rounded-xl border border-emerald-400/45 bg-[#0B0F18]/96 px-3.5 py-2 text-zinc-100 shadow-2xl">
          <Truck className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-mono text-[11px] font-bold text-white">
              Delivery Paid
              {chainOffer.lastSpeedTip > 0 ? (
                <span className="ml-1 text-amber-300">
                  (<PesoAmount value={chainOffer.lastSpeedTip} prefix="+" /> Speed Tip)
                </span>
              ) : null}
            </p>
            <p className="font-mono text-[10px] text-zinc-400">
              Chain next run for {chainOffer.nextCombo}× Combo ({nextMult.toFixed(2).replace(/\.00$/, "")}× bonus)
            </p>
          </div>
          <button
            type="button"
            onClick={onChainNext}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-emerald-500 px-3 font-mono text-[11px] font-bold text-zinc-950 transition-colors hover:bg-emerald-400 active:scale-95"
          >
            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Next Run</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onDismissChain}
            aria-label="Dismiss delivery chain"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("pointer-events-none absolute right-3 left-3 z-30 flex justify-center", topClass)}>
      <div className="rounded-xl border border-red-400/40 bg-[#0B0F18]/96 px-3.5 py-2 font-mono text-[11px] font-semibold text-red-300 shadow-2xl">
        {expiredMessage}
      </div>
    </div>
  );
}
