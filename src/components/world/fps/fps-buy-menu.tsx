"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, X } from "lucide-react";
import { FpsBuyCrateIcon, FpsWeaponIcon } from "@/components/world/fps/fps-icons";
import {
  FPS_BUY_CATALOG,
  getFpsAutoBuySequence,
  type FpsBuyCatalogEntry,
} from "@/lib/world/fps/fps-economy";
import type { FpsBuyItemId, FpsCombatantState, FpsWeaponId } from "@/lib/world/fps/fps-types";
import { getFpsWeaponSpec } from "@/lib/world/fps/fps-weapons";

interface FpsBuyMenuProps {
  open: boolean;
  self: FpsCombatantState;
  lastPurchased: readonly FpsBuyItemId[];
  onBuy: (itemId: FpsBuyItemId) => void;
  onBuyBatch: (items: readonly FpsBuyItemId[]) => void;
  onClose: () => void;
}

type BuyCategoryId = "root" | "pistols" | "shotguns" | "smgs" | "rifles" | "equipment";

interface ClassicCategory {
  key: string;
  id: Exclude<BuyCategoryId, "root">;
  label: string;
  items: readonly FpsBuyItemId[];
}

const CLASSIC_CATEGORIES: readonly ClassicCategory[] = [
  { key: "1", id: "pistols", label: "Pistols", items: ["deagle"] },
  { key: "2", id: "shotguns", label: "Shotguns", items: ["shotgun"] },
  { key: "3", id: "smgs", label: "Submachine Guns", items: ["mp5"] },
  { key: "4", id: "rifles", label: "Rifles & Sniper", items: ["ak47", "m4a1", "awp"] },
  { key: "5", id: "equipment", label: "Equipment & Grenades", items: ["armor", "hegrenade", "flashbang", "ammo"] },
];

function getEntry(id: FpsBuyItemId): FpsBuyCatalogEntry {
  return FPS_BUY_CATALOG.find((e) => e.id === id) ?? FPS_BUY_CATALOG[0]!;
}

function isWeaponId(id: FpsBuyItemId): id is Exclude<FpsWeaponId, "knife"> {
  return id === "ak47" || id === "m4a1" || id === "mp5" || id === "shotgun" || id === "awp" || id === "deagle";
}

