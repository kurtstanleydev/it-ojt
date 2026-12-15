"use client";

import { ArrowLeft, Coffee, Dumbbell, Store, UtensilsCrossed } from "lucide-react";
import {
  WorldShopTransition,
  type ShopTransitionTarget,
} from "@/components/world/world-shop-transition";
import { getWorldUiFxProfile } from "@/lib/world/graphics-profile";
import type { WorldGraphicsQuality, WorldShopInteriorInfo } from "@/lib/world/types";

interface WorldShopInteriorHudProps {
  activeShop: WorldShopInteriorInfo | null;
  graphicsQuality?: WorldGraphicsQuality;
  transitionPhase: "idle" | "closing" | "opening";
  transitionTarget: ShopTransitionTarget;
  transitionLabel: string;
  onOpenCounter: () => void;
  onExitShop: () => void;
}

export function WorldShopInteriorHud({
  activeShop,
  graphicsQuality = "balanced",
  transitionPhase,
  transitionTarget,
  transitionLabel,
  onOpenCounter,
  onExitShop,
}: WorldShopInteriorHudProps) {
  const uiFx = getWorldUiFxProfile(graphicsQuality);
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
      {/* Inside-Shop Floating Bar (compact top-center dock, safe in portrait & landscape) */}
      {activeShop ? (
        <div className="pointer-events-none absolute top-11 right-2.5 left-2.5 z-20 flex justify-center sm:top-2.5 [@media(max-height:540px)]:top-10 [@media(max-height:540px)_and_(min-width:780px)]:top-1.5">
          <div className={`pointer-events-auto flex items-center gap-1 rounded-full border border-border/90 bg-surface/96 p-0.5 ${uiFx.cardShadows ? "shadow-[var(--shadow-popover)]" : ""} ${uiFx.backdropBlur ? "backdrop-blur-xs" : ""}`}>
            <button
              type="button"
              onClick={onExitShop}
              aria-label="Leave shop and return to island"
              className="inline-flex h-7 items-center gap-1 rounded-full bg-subtle px-2.5 font-mono text-[10.5px] font-semibold text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Exit</span>
            </button>

            <span className="inline-flex items-center gap-1.5 px-2 font-mono text-[11px] font-semibold text-foreground">
              <Icon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span className="max-w-[120px] truncate sm:max-w-none">{activeShop.title}</span>
            </span>

            <button
              type="button"
              onClick={onOpenCounter}
              className="inline-flex h-7 items-center rounded-full bg-primary px-2.5 font-mono text-[10.5px] font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              {activeShop.shopId === "gym"
                ? "Train"
                : activeShop.shopId === "seven-evelyn"
                  ? "Checkout"
                  : "Kiosk"}
            </button>
          </div>
        </div>
      ) : null}

      <WorldShopTransition
        phase={transitionPhase}
        targetId={transitionTarget}
        label={transitionLabel}
      />
    </>
  );
}
