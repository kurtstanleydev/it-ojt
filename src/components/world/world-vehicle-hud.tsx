"use client";

import {
  Bus,
  ChevronDown,
  ChevronUp,
  Eye,
  Film,
  Flame,
  LogOut,
  MapPin,
  Palette,
  SlidersHorizontal,
  Volume2,
} from "lucide-react";
import { useState } from "react";
import {
  HondaClickCluster,
  HondaPcxCluster,
} from "@/components/world/moto-clusters/pcx-click-clusters";
import {
  YamahaAeroxCluster,
  YamahaNmaxCluster,
  YamahaR15Cluster,
} from "@/components/world/moto-clusters/yamaha-clusters";
import {
  CompactMotoGaugeCard,
  MobileBottomCockpitCluster,
  MobileMotoTopPill,
} from "@/components/world/world-moto-compact-cluster";
import {
  DesktopMotoActionRow,
  MobileMotoThumbPads,
  MotoSwitchgearPopover,
  type MotoControlCallbacks,
} from "@/components/world/world-moto-controls";
import { JEEPNEY_ROUTE_STOPS } from "@/lib/world/layout";
import type { WorldControlSettings } from "@/lib/world/control-settings";
import { getWorldUiFxProfile } from "@/lib/world/graphics-profile";
import type {
  WorldCameraMode,
  WorldGraphicsQuality,
  WorldVehicleHudState,
  WorldZoneId,
} from "@/lib/world/types";
import { cn } from "@/lib/utils";

interface WorldVehicleHudProps extends MotoControlCallbacks {
  vehicle: WorldVehicleHudState;
  cameraMode: WorldCameraMode;
  isCompactLandscape?: boolean;
  graphicsQuality?: WorldGraphicsQuality;
  controlSettings?: WorldControlSettings;
  onSelectJeepStop: (dest: WorldZoneId | "cruise") => void;
  onCycleJeepLivery?: () => void;
}

function FullOemCluster({
  vehicle,
  compact,
}: {
  vehicle: WorldVehicleHudState;
  compact: boolean;
}) {
  if (vehicle.modelId === "pcx") {
    return <HondaPcxCluster vehicle={vehicle} compact={compact} />;
  }
  if (vehicle.modelId === "click160" || vehicle.modelId === "tricycle") {
    return <HondaClickCluster vehicle={vehicle} compact={compact} />;
  }
  if (vehicle.modelId === "aerox") {
    return <YamahaAeroxCluster vehicle={vehicle} compact={compact} />;
  }
  if (vehicle.modelId === "nmax") {
    return <YamahaNmaxCluster vehicle={vehicle} compact={compact} />;
  }
  return <YamahaR15Cluster vehicle={vehicle} compact={compact} />;
}

