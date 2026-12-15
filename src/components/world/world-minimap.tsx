"use client";

import { Expand, Map as MapIcon, Minus } from "lucide-react";
import { memo, useState } from "react";
import { WorldCityMapSvg } from "@/components/world/world-city-map-svg";
import type { MinimapAvatarMarker } from "@/components/world/world-minimap-avatars";
import { getWorldUiFxProfile } from "@/lib/world/graphics-profile";
import { getWorldDistrictName } from "@/lib/world/layout";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import { cn } from "@/lib/utils";

interface WorldMiniMapProps {
  playerPos: { x: number; y: number };
  avatarMarkers?: readonly MinimapAvatarMarker[];
  hidden: boolean;
  graphicsQuality?: WorldGraphicsQuality;
  onWalkToPoint: (wx: number, wy: number) => void;
  onOpenFullMap?: () => void;
}

export const WorldMiniMap = memo(function WorldMiniMap({
  playerPos,
  avatarMarkers,
  hidden,
  graphicsQuality = "balanced",
  onWalkToPoint,
  onOpenFullMap,
}: WorldMiniMapProps) {
  const [expanded, setExpanded] = useState(true);
  const uiFx = getWorldUiFxProfile(graphicsQuality);

  if (hidden) return null;

  const district = getWorldDistrictName(playerPos.x, playerPos.y);

  if (!expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        aria-label="Show radar mini-map"
        className={cn(
          "inline-flex h-7 items-center gap-1.5 rounded-full border border-border/80 bg-surface/90 px-2.5 text-[11px] font-medium text-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          uiFx.cardShadows && "shadow-[var(--shadow-popover)]",
          uiFx.backdropBlur && "backdrop-blur-sm",
        )}
      >
        <MapIcon className="h-3 w-3 text-primary" aria-hidden="true" />
        <span className="max-w-[120px] truncate">{district}</span>
      </button>
    );
  }

  return (
    <div
      className={cn(
        "group relative w-[200px] overflow-hidden rounded-xl border border-border/75 bg-surface/84 transition-opacity duration-150 hover:bg-surface/96",
        uiFx.cardShadows && "shadow-[var(--shadow-popover)]",
      )}
    >
      <WorldCityMapSvg
        playerPos={playerPos}
        avatarMarkers={avatarMarkers}
        onSelectPoint={onWalkToPoint}
        className="h-[138px]"
      />

      {/* Quiet Overlaid District Tag (Bottom-Left) */}
      <div className="pointer-events-none absolute right-9 bottom-1.5 left-1.5 flex items-center">
        <span
          className={cn(
            "inline-flex max-w-full items-center gap-1 rounded-md border border-border/70 bg-surface/88 px-1.5 py-0.5 text-[10px] font-medium text-foreground",
            uiFx.backdropBlur && "backdrop-blur-xs",
          )}
        >
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
          <span className="truncate">{district}</span>
        </span>
      </div>

      {/* Minimal Overlaid Map Controls (Top-Right) */}
      <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
        {onOpenFullMap ? (
          <button
            type="button"
            onClick={onOpenFullMap}
            aria-label="Open full city map"
            title="Full city map"
            className={cn(
              "inline-flex h-6 w-6 items-center justify-center rounded-md border border-border/75 bg-surface/88 text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.94] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              uiFx.backdropBlur && "backdrop-blur-xs",
            )}
          >
            <Expand className="h-3 w-3" aria-hidden="true" />
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => setExpanded(false)}
          aria-label="Hide mini-map"
          title="Hide mini-map"
          className={cn(
            "inline-flex h-6 w-6 items-center justify-center rounded-md border border-border/75 bg-surface/88 text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.94] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            uiFx.backdropBlur && "backdrop-blur-xs",
          )}
        >
          <Minus className="h-3 w-3" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
});
