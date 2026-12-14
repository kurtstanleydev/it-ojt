"use client";

import { Coffee, CupSoda, Snowflake } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { StoreProductImage } from "@/components/world/world-store-ui";
import { playWorldChime } from "@/lib/world/sfx";
import {
  getCatalogByShop,
  getStoreCatalogItem,
  SLURPEE_FLAVORS,
} from "@/lib/world/store-experience";
import { cn } from "@/lib/utils";

interface WorldSevenFountainViewProps {
  mode: "sev-slurpee" | "sev-citycafe";
  onDispenseSlurpee: (flavorLabel: string, flavorHex: string) => void;
  onAddBigGulp: () => void;
  onBrewCityCafe: (itemId: string) => void;
  onClose: () => void;
}

export function WorldSevenFountainView({
  mode,
  onDispenseSlurpee,
  onAddBigGulp,
  onBrewCityCafe,
  onClose,
}: WorldSevenFountainViewProps) {
  const [layers, setLayers] = useState<Array<{ label: string; hex: string }>>([
    { label: SLURPEE_FLAVORS[0].label, hex: SLURPEE_FLAVORS[0].hex },
  ]);
  const [brewSize, setBrewSize] = useState<"8oz" | "12oz">("12oz");

  if (mode === "sev-citycafe") {
    const drinks = getCatalogByShop("seven-evelyn", "citycafe");
    return (
      <div className="space-y-3">
        {/* Glossy 7-Eleven City Café Bean-to-Cup Machine Panel */}
        <div className="overflow-hidden rounded-2xl border border-zinc-700 bg-[#181512] p-3.5 text-white">
          <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 items-center rounded bg-[#F48120] px-2 font-mono text-[10px] font-black text-white">
                CITY CAFÉ
              </span>
              <span className="font-mono text-[10px] text-amber-200/90">
                100% ARABICA · FRESH BREW
              </span>
            </div>
            <div className="flex rounded-md border border-white/15 bg-black/50 p-0.5 font-mono text-[10px]">
              {(["8oz", "12oz"] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setBrewSize(sz)}
                  className={cn(
                    "rounded px-2 py-0.5 font-bold",
                    brewSize === sz
                      ? "bg-[#008163] text-white"
                      : "text-zinc-400 hover:text-white",
                  )}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {drinks.map((drink) => (
              <button
                key={drink.id}
                type="button"
                onClick={() => {
                  onBrewCityCafe(drink.id);
                  onClose();
                }}
                className="group flex flex-col overflow-hidden rounded-xl border border-white/15 bg-[#241F1B] text-left transition-[transform,border-color] active:scale-[0.97] hover:border-[#F48120]"
              >
                <div className="relative aspect-square w-full bg-white">
                  <StoreProductImage
                    src={drink.image}
                    alt={drink.name}
                    priority
                    className="h-full w-full"
                  />
                  <span className="absolute right-1.5 bottom-1.5 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-amber-300">
                    {brewSize} · ₱{drink.price}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-1.5 p-2.5">
                  <span className="line-clamp-1 text-xs font-bold text-white">
                    {drink.shortName}
                  </span>
                  <Coffee className="h-3.5 w-3.5 shrink-0 text-[#F48120]" aria-hidden="true" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const bigGulpItem = getStoreCatalogItem("sev-biggulp");
  const fillPct = Math.min(100, layers.length * 25);
  const topLayer = layers[layers.length - 1] ?? SLURPEE_FLAVORS[0];
  const uniqueNames = Array.from(new Set(layers.map((l) => l.label)));
  const mixLabel =
    uniqueNames.length > 1
      ? `${uniqueNames[0]} × ${uniqueNames[uniqueNames.length - 1]} Mix`
      : topLayer.label;

  function pullLever(flavor: (typeof SLURPEE_FLAVORS)[number]) {
    playWorldChime(700 + layers.length * 60);
    setLayers((prev) =>
      prev.length >= 4
        ? [...prev.slice(1), { label: flavor.label, hex: flavor.hex }]
        : [...prev, { label: flavor.label, hex: flavor.hex }],
    );
  }

  return (
    <div className="space-y-3">
      {/* Authentic 7-Eleven Slurpee Dispenser Head + Live Layered Cup Preview */}
      <div className="overflow-hidden rounded-2xl border border-border bg-[#0E2433] p-3.5 text-white">
        <div className="mb-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-black tracking-wide text-sky-300">
            <Snowflake className="h-3.5 w-3.5" aria-hidden="true" />
            SLURPEE® SELF-SERVE DISPENSER
          </span>
          <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300 tabular-nums">
            {fillPct}% FULL
          </span>
        </div>

        {/* 4 Pull-Handle Flavor Spigots */}
        <div className="grid grid-cols-4 gap-2">
          {SLURPEE_FLAVORS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => pullLever(f)}
              className="flex flex-col items-center gap-1.5 rounded-xl border border-white/15 bg-black/35 p-2 text-center transition-transform active:translate-y-0.5 hover:border-white/40"
            >
              <span
                className="h-6 w-full rounded-md border border-white/25 shadow-inner"
                style={{ backgroundColor: f.hex }}
              />
              <span className="line-clamp-1 font-mono text-[9px] font-bold text-slate-100">
                {f.label.split(" ")[0]}
              </span>
              <span className="h-4 w-2 rounded-b-full bg-zinc-300" />
            </button>
          ))}
        </div>

        {/* Translucent Slurpee Cup Filling with Swirled Layers + Dome Lid */}
        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 p-3">
          <div className="relative flex h-24 w-16 shrink-0 flex-col items-center justify-end">
            {/* Iconic Dome Lid + Red Straw */}
            <div className="relative z-10 flex w-14 flex-col items-center">
              <div className="h-5 w-1.5 translate-x-2 rotate-12 rounded-full bg-[#EE2526]" />
              <div className="-mt-1 h-4 w-13 rounded-t-full border border-white/45 bg-white/20" />
            </div>
            {/* Layered Slurpee Body */}
            <div className="relative flex h-16 w-12 flex-col-reverse overflow-hidden rounded-b-lg border border-white/40 bg-white/10">
              {layers.map((layer, idx) => (
                <div
                  key={`${layer.label}-${idx}`}
                  className="w-full flex-1"
                  style={{ backgroundColor: layer.hex }}
                />
              ))}
            </div>
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-300">
              Tap levers to mix flavors
            </p>
            <p className="truncate text-sm font-extrabold text-white">{mixLabel}</p>
            <p className="font-mono text-xs font-bold text-[#F48120] tabular-nums">
              16oz Slurpee Cup · ₱45
            </p>
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <Button
          type="button"
          className="h-10 flex-1 bg-[#008163] font-mono text-xs font-bold text-white hover:bg-[#008163]/90"
          onClick={() => {
            onDispenseSlurpee(mixLabel, topLayer.hex);
            onClose();
          }}
        >
          Snap Dome Lid · ₱45
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-10 font-mono text-xs font-bold"
          onClick={() => {
            onAddBigGulp();
            onClose();
          }}
        >
          <CupSoda className="h-3.5 w-3.5" aria-hidden="true" />
          Big Gulp · ₱{bigGulpItem?.price ?? 45}
        </Button>
      </div>
    </div>
  );
}
