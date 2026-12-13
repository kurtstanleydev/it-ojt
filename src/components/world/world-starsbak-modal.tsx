"use client";

import {
  CheckCircle2,
  Coffee,
  Croissant,
  ShoppingBag,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  StoreModalShell,
  StoreQtyStepper,
} from "@/components/world/world-store-ui";
import {
  computeCartTotal,
  computeStarsbakDrinkPrice,
  getCatalogByShop,
  misspellStarsbakName,
  STARSBAK_CONDIMENTS,
  STARSBAK_MERCH_ITEMS,
  type StarsbakCategory,
  type StarsbakCupSize,
  type StarsbakMilkChoice,
  type StoreCartEntry,
  type StoreDiningMode,
  type StoreSessionState,
} from "@/lib/world/store-experience";

export type StarsbakModalMode =
  | "starsbak-counter"
  | "starsbak-pastry"
  | "starsbak-condiment"
  | "starsbak-merch";

interface WorldStarsbakModalProps {
  mode: StarsbakModalMode;
  firstName: string;
  session: StoreSessionState;
  isOrderReady: boolean;
  onSubmitOrder: (
    cart: readonly StoreCartEntry[],
    cupName: string,
    diningMode: StoreDiningMode,
  ) => string | null;
  onClaimOrder: () => void;
  onToggleCondiment: (condiment: string) => void;
  onBuyMerch: (merchId: string) => string | null;
  onClaygoReturn: () => void;
  onWalkToStation: (stationId: string) => void;
  onClose: () => void;
}

const STARSBAK_TABS: ReadonlyArray<{ id: StarsbakCategory; label: string }> = [
  { id: "espresso", label: "Espresso & Cold Brew" },
  { id: "frappe", label: "Frappe & Mocha" },
  { id: "bakery", label: "Warm Bakery" },
];

