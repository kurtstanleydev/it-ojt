"use client";

import {
  ArrowLeft,
  Check,
  Flame,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
} from "lucide-react";
import { useState } from "react";
import { StoreProductImage } from "@/components/world/world-store-ui";
import {
  computeStarsbakDrinkPrice,
  STARSBAK_MILK_DELTA,
  STARSBAK_SIZE_DELTA,
  STARSBAK_TOPPINGS,
  type StarsbakCupSize,
  type StarsbakIceLevel,
  type StarsbakMilkChoice,
  type StarsbakToppingId,
  type StoreCartEntry,
  type StoreCatalogItem,
} from "@/lib/world/store-experience";
import { cn } from "@/lib/utils";

const CUP_SIZES: ReadonlyArray<{
  id: StarsbakCupSize;
  oz: string;
  svgH: number;
}> = [
  { id: "Tall", oz: "12 fl oz", svgH: 22 },
  { id: "Grande", oz: "16 fl oz", svgH: 28 },
  { id: "Venti", oz: "20 fl oz", svgH: 34 },
];

const ICE_LEVELS: readonly StarsbakIceLevel[] = [
  "Regular Ice",
  "Light Ice",
  "Extra Ice",
  "Hot",
];

function CupSilhouette({ height, active }: { height: number; active: boolean }) {
  return (
    <svg
      width={26}
      height={36}
      viewBox="0 0 26 36"
      className="shrink-0"
      aria-hidden="true"
    >
      <g transform={`translate(0, ${36 - height})`}>
        <rect
          x="3"
          y="0"
          width="20"
          height="3.5"
          rx="1.5"
          fill={active ? "#00704A" : "currentColor"}
          opacity={active ? 1 : 0.45}
        />
        <path
          d={`M5 4 L21 4 L19 ${height - 1} L7 ${height - 1} Z`}
          fill={active ? "#D4E9E2" : "none"}
          stroke={active ? "#00704A" : "currentColor"}
          strokeWidth="1.8"
          opacity={active ? 1 : 0.45}
        />
        <circle
          cx="13"
          cy={Math.max(9, height * 0.52)}
          r="3"
          fill={active ? "#00704A" : "currentColor"}
          opacity={active ? 0.9 : 0.35}
        />
      </g>
    </svg>
  );
}

