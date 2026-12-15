"use client";

import { Plus, Search, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { useMemo, useState } from "react";
import { StoreProductImage } from "@/components/world/world-store-ui";
import {
  JABILI_HERO_IMAGE,
  JABILI_LOGO_IMAGE,
  type JabiliCategory,
  type StoreCartEntry,
  type StoreCatalogItem,
  type StoreDiningMode,
} from "@/lib/world/store-experience";
import { cn } from "@/lib/utils";

const JABILI_CATEGORIES: ReadonlyArray<{
  id: "all" | JabiliCategory;
  label: string;
  thumb: string;
}> = [
  { id: "all", label: "Best Sellers", thumb: "/images/world/products/jab-1pc.webp" },
  { id: "chicken", label: "Chickenjoy", thumb: "/images/world/products/jab-2pc.webp" },
  { id: "mains", label: "Spag & Burger", thumb: "/images/world/products/jab-spag.webp" },
  { id: "sides", label: "Pies", thumb: "/images/world/products/jab-pie.webp" },
  { id: "drinks", label: "Drinks", thumb: "/images/world/products/jab-coke-float.webp" },
];

export function JabiliWelcomeView({
  onSelectDiningMode,
}: {
  onSelectDiningMode: (mode: StoreDiningMode) => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <div className="relative h-44 w-full shrink-0 overflow-hidden bg-[#E31837] sm:h-52 [@media(max-height:520px)]:h-24">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={JABILI_HERO_IMAGE}
          alt="Jabili Chickenjoy and Jolly Spaghetti feast"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#E31837] via-[#E31837]/30 to-transparent" />
        <div className="absolute inset-x-4 bottom-3.5 flex items-end gap-3 text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={JABILI_LOGO_IMAGE}
            alt=""
            width={48}
            height={48}
            className="h-11 w-11 shrink-0 rounded-full ring-2 ring-white/80 shadow-md"
          />
          <div>
            <p className="font-mono text-[10.5px] font-bold uppercase tracking-widest text-[#FFB81C]">
              Bida ang Saya
            </p>
            <h3 className="mt-0.5 text-xl font-black tracking-tight sm:text-2xl">
              Where will you eat today?
            </h3>
          </div>
        </div>
      </div>

      <div className="grid flex-1 grid-cols-2 gap-3 p-4 [@media(max-height:520px)]:p-2.5">
        <button
          type="button"
          onClick={() => onSelectDiningMode("dine-in")}
          className="group flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-border bg-canvas p-5 text-center transition-[transform,border-color,background-color] duration-150 active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#E31837] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#E31837]/5"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E31837] text-white shadow-sm">
            <UtensilsCrossed className="h-8 w-8" aria-hidden="true" />
          </span>
          <div>
            <p className="text-base font-extrabold text-foreground sm:text-lg">
              Dine-In
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">Eat here</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectDiningMode("take-out")}
          className="group flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-border bg-canvas p-5 text-center transition-[transform,border-color,background-color] duration-150 active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#FF9E1B] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FF9E1B]/8"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FF9E1B] text-white shadow-sm">
            <ShoppingBag className="h-8 w-8" aria-hidden="true" />
          </span>
          <div>
            <p className="text-base font-extrabold text-foreground sm:text-lg">
              Take-Out
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">Packed to go</p>
          </div>
        </button>
      </div>
    </div>
  );
}

