"use client";

import {
  Banknote,
  Coffee,
  Flame,
  Receipt,
  ShoppingBasket,
  Snowflake,
  Store,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { WorldSevenCliqqKiosk } from "@/components/world/world-seven-cliqq-kiosk";
import {
  WorldSevenServiceViews,
  type SevenServiceMode,
} from "@/components/world/world-seven-service-views";
import {
  StoreModalShell,
  StoreProductImage,
  StoreQtyStepper,
} from "@/components/world/world-store-ui";
import {
  computeCartTotal,
  getCatalogByShop,
  getStoreCatalogItem,
  SLURPEE_FLAVORS,
  type SevenShelfZone,
  type StoreCliqqSlip,
  type StoreSessionState,
} from "@/lib/world/store-experience";
import { cn } from "@/lib/utils";

export type SevenModalMode =
  | "sev-aisle"
  | "sev-fresh"
  | "sev-chiller"
  | "sev-siopao"
  | "sev-slurpee"
  | "sev-citycafe"
  | SevenServiceMode;

interface WorldSevenModalProps {
  mode: SevenModalMode;
  session: StoreSessionState;
  onAddBasket: (itemId: string, opts?: { note?: string; flavorHex?: string }) => void;
  onRemoveBasket: (itemId: string) => void;
  onDispenseSlurpee: (flavorLabel: string, flavorHex: string) => void;
  onBrewCityCafe: (itemId: string) => void;
  onStartMicrowave: (uid: string) => void;
  onPrintCliqqSlip: (
    service: StoreCliqqSlip["service"],
    detail: string,
    amount: number,
  ) => void;
  onWithdrawAtm: (amount: number) => void;
  onCheckout: (method: "cash" | "gcash" | "card") => string | null;
  onWalkToStation: (stationId: string) => void;
  onClose: () => void;
}

const SHELF_META: Record<
  Extract<SevenModalMode, "sev-aisle" | "sev-fresh" | "sev-chiller" | "sev-siopao">,
  { zone: SevenShelfZone; title: string }
> = {
  "sev-aisle": { zone: "aisle", title: "Snack & Instant Noodle Aisle" },
  "sev-fresh": { zone: "fresh", title: "Fresh Grab-and-Go Busog Meals" },
  "sev-chiller": { zone: "chiller", title: "2°C Cold Beverage Chiller" },
  "sev-siopao": { zone: "siopao", title: "Siopao Steamer & Big Bite" },
};

export function WorldSevenModal({
  mode,
  session,
  onAddBasket,
  onRemoveBasket,
  onDispenseSlurpee,
  onBrewCityCafe,
  onStartMicrowave,
  onPrintCliqqSlip,
  onWithdrawAtm,
  onCheckout,
  onWalkToStation,
  onClose,
}: WorldSevenModalProps) {
  const [flavorId, setFlavorId] = useState<(typeof SLURPEE_FLAVORS)[number]["id"]>("blue-razz");

  // Full 1:1 7-Eleven Philippines CLiQQ Self-Service Kiosk
  if (mode === "sev-cliqq") {
    return (
      <StoreModalShell
        title="CLiQQ Self-Service Kiosk"
        icon={Receipt}
        iconClassName="text-[#008163]"
        walletBalance={session.walletBalance}
        onClose={onClose}
        size="kiosk"
        hideHeader
      >
        <WorldSevenCliqqKiosk
          session={session}
          onAddBasket={(id) => onAddBasket(id)}
          onPrintCliqqSlip={onPrintCliqqSlip}
          onWalkToStation={onWalkToStation}
          onClose={onClose}
        />
      </StoreModalShell>
    );
  }

  const basketCount = session.basket.reduce((acc, e) => acc + e.qty, 0);
  const checkoutTotal = computeCartTotal(session.basket, session.cliqqSlips);

  const headerTitle =
    mode === "sev-slurpee"
      ? "Slurpee & Big Gulp Bar"
      : mode === "sev-citycafe"
        ? "City Café Espresso Bar"
        : mode === "sev-microwave"
          ? "Busog Meal Microwave"
          : mode === "sev-atm"
            ? "24/7 Bank ATM"
            : mode === "sev-checkout"
              ? "Checkout · Kuya Jun"
              : SHELF_META[mode].title;

  const Icon =
    mode === "sev-slurpee"
      ? Snowflake
      : mode === "sev-citycafe"
        ? Coffee
        : mode === "sev-microwave"
          ? Flame
          : mode === "sev-atm"
            ? Banknote
            : Store;

  const isShelfMode =
    mode === "sev-aisle" ||
    mode === "sev-fresh" ||
    mode === "sev-chiller" ||
    mode === "sev-siopao";

  const isServiceMode =
    mode === "sev-microwave" ||
    mode === "sev-atm" ||
    mode === "sev-checkout";

  const slurpeeItem = getStoreCatalogItem("sev-slurpee-cup");
  const bigGulpItem = getStoreCatalogItem("sev-biggulp");
  const activeFlavor =
    SLURPEE_FLAVORS.find((f) => f.id === flavorId) ?? SLURPEE_FLAVORS[0];

  return (
    <StoreModalShell
      title={headerTitle}
      icon={Icon}
      iconClassName="text-[#F48120]"
      walletBalance={session.walletBalance}
      onClose={onClose}
      className="sm:max-w-lg"
    >
      {/* 7-Eleven Tri-Stripe Accent */}
      <div className="grid h-1 shrink-0 grid-cols-3">
        <div className="bg-[#F48120]" />
        <div className="bg-[#008163]" />
        <div className="bg-[#EE2526]" />
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {isShelfMode ? (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              {getCatalogByShop("seven-evelyn", SHELF_META[mode].zone).map((item) => {
                const qty = session.basket
                  .filter((e) => e.itemId === item.id)
                  .reduce((acc, e) => acc + e.qty, 0);
                return (
                  <div
                    key={item.id}
                    className="group flex flex-col overflow-hidden rounded-xl border border-border bg-canvas"
                  >
                    <div className="relative aspect-square w-full bg-white">
                      <StoreProductImage
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full"
                      />
                      {item.needsMicrowave ? (
                        <span className="absolute top-2 left-2 rounded-full bg-amber-500 px-2 py-0.5 font-mono text-[9px] font-bold text-white shadow-sm">
                          HEAT
                        </span>
                      ) : item.badge ? (
                        <span className="absolute top-2 left-2 rounded-full bg-[#008163] px-2 py-0.5 font-mono text-[9px] font-bold text-white shadow-sm">
                          {item.badge}
                        </span>
                      ) : null}
                      {qty > 0 ? (
                        <span className="absolute top-2 right-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F48120] px-1.5 font-mono text-[10px] font-black text-white shadow-sm tabular-nums">
                          {qty}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-2.5">
                      <div>
                        <p className="line-clamp-2 text-xs font-bold leading-snug text-foreground">
                          {item.name}
                        </p>
                        <p className="mt-0.5 font-mono text-xs font-extrabold text-[#008163] tabular-nums">
                          ₱{item.price}
                        </p>
                      </div>
                      <div className="mt-2.5 flex justify-end">
                        <StoreQtyStepper
                          qty={qty}
                          label={item.shortName}
                          addText="+ Basket"
                          plusClassName="bg-[#008163] text-white"
                          onAdd={() => onAddBasket(item.id)}
                          onRemove={() => onRemoveBasket(item.id)}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {basketCount > 0 ? (
              <Button
                type="button"
                size="sm"
                className="h-10 w-full bg-[#F48120] font-mono text-xs font-bold text-white hover:bg-[#F48120]/90"
                onClick={() => {
                  onWalkToStation("shop-counter");
                  onClose();
                }}
              >
                <ShoppingBasket className="h-3.5 w-3.5" aria-hidden="true" />
                Walk to Kuya Jun Checkout ({basketCount} · ₱{checkoutTotal})
              </Button>
            ) : null}
          </>
        ) : null}

        {mode === "sev-slurpee" ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              {slurpeeItem ? (
                <div className="flex flex-col overflow-hidden rounded-xl border-2 border-[#008163]/40 bg-canvas">
                  <div className="relative aspect-square w-full bg-white">
                    <StoreProductImage
                      src={slurpeeItem.image}
                      alt={slurpeeItem.name}
                      priority
                      className="h-full w-full"
                    />
                    <span
                      className="absolute right-2 bottom-2 rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold text-white shadow-sm"
                      style={{ backgroundColor: activeFlavor.hex }}
                    >
                      {activeFlavor.label}
                    </span>
                  </div>
                  <div className="p-2.5">
                    <p className="text-xs font-bold">{slurpeeItem.name}</p>
                    <p className="font-mono text-xs font-extrabold text-[#008163] tabular-nums">
                      ₱{slurpeeItem.price}
                    </p>
                  </div>
                </div>
              ) : null}

              {bigGulpItem ? (
                <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-canvas">
                  <StoreProductImage
                    src={bigGulpItem.image}
                    alt={bigGulpItem.name}
                    priority
                    className="aspect-square w-full"
                  />
                  <div className="p-2.5">
                    <p className="text-xs font-bold">{bigGulpItem.name}</p>
                    <p className="font-mono text-xs font-extrabold text-[#F48120] tabular-nums">
                      ₱{bigGulpItem.price}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {SLURPEE_FLAVORS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFlavorId(f.id)}
                  className={cn(
                    "flex items-center gap-2 rounded-xl border-2 px-3 py-2 text-xs font-semibold transition-colors",
                    flavorId === f.id
                      ? "border-[#008163] bg-[#008163]/10 text-foreground"
                      : "border-border bg-canvas hover:bg-subtle",
                  )}
                >
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-black/15"
                    style={{ backgroundColor: f.hex }}
                  />
                  <span className="truncate">{f.label}</span>
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <Button
                type="button"
                className="h-10 flex-1 bg-[#008163] font-mono text-xs font-bold text-white hover:bg-[#008163]/90"
                onClick={() => {
                  onDispenseSlurpee(activeFlavor.label, activeFlavor.hex);
                  onClose();
                }}
              >
                Dispense Slurpee · ₱45
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-10 font-mono text-xs font-bold"
                onClick={() => {
                  onAddBasket("sev-biggulp");
                  onClose();
                }}
              >
                + Big Gulp · ₱45
              </Button>
            </div>
          </div>
        ) : null}

        {mode === "sev-citycafe" ? (
          <div className="grid grid-cols-2 gap-2.5">
            {getCatalogByShop("seven-evelyn", "citycafe").map((drink) => (
              <div
                key={drink.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-border bg-canvas"
              >
                <StoreProductImage
                  src={drink.image}
                  alt={drink.name}
                  priority
                  className="aspect-square w-full"
                />
                <div className="flex flex-1 flex-col justify-between p-2.5">
                  <div>
                    <p className="line-clamp-2 text-xs font-bold leading-snug">
                      {drink.name}
                    </p>
                    <p className="mt-0.5 font-mono text-xs font-extrabold text-[#F48120] tabular-nums">
                      ₱{drink.price}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    className="mt-2.5 h-8 w-full bg-[#008163] font-mono text-[11px] font-bold text-white hover:bg-[#008163]/90"
                    onClick={() => {
                      onBrewCityCafe(drink.id);
                      onClose();
                    }}
                  >
                    Brew Cup
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {isServiceMode ? (
          <WorldSevenServiceViews
            mode={mode}
            session={session}
            onStartMicrowave={onStartMicrowave}
            onWithdrawAtm={onWithdrawAtm}
            onCheckout={onCheckout}
            onWalkToStation={onWalkToStation}
            onClose={onClose}
          />
        ) : null}
      </div>
    </StoreModalShell>
  );
}