export function StarsbakCustomizeView({
  item,
  hasByoTumbler,
  onBack,
  onAddConfigured,
}: {
  item: StoreCatalogItem;
  hasByoTumbler: boolean;
  onBack: () => void;
  onAddConfigured: (entry: StoreCartEntry) => void;
}) {
  const isDrink = Boolean(item.customizableDrink);
  const supportsHot =
    item.id === "sb-spanish-latte" ||
    item.id === "sb-caramel-macchiato" ||
    item.id === "sb-white-mocha";

  const [size, setSize] = useState<StarsbakCupSize>("Grande");
  const [milk, setMilk] = useState<StarsbakMilkChoice>("Oat");
  const [iceLevel, setIceLevel] = useState<StarsbakIceLevel>("Regular Ice");
  const [extraShots, setExtraShots] = useState(0);
  const [toppings, setToppings] = useState<StarsbakToppingId[]>([]);
  const [warmed, setWarmed] = useState(true);
  const [qty, setQty] = useState(1);

  const baseShots = size === "Tall" ? 1 : 2;
  const totalShots = baseShots + extraShots;

  const unitPrice = isDrink
    ? computeStarsbakDrinkPrice(
        item.price,
        size,
        milk,
        extraShots > 0,
        hasByoTumbler,
        extraShots,
        toppings,
      )
    : item.price;

  function toggleTopping(id: StarsbakToppingId) {
    setToppings((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function handleReset() {
    setSize("Grande");
    setMilk("Oat");
    setIceLevel("Regular Ice");
    setExtraShots(0);
    setToppings([]);
    setWarmed(true);
    setQty(1);
  }

  function handleAdd() {
    const note = isDrink
      ? [
          size,
          milk,
          iceLevel !== "Regular Ice" ? iceLevel : null,
          extraShots > 0 ? `+${extraShots} Shot${extraShots > 1 ? "s" : ""}` : null,
          ...toppings.map(
            (id) => STARSBAK_TOPPINGS.find((t) => t.id === id)?.label ?? null,
          ),
        ]
          .filter(Boolean)
          .join(" · ")
      : warmed
        ? "Warmed in Oven"
        : "Not Warmed";

    onAddConfigured({
      itemId: item.id,
      qty,
      note,
      unitPriceOverride: unitPrice,
    });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative shrink-0 bg-[#1E3932] px-4 pt-3 pb-4 text-white">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-8 items-center gap-1 rounded-full bg-white/12 px-3 text-xs font-semibold text-white transition-transform active:scale-[0.96] hover:bg-white/20"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Menu
        </button>

        <div className="mt-3 flex items-center gap-4">
          <StoreProductImage
            src={item.image}
            alt={item.name}
            priority
            bgClassName="bg-[#F2F0EB]"
            className="h-24 w-24 shrink-0 rounded-full ring-2 ring-[#D4E9E2]/35"
          />
          <div className="min-w-0 flex-1">
            {item.badge ? (
              <span className="inline-block rounded-full bg-[#CBA258]/20 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#E8CFA0]">
                {item.badge}
              </span>
            ) : null}
            <h3 className="mt-1 text-base font-bold leading-snug sm:text-lg">
              {item.name}
            </h3>
            <p className="mt-0.5 font-mono text-sm font-bold text-[#D4E9E2] tabular-nums">
              ₱{unitPrice}
              {isDrink && hasByoTumbler ? (
                <span className="ml-2 rounded bg-[#00704A] px-1.5 py-0.5 text-[10px] text-white">
                  BYO -₱10
                </span>
              ) : null}
            </p>
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {isDrink ? (
          <>
            <section className="space-y-2">
              <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
                Size Options
              </p>
              <div className="grid grid-cols-3 gap-2">
                {CUP_SIZES.map((c) => {
                  const active = size === c.id;
                  const delta = STARSBAK_SIZE_DELTA[c.id];
                  return (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSize(c.id)}
                      className={cn(
                        "flex flex-col items-center rounded-2xl border-2 px-2 py-3 transition-[transform,border-color,background-color] duration-150 active:scale-[0.97]",
                        active
                          ? "border-[#00704A] bg-[#00704A]/8"
                          : "border-border bg-canvas [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle",
                      )}
                    >
                      <CupSilhouette height={c.svgH} active={active} />
                      <span className="mt-2 text-xs font-bold text-foreground">
                        {c.id}
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {c.oz}
                      </span>
                      <span className="mt-0.5 font-mono text-[10px] font-semibold text-[#00704A] dark:text-emerald-400 tabular-nums">
                        {delta === 0 ? "Base" : `+₱${delta}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-2">
              <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
                Milk
              </p>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {(["Whole", "Soy", "Oat", "Almond"] as const).map((m) => {
                  const active = milk === m;
                  const delta = STARSBAK_MILK_DELTA[m];
                  return (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setMilk(m)}
                      className={cn(
                        "flex h-11 flex-col items-center justify-center rounded-xl border-2 px-2 transition-[transform,border-color] active:scale-[0.97]",
                        active
                          ? "border-[#00704A] bg-[#00704A]/10 text-foreground"
                          : "border-border bg-canvas text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle",
                      )}
                    >
                      <span className="text-xs font-bold">{m}</span>
                      <span className="font-mono text-[9.5px] text-muted-foreground tabular-nums">
                        {delta === 0 ? "Included" : `+₱${delta}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="flex items-center justify-between rounded-xl border border-border bg-canvas px-3.5 py-2.5">
              <div>
                <p className="text-xs font-bold text-foreground">
                  Espresso Shots
                </p>
                <p className="font-mono text-[10.5px] text-muted-foreground">
                  {totalShots} shot{totalShots === 1 ? "" : "s"}
                  {extraShots > 0 ? ` (+₱${extraShots * 35})` : " · Signature Roast"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={extraShots <= 0}
                  onClick={() => setExtraShots((s) => Math.max(0, s - 1))}
                  aria-label="Remove extra shot"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface disabled:opacity-35 active:scale-[0.94]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-5 text-center font-mono text-xs font-bold tabular-nums">
                  {totalShots}
                </span>
                <button
                  type="button"
                  disabled={extraShots >= 2}
                  onClick={() => setExtraShots((s) => Math.min(2, s + 1))}
                  aria-label="Add extra shot"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#00704A] text-white disabled:opacity-35 active:scale-[0.94]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </section>

            <section className="space-y-2">
              <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
                Preparation &amp; Ice
              </p>
              <div className="flex flex-wrap gap-1.5">
                {ICE_LEVELS.filter((l) => supportsHot || l !== "Hot").map((level) => (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={iceLevel === level}
                    onClick={() => setIceLevel(level)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 font-mono text-[11px] font-semibold transition-colors active:scale-[0.96]",
                      iceLevel === level
                        ? "border-[#00704A] bg-[#00704A] text-white"
                        : "border-border bg-canvas text-foreground hover:bg-subtle",
                    )}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-2">
              <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
                Toppings &amp; Sweetness
              </p>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                {STARSBAK_TOPPINGS.map((t) => {
                  const active = toppings.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleTopping(t.id)}
                      className={cn(
                        "flex h-10 items-center justify-between rounded-xl border-2 px-3 text-left transition-colors active:scale-[0.97]",
                        active
                          ? "border-[#00704A] bg-[#00704A]/10"
                          : "border-border bg-canvas hover:bg-subtle",
                      )}
                    >
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                        {active ? (
                          <Check className="h-3.5 w-3.5 text-[#00704A]" strokeWidth={2.8} />
                        ) : null}
                        {t.label}
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                        {t.delta === 0 ? "Free" : `+₱${t.delta}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        ) : (
          <section className="space-y-2">
            <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
              Warming
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { val: true, label: "Warmed in Oven" },
                { val: false, label: "Not Warmed" },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  aria-pressed={warmed === opt.val}
                  onClick={() => setWarmed(opt.val)}
                  className={cn(
                    "flex h-12 items-center justify-center gap-2 rounded-xl border-2 text-xs font-bold transition-colors active:scale-[0.97]",
                    warmed === opt.val
                      ? "border-[#00704A] bg-[#00704A]/10 text-foreground"
                      : "border-border bg-canvas text-muted-foreground hover:bg-subtle",
                  )}
                >
                  {opt.val ? <Flame className="h-3.5 w-3.5 text-amber-500" /> : null}
                  {opt.label}
                </button>
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border bg-surface px-4 py-3">
        {isDrink ? (
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset to standard recipe"
            title="Reset to standard recipe"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-canvas px-3 font-mono text-[11px] font-semibold text-muted-foreground hover:bg-subtle hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5 rounded-full border border-border bg-canvas p-1">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-subtle"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-5 text-center font-mono text-xs font-bold tabular-nums">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(4, q + 1))}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#00704A] text-white"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#00704A] px-5 font-mono text-xs font-bold text-white shadow-sm transition-[transform,opacity] active:scale-[0.98] hover:opacity-95"
        >
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          <span>Add to Order · ₱{unitPrice * qty}</span>
        </button>
      </div>
    </div>
  );
}