function StatBar({ label, pct, color }: { label: string; pct: number; color: string }) {
  return (
    <div className="space-y-0.5">
      <div className="flex justify-between font-mono text-[10px] text-zinc-400">
        <span>{label}</span>
        <span className="tabular-nums text-zinc-200">{Math.round(pct)}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(6, Math.min(100, pct))}%` }} />
      </div>
    </div>
  );
}

/**
 * Classic Counter-Strike numbered Buy Menu (B -> 1-5 Categories -> 1-4 Item, 6 Ammo, 7 Auto-Buy, 8 Re-Buy, 0/Esc Exit).
 * Works seamlessly via authentic CS keyboard combos (e.g. B-4-1 = AK-47, B-5-1 = Armor) or mouse/touch clicks.
 */
export function FpsBuyMenu({
  open,
  self,
  lastPurchased,
  onBuy,
  onBuyBatch,
  onClose,
}: FpsBuyMenuProps) {
  const [category, setCategory] = useState<BuyCategoryId>("root");
  const [previewId, setPreviewId] = useState<FpsBuyItemId>("ak47");

  const activeCategory = CLASSIC_CATEGORIES.find((c) => c.id === category) ?? null;

  const isOwned = (item: FpsBuyCatalogEntry): boolean =>
    (item.category === "primary" && self.loadout.primary === item.id) ||
    (item.id === "armor" && self.armor >= 100) ||
    (item.id === "hegrenade" && self.heGrenades >= 2) ||
    (item.id === "flashbang" && self.flashbangs >= 2);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "Escape" || e.code === "Digit0") {
        e.preventDefault();
        e.stopPropagation();
        if (category !== "root" && e.code === "Digit0") {
          setCategory("root");
        } else {
          setCategory("root");
          onClose();
        }
        return;
      }
      if (e.code === "Backspace" && category !== "root") {
        e.preventDefault();
        setCategory("root");
        return;
      }
      const digitMatch = /^Digit([1-9])$/.exec(e.code);
      if (!digitMatch) return;
      e.preventDefault();
      e.stopPropagation();
      const num = Number(digitMatch[1]);

      if (category === "root") {
        if (num >= 1 && num <= CLASSIC_CATEGORIES.length) {
          const cat = CLASSIC_CATEGORIES[num - 1]!;
          setCategory(cat.id);
          setPreviewId(cat.items[0]!);
        } else if (num === 6) {
          onBuy("ammo");
        } else if (num === 7) {
          const seq = getFpsAutoBuySequence(self);
          if (seq.length > 0) onBuyBatch(seq);
          setCategory("root");
          onClose();
        } else if (num === 8) {
          if (lastPurchased.length > 0) onBuyBatch(lastPurchased);
          setCategory("root");
          onClose();
        }
        return;
      }

      if (activeCategory && num >= 1 && num <= activeCategory.items.length) {
        const itemId = activeCategory.items[num - 1]!;
        onBuy(itemId);
        // Classic CS closes after buying a weapon, stays open in Equipment for quick Armor+HE+Flash combos
        if (activeCategory.id !== "equipment") {
          setCategory("root");
          onClose();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [open, category, activeCategory, self, lastPurchased, onBuy, onBuyBatch, onClose]);

  if (!open) return null;

  const previewEntry = getEntry(previewId);
  const previewSpec = isWeaponId(previewId) ? getFpsWeaponSpec(previewId) : null;

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-4"
      onClick={() => {
        setCategory("root");
        onClose();
      }}
    >
      <div
        className="flex max-h-[92%] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-amber-400/30 bg-zinc-950/95 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-black/45 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <FpsBuyCrateIcon className="h-4 w-4 text-amber-400" />
            <div>
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-amber-300">
                Buy Menu {activeCategory ? `· ${activeCategory.label}` : "· Select Category"}
              </h3>
              <p className="font-mono text-[10px] text-zinc-400">
                Press 1–8 keys (e.g. B→4→1 AK-47, B→5→1 Armor) · 0 / Esc Close
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 font-mono text-sm font-black tabular-nums text-emerald-300">
              ${self.money.toLocaleString()}
            </span>
            <button
              type="button"
              onClick={() => {
                setCategory("root");
                onClose();
              }}
              aria-label="Close buy menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Classic CS 2-Column Layout: Numbered Menu Left | Tactical Preview Right */}
        <div className="grid flex-1 gap-4 overflow-y-auto p-4 sm:grid-cols-[1.15fr_1fr]">
          {/* Left: Numbered Classic CS List */}
          <div className="space-y-1.5 font-mono text-xs">
            {category === "root" ? (
              <>
                {CLASSIC_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onMouseEnter={() => setPreviewId(cat.items[0]!)}
                    onClick={() => {
                      setCategory(cat.id);
                      setPreviewId(cat.items[0]!);
                    }}
                    className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2.5 text-left transition hover:border-amber-400/60 hover:bg-amber-400/15"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-amber-400/20 text-[11px] font-bold text-amber-300">
                        {cat.key}
                      </span>
                      <span className="font-semibold text-zinc-100">{cat.label}</span>
                    </span>
                    <FpsWeaponIcon weapon={cat.items[0]!} className="h-4 w-10 text-zinc-400" />
                  </button>
                ))}

                <div className="my-2 border-t border-white/10" />

                <button
                  type="button"
                  onMouseEnter={() => setPreviewId("ammo")}
                  onClick={() => onBuy("ammo")}
                  disabled={self.money < 250}
                  className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-left transition hover:border-amber-400/50 hover:bg-amber-400/10 disabled:opacity-45"
                >
                  <span className="flex items-center gap-2.5">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-white/10 text-[11px] font-bold text-zinc-300">
                      6
                    </span>
                    <span>Primary + Secondary Ammo</span>
                  </span>
                  <span className="font-bold tabular-nums text-emerald-400">$250</span>
                </button>

                <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      const seq = getFpsAutoBuySequence(self);
                      if (seq.length > 0) onBuyBatch(seq);
                      onClose();
                    }}
                    className="flex items-center gap-2 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-3 py-2 text-left text-emerald-200 hover:bg-emerald-500/25"
                  >
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-emerald-400/25 text-[11px] font-bold">
                      7
                    </span>
                    <span className="font-semibold">Auto-Buy (F1)</span>
                  </button>
                  <button
                    type="button"
                    disabled={lastPurchased.length === 0}
                    onClick={() => {
                      if (lastPurchased.length > 0) onBuyBatch(lastPurchased);
                      onClose();
                    }}
                    className="flex items-center gap-2 rounded-lg border border-sky-400/35 bg-sky-500/15 px-3 py-2 text-left text-sky-200 hover:bg-sky-500/25 disabled:opacity-40"
                  >
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-sky-400/25 text-[11px] font-bold">
                      8
                    </span>
                    <span className="font-semibold">Re-Buy (F2)</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setCategory("root")}
                  className="mb-1 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  0 / Back to Categories
                </button>
                {activeCategory?.items.map((itemId, idx) => {
                  const item = getEntry(itemId);
                  const owned = isOwned(item);
                  const canAfford = self.money >= item.price;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!canAfford || owned}
                      onMouseEnter={() => setPreviewId(item.id)}
                      onFocus={() => setPreviewId(item.id)}
                      onClick={() => {
                        onBuy(item.id);
                        if (activeCategory.id !== "equipment") {
                          setCategory("root");
                          onClose();
                        }
                      }}
                      className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left transition ${
                        owned
                          ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-100"
                          : canAfford
                            ? "border-white/15 bg-white/[0.04] text-white hover:border-amber-400 hover:bg-amber-400/15"
                            : "border-white/5 bg-white/[0.02] text-zinc-500 opacity-60"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-amber-400/20 text-[11px] font-bold text-amber-300">
                          {idx + 1}
                        </span>
                        <FpsWeaponIcon weapon={item.id} className="h-4 w-9 text-zinc-200" />
                        <span className="font-semibold">{item.name}</span>
                      </span>
                      <span
                        className={`font-bold tabular-nums ${
                          owned ? "text-emerald-300" : canAfford ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {owned ? "OWNED" : `$${item.price.toLocaleString()}`}
                      </span>
                    </button>
                  );
                })}
              </>
            )}
          </div>

          {/* Right: Weapon / Gear Preview Panel */}
          <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-black/50 p-3.5">
            <div>
              <div className="flex items-center justify-between font-mono">
                <span className="text-xs font-bold text-amber-300">{previewEntry.name}</span>
                <span className="text-xs font-black tabular-nums text-emerald-400">
                  ${previewEntry.price.toLocaleString()}
                </span>
              </div>
              <div className="my-4 flex h-20 items-center justify-center rounded-lg border border-white/5 bg-zinc-900/70 p-3">
                <FpsWeaponIcon weapon={previewEntry.id} className="h-12 w-36 text-amber-100" />
              </div>
              <p className="text-[11px] leading-relaxed text-zinc-300">{previewEntry.desc}</p>

              {previewSpec && (
                <div className="mt-3 space-y-2">
                  <StatBar label="Damage" pct={Math.min(100, previewSpec.damage * (previewSpec.pellets > 1 ? 4.5 : 0.92))} color="bg-amber-400" />
                  <StatBar label="Fire Rate" pct={Math.min(100, (1 / previewSpec.fireIntervalSec) * 7.2)} color="bg-sky-400" />
                  <StatBar label="Accuracy" pct={Math.max(18, 100 - previewSpec.baseSpreadRad * 1400)} color="bg-emerald-400" />
                  <StatBar label="Mobility" pct={previewSpec.moveSpeedMult * 88} color="bg-violet-400" />
                </div>
              )}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 font-mono text-[10px] text-zinc-400">
              <span>ARMOR {self.armor}</span>
              <span>HE ×{self.heGrenades}</span>
              <span>FLASH ×{self.flashbangs}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