export function JabiliMenuView({
  category,
  items,
  cart,
  cartCount,
  cartTotal,
  onSelectCategory,
  onSelectItem,
  onQuickAdd,
  onClearCart,
  onViewOrder,
}: {
  category: "all" | JabiliCategory;
  items: readonly StoreCatalogItem[];
  cart: readonly StoreCartEntry[];
  cartCount: number;
  cartTotal: number;
  onSelectCategory: (cat: "all" | JabiliCategory) => void;
  onSelectItem: (item: StoreCatalogItem) => void;
  onQuickAdd: (item: StoreCatalogItem) => void;
  onClearCart: () => void;
  onViewOrder: () => void;
}) {
  const [query, setQuery] = useState("");
  const filteredItems = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return items;
    return items.filter(
      (it) =>
        it.name.toLowerCase().includes(needle) ||
        it.shortName.toLowerCase().includes(needle),
    );
  }, [items, query]);
  const cartQtyById = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of cart) map.set(e.itemId, (map.get(e.itemId) ?? 0) + e.qty);
    return map;
  }, [cart]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="shrink-0 space-y-2 border-b border-border bg-subtle/45 px-3 py-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Chickenjoy, Spaghetti, Pie..."
              className="h-8 w-full rounded-lg border border-border bg-canvas pr-3 pl-8 text-xs text-foreground placeholder:text-muted-foreground/75 focus:outline-none focus:ring-2 focus:ring-[#E31837]"
            />
          </div>
          <nav
            aria-label="Jabili menu categories"
            className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
          >
            {JABILI_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-full border py-1 pr-2.5 pl-1 text-left transition-[transform,background-color,border-color] duration-150 active:scale-[0.97]",
                    active
                      ? "border-[#E31837] bg-[#E31837]/12 text-[#E31837]"
                      : "border-border bg-canvas text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle",
                  )}
                >
                  <StoreProductImage
                    src={cat.thumb}
                    alt={cat.label}
                    className="h-6 w-6 shrink-0 rounded-full"
                  />
                  <span className="text-[11px] font-bold leading-none">
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <div className="grid grid-cols-2 gap-2.5 [@media(max-height:520px)]:grid-cols-3">
            {filteredItems.map((item) => {
              const inBagQty = cartQtyById.get(item.id) ?? 0;
              return (
                <div
                  key={item.id}
                  className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-canvas text-left transition-[transform,border-color] duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#E31837]/50"
                >
                  <button
                    type="button"
                    onClick={() => onSelectItem(item)}
                    className="relative aspect-[4/3] w-full overflow-hidden bg-white text-left"
                  >
                    <StoreProductImage
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full"
                    />
                    {item.badge ? (
                      <span className="absolute top-2 left-2 rounded-full bg-[#E31837] px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-white shadow-sm">
                        {item.badge}
                      </span>
                    ) : null}
                    {inBagQty > 0 ? (
                      <span className="absolute top-2 right-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-[#FFB81C] px-1.5 font-mono text-[11px] font-black text-zinc-950 shadow-sm tabular-nums">
                        {inBagQty}
                      </span>
                    ) : null}
                  </button>

                  <div className="flex flex-1 flex-col justify-between p-2.5">
                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className="line-clamp-2 text-left text-xs font-bold leading-snug text-foreground hover:text-[#E31837]"
                    >
                      {item.name}
                    </button>
                    <div className="mt-2 flex items-center justify-between gap-1.5">
                      <span className="font-mono text-xs font-extrabold text-[#E31837] tabular-nums">
                        ₱{item.price}
                      </span>
                      <button
                        type="button"
                        onClick={() => onQuickAdd(item)}
                        aria-label={`Quick add ${item.shortName}`}
                        title="Quick add 1 to tray"
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E31837] text-white transition-transform active:scale-90 hover:bg-[#c81530]"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-surface px-4 py-2.5">
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-semibold uppercase text-muted-foreground">
            My Order ({cartCount} item{cartCount === 1 ? "" : "s"})
          </p>
          <p className="font-mono text-base font-black text-foreground tabular-nums">
            ₱{cartTotal.toLocaleString()}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {cartCount > 0 ? (
            <button
              type="button"
              onClick={onClearCart}
              className="rounded-lg px-2.5 py-2 font-mono text-[11px] font-semibold text-muted-foreground hover:bg-subtle hover:text-foreground"
            >
              Clear
            </button>
          ) : null}
          <button
            type="button"
            disabled={cartCount === 0}
            onClick={onViewOrder}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E31837] px-4 font-mono text-xs font-bold text-white transition-[transform,opacity] active:scale-[0.97] disabled:opacity-40"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            View My Order
          </button>
        </div>
      </div>
    </div>
  );
}
