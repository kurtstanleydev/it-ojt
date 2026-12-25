"use client";

import { Dices, Sparkles, X } from "lucide-react";
import { useEffect, useState } from "react";
import { PesoAmount } from "@/components/world/world-peso-mark";
import {
  PERYA_COLOR_BY_ID,
  PERYA_COLORS,
  PERYA_STAKES,
  type PeryaColorId,
  type PeryaColorOutcome,
  type PeryaStake,
} from "@/lib/world/progression/world-perya";
import { playWorldChime } from "@/lib/world/sfx";
import { cn } from "@/lib/utils";

interface WorldPeryaModalProps {
  pesos: number;
  onPlayBet: (color: PeryaColorId, stake: PeryaStake) => Promise<PeryaColorOutcome | null>;
  onClose: () => void;
}

export function WorldPeryaModal({ pesos, onPlayBet, onClose }: WorldPeryaModalProps) {
  const [selectedColor, setSelectedColor] = useState<PeryaColorId>("red");
  const [stake, setStake] = useState<PeryaStake>(25);
  const [rolling, setRolling] = useState(false);
  const [displayDice, setDisplayDice] = useState<readonly [PeryaColorId, PeryaColorId, PeryaColorId]>([
    "red",
    "blue",
    "yellow",
  ]);
  const [outcome, setOutcome] = useState<PeryaColorOutcome | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleRoll = async () => {
    if (rolling) return;
    if (pesos < stake) {
      setError(`Not enough Pesos for this ₱${stake} bet.`);
      return;
    }
    setError(null);
    setOutcome(null);
    setRolling(true);

    let tick = 0;
    const interval = window.setInterval(() => {
      tick += 1;
      const pick = (offset: number) =>
        PERYA_COLORS[(tick * 2 + offset) % PERYA_COLORS.length]!.id;
      setDisplayDice([pick(0), pick(2), pick(4)]);
      if (tick <= 6) playWorldChime(440 + tick * 35);
    }, 95);

    const [res] = await Promise.all([
      onPlayBet(selectedColor, stake),
      new Promise<void>((resolve) => window.setTimeout(resolve, 680)),
    ]);

    window.clearInterval(interval);
    setRolling(false);
    if (!res) {
      setError("Could not complete roll. Try again.");
      return;
    }
    setDisplayDice(res.dice);
    setOutcome(res);
    playWorldChime(res.matches >= 2 ? 960 : res.matches === 1 ? 780 : 340);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Barangay Perya Color Game"
      onClick={onClose}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#070B14]/74 p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-amber-400/35 bg-[#0B0F18]/96 text-zinc-100 shadow-2xl"
      >
        <header className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#0B0F18] px-4 py-3">
          <div className="flex items-center gap-2">
            <Dices className="h-4 w-4 text-amber-400" aria-hidden="true" />
            <span className="font-mono text-xs font-extrabold uppercase tracking-[0.14em] text-white">
              Barangay Perya · Color Game
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="rounded-lg border border-white/10 bg-[#111622] px-2.5 py-1 font-mono text-xs font-bold text-amber-300">
              <PesoAmount value={pesos} />
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Perya Color Game"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-zinc-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        <main className="space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* 3 Dice Tray */}
          <div className="rounded-xl border border-white/10 bg-[#111622] p-4">
            <div className="flex items-center justify-center gap-3.5">
              {displayDice.map((colorId, i) => {
                const spec = PERYA_COLOR_BY_ID.get(colorId)!;
                const matched = !rolling && outcome !== null && colorId === outcome.betColor;
                return (
                  <div
                    key={i}
                    style={{ backgroundColor: spec.hex }}
                    className={cn(
                      "flex h-16 w-16 flex-col items-center justify-center rounded-xl border-2 font-mono text-[10px] font-black uppercase shadow-lg transition-transform duration-150",
                      spec.textDark ? "text-zinc-950" : "text-white",
                      matched ? "scale-105 border-amber-300 ring-2 ring-amber-300/60" : "border-white/25",
                      rolling && "scale-95",
                    )}
                  >
                    <span>{spec.tagalog}</span>
                  </div>
                );
              })}
            </div>

            {outcome ? (
              <div className="mt-3 text-center font-mono text-xs font-bold">
                {outcome.matches > 0 ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-300">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {outcome.matches}× Match! Won <PesoAmount value={outcome.netDelta} prefix="+" /> (+{outcome.xpAwarded} XP)
                  </span>
                ) : (
                  <span className="text-zinc-400">
                    No match ({PERYA_COLOR_BY_ID.get(outcome.betColor)?.tagalog}) · Try again!
                  </span>
                )}
              </div>
            ) : (
              <p className="mt-3 text-center font-mono text-[10.5px] text-zinc-400">
                Pick a color, place your stake, and roll 3 dice (1× / 2× / 3× payout)
              </p>
            )}
          </div>

          {/* 6-Color Betting Board */}
          <div className="grid grid-cols-3 gap-2">
            {PERYA_COLORS.map((c) => {
              const active = selectedColor === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  disabled={rolling}
                  onClick={() => setSelectedColor(c.id)}
                  style={{ backgroundColor: c.hex }}
                  className={cn(
                    "flex h-12 flex-col items-center justify-center rounded-xl border-2 font-mono text-xs font-extrabold transition-transform active:scale-95",
                    c.textDark ? "text-zinc-950" : "text-white",
                    active
                      ? "scale-[1.02] border-white ring-2 ring-amber-300"
                      : "border-transparent opacity-80 hover:opacity-100",
                  )}
                >
                  <span>{c.tagalog}</span>
                  <span className="text-[9px] font-semibold opacity-75">{c.label}</span>
                </button>
              );
            })}
          </div>

          {/* Stake Selector + Roll Button */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#111622] p-1">
              {PERYA_STAKES.map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={rolling}
                  onClick={() => setStake(s)}
                  className={cn(
                    "rounded-md px-2.5 py-1.5 font-mono text-[11px] font-bold transition-colors",
                    stake === s
                      ? "bg-amber-400 text-zinc-950"
                      : "text-zinc-300 hover:bg-white/10 hover:text-white",
                  )}
                >
                  <PesoAmount value={s} />
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={rolling || pesos < stake}
              onClick={handleRoll}
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 font-mono text-xs font-black uppercase tracking-wider text-zinc-950 transition-colors hover:bg-amber-300 active:scale-95 disabled:opacity-45"
            >
              <Dices className="h-4 w-4" aria-hidden="true" />
              <span>{rolling ? "Rolling..." : "Roll 3 Dice"}</span>
            </button>
          </div>

          {error ? (
            <p className="rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-1.5 font-mono text-[11px] text-red-200">
              {error}
            </p>
          ) : null}
        </main>
      </div>
    </div>
  );
}
