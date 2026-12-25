"use client";

import { Truck, Zap } from "lucide-react";
import { PesoAmount } from "@/components/world/world-peso-mark";
import type { DeliveryContract } from "@/lib/world/progression/world-delivery";
import type { WorldActiveBuff } from "@/lib/world/progression/world-shop-catalog";
import type { RoleplayShopId } from "@/lib/world/store-experience";

const STORE_BUFF_MAP: Record<
  RoleplayShopId,
  {
    readonly itemId: string;
    readonly vendorId: DeliveryContract["vendorId"];
    readonly buffName: string;
    readonly buffEffectLabel: string;
    readonly pricePesos: number;
  }
> = {
  jabili: {
    itemId: "buff-jabili-bucket",
    vendorId: "jabili",
    buffName: "Chickenjoy Bucket Buff",
    buffEffectLabel: "+30% Pesos × 3",
    pricePesos: 160,
  },
  starsbak: {
    itemId: "buff-starsbak-brew",
    vendorId: "starsbak",
    buffName: "Cold Brew XP Buff",
    buffEffectLabel: "+25% XP × 3",
    pricePesos: 120,
  },
  "seven-evelyn": {
    itemId: "buff-seven-shield",
    vendorId: "seven-evelyn",
    buffName: "Big Bite Streak Shield",
    buffEffectLabel: "Protects Win Streak",
    pricePesos: 200,
  },
};

interface WorldStoreGrindStripProps {
  shopId: RoleplayShopId;
  pesos: number;
  activeBuff: WorldActiveBuff | null;
  busyAction: string | null;
  onBuyBuff: (itemId: string) => void;
  onDispatchDelivery: (vendorId: DeliveryContract["vendorId"]) => void;
}

export function WorldStoreGrindStrip({
  shopId,
  pesos,
  activeBuff,
  busyAction,
  onBuyBuff,
  onDispatchDelivery,
}: WorldStoreGrindStripProps) {
  const cfg = STORE_BUFF_MAP[shopId];
  const isAlreadyActive = activeBuff?.itemId === cfg.itemId && activeBuff.remainingUses > 0;
  const affordable = pesos >= cfg.pricePesos;

  return (
    <div className="pointer-events-none absolute top-13 right-3 left-3 z-25 flex justify-center [@media(max-height:520px)]:top-10">
      <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-xl border border-white/14 bg-[#0B0F18]/94 px-3 py-1.5 text-zinc-100 shadow-xl">
        <button
          type="button"
          disabled={(!affordable && !isAlreadyActive) || busyAction === cfg.itemId}
          onClick={() => onBuyBuff(cfg.itemId)}
          className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 font-mono text-[10.5px] font-bold text-emerald-200 transition-colors hover:bg-emerald-500/25 active:scale-95 disabled:opacity-45"
        >
          <Zap className="h-3 w-3 text-emerald-400" aria-hidden="true" />
          <span>{cfg.buffName}</span>
          <span className="text-emerald-300/80">({cfg.buffEffectLabel})</span>
          <span className="rounded bg-emerald-500/25 px-1.5 py-0.5 text-emerald-100">
            <PesoAmount value={cfg.pricePesos} />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onDispatchDelivery(cfg.vendorId)}
          className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-amber-400 px-2.5 font-mono text-[10.5px] font-bold text-zinc-950 transition-colors hover:bg-amber-300 active:scale-95"
        >
          <Truck className="h-3 w-3" aria-hidden="true" />
          <span>Deliver from Here</span>
        </button>
      </div>
    </div>
  );
}
