"use client";

import { ArrowRight, Bike, Clock, Flame, Package, Shuffle, Truck, X } from "lucide-react";
import type { ActiveDeliveryRun, DeliveryContract } from "@/lib/world/progression/world-delivery";
import type { WorldGrindProfile } from "@/lib/world/progression/world-progression";

const DISPATCH_HUBS: ReadonlyArray<{
  readonly vendorId: DeliveryContract["vendorId"];
  readonly name: string;
  readonly sample: string;
  readonly payoutRange: string;
}> = [
  { vendorId: "jabili", name: "Jabili", sample: "Chickenjoy Buckets & Jolly Spaghetti", payoutRange: "₱130–₱210" },
  { vendorId: "starsbak", name: "Starsbak Cafe", sample: "Iced Macchiato & Matcha Trays", payoutRange: "₱130–₱210" },
  { vendorId: "seven-evelyn", name: "Seven Evelyn", sample: "Big Bite, Slurpee & Busog Meals", payoutRange: "₱130–₱210" },
  { vendorId: "gym", name: "Moby Gym", sample: "Whey Protein & Recovery Kits", payoutRange: "₱130–₱210" },
];

interface WorldGrindDeliveryTabProps {
  profile: WorldGrindProfile;
  activeRun: ActiveDeliveryRun | null;
  onStartDelivery: (vendorId?: DeliveryContract["vendorId"]) => void;
  onCancelDelivery: () => void;
}

export function WorldGrindDeliveryTab({
  profile,
  activeRun,
  onStartDelivery,
  onCancelDelivery,
}: WorldGrindDeliveryTabProps) {
  return (
    <div className="space-y-4">
      {/* Delivery Stats */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-[#111622] p-3">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-400">
            <span>Deliveries Done</span>
            <Truck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
          </div>
          <p className="mt-1 font-mono text-2xl font-black text-white tabular-nums">
            {profile.deliveriesCompleted}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111622] p-3">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-400">
            <span>Best Combo</span>
            <Flame className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
          </div>
          <p className="mt-1 font-mono text-2xl font-black text-orange-300 tabular-nums">
            {profile.bestDeliveryCombo}×
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111622] p-3">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-400">
            <span>Rider Tip</span>
            <Bike className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          </div>
          <p className="mt-1 text-xs font-medium text-zinc-200">
            Hop on a motorcycle for fast combos & speed tips up to 2.0×.
          </p>
        </div>
      </div>

      {/* Active Run Status */}
      {activeRun ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/45 bg-amber-400/[0.08] px-3.5 py-3">
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
              Active Delivery · {activeRun.phase === "pickup" ? "Head to Pickup" : "Head to Dropoff"}
            </p>
            <p className="mt-0.5 text-xs font-semibold text-white">
              {activeRun.contract.orderName} → {activeRun.contract.dropoff.label} ({activeRun.contract.customerName})
            </p>
            <p className="mt-0.5 inline-flex items-center gap-1.5 font-mono text-[10.5px] text-zinc-300 tabular-nums">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {activeRun.remainingSec}s left · Combo {activeRun.combo}×
            </p>
          </div>
          <button
            type="button"
            onClick={onCancelDelivery}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-400/40 bg-red-500/15 px-3 font-mono text-[11px] font-bold text-red-200 transition-colors hover:bg-red-500/25 active:scale-95"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Cancel Run
          </button>
        </div>
      ) : null}

      {/* Quick Random Dispatch */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/[0.08] px-3.5 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Package className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white">Express Island Dispatch</p>
            <p className="font-mono text-[10.5px] text-zinc-300">
              Pick up at a local store, ride to the dropoff before the clock expires, and chain combos.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onStartDelivery(undefined)}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 font-mono text-[11px] font-bold text-zinc-950 transition-colors hover:bg-emerald-400 active:scale-95"
        >
          <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Random Order</span>
        </button>
      </div>

      {/* Pickup Hubs Grid */}
      <div className="space-y-2">
        <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
          Dispatch by Store
        </h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {DISPATCH_HUBS.map((hub) => (
            <button
              key={hub.vendorId}
              type="button"
              onClick={() => onStartDelivery(hub.vendorId)}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#111622] px-3.5 py-3 text-left transition-colors hover:border-emerald-400/45 hover:bg-white/[0.05] active:scale-[0.99]"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white">{hub.name}</p>
                <p className="mt-0.5 truncate text-[11px] text-zinc-400">{hub.sample}</p>
                <p className="mt-1 font-mono text-[10px] font-bold text-amber-300 tabular-nums">
                  {hub.payoutRange} + Speed Tip
                </p>
              </div>
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-emerald-300">
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
