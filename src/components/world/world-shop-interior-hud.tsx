"use client";

import { ArrowLeft, Coffee, Dumbbell, Store, UtensilsCrossed } from "lucide-react";
import type { WorldShopInteriorInfo } from "@/lib/world/types";

interface WorldShopInteriorHudProps {
  activeShop: WorldShopInteriorInfo | null;
  transitionPhase: "idle" | "closing" | "opening";
  transitionLabel: string;
  onOpenCounter: () => void;
  onExitShop: () => void;
}

export function WorldShopInteriorHud({
  activeShop,
  transitionPhase,
  transitionLabel,
  onOpenCounter,
  onExitShop,
}: WorldShopInteriorHudProps) {
  const Icon =
    activeShop?.shopId === "jabili"
      ? UtensilsCrossed
      : activeShop?.shopId === "starsbak"
        ? Coffee
        : activeShop?.shopId === "seven-evelyn"
          ? Store
          : Dumbbell;

  return (
    <>
      {/* Inside-Shop Floating Bar (cleanly centered below top HUD on mobile/desktop!) */}
      {activeShop ? (
        <div className="pointer-events-none absolute top-12 right-2.5 left-2.5 z-20 flex justify-center md:top-2.5">
          <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-border/90 bg-surface/96 p-1 shadow-[var(--shadow-popover)]">
            <button
              type="button"
              onClick={onExitShop}
              aria-label="Leave shop and return to island"
              className="inline-flex h-7 items-center gap-1 rounded-full bg-subtle px-2.5 font-mono text-[11px] font-semibold text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Leave</span>
            </button>

            <span className="inline-flex items-center gap-1.5 px-2 font-mono text-[11px] font-semibold text-foreground">
              <Icon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>{activeShop.title}</span>
            </span>

            <button
              type="button"
              onClick={onOpenCounter}
              className="inline-flex h-7 items-center rounded-full bg-primary px-2.5 font-mono text-[11px] font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              {activeShop.shopId === "gym"
                ? "Train"
                : activeShop.shopId === "seven-evelyn"
                  ? "Checkout"
                  : "Order"}
            </button>
          </div>
        </div>
      ) : null}

      {/* Animal Crossing Circular Iris Wipe Doorway Curtain (unmounts cleanly when idle!) */}
      {transitionPhase !== "idle" ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center overflow-hidden"
        >
          <div
            className={`world-iris-circle flex h-[160vmax] w-[160vmax] items-center justify-center rounded-full bg-foreground ${
              transitionPhase === "closing"
                ? "scale-100 opacity-100"
                : "scale-0 opacity-0"
            }`}
          />
          {transitionPhase === "closing" && transitionLabel ? (
            <span className="absolute rounded-full bg-surface px-3.5 py-1.5 font-mono text-xs font-semibold text-foreground shadow-[var(--shadow-popover)]">
              {transitionLabel}
            </span>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
