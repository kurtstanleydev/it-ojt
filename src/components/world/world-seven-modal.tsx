"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import {
  Banknote,
  Coffee,
  Flame,
  Receipt,
  ShoppingBasket,
  Snowflake,
  Store,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { WorldSevenFountainView } from "@/components/world/world-seven-fountain-view";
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
  type SevenShelfZone,
  type StoreCliqqSlip,
  type StoreSessionState,
} from "@/lib/world/store-experience";
import type { WorldGraphicsQuality } from "@/lib/world/types";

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
  graphicsQuality?: WorldGraphicsQuality;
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

const WorldSevenAtmModal = dynamic(
  () => import("@/components/world/world-seven-atm-modal").then((m) => m.WorldSevenAtmModal),
  { ssr: false },
);
const WorldSevenCliqqKiosk = dynamic(
  () => import("@/components/world/world-seven-cliqq-kiosk").then((m) => m.WorldSevenCliqqKiosk),
  { ssr: false },
);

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
  graphicsQuality = "balanced",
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
  const basketQtyByItemId = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of session.basket) {
      map.set(entry.itemId, (map.get(entry.itemId) ?? 0) + entry.qty);
    }
    return map;
  }, [session.basket]);

  // Full 1:1 7-Eleven Philippines CLiQQ Self-Service Kiosk
  if (mode === "sev-cliqq") {
    return (
      <StoreModalShell
        title="CLiQQ Self-Service Kiosk"
        icon={Receipt}
        iconClassName="text-[#008163]"
        walletBalance={session.walletBalance}
        graphicsQuality={graphicsQuality}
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

  // Full 1:1 7-Eleven Philippines BancNet ATM Machine Hardware Interface
  if (mode === "sev-atm") {
    return (
      <StoreModalShell
        title="Seven Evelyn 24/7 Bank ATM"
        icon={Banknote}
        iconClassName="text-[#008163]"
        walletBalance={session.walletBalance}
        graphicsQuality={graphicsQuality}
        onClose={onClose}
        size="kiosk"
        hideHeader
        className="sm:h-auto sm:max-h-[90dvh] sm:max-w-[420px]"
      >
        <WorldSevenAtmModal
          walletBalance={session.walletBalance}
          onWithdrawAtm={onWithdrawAtm}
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
          ? "7-Eleven Microwave Station"
          : mode === "sev-checkout"
            ? "POS Checkout · Kuya Jun"
            : SHELF_META[mode].title;

  const Icon =
    mode === "sev-slurpee"
      ? Snowflake
      : mode === "sev-citycafe"
        ? Coffee
        : mode === "sev-microwave"
          ? Flame
          : Store;

  const isShelfMode =
    mode === "sev-aisle" ||
    mode === "sev-fresh" ||
    mode === "sev-chiller" ||
    mode === "sev-siopao";

  const isFountainMode = mode === "sev-slurpee" || mode === "sev-citycafe";
  const isServiceMode = mode === "sev-microwave" || mode === "sev-checkout";

  return (
    <StoreModalShell
      title={headerTitle}
      icon={Icon}
      iconClassName="text-[#F48120]"
      walletBalance={session.walletBalance}
      graphicsQuality={graphicsQuality}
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
                const qty = basketQtyByItemId.get(item.id) ?? 0;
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

        {isFountainMode ? (
          <WorldSevenFountainView
            mode={mode}
            onDispenseSlurpee={onDispenseSlurpee}
            onAddBigGulp={() => onAddBasket("sev-biggulp")}
            onBrewCityCafe={onBrewCityCafe}
            onClose={onClose}
          />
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
