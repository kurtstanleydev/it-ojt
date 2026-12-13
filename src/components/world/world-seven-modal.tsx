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
import {
  WorldSevenServiceViews,
  type SevenServiceMode,
} from "@/components/world/world-seven-service-views";
import {
  StoreModalShell,
  StoreQtyStepper,
} from "@/components/world/world-store-ui";
import {
  computeCartTotal,
  getCatalogByShop,
  SLURPEE_FLAVORS,
  type SevenShelfZone,
  type StoreCliqqSlip,
  type StoreSessionState,
} from "@/lib/world/store-experience";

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

  const basketCount = session.basket.reduce((acc, e) => acc + e.qty, 0);
  const checkoutTotal = computeCartTotal(session.basket, session.cliqqSlips);

  const headerTitle =
    mode === "sev-slurpee"
      ? "Slurpee & Big Gulp Bar"
      : mode === "sev-citycafe"
        ? "City Café Espresso Bar"
        : mode === "sev-microwave"
          ? "Busog Meal Microwave"
          : mode === "sev-cliqq"
            ? "CLiQQ Self-Service Kiosk"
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
          : mode === "sev-cliqq"
            ? Receipt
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
    mode === "sev-cliqq" ||
    mode === "sev-atm" ||
    mode === "sev-checkout";

  return (
    <StoreModalShell
      title={headerTitle}
      icon={Icon}
      iconClassName="text-orange-500"
      walletBalance={session.walletBalance}
      onClose={onClose}
    >
        <div className="max-h-[74dvh] space-y-3 overflow-y-auto p-4">
          {isShelfMode ? (
            <>
              <div className="space-y-1.5">
                {getCatalogByShop("seven-evelyn", SHELF_META[mode].zone).map((item) => {
                  const qty = session.basket
                    .filter((e) => e.itemId === item.id)
                    .reduce((acc, e) => acc + e.qty, 0);
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border bg-canvas px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-xs font-semibold">{item.name}</p>
                          {item.needsMicrowave ? (
                            <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-amber-600">
                              HEAT
                            </span>
                          ) : null}
                        </div>
                        <p className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
                          ₱{item.price}
                        </p>
                      </div>
                      <StoreQtyStepper
                        qty={qty}
                        label={item.shortName}
                        addText="+ Basket"
                        onAdd={() => onAddBasket(item.id)}
                        onRemove={() => onRemoveBasket(item.id)}
                      />
                    </div>
                  );
                })}
              </div>

              {basketCount > 0 ? (
                <Button
                  type="button"
                  size="sm"
                  className="h-9 w-full font-mono text-xs font-bold"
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
            <>
              <div className="grid grid-cols-2 gap-1.5">
                {SLURPEE_FLAVORS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFlavorId(f.id)}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      flavorId === f.id
                        ? "border-primary bg-primary/10 text-foreground"
                        : "border-border bg-canvas hover:bg-subtle"
                    }`}
                  >
                    <span
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: f.hex }}
                    />
                    <span className="truncate">{f.label}</span>
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  className="h-9 flex-1 font-mono text-xs font-bold"
                  onClick={() => {
                    const chosen =
                      SLURPEE_FLAVORS.find((f) => f.id === flavorId) ?? SLURPEE_FLAVORS[0];
                    onDispenseSlurpee(chosen.label, chosen.hex);
                    onClose();
                  }}
                >
                  Dispense Slurpee · ₱45
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 font-mono text-xs font-bold"
                  onClick={() => {
                    onAddBasket("sev-biggulp");
                    onClose();
                  }}
                >
                  Big Gulp · ₱45
                </Button>
              </div>
            </>
          ) : null}

          {mode === "sev-citycafe" ? (
            <div className="space-y-2">
              {getCatalogByShop("seven-evelyn", "citycafe").map((drink) => (
                <div
                  key={drink.id}
                  className="flex items-center justify-between rounded-lg border border-border bg-canvas px-3 py-2.5"
                >
                  <div>
                    <p className="text-xs font-semibold">{drink.name}</p>
                    <p className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
                      ₱{drink.price}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    className="h-8"
                    onClick={() => {
                      onBrewCityCafe(drink.id);
                      onClose();
                    }}
                  >
                    Brew Cup
                  </Button>
                </div>
              ))}
            </div>
          ) : null}

          {isServiceMode ? (
            <WorldSevenServiceViews
              mode={mode}
              session={session}
              onStartMicrowave={onStartMicrowave}
              onPrintCliqqSlip={onPrintCliqqSlip}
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