export function WorldStarsbakModal({
  mode,
  firstName,
  session,
  isOrderReady,
  onSubmitOrder,
  onClaimOrder,
  onToggleCondiment,
  onBuyMerch,
  onClaygoReturn,
  onWalkToStation,
  onClose,
}: WorldStarsbakModalProps) {
  const [category, setCategory] = useState<StarsbakCategory>(
    mode === "starsbak-pastry" ? "bakery" : "espresso",
  );
  const [cupSize, setCupSize] = useState<StarsbakCupSize>("Grande");
  const [milk, setMilk] = useState<StarsbakMilkChoice>("Oat");
  const [extraShot, setExtraShot] = useState(false);
  const [diningMode, setDiningMode] = useState<StoreDiningMode>(session.diningMode);
  const [cupName, setCupName] = useState(() => misspellStarsbakName(firstName));
  const [cart, setCart] = useState<StoreCartEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  const items = getCatalogByShop("starsbak", category);
  const cartTotal = computeCartTotal(cart);
  const cartCount = cart.reduce((acc, e) => acc + e.qty, 0);

  function addItem(itemId: string, basePrice: number, customizable?: boolean) {
    setError(null);
    const unitPrice = customizable
      ? computeStarsbakDrinkPrice(basePrice, cupSize, milk, extraShot, session.hasByoTumbler)
      : basePrice;
    const note = customizable
      ? `${cupSize} · ${milk}${extraShot ? " · +Shot" : ""}`
      : "Warmed";
    setCart((prev) => {
      const idx = prev.findIndex((e) => e.itemId === itemId && e.note === note);
      if (idx >= 0) {
        const copy = [...prev];
        const cur = copy[idx]!;
        copy[idx] = { ...cur, qty: Math.min(4, cur.qty + 1) };
        return copy;
      }
      return [...prev, { itemId, qty: 1, note, unitPriceOverride: unitPrice }];
    });
  }

  function removeItem(itemId: string) {
    setError(null);
    setCart((prev) => {
      const idx = prev.findIndex((e) => e.itemId === itemId);
      if (idx < 0) return prev;
      const cur = prev[idx]!;
      if (cur.qty > 1) {
        const copy = [...prev];
        copy[idx] = { ...cur, qty: cur.qty - 1 };
        return copy;
      }
      return prev.filter((_, i) => i !== idx);
    });
  }

  const title =
    mode === "starsbak-pastry"
      ? "Artisan Bakery & Pastry Case"
      : mode === "starsbak-condiment"
        ? "Condiment Bar & CLAYGO"
        : mode === "starsbak-merch"
          ? "Tumblers & Reserve Beans"
          : "Starsbak Espresso Bar · Barista Bea";

  const Icon = mode === "starsbak-pastry" ? Croissant : mode === "starsbak-condiment" ? Sparkles : Coffee;

  return (
    <StoreModalShell
      title={title}
      icon={Icon}
      iconClassName="text-emerald-600"
      walletBalance={session.walletBalance}
      onClose={onClose}
    >

        {mode === "starsbak-condiment" ? (
          <div className="space-y-3 p-4">
            <div className="grid grid-cols-2 gap-2">
              {STARSBAK_CONDIMENTS.map((c) => {
                const active = session.starsbakCondiments.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => onToggleCondiment(c)}
                    className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                      active
                        ? "border-emerald-600/50 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400"
                        : "border-border bg-canvas hover:bg-subtle"
                    }`}
                  >
                    {active ? `Added · ${c}` : `+ ${c}`}
                  </button>
                );
              })}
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
                CLAYGO · Return Empty Cup &amp; Tray
              </Button>
            ) : null}
          </div>
        ) : mode === "starsbak-merch" ? (
          <div className="space-y-2.5 p-4">
            {error ? <p className="text-[11px] font-medium text-destructive">{error}</p> : null}
            {STARSBAK_MERCH_ITEMS.map((item) => {
              const owned = session.purchasedMerchIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border bg-canvas px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">{item.name}</p>
                    <p className="text-[11px] text-muted-foreground">{item.perk}</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant={owned ? "outline" : "default"}
                    disabled={owned}
                    className="h-8 shrink-0 font-mono text-xs tabular-nums"
                    onClick={() => {
                      const err = onBuyMerch(item.id);
                      if (err) setError(err);
                      else onClose();
                    }}
                  >
                    {owned ? "Owned" : `₱${item.price}`}
                  </Button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex max-h-[76dvh] flex-col">
            {session.pendingOrder && isOrderReady ? (
              <div className="flex items-center justify-between gap-2 border-b border-border bg-emerald-500/10 px-4 py-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    Order for &ldquo;{session.pendingOrder.cupName}&rdquo; is ready at Hand-Off!
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  className="h-7 px-2.5 text-xs"
                  onClick={() => {
                    onClaimOrder();
                    onClose();
                  }}
                >
                  Claim
                </Button>
              </div>
            ) : null}

            <div className="flex gap-1.5 overflow-x-auto border-b border-border bg-subtle/35 px-4 py-2">
              {[
                { id: "starsbak-pickup-station", label: "Hand-Off Bar" },
                { id: "starsbak-condiment-station", label: "Condiment Bar" },
                { id: "starsbak-merch-station", label: "Tumblers (-₱10)" },
                { id: "starsbak-community-north", label: "Coworking Table" },
                { id: "starsbak-lounge-north", label: "Sofa Lounge" },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    onWalkToStation(s.id);
                    onClose();
                  }}
                  className="shrink-0 rounded-md border border-border bg-canvas px-2 py-1 font-mono text-[10px] font-semibold text-foreground hover:bg-subtle"
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="space-y-2 border-b border-border px-4 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex gap-1">
                  {(["dine-in", "take-out"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setDiningMode(m)}
                      className={`rounded-md px-2 py-1 font-mono text-[10px] font-semibold uppercase ${
                        diningMode === m
                          ? "bg-emerald-700 text-white"
                          : "bg-subtle text-muted-foreground"
                      }`}
                    >
                      {m === "dine-in" ? "For Here" : "To Go"}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  maxLength={14}
                  value={cupName}
                  onChange={(e) => setCupName(e.target.value)}
                  aria-label="Name written on cup"
                  placeholder="Cup name"
                  className="h-7 w-28 rounded-md border border-border bg-canvas px-2 font-mono text-[11px] font-semibold text-foreground"
                />
              </div>

              {category !== "bakery" ? (
                <div className="flex flex-wrap items-center gap-1">
                  {(["Tall", "Grande", "Venti"] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setCupSize(s)}
                      className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold ${
                        cupSize === s
                          ? "bg-foreground text-canvas"
                          : "bg-subtle text-muted-foreground"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                  {(["Whole", "Oat", "Soy", "Almond"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMilk(m)}
                      className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold ${
                        milk === m
                          ? "bg-emerald-700 text-white"
                          : "bg-subtle text-muted-foreground"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setExtraShot((v) => !v)}
                    className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold ${
                      extraShot
                        ? "bg-amber-600 text-white"
                        : "bg-subtle text-muted-foreground"
                    }`}
                  >
                    +Shot
                  </button>
                  {session.hasByoTumbler ? (
                    <span className="rounded bg-emerald-600/15 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-emerald-700 dark:text-emerald-400">
                      BYO -₱10
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="flex gap-1 overflow-x-auto border-b border-border px-4 py-2">
              {STARSBAK_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCategory(t.id)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    category === t.id
                      ? "bg-emerald-700 text-white"
                      : "bg-subtle text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-1.5 overflow-y-auto p-3.5">
              {items.map((item) => {
                const qty = cart
                  .filter((e) => e.itemId === item.id)
                  .reduce((acc, e) => acc + e.qty, 0);
                const displayPrice = item.customizableDrink
                  ? computeStarsbakDrinkPrice(
                      item.price,
                      cupSize,
                      milk,
                      extraShot,
                      session.hasByoTumbler,
                    )
                  : item.price;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border bg-canvas px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{item.name}</p>
                      <p className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
                        ₱{displayPrice}
                        {item.customizableDrink ? ` · ${cupSize} ${milk}` : " · Warmed"}
                      </p>
                    </div>
                    <StoreQtyStepper
                      qty={qty}
                      label={item.shortName}
                      plusClassName="bg-emerald-700 text-white"
                      onAdd={() => addItem(item.id, item.price, item.customizableDrink)}
                      onRemove={() => removeItem(item.id)}
                    />
                  </div>
                );
              })}
            </div>

            <div className="space-y-2 border-t border-border bg-subtle/40 px-4 py-3">
              {error ? <p className="text-[11px] font-medium text-destructive">{error}</p> : null}
              <Button
                type="button"
                disabled={cartCount === 0 || session.pendingOrder !== null}
                onClick={() => {
                  const err = onSubmitOrder(cart, cupName, diningMode);
                  if (err) setError(err);
                  else onClose();
                }}
                className="h-9 w-full font-mono text-xs font-bold"
              >
                <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                {session.pendingOrder
                  ? `Crafting for "${session.pendingOrder.cupName}"...`
                  : cartCount > 0
                    ? `Craft Order (${cartCount}) · ₱${cartTotal}`
                    : "Select drinks or pastries"}
              </Button>
            </div>
          </div>
        )}
    </StoreModalShell>
  );
}
