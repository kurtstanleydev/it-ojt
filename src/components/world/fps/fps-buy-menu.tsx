"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, X } from "lucide-react";
import { FpsBuyZoneCartIcon, FpsWeaponIcon } from "@/components/world/fps/fps-icons";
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
  { key: "1", id: "pistols", label: "Pistols", items: ["usp", "deagle"] },
  { key: "2", id: "shotguns", label: "Shotguns", items: ["shotgun"] },
  { key: "3", id: "smgs", label: "Submachine Guns", items: ["mp5", "p90"] },
  { key: "4", id: "rifles", label: "Rifles & Snipers", items: ["famas", "ak47", "m4a1", "scout", "awp"] },
  { key: "5", id: "equipment", label: "Equipment & Grenades", items: ["armor", "hegrenade", "flashbang", "ammo"] },
];

function getEntry(id: FpsBuyItemId): FpsBuyCatalogEntry {
  return FPS_BUY_CATALOG.find((e) => e.id === id) ?? FPS_BUY_CATALOG[0]!;
}

function isWeaponId(id: FpsBuyItemId): id is Exclude<FpsWeaponId, "knife"> {
  return (
    id === "usp" ||
    id === "deagle" ||
    id === "shotgun" ||
    id === "mp5" ||
    id === "p90" ||
    id === "famas" ||
    id === "ak47" ||
    id === "m4a1" ||
    id === "scout" ||
    id === "awp"
  );
}

function StatBar({ label, pct, accent = false }: { label: string; pct: number; accent?: boolean }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between font-mono text-[10px] text-zinc-400">
        <span>{label}</span>
        <span className="tabular-nums text-zinc-200">{Math.round(pct)}</span>
      </div>
      <div className="h-1 w-full overflow-hidden bg-white/10">
        <div className={`h-full ${accent ? "bg-amber-400" : "bg-zinc-200"}`} style={{ width: `${Math.max(6, Math.min(100, pct))}%` }} />
      </div>
    </div>
  );
}

