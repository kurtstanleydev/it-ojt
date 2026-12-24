"use client";

import {
  Camera,
  CheckCircle2,
  Coffee,
  Flame,
  Laptop,
  ShoppingBasket,
  Trash2,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  computeCartTotal,
  type StoreSessionState,
} from "@/lib/world/store-experience";

export type JabiliPhotoPose = "photo-wave" | "photo-cheer" | "photo-jump";

interface WorldStoreHudProps {
  session: StoreSessionState;
  isOrderReady: boolean;
  isSeated: boolean;
  isPhotoOpMode: boolean;
  photoPose: JabiliPhotoPose;
  onWalkToStation: (stationId: string) => void;
  onEatItem: (uid: string) => void;
  onToggleLaptop: () => void;
  onStandUp: () => void;
  onSetPhotoPose: (pose: JabiliPhotoPose) => void;
  onSnapPhoto: () => void;
  onExitPhotoOp: () => void;
}

export function WorldStoreHud({
  session,
  isOrderReady,
  isSeated,
  isPhotoOpMode,
  photoPose,
  onWalkToStation,
  onEatItem,
  onToggleLaptop,
  onStandUp,
  onSetPhotoPose,
  onSnapPhoto,
  onExitPhotoOp,
}: WorldStoreHudProps) {
  const basketQty = session.basket.reduce((acc, e) => acc + e.qty, 0);
  const slipCount = session.cliqqSlips.length;
  const basketTotal = computeCartTotal(session.basket, session.cliqqSlips);
  const coldPaidMeal = session.carriedItems.find(
    (it) => it.needsMicrowave && !it.isHeated,
  );

  return (
    <>
      {/* Unified Top-Right Store Status & Live Queue Dock */}
      <div className="pointer-events-none absolute top-[5.25rem] right-[max(0.625rem,env(safe-area-inset-right))] z-20 flex max-w-[230px] flex-col items-end gap-1.5 sm:top-12 [@media(max-height:540px)]:top-11">
        <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-border/90 bg-surface/96 px-3 py-1 font-mono text-[10.5px] font-semibold text-foreground shadow-[var(--shadow-popover)] tabular-nums">
          <Wallet className="h-3 w-3 text-primary" aria-hidden="true" />
          <span>₱{session.walletBalance.toLocaleString()}</span>
          {session.carriedItems.length > 0 ? (
            <span className="rounded-full bg-primary/14 px-1.5 py-0.25 text-[9.5px] font-bold text-primary">
              {session.carriedItems.length} item{session.carriedItems.length === 1 ? "" : "s"}
            </span>
          ) : null}
        </div>

        {session.shopId === "jabili" && session.pendingOrder ? (
          <button
            type="button"
            onClick={() => onWalkToStation("jabili-claim-station")}
            className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10.5px] font-semibold shadow-[var(--shadow-popover)] transition-colors ${
              isOrderReady
                ? "border-emerald-500/50 bg-emerald-500 text-white"
                : "border-border bg-surface/96 text-foreground"
            }`}
          >
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            <span>
              {isOrderReady
                ? `#${session.pendingOrder.orderNumber} Ready · Claim Tray`
                : `#${session.pendingOrder.orderNumber} Preparing...`}
            </span>
          </button>
        ) : null}

        {session.shopId === "jabili" &&
        session.carriedItems.length > 0 &&
        !isSeated ? (
          <button
            type="button"
            onClick={() => onWalkToStation("jabili-booth-1")}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-red-500/40 bg-surface/96 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-foreground shadow-[var(--shadow-popover)] hover:bg-subtle"
          >
            <UtensilsCrossed className="h-3 w-3 text-red-500" aria-hidden="true" />
            <span>Tray ({session.carriedItems.length}) · Sit to Eat</span>
          </button>
        ) : null}

        {session.shopId === "seven-evelyn" && (basketQty > 0 || slipCount > 0) ? (
          <button
            type="button"
            onClick={() => onWalkToStation("shop-counter")}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-orange-500/45 bg-surface/96 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-foreground shadow-[var(--shadow-popover)] hover:bg-subtle tabular-nums"
          >
            <ShoppingBasket className="h-3 w-3 text-orange-500" aria-hidden="true" />
            <span>
              Basket ({basketQty + slipCount}) · Pay ₱{basketTotal}
            </span>
          </button>
        ) : null}

        {session.shopId === "seven-evelyn" && session.microwaveJob ? (
          <div className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-amber-500/50 bg-amber-500/15 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-amber-600 dark:text-amber-400">
            <Flame className="h-3 w-3" aria-hidden="true" />
            <span>Heating {session.microwaveJob.itemName}...</span>
          </div>
        ) : session.shopId === "seven-evelyn" && coldPaidMeal && !isSeated ? (
          <button
            type="button"
            onClick={() => onWalkToStation("sev-microwave-station")}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-amber-500/45 bg-surface/96 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-foreground shadow-[var(--shadow-popover)] hover:bg-subtle"
          >
            <Flame className="h-3 w-3 text-amber-500" aria-hidden="true" />
            <span>Heat {coldPaidMeal.shortName}</span>
          </button>
        ) : session.shopId === "seven-evelyn" &&
          session.carriedItems.length > 0 &&
          !isSeated ? (
          <button
            type="button"
            onClick={() => onWalkToStation("sev-table-north")}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-emerald-500/45 bg-surface/96 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-foreground shadow-[var(--shadow-popover)] hover:bg-subtle"
          >
            <UtensilsCrossed className="h-3 w-3 text-emerald-500" aria-hidden="true" />
            <span>Paid ({session.carriedItems.length}) · Sit to Eat</span>
          </button>
        ) : null}

        {session.shopId === "starsbak" && session.pendingOrder ? (
          <button
            type="button"
            onClick={() => onWalkToStation("starsbak-pickup-station")}
            className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10.5px] font-semibold shadow-[var(--shadow-popover)] transition-colors ${
              isOrderReady
                ? "border-emerald-500/50 bg-emerald-600 text-white"
                : "border-border bg-surface/96 text-foreground"
            }`}
          >
            <Coffee className="h-3 w-3" aria-hidden="true" />
            <span>
              {isOrderReady
                ? `"${session.pendingOrder.cupName}" Ready · Hand-Off`
                : `Brewing for "${session.pendingOrder.cupName}"...`}
            </span>
          </button>
        ) : null}

        {session.shopId === "starsbak" &&
        session.carriedItems.length > 0 &&
        !isSeated ? (
          <button
            type="button"
            onClick={() => onWalkToStation("starsbak-community-north")}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-emerald-600/45 bg-surface/96 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-foreground shadow-[var(--shadow-popover)] hover:bg-subtle"
          >
            <Coffee className="h-3 w-3 text-emerald-600" aria-hidden="true" />
            <span>Café Tray ({session.carriedItems.length}) · Sit &amp; Sip</span>
          </button>
        ) : null}

        {session.hasEmptyTray &&
        session.carriedItems.length === 0 &&
        session.tableItems.length === 0 &&
        !isSeated ? (
          <button
            type="button"
            onClick={() =>
              onWalkToStation(
                session.shopId === "jabili"
                  ? "jabili-gravy-station"
                  : session.shopId === "starsbak"
                    ? "starsbak-condiment-station"
                    : "sev-claygo-station",
              )
            }
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-emerald-500/50 bg-emerald-600 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-white shadow-[var(--shadow-popover)]"
          >
            <Trash2 className="h-3 w-3" aria-hidden="true" />
            <span>CLAYGO · Return Tray</span>
          </button>
        ) : null}
      </div>

      {/* Bottom Jabili Bee Mascot Photo-Op Bar */}
      {isPhotoOpMode ? (
        <div className="pointer-events-none absolute right-2.5 bottom-3 left-2.5 z-30 flex justify-center">
          <div className="pointer-events-auto flex w-full max-w-md flex-col gap-2 rounded-xl border border-border bg-surface/96 p-3 text-foreground shadow-[var(--shadow-popover)]">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <Camera className="h-4 w-4 text-red-500" aria-hidden="true" />
                Jabili Bee Photo-Op Stage
              </span>
              <button
                type="button"
                onClick={onExitPhotoOp}
                className="rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground hover:bg-subtle hover:text-foreground"
              >
                Done
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ["photo-wave", "Wave"],
                  ["photo-cheer", "Cheer"],
                  ["photo-jump", "Jump!"],
                ] as const
              ).map(([pose, label]) => (
                <Button
                  key={pose}
                  type="button"
                  size="sm"
                  variant={photoPose === pose ? "default" : "outline"}
                  className="h-8 text-xs"
                  onClick={() => onSetPhotoPose(pose)}
                >
                  {label}
                </Button>
              ))}
            </div>
            <Button
              type="button"
              size="sm"
              className="h-9 w-full font-mono text-xs font-bold"
              onClick={onSnapPhoto}
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              Snap Postcard Photo
            </Button>
          </div>
        </div>
      ) : null}

      {/* Bottom Seated Dine-In / Café Table Bar (eat, sip & toggle OJT Laptop in Starsbak!) */}
      {isSeated &&
      !isPhotoOpMode &&
      (session.tableItems.length > 0 ||
        session.hasEmptyTray ||
        session.shopId === "starsbak" ||
        (session.shopId === "seven-evelyn" && basketQty > 0)) ? (
        <div className="pointer-events-none absolute right-14 bottom-[4.75rem] left-14 z-20 flex justify-center sm:right-2.5 sm:bottom-[3.85rem] sm:left-2.5 [@media(max-height:540px)]:right-20 [@media(max-height:540px)]:bottom-[3.35rem] [@media(max-height:540px)]:left-20">
          <div className="pointer-events-auto flex w-full max-w-lg flex-col gap-2 rounded-xl border border-border bg-surface/96 p-2.5 text-foreground shadow-[var(--shadow-popover)] [@media(max-height:540px)]:gap-1.5 [@media(max-height:540px)]:p-2">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                <UtensilsCrossed className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                {session.tableItems.length > 0
                  ? `On Your Table (${session.tableItems.length})`
                  : session.hasEmptyTray
                    ? "Finished · Ready for CLAYGO"
                    : session.shopId === "starsbak"
                      ? session.isLaptopOpen
                        ? "Starsbak_Free_WiFi_5G · Coding"
                        : "Third Place Table"
                      : "Unpaid Basket — Pay at Kuya Jun First"}
              </span>
              <div className="flex items-center gap-1.5">
                {session.shopId === "starsbak" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant={session.isLaptopOpen ? "default" : "outline"}
                    onClick={onToggleLaptop}
                    className="h-6 px-2 font-mono text-[10.5px]"
                  >
                    <Laptop className="h-3 w-3" aria-hidden="true" />
                    {session.isLaptopOpen ? "Close Laptop" : "Open Laptop"}
                  </Button>
                ) : null}
                {session.tableItems.length === 0 &&
                !session.hasEmptyTray &&
                session.shopId === "seven-evelyn" &&
                basketQty > 0 ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => onWalkToStation("shop-counter")}
                    className="h-6 px-2 font-mono text-[10.5px]"
                  >
                    Walk to Kuya Jun
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={onStandUp}
                  className="h-6 px-2 font-mono text-[10.5px]"
                >
                  {session.tableItems.length === 0 && session.hasEmptyTray
                    ? "Stand & CLAYGO"
                    : "Stand Up"}
                </Button>
              </div>
            </div>

            {session.tableItems.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {session.tableItems.map((it) => (
                  <button
                    key={it.uid}
                    type="button"
                    onClick={() => onEatItem(it.uid)}
                    className="inline-flex items-center gap-2 rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs font-medium transition-colors hover:border-primary/50 hover:bg-subtle"
                  >
                    <span>
                      {it.consumeKind === "sip" ? "Sip" : "Eat"} {it.shortName}
                    </span>
                    <span className="rounded bg-subtle px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground tabular-nums">
                      {it.remainingBites}/{it.maxBites}
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
