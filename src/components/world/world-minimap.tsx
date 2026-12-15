"use client";

import { ChevronDown, Map as MapIcon } from "lucide-react";
import { memo, useState } from "react";
import { WorldCityMapSvg } from "@/components/world/world-city-map-svg";
import type { MinimapAvatarMarker } from "@/components/world/world-minimap-avatars";
import { getWorldDistrictName } from "@/lib/world/layout";

interface WorldMiniMapProps {
  playerPos: { x: number; y: number };
  avatarMarkers?: readonly MinimapAvatarMarker[];
  hidden: boolean;
  inline?: boolean;
  onWalkToPoint: (wx: number, wy: number) => void;
}

export const WorldMiniMap = memo(function WorldMiniMap({
  playerPos,
  avatarMarkers,
  hidden,
  inline = false,
  onWalkToPoint,
}: WorldMiniMapProps) {
  const [expanded, setExpanded] = useState(true);

  if (hidden) return null;

  const district = getWorldDistrictName(playerPos.x, playerPos.y);

  if (!expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        aria-label="Open town mini-map"
        className={
          inline
            ? "inline-flex items-center gap-1.5 rounded-full border border-border/90 bg-surface/95 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-foreground shadow-[var(--shadow-popover)] hover:bg-subtle"
            : "absolute bottom-12 left-3 z-20 hidden items-center gap-1.5 rounded-full border border-border/90 bg-surface/95 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-foreground shadow-[var(--shadow-popover)] hover:bg-subtle md:inline-flex"
        }
      >
        <MapIcon className="h-3 w-3 text-primary" aria-hidden="true" />
        <span>{district}</span>
      </button>
    );
  }

  return (
    <div
      className={
        inline
          ? "w-[232px] overflow-hidden rounded-lg border border-border/90 bg-surface/95 shadow-[var(--shadow-popover)]"
          : "absolute bottom-12 left-3 z-20 hidden w-[232px] overflow-hidden rounded-lg border border-border/90 bg-surface/95 shadow-[var(--shadow-popover)] md:block"
      }
    >
      <div className="flex items-center justify-between gap-2 border-b border-border/80 px-2.5 py-1">
        <span className="flex min-w-0 items-center gap-1.5 font-mono text-[10px] font-semibold tracking-tight text-foreground">
          <MapIcon className="h-3 w-3 shrink-0 text-primary" aria-hidden="true" />
          <span className="truncate">{district}</span>
        </span>
        <button
          type="button"
          onClick={() => setExpanded(false)}
          aria-label="Collapse mini-map"
          className="inline-flex h-5 w-5 items-center justify-center rounded text-muted-foreground hover:bg-subtle hover:text-foreground"
        >
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </div>

      <WorldCityMapSvg
        playerPos={playerPos}
        avatarMarkers={avatarMarkers}
        onSelectPoint={onWalkToPoint}
        className="h-[156px]"
      />
    </div>
  );
});