export function WorldVehicleHud({
  vehicle,
  cameraMode,
  isCompactLandscape = false,
  graphicsQuality = "balanced",
  controlSettings,
  onSelectJeepStop,
  onCycleJeepLivery,
  onHonk,
  onDismount,
  onSetDriveMode,
  onShiftGear,
  onToggleShiftAssist,
  onToggleFeature,
  onToggleSignal,
  onToggleHighBeam,
  onTogglePov,
  onToggleMontage,
  onMotoControl,
}: WorldVehicleHudProps) {
  const [expandedDesktopCluster, setExpandedDesktopCluster] = useState(false);
  const [mobileClusterOpen, setMobileClusterOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [jeepStopsOpen, setJeepStopsOpen] = useState(true);
  const uiFx = getWorldUiFxProfile(graphicsQuality);

  if (vehicle.kind === "motorcycle") {
    const isPov = cameraMode === "first-person";
    const useMobileLayout = isCompactLandscape;

    return (
      <>
        {/* 1. DESKTOP / LAPTOP HUD (Bottom-Right Corner Dock; First-Person POV docks OEM cluster low-center!) */}
        <div className={useMobileLayout ? "hidden" : "hidden [@media(hover:hover)_and_(pointer:fine)]:block"}>
          {isPov ? (
            <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-30 flex items-end justify-center gap-2">
              <div className="pointer-events-auto flex w-full max-w-[390px] flex-col items-center gap-1.5">
                {vehicle.isDrifting ? (
                  <div className="inline-flex items-center gap-1 rounded-full border border-orange-400/70 bg-orange-500/92 px-2.5 py-0.5 font-mono text-[10px] font-black tracking-widest text-white shadow-md">
                    <Flame className="h-3 w-3" aria-hidden="true" />
                    <span>DRIFT</span>
                  </div>
                ) : null}
                <div className="w-full">
                  <FullOemCluster vehicle={vehicle} compact />
                </div>
              </div>
            </div>
          ) : null}

          <div className="pointer-events-none absolute right-3 bottom-3 z-30 flex flex-col items-end gap-1.5">
            {!isPov && vehicle.isDrifting ? (
              <div className="inline-flex items-center gap-1 rounded-full border border-orange-400/70 bg-orange-500/92 px-2.5 py-0.5 font-mono text-[10px] font-black tracking-widest text-white shadow-md">
                <Flame className="h-3 w-3" aria-hidden="true" />
                <span>DRIFT</span>
              </div>
            ) : null}

            {controlsOpen ? (
              <div className="pointer-events-auto">
                <MotoSwitchgearPopover
                  vehicle={vehicle}
                  showKeybinds
                  backdropBlur={uiFx.backdropBlur}
                  expandedCluster={expandedDesktopCluster}
                  onToggleExpandedCluster={
                    isPov
                      ? undefined
                      : () => setExpandedDesktopCluster((prev) => !prev)
                  }
                  onToggleSignal={onToggleSignal}
                  onToggleHighBeam={onToggleHighBeam}
                  onToggleFeature={onToggleFeature}
                  onToggleShiftAssist={onToggleShiftAssist}
                  onHonk={onHonk}
                />
              </div>
            ) : null}

            {!isPov ? (
              <div className="pointer-events-auto">
                {expandedDesktopCluster ? (
                  <div className="relative w-[372px]">
                    <FullOemCluster vehicle={vehicle} compact />
                    <button
                      type="button"
                      onClick={() => setExpandedDesktopCluster(false)}
                      aria-label="Switch to compact gauge"
                      title="Compact gauge"
                      className="absolute top-2 right-2 rounded-full border border-zinc-600/80 bg-zinc-900/90 px-2 py-0.5 font-mono text-[8.5px] font-bold text-zinc-200 hover:bg-zinc-800"
                    >
                      Compact
                    </button>
                  </div>
                ) : (
                  <CompactMotoGaugeCard
                    vehicle={vehicle}
                    expanded={expandedDesktopCluster}
                    onToggleExpand={() => setExpandedDesktopCluster(true)}
                    onSetDriveMode={onSetDriveMode}
                    onShiftGear={onShiftGear}
                  />
                )}
              </div>
            ) : null}

            <div className="pointer-events-auto">
              <DesktopMotoActionRow
                vehicle={vehicle}
                cameraMode={cameraMode}
                controlsOpen={controlsOpen}
                backdropBlur={uiFx.backdropBlur}
                onToggleControls={() => setControlsOpen((prev) => !prev)}
                onTogglePov={onTogglePov}
                onToggleMontage={onToggleMontage}
                onToggleFeature={onToggleFeature}
                onHonk={onHonk}
                onDismount={onDismount}
              />
            </div>
          </div>
        </div>

        {/* 2. MOBILE PORTRAIT & COMPACT LANDSCAPE HUD (Machined Ergonomic Cockpit = 85%+ Open Road!) */}
        <div className={useMobileLayout ? "block" : "[@media(hover:hover)_and_(pointer:fine)]:hidden"}>
          <div
            className={`pointer-events-none absolute right-2 left-2 z-30 flex flex-col items-center gap-1.5 ${
              isCompactLandscape ? "top-1.5" : "top-12"
            }`}
          >
            <div className="flex items-center gap-1.5">
              {!isCompactLandscape ? (
                <MobileMotoTopPill
                  vehicle={vehicle}
                  clusterOpen={mobileClusterOpen}
                  onToggleCluster={() => {
                    setControlsOpen(false);
                    setMobileClusterOpen((prev) => !prev);
                  }}
                />
              ) : null}

              <div className={cn("pointer-events-auto flex items-center gap-1 rounded-full border border-zinc-700/85 bg-zinc-950/92 p-0.5 text-white", uiFx.cardShadows && "shadow-lg", uiFx.backdropBlur && "backdrop-blur-sm")}>
                <button
                  type="button"
                  onClick={onTogglePov}
                  aria-label="Toggle First-Person POV"
                  className={`inline-flex h-8 items-center gap-1 rounded-full px-2 font-mono text-[10px] font-bold ${
                    isPov ? "bg-sky-500/25 text-sky-200" : "text-zinc-200"
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isPov ? "POV" : "3RD"}</span>
                </button>

                {onToggleMontage ? (
                  <button
                    type="button"
                    onClick={onToggleMontage}
                    aria-label="Play motorcycle montage edit"
                    title="Montage Edit"
                    className="inline-flex h-8 items-center gap-1 rounded-full bg-amber-500/22 px-2 font-mono text-[10px] font-bold text-amber-200 active:scale-95"
                  >
                    <Film className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                    <span className="hidden xs:inline sm:inline">Edit</span>
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={() => {
                    setMobileClusterOpen(false);
                    setControlsOpen((prev) => !prev);
                  }}
                  aria-expanded={controlsOpen}
                  aria-label="Bike switches and lights"
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-full ${
                    controlsOpen ? "bg-sky-500/25 text-sky-200" : "text-zinc-300"
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onDismount}
                  aria-label="Park motorcycle"
                  className="inline-flex h-8 items-center gap-1 rounded-full bg-primary px-2.5 font-mono text-[10px] font-bold text-primary-foreground active:scale-95"
                >
                  <LogOut className="h-3 w-3" aria-hidden="true" />
                  <span>Park</span>
                </button>
              </div>
            </div>

            {mobileClusterOpen ? (
              <div className="pointer-events-auto w-full max-w-[336px]">
                <FullOemCluster vehicle={vehicle} compact />
              </div>
            ) : null}

            {controlsOpen ? (
              <div className="pointer-events-auto">
                <MotoSwitchgearPopover
                  vehicle={vehicle}
                  backdropBlur={uiFx.backdropBlur}
                  onToggleSignal={onToggleSignal}
                  onToggleHighBeam={onToggleHighBeam}
                  onToggleFeature={onToggleFeature}
                  onToggleShiftAssist={onToggleShiftAssist}
                  onHonk={onHonk}
                />
              </div>
            ) : null}
          </div>

          {isCompactLandscape ? (
            <div className="pointer-events-none absolute right-0 bottom-[max(0.45rem,env(safe-area-inset-bottom))] left-0 z-30 flex justify-center">
              <MobileBottomCockpitCluster
                vehicle={vehicle}
                clusterOpen={mobileClusterOpen}
                onToggleCluster={() => {
                  setControlsOpen(false);
                  setMobileClusterOpen((prev) => !prev);
                }}
              />
            </div>
          ) : null}

          <MobileMotoThumbPads
            vehicle={vehicle}
            isCompactLandscape={isCompactLandscape}
            controlSettings={controlSettings}
            onSetDriveMode={onSetDriveMode}
            onShiftGear={onShiftGear}
            onHonk={onHonk}
            onMotoControl={onMotoControl}
          />
        </div>
      </>
    );
  }

  // BAYAN Jeepney Passenger Bar (cleanly tucked, collapsible stops on compact landscape!)
  return (
    <div
      className={`pointer-events-none absolute right-2.5 left-2.5 z-30 flex justify-center ${
        isCompactLandscape ? "bottom-14" : "bottom-[4.6rem] md:bottom-14"
      }`}
    >
      <div className="pointer-events-auto w-full max-w-lg rounded-xl border border-border bg-surface/96 p-2 text-foreground shadow-[var(--shadow-popover)]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Bus className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-xs font-bold tracking-tight text-foreground">
                  BAYAN Jeepney
                </span>
                <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-amber-700 tabular-nums dark:text-amber-300">
                  {vehicle.jeepDestinationId === "cruise"
                    ? "CRUISE"
                    : `${vehicle.jeepDistanceRemainingM ?? 0}m`}
                </span>
              </div>
              <div className="truncate font-mono text-[10px] text-muted-foreground">
                {vehicle.sublabel}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {onCycleJeepLivery ? (
              <button
                type="button"
                onClick={onCycleJeepLivery}
                aria-label="Change jeepney skin"
                title={`Livery: ${vehicle.jeepLiveryLabel ?? "Bayan Blue"} (click to switch)`}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-canvas px-2 font-mono text-[10.5px] font-medium text-foreground hover:bg-subtle"
              >
                <Palette className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span className="hidden sm:inline">{vehicle.jeepLiveryLabel ?? "Skin"}</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setJeepStopsOpen((v) => !v)}
              aria-label={jeepStopsOpen ? "Hide stops" : "Show stops"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-canvas text-muted-foreground hover:bg-subtle hover:text-foreground"
            >
              {jeepStopsOpen ? (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onHonk}
              aria-label="Jeepney airhorn (H)"
              title="Horn (H)"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-canvas px-2 font-mono text-[10.5px] font-medium text-foreground hover:bg-subtle"
            >
              <Volume2 className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              <span className="hidden sm:inline">Pot-Pot</span>
            </button>
            <button
              type="button"
              onClick={onDismount}
              aria-label="Call Para Po and get off Jeepney (P or F)"
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-red-600 px-2.5 font-mono text-[10.5px] font-semibold text-white hover:bg-red-700"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Para Po!</span>
            </button>
          </div>
        </div>

        {jeepStopsOpen ? (
          <div className="mt-2 flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => onSelectJeepStop("cruise")}
              className={`shrink-0 rounded-md border px-2 py-1 font-mono text-[10px] font-semibold transition-colors ${
                vehicle.jeepDestinationId === "cruise"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-canvas text-muted-foreground hover:bg-subtle hover:text-foreground"
              }`}
            >
              Cruise Ring
            </button>
            {JEEPNEY_ROUTE_STOPS.map((stop) => {
              const active = vehicle.jeepDestinationId === stop.id;
              return (
                <button
                  key={stop.id}
                  type="button"
                  onClick={() => onSelectJeepStop(stop.id)}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 font-mono text-[10px] font-medium transition-colors ${
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-canvas text-foreground hover:bg-subtle"
                  }`}
                >
                  <MapPin className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>{stop.label}</span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}
