"use client";

import {
  ArrowLeft,
  Check,
  Flame,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  StoreModalShell,
  StoreProductImage,
} from "@/components/world/world-store-ui";
import {
  computeJabiliItemPrice,
  formatJabiliItemNote,
  JABILI_ADDONS,
  JABILI_DRINK_UPGRADES,
  type JabiliAddonId,
  type JabiliDrinkUpgrade,
  type JabiliMealType,
  type JabiliSpiceLevel,
  type StoreCartEntry,
  type StoreCatalogItem,
  type StoreSessionState,
} from "@/lib/world/store-experience";
import { cn } from "@/lib/utils";

export function JabiliSecondaryStations({
  mode,
  session,
  isOrderReady,
  onPumpGravy,
  onToggleCondiment,
  onClaygoReturn,
  onWalkToStation,
  onClose,
}: {
  mode: "jabili-gravy" | "jabili-kitchen";
  session: StoreSessionState;
  isOrderReady: boolean;
  onPumpGravy: () => void;
  onToggleCondiment: (kind: "ketchup" | "utensils") => void;
  onClaygoReturn: () => void;
  onWalkToStation: (stationId: string) => void;
  onClose: () => void;
}) {
  if (mode === "jabili-gravy") {
    return (
      <StoreModalShell
        title="Unli Gravy & CLAYGO Island"
        icon={UtensilsCrossed}
        iconClassName="text-[#E31837]"
        walletBalance={session.walletBalance}
        onClose={onClose}
      >
        <div className="space-y-3 p-4">
          <div className="rounded-xl border border-border bg-canvas p-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold">Unlimited Hot Gravy Dispenser</p>
                <p className="font-mono text-[10.5px] text-muted-foreground">
                  On tray: {session.gravySaucers} saucer{session.gravySaucers === 1 ? "" : "s"}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={onPumpGravy}
                className="h-8 bg-[#E31837] text-white hover:bg-[#E31837]/90"
              >
                Pump Gravy
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {([
              { kind: "ketchup" as const, on: session.hasKetchup, yes: "Banana Ketchup Added", no: "+ Banana Ketchup" },
              { kind: "utensils" as const, on: session.hasUtensils, yes: "Spoon, Fork & Tissue", no: "+ Spoon, Fork & Tissue" },
            ]).map((c) => (
              <button
                key={c.kind}
                type="button"
                onClick={() => onToggleCondiment(c.kind)}
                className={cn(
                  "rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors",
                  c.on ? "border-[#E31837]/50 bg-[#E31837]/10 text-[#E31837]" : "border-border bg-canvas hover:bg-subtle",
                )}
              >
                {c.on ? c.yes : c.no}
              </button>
            ))}
          </div>

          {session.hasEmptyTray ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onClaygoReturn();
                onClose();
              }}
              className="h-9 w-full border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              CLAYGO · Return Empty Tray
            </Button>
          ) : null}
        </div>
      </StoreModalShell>
    );
  }

  return (
    <StoreModalShell
      title="Open Kitchen Pass"
      icon={Flame}
      iconClassName="text-[#E31837]"
      walletBalance={session.walletBalance}
      onClose={onClose}
    >
      <div className="space-y-3 p-4">
        <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
          <div className="rounded-xl border border-border bg-canvas p-2.5">
            <p className="text-[10px] text-muted-foreground">CHICKENJOY FRYER</p>
            <p className="mt-0.5 font-semibold text-amber-600">175°C · Crisp Batch</p>
          </div>
          <div className="rounded-xl border border-border bg-canvas p-2.5">
            <p className="text-[10px] text-muted-foreground">PIE DECK OVEN</p>
            <p className="mt-0.5 font-semibold text-[#E31837]">Fresh Peach Mango</p>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-subtle/50 px-3 py-2.5 text-xs">
          {session.pendingOrder ? (
            <p>
              Order <span className="font-mono font-bold">#{session.pendingOrder.orderNumber}</span>{" "}
              is {isOrderReady ? "ready at the Claim Counter!" : "freshly frying now."}
            </p>
          ) : (
            <p className="text-muted-foreground">
              No active ticket — place an order at the Self-Order Kiosk.
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <Button type="button" size="sm" className="h-9 flex-1 bg-[#E31837] text-white hover:bg-[#E31837]/90" onClick={() => { onWalkToStation("jabili-kiosk-station"); onClose(); }}>
            Self-Order Kiosk
          </Button>
          {session.pendingOrder && isOrderReady ? (
            <Button type="button" size="sm" variant="outline" className="h-9 flex-1" onClick={() => { onWalkToStation("jabili-claim-station"); onClose(); }}>
              Claim Tray
            </Button>
          ) : null}
        </div>
      </div>
    </StoreModalShell>
  );
}

export function JabiliCustomizeView({
  item,
  onBack,
  onAddConfigured,
}: {
  item: StoreCatalogItem;
  onBack: () => void;
  onAddConfigured: (entry: StoreCartEntry) => void;
}) {
  const isChicken = item.zone === "chicken";
  const supportsMeal =
    item.id === "jab-1pc" ||
    item.id === "jab-2pc" ||
    item.id === "jab-spag" ||
    item.id === "jab-yum";
  const supportsUpsize = item.zone === "drinks" || item.zone === "sides";

  const [spice, setSpice] = useState<JabiliSpiceLevel>("Original");
  const [mealType, setMealType] = useState<JabiliMealType>("Solo");
  const [drinkUpgrade, setDrinkUpgrade] =
    useState<JabiliDrinkUpgrade>("Coke Regular");
  const [sizeUpgrade, setSizeUpgrade] = useState(false);
  const [addons, setAddons] = useState<JabiliAddonId[]>([]);
  const [qty, setQty] = useState(1);

  const visibleAddons = isChicken
    ? JABILI_ADDONS.filter((a) => a.id !== "extra-cheese")
    : item.zone === "mains"
      ? JABILI_ADDONS.filter((a) => a.id === "extra-cheese")
      : [];

  const customization = {
    spice: isChicken ? spice : undefined,
    mealType: supportsMeal ? mealType : undefined,
    drinkUpgrade:
      supportsMeal && mealType === "Value Meal" ? drinkUpgrade : undefined,
    sizeUpgrade: supportsUpsize ? sizeUpgrade : undefined,
    addons: visibleAddons.length > 0 ? addons : undefined,
  };

  const unitPrice = computeJabiliItemPrice(item.price, customization);
  const totalPrice = unitPrice * qty;

  function toggleAddon(id: JabiliAddonId) {
    setAddons((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b border-border px-4 py-2.5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-canvas px-2.5 text-xs font-semibold text-foreground transition-transform active:scale-[0.96] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back
        </button>
        <h3 className="truncate text-sm font-bold text-foreground">
          Customize Your Order
        </h3>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <div className="flex items-center gap-3.5 rounded-2xl border border-border bg-canvas p-3">
          <StoreProductImage
            src={item.image}
            alt={item.name}
            priority
            className="h-24 w-24 shrink-0 rounded-xl border border-border/60"
          />
          <div className="min-w-0 flex-1">
            {item.badge ? (
              <span className="inline-block rounded-full bg-[#E31837]/12 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#E31837]">
                {item.badge}
              </span>
            ) : null}
            <h4 className="mt-1 text-base font-bold leading-snug text-foreground">
              {item.name}
            </h4>
            <p className="mt-0.5 font-mono text-sm font-bold text-[#E31837] tabular-nums">
              ₱{unitPrice}
            </p>
          </div>
        </div>

        {isChicken ? (
          <section className="space-y-2">
            <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
              1. Choose Flavor
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(["Original", "Spicy"] as const).map((level) => {
                const active = spice === level;
                return (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSpice(level)}
                    className={cn(
                      "flex h-12 items-center justify-between rounded-xl border-2 px-3.5 text-left transition-[transform,border-color,background-color] duration-150 active:scale-[0.97]",
                      active
                        ? "border-[#E31837] bg-[#E31837]/8 text-foreground"
                        : "border-border bg-canvas text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle",
                    )}
                  >
                    <span className="flex items-center gap-1.5 text-xs font-bold">
                      {level === "Spicy" ? (
                        <Flame className="h-3.5 w-3.5 text-[#E31837]" aria-hidden="true" />
                      ) : null}
                      {level}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-muted-foreground tabular-nums">
                      {level === "Spicy" ? "+₱5" : "Included"}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {supportsMeal ? (
          <section className="space-y-2">
            <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
              {isChicken ? "2. Meal Option" : "1. Meal Option"}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(["Solo", "Value Meal"] as const).map((option) => {
                const active = mealType === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setMealType(option)}
                    className={cn(
                      "flex flex-col rounded-xl border-2 p-3 text-left transition-[transform,border-color,background-color] duration-150 active:scale-[0.97]",
                      active
                        ? "border-[#E31837] bg-[#E31837]/8"
                        : "border-border bg-canvas [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle",
                    )}
                  >
                    <span className="text-xs font-bold text-foreground">
                      {option === "Solo" ? "Solo" : "Value Meal w/ Drink"}
                    </span>
                    <span className="mt-0.5 font-mono text-[11px] font-semibold text-muted-foreground tabular-nums">
                      {option === "Solo" ? "Base price" : "+₱30"}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {supportsMeal && mealType === "Value Meal" ? (
          <section className="space-y-2">
            <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
              Choose Drink
            </p>
            <div className="grid grid-cols-3 gap-2">
              {JABILI_DRINK_UPGRADES.map((d) => {
                const active = drinkUpgrade === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDrinkUpgrade(d.id)}
                    className={cn(
                      "group flex flex-col items-center rounded-xl border-2 p-2 text-center transition-[transform,border-color,background-color] duration-150 active:scale-[0.97]",
                      active
                        ? "border-[#E31837] bg-[#E31837]/8"
                        : "border-border bg-canvas [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle",
                    )}
                  >
                    <StoreProductImage
                      src={d.image}
                      alt={d.id}
                      className="h-12 w-12 rounded-lg"
                    />
                    <span className="mt-1.5 text-[11px] font-semibold leading-tight text-foreground">
                      {d.id}
                    </span>
                    <span className="mt-0.5 font-mono text-[10px] text-muted-foreground tabular-nums">
                      {d.delta === 0 ? "Included" : `+₱${d.delta}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {supportsUpsize ? (
          <section className="space-y-2">
            <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
              Choose Size
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { large: false, label: "Regular", sub: "Standard" },
                { large: true, label: "Large / Upsize", sub: "+₱18" },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  aria-pressed={sizeUpgrade === opt.large}
                  onClick={() => setSizeUpgrade(opt.large)}
                  className={cn(
                    "flex h-12 items-center justify-between rounded-xl border-2 px-3.5 text-left transition-[transform,border-color,background-color] duration-150 active:scale-[0.97]",
                    sizeUpgrade === opt.large
                      ? "border-[#E31837] bg-[#E31837]/8"
                      : "border-border bg-canvas [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle",
                  )}
                >
                  <span className="text-xs font-bold text-foreground">
                    {opt.label}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-muted-foreground tabular-nums">
                    {opt.sub}
                  </span>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {visibleAddons.length > 0 ? (
          <section className="space-y-2">
            <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
              Popular Add-Ons
            </p>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {visibleAddons.map((addon) => {
                const selected = addons.includes(addon.id);
                return (
                  <button
                    key={addon.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleAddon(addon.id)}
                    className={cn(
                      "flex h-11 items-center justify-between rounded-xl border-2 px-3 text-left transition-[transform,border-color,background-color] duration-150 active:scale-[0.97]",
                      selected
                        ? "border-[#E31837] bg-[#E31837]/8"
                        : "border-border bg-canvas [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle",
                    )}
                  >
                    <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
                      <span
                        className={cn(
                          "flex h-4 w-4 items-center justify-center rounded border",
                          selected
                            ? "border-[#E31837] bg-[#E31837] text-white"
                            : "border-border bg-surface",
                        )}
                      >
                        {selected ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
                      </span>
                      {addon.label}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-muted-foreground tabular-nums">
                      +₱{addon.delta}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-surface px-4 py-3">
        <div className="flex items-center gap-2 rounded-xl border border-border bg-canvas p-1">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            aria-label="Decrease quantity"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-foreground active:scale-[0.94] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-6 text-center font-mono text-sm font-bold tabular-nums">
            {qty}
          </span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(6, q + 1))}
            aria-label="Increase quantity"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E31837] text-white active:scale-[0.94]"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            onAddConfigured({
              itemId: item.id,
              qty,
              note: formatJabiliItemNote(customization) || undefined,
              unitPriceOverride: unitPrice,
            })
          }
          className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#E31837] px-4 font-mono text-xs font-bold text-white shadow-sm transition-[transform,opacity] duration-150 active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-95"
        >
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          <span>Add to Order · ₱{totalPrice}</span>
        </button>
      </div>
    </div>
  );
}
