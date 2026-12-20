"use client";

import { DollarSign, Shield, ShoppingBag, Swords, X } from "lucide-react";
import { FPS_BUY_CATALOG, type FpsBuyCatalogEntry } from "@/lib/world/fps/fps-economy";
import type { FpsBuyItemId, FpsCombatantState } from "@/lib/world/fps/fps-types";

interface FpsBuyMenuProps {
  open: boolean;
  self: FpsCombatantState;
  onBuy: (itemId: FpsBuyItemId) => void;
  onClose: () => void;
}

export function FpsBuyMenu({ open, self, onBuy, onClose }: FpsBuyMenuProps) {
  if (!open) return null;

  const primaries = FPS_BUY_CATALOG.filter((e) => e.category === "primary");
  const sidearms = FPS_BUY_CATALOG.filter((e) => e.category === "secondary");
  const gear = FPS_BUY_CATALOG.filter((e) => e.category === "gear");

  const renderCard = (item: FpsBuyCatalogEntry) => {
    const canAfford = self.money >= item.price;
    const isOwned =
      (item.category === "primary" && self.loadout.primary === item.id) ||
      (item.id === "armor" && self.armor >= 100) ||
      (item.id === "hegrenade" && self.heGrenades >= 2) ||
      (item.id === "flashbang" && self.flashbangs >= 2);
    const disabled = !canAfford || isOwned;

    return (
      <button
        key={item.id}
        type="button"
        disabled={disabled}
        onClick={() => onBuy(item.id)}
        className={`flex flex-col items-start justify-between rounded-lg border p-2.5 text-left transition ${
          isOwned
            ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-100"
            : canAfford
              ? "border-white/15 bg-white/5 text-white hover:border-amber-400 hover:bg-amber-400/15"
              : "border-white/5 bg-white/[0.02] text-zinc-500 opacity-65"
        }`}
      >
        <div className="flex w-full items-center justify-between gap-2 font-mono">
          <span className="text-xs font-bold">{item.shortName}</span>
          <span
            className={`text-[11px] font-bold tabular-nums ${
              isOwned ? "text-emerald-300" : canAfford ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {isOwned ? "OWNED" : `$${item.price.toLocaleString()}`}
          </span>
        </div>
        <p className="mt-1 text-[10px] leading-snug text-zinc-400">{item.desc}</p>
      </button>
    );
  };

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90%] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-white/15 bg-zinc-950 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-amber-400" />
            <div>
              <h3 className="text-sm font-bold tracking-tight">Buy Menu (B)</h3>
              <p className="font-mono text-[10px] text-zinc-400">
                Earn cash on kills, headshots (+$150), and round wins
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 font-mono text-sm font-black tabular-nums text-emerald-300">
              <DollarSign className="h-3.5 w-3.5" />
              {self.money.toLocaleString()}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close buy menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-4 overflow-y-auto p-4 text-xs">
          <section className="space-y-2">
            <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-amber-400">
              <Swords className="h-3 w-3" />
              Primary Weapons
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {primaries.map(renderCard)}
            </div>
          </section>

          <section className="space-y-2">
            <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-sky-400">
              <Shield className="h-3 w-3" />
              Sidearm, Armor &amp; Grenades
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {[...sidearms, ...gear].map(renderCard)}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-white/10 bg-black/40 px-4 py-2.5 font-mono text-[11px] text-zinc-400">
          <span>
            ARMOR {self.armor} · HE x{self.heGrenades} · FLASH x{self.flashbangs}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="h-8 rounded-lg bg-amber-500 px-3.5 font-sans text-xs font-bold text-zinc-950 hover:bg-amber-400"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
