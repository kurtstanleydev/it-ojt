"use client";

import { Flame, Play, RotateCcw, Square } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { StoreProductImage } from "@/components/world/world-store-ui";
import {
  getStoreCatalogItem,
  type StoreSessionState,
} from "@/lib/world/store-experience";
import { playWorldChime } from "@/lib/world/sfx";
import { cn } from "@/lib/utils";

interface WorldSevenMicrowaveViewProps {
  session: StoreSessionState;
  onStartMicrowave: (uid: string) => void;
  onWalkToStation: (stationId: string) => void;
  onClose: () => void;
}

const HEAT_PRESETS = [
  { key: "1", label: "Siopao", secs: 25 },
  { key: "2", label: "Busog Meal", secs: 45 },
  { key: "3", label: "Rice Bowl", secs: 60 },
  { key: "4", label: "Extra Hot", secs: 90 },
] as const;

function formatTimer(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function WorldSevenMicrowaveView({
  session,
  onStartMicrowave,
  onWalkToStation,
  onClose,
}: WorldSevenMicrowaveViewProps) {
  const coldPaidMeals = session.carriedItems.filter(
    (it) => it.needsMicrowave && !it.isHeated,
  );
  const unpaidColdMeals = session.basket.filter(
    (e) => getStoreCatalogItem(e.itemId)?.needsMicrowave,
  );

  const [selectedUid, setSelectedUid] = useState<string>(
    coldPaidMeals[0]?.uid ?? "",
  );
  const [presetIdx, setPresetIdx] = useState<number>(1);
  const [displaySecs, setDisplaySecs] = useState<number>(45);
  const activeUid =
    coldPaidMeals.find((m) => m.uid === selectedUid)?.uid ??
    coldPaidMeals[0]?.uid ??
    "";
  const activeMeal = coldPaidMeals.find((m) => m.uid === activeUid) ?? null;
  const activeCat = activeMeal ? getStoreCatalogItem(activeMeal.itemId) : null;
  const isHeating = session.microwaveJob !== null;

  useEffect(() => {
    if (!session.microwaveJob) return;
    const total = HEAT_PRESETS[presetIdx]?.secs ?? 45;
    const finishMs = session.microwaveJob.finishAtMs;
    const id = window.setInterval(() => {
      const remainingMs = Math.max(0, finishMs - Date.now());
      const ratio = Math.min(1, remainingMs / 2800);
      setDisplaySecs(Math.ceil(ratio * total));
    }, 100);
    return () => window.clearInterval(id);
  }, [presetIdx, session.microwaveJob]);

  function handleSelectPreset(idx: number) {
    playWorldChime(620);
    setPresetIdx(idx);
    setDisplaySecs(HEAT_PRESETS[idx]?.secs ?? 45);
  }

  return (
    <div className="space-y-3">
      {/* Authentic 7-Eleven Commercial Stainless Microwave Unit */}
      <div className="overflow-hidden rounded-2xl border-2 border-zinc-400/70 bg-zinc-200 text-zinc-900 shadow-inner dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100">
        <div className="flex items-center justify-between border-b border-zinc-300 bg-zinc-800 px-3.5 py-2 font-mono text-[10px] font-bold text-white dark:border-zinc-700">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#F48120]" />
            7-ELEVEN COMMERCIAL REHEAT · 1000W
          </span>
          <span className="text-amber-300">SELF-SERVICE</span>
        </div>

        <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-[1fr_168px]">
          {/* Tinted Microwave Viewing Door + Rotating Turntable */}
          <div
            className={cn(
              "relative flex min-h-[164px] flex-col items-center justify-center overflow-hidden rounded-xl border-4 border-zinc-700 transition-colors",
              isHeating ? "bg-amber-950/90" : "bg-zinc-950",
            )}
          >
            {isHeating ? (
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(251,191,36,0.34),transparent_70%)]" />
            ) : null}

            {activeCat ? (
              <div className="relative z-10 flex flex-col items-center">
                <div
                  className={cn(
                    "overflow-hidden rounded-xl border border-white/20 bg-white/95 p-1 shadow-md",
                    isHeating ? "animate-pulse" : "",
                  )}
                >
                  <StoreProductImage
                    src={activeCat.image}
                    alt={activeMeal?.name ?? "Busog Meal"}
                    className="h-20 w-20 rounded-lg"
                  />
                </div>
                <div className="mt-1.5 h-2 w-28 rounded-full bg-zinc-600/80" />
                <span className="mt-1 font-mono text-[10px] font-bold text-amber-200">
                  {isHeating
                    ? `HEATING ${session.microwaveJob?.itemName}...`
                    : activeMeal?.shortName}
                </span>
              </div>
            ) : (
              <div className="px-4 text-center font-mono text-[11px] text-zinc-400">
                <Flame className="mx-auto mb-1.5 h-6 w-6 text-zinc-500" aria-hidden="true" />
                {isHeating
                  ? `Heating ${session.microwaveJob?.itemName}...`
                  : "Chamber Empty"}
              </div>
            )}
          </div>

          {/* Right Membrane Control Pad + Digital Green 7-Segment LED */}
          <div className="flex flex-col justify-between gap-2 rounded-xl border border-zinc-400/60 bg-zinc-900 p-2.5 text-white">
            <div className="rounded-md border border-emerald-900 bg-black px-2.5 py-2 text-right font-mono">
              <p className="text-[8.5px] uppercase tracking-widest text-emerald-500/80">
                {isHeating ? "COOKING" : "READY"}
              </p>
              <p className="text-2xl font-black tracking-widest text-emerald-400 tabular-nums">
                {formatTimer(displaySecs)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1.5 font-mono">
              {HEAT_PRESETS.map((p, idx) => (
                <button
                  key={p.key}
                  type="button"
                  disabled={isHeating}
                  onClick={() => handleSelectPreset(idx)}
                  className={cn(
                    "rounded-md border px-1.5 py-1.5 text-left transition-transform active:scale-95",
                    presetIdx === idx
                      ? "border-[#F48120] bg-[#F48120]/20 text-white"
                      : "border-zinc-700 bg-zinc-800 text-zinc-300 hover:bg-zinc-700",
                  )}
                >
                  <span className="block text-[9px] font-black text-[#F48120]">
                    [{p.key}] {formatTimer(p.secs)}
                  </span>
                  <span className="block truncate text-[9.5px] font-semibold">
                    {p.label}
                  </span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-1.5 font-mono">
              <button
                type="button"
                disabled={!activeMeal || isHeating}
                onClick={() => {
                  if (!activeMeal) return;
                  playWorldChime(760);
                  onStartMicrowave(activeMeal.uid);
                }}
                className="inline-flex h-9 items-center justify-center gap-1 rounded-md bg-[#008163] text-[10.5px] font-black text-white transition-transform active:scale-95 disabled:opacity-40"
              >
                <Play className="h-3 w-3" aria-hidden="true" />
                START
              </button>
              <button
                type="button"
                onClick={() => {
                  playWorldChime(440);
                  setDisplaySecs(HEAT_PRESETS[presetIdx]?.secs ?? 45);
                }}
                className="inline-flex h-9 items-center justify-center gap-1 rounded-md bg-[#EE2526] text-[10.5px] font-black text-white transition-transform active:scale-95"
              >
                {isHeating ? (
                  <Square className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                )}
                CLR
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Paid Meal Selector or Guided Action */}
      {coldPaidMeals.length > 1 ? (
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {coldPaidMeals.map((meal) => (
            <button
              key={meal.uid}
              type="button"
              onClick={() => setSelectedUid(meal.uid)}
              className={cn(
                "shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-semibold",
                activeUid === meal.uid
                  ? "border-[#F48120] bg-[#F48120]/10 text-foreground"
                  : "border-border bg-canvas text-muted-foreground",
              )}
            >
              {meal.shortName}
            </button>
          ))}
        </div>
      ) : null}

      {!activeMeal && !isHeating ? (
        unpaidColdMeals.length > 0 ? (
          <Button
            type="button"
            size="sm"
            className="h-10 w-full bg-[#008163] font-mono text-xs font-bold text-white hover:bg-[#008163]/90"
            onClick={() => {
              onWalkToStation("shop-counter");
              onClose();
            }}
          >
            Pay for Busog Meal at Counter First
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-10 w-full font-mono text-xs font-bold"
            onClick={() => {
              onWalkToStation("sev-fresh-station");
              onClose();
            }}
          >
            Grab a Busog Meal from Fresh Island
          </Button>
        )
      ) : null}
    </div>
  );
}