/**
 * Classic Counter-Strike 1.6 VGUI Buy Menu:
 * - Only accessible inside a Buy Zone while alive and unhit (auto-closes if you leave or take damage!).
 * - Supports authentic numbered CS keyboard combos (B-4-2 AK-47, B-4-3 M4A1, B-4-5 AWP, B-5-1 Armor) & clicks.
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
    (item.category === "secondary" && self.loadout.secondary === item.id) ||
    (item.id === "armor" && self.armor >= 100) ||
    (item.id === "hegrenade" && self.heGrenades >= 2) ||
    (item.id === "flashbang" && self.flashbangs >= 2);

  useEffect(() => {
    if (!open || !self.inBuyZone) return;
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
        if (activeCategory.id !== "equipment") {
          setCategory("root");
          onClose();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [open, self, category, activeCategory, lastPurchased, onBuy, onBuyBatch, onClose]);

  if (!open || !self.inBuyZone) return null;

  const previewEntry = getEntry(previewId);
  const previewSpec = isWeaponId(previewId) ? getFpsWeaponSpec(previewId) : null;

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] pb-[max(0.625rem,env(safe-area-inset-bottom))] pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] sm:p-4"
      onClick={() => {
        setCategory("root");
        onClose();
      }}
    >
      <div
        className="flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-white/12 bg-[#0B0D10]/96 text-zinc-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Tactical Buy Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#08090C] px-3.5 py-2 sm:px-4 sm:py-2.5 [@media(max-height:520px)]:py-1.5">
          <div className="flex min-w-0 items-center gap-2">
            <FpsBuyZoneCartIcon className="h-4 w-4 shrink-0 text-emerald-400" />
            <h3 className="truncate font-mono text-xs font-bold uppercase tracking-[0.12em] text-white">
              Buy Menu {activeCategory ? `/ ${activeCategory.label}` : ""}
            </h3>
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            <span className="font-mono text-sm font-bold tabular-nums text-emerald-400">
              ${self.money.toLocaleString()}
            </span>
            <button
              type="button"
              onClick={() => {
                setCategory("root");
                onClose();
              }}
              aria-label="Close buy menu"
              className="inline-flex h-9 w-9 touch-manipulation items-center justify-center rounded border border-white/10 text-zinc-400 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white active:scale-95 [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:w-8"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Classic CS Numbered List Left | Desktop Weapon Preview Right (hidden on compact mobile so touch stays 1-screen!) */}
        <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto overscroll-contain p-3 [@media(max-height:520px)]:p-2.5 sm:grid-cols-[1.2fr_1fr] sm:p-4">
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
                    className="flex min-h-10 w-full touch-manipulation items-center justify-between rounded border border-amber-400/15 bg-black/40 px-3 py-2 text-left transition [@media(hover:hover)_and_(pointer:fine)]:hover:border-amber-400/70 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-amber-400/15 active:scale-[0.99] [@media(max-height:520px)]:min-h-8 [@media(max-height:520px)]:py-1.5"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-sm bg-amber-400/20 text-[11px] font-bold text-amber-300">
                        {cat.key}
                      </span>
                      <span className="font-semibold text-amber-100">{cat.label}</span>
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
                  className="flex w-full items-center justify-between rounded border border-white/10 bg-black/35 px-3 py-2 text-left transition hover:border-amber-400/50 hover:bg-amber-400/10 disabled:opacity-45"
                >
                  <span className="flex items-center gap-2.5">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-sm bg-white/10 text-[11px] font-bold text-zinc-300">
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
                    className="flex min-h-10 touch-manipulation items-center gap-2 rounded border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-2 text-left text-emerald-200 hover:bg-emerald-500/25 active:scale-[0.98] sm:px-3 [@media(max-height:520px)]:min-h-8 [@media(max-height:520px)]:py-1.5"
                  >
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-sm bg-emerald-400/25 text-[11px] font-bold">
                      7
                    </span>
                    <span className="truncate font-semibold">Auto-Buy <span className="hidden [@media(hover:hover)_and_(pointer:fine)]:inline">(F1)</span></span>
                  </button>
                  <button
                    type="button"
                    disabled={lastPurchased.length === 0}
                    onClick={() => {
                      if (lastPurchased.length > 0) onBuyBatch(lastPurchased);
                      onClose();
                    }}
                    className="flex min-h-10 touch-manipulation items-center gap-2 rounded border border-sky-400/35 bg-sky-500/15 px-2.5 py-2 text-left text-sky-200 hover:bg-sky-500/25 active:scale-[0.98] disabled:opacity-40 sm:px-3 [@media(max-height:520px)]:min-h-8 [@media(max-height:520px)]:py-1.5"
                  >
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-sm bg-sky-400/25 text-[11px] font-bold">
                      8
                    </span>
                    <span className="truncate font-semibold">Re-Buy <span className="hidden [@media(hover:hover)_and_(pointer:fine)]:inline">(F2)</span></span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setCategory("root")}
                  className="mb-1 inline-flex min-h-9 touch-manipulation items-center gap-1.5 rounded px-2.5 py-1 text-[11px] text-zinc-400 hover:bg-white/10 hover:text-white [@media(max-height:520px)]:min-h-7"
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
                      className={`flex w-full items-center justify-between rounded border px-3 py-2 text-left transition ${
                        owned
                          ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-100"
                          : canAfford
                            ? "border-amber-400/20 bg-black/45 text-amber-50 hover:border-amber-400 hover:bg-amber-400/15"
                            : "border-white/5 bg-black/20 text-zinc-500 opacity-60"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-sm bg-amber-400/20 text-[11px] font-bold text-amber-300">
                          {idx + 1}
                        </span>
                        <FpsWeaponIcon weapon={item.id} className="h-4 w-9 text-amber-100" />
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

          {/* Right: Desktop Weapon Spec Preview (hidden on small touch viewports to prevent off-screen scroll) */}
          <div className="hidden flex-col justify-between border-l border-white/10 pl-4 sm:flex">
            <div>
              <div className="flex items-center justify-between font-mono">
                <span className="text-xs font-bold text-white">{previewEntry.name}</span>
                <span className="text-xs font-bold tabular-nums text-emerald-400">
                  ${previewEntry.price.toLocaleString()}
                </span>
              </div>
              <div className="my-3.5 flex h-20 items-center justify-center rounded border border-white/10 bg-white/[0.02] p-3">
                <FpsWeaponIcon weapon={previewEntry.id} className="h-12 w-36 text-zinc-100" />
              </div>
              <p className="text-[11px] leading-relaxed text-zinc-400">{previewEntry.desc}</p>

              {previewSpec && (
                <div className="mt-3 space-y-2">
                  <StatBar label="Damage" pct={Math.min(100, previewSpec.damage * (previewSpec.pellets > 1 ? 4.5 : 0.92))} accent />
                  <StatBar label="Fire Rate" pct={Math.min(100, (1 / previewSpec.fireIntervalSec) * 7.2)} />
                  <StatBar label="Accuracy" pct={Math.max(18, 100 - previewSpec.baseSpreadRad * 1400)} />
                  <StatBar label="Mobility" pct={previewSpec.moveSpeedMult * 88} />
                </div>
              )}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 font-mono text-[10px] text-zinc-500">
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
