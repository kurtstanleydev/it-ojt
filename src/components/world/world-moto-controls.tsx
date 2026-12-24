"use client";

import {
  Eye,
  Film,
  Flame,
  Lightbulb,
  LogOut,
  Settings2,
  SlidersHorizontal,
  TriangleAlert,
  Volume2,
} from "lucide-react";
import type { WorldCameraMode, WorldVehicleHudState } from "@/lib/world/types";
import type { MotoDriveMode } from "@/lib/world/vehicles/motorcycle-physics";
import { cn } from "@/lib/utils";

export { MobileMotoThumbPads } from "@/components/world/world-moto-thumb-pads";

export interface MotoControlCallbacks {
  onHonk: () => void;
  onDismount: () => void;
  onSetDriveMode: (mode: MotoDriveMode) => void;
  onShiftGear: (delta: 1 | -1) => void;
  onToggleShiftAssist: () => void;
  onToggleFeature: () => void;
  onToggleSignal: (dir: "left" | "right" | "hazard") => void;
  onToggleHighBeam: () => void;
  onTogglePov: () => void;
  onToggleMontage?: () => void;
  onMotoControl: (patch: {
    throttle?: number;
    brake?: number;
    drift?: number;
    steer?: number;
    bomba?: number;
  }) => void;
}

export function getMotoModeLabel(vehicle: WorldVehicleHudState): string {
  if (vehicle.modelId === "sportsbike") return vehicle.rideMode ?? "STREET";
  if (vehicle.modelId === "nmax") return vehicle.rideMode ?? "T-MODE";
  return vehicle.issEnabled ? "ISS ON" : "ISS OFF";
}

/**
 * Shared secondary switchgear popover (signals, hazards, high beam, mode,
 * auto/manual quickshifter, full OEM cluster toggle, and clean keybinds).
 */
export function MotoSwitchgearPopover({
  vehicle,
  showKeybinds,
  backdropBlur = true,
  expandedCluster,
  onToggleExpandedCluster,
  onToggleSignal,
  onToggleHighBeam,
  onToggleFeature,
  onToggleShiftAssist,
  onHonk,
}: {
  vehicle: WorldVehicleHudState;
  showKeybinds?: boolean;
  backdropBlur?: boolean;
  expandedCluster?: boolean;
  onToggleExpandedCluster?: () => void;
  onToggleSignal: (dir: "left" | "right" | "hazard") => void;
  onToggleHighBeam: () => void;
  onToggleFeature: () => void;
  onToggleShiftAssist: () => void;
  onHonk: () => void;
}) {
  const isManual = vehicle.transmission === "manual-6";
  const modeLabel = getMotoModeLabel(vehicle);

  return (
    <div className={cn("w-[244px] space-y-2 rounded-2xl border border-zinc-700/90 bg-zinc-950/96 p-2.5 text-zinc-100 shadow-2xl", backdropBlur && "backdrop-blur-md")}>
      {/* Turn Signals & Lights */}
      <div className="grid grid-cols-4 gap-1">
        <button
          type="button"
          onClick={() => onToggleSignal("left")}
          aria-label="Left turn signal (Z)"
          title="Left Signal (Z)"
          className={`inline-flex h-8 items-center justify-center rounded-lg border font-mono text-[10.5px] font-bold ${
            vehicle.turnSignal === "left"
              ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
              : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
          }`}
        >
          ◀
        </button>
        <button
          type="button"
          onClick={() => onToggleSignal("hazard")}
          aria-label="Hazard lights"
          title="Hazard Lights"
          className={`inline-flex h-8 items-center justify-center rounded-lg border font-mono text-[10.5px] font-bold ${
            vehicle.turnSignal === "hazard"
              ? "border-amber-400 bg-amber-500/20 text-amber-300"
              : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
          }`}
        >
          <TriangleAlert className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onToggleSignal("right")}
          aria-label="Right turn signal (C)"
          title="Right Signal (C)"
          className={`inline-flex h-8 items-center justify-center rounded-lg border font-mono text-[10.5px] font-bold ${
            vehicle.turnSignal === "right"
              ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
              : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
          }`}
        >
          ▶
        </button>
        <button
          type="button"
          onClick={onToggleHighBeam}
          aria-label="High beam (L)"
          title="High Beam (L)"
          className={`inline-flex h-8 items-center justify-center rounded-lg border font-mono text-[10.5px] font-bold ${
            vehicle.highBeam
              ? "border-sky-400 bg-sky-500/20 text-sky-300"
              : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
          }`}
        >
          <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Ride Mode, Quickshifter, Horn */}
      <div className="grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={onToggleFeature}
          className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2 font-mono text-[10px] font-bold text-zinc-100 hover:bg-zinc-800"
        >
          <Settings2 className="h-3 w-3 text-amber-400" aria-hidden="true" />
          <span>{modeLabel}</span>
        </button>

        {isManual ? (
          <button
            type="button"
            onClick={onToggleShiftAssist}
            className="inline-flex h-8 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 px-2 font-mono text-[10px] font-bold text-sky-300 hover:bg-zinc-800"
          >
            Shift: {vehicle.autoShift ? "AUTO" : "MAN"}
          </button>
        ) : (
          <button
            type="button"
            onClick={onHonk}
            className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2 font-mono text-[10px] font-bold text-zinc-100 hover:bg-zinc-800"
          >
            <Volume2 className="h-3 w-3 text-sky-400" aria-hidden="true" />
            <span>Horn</span>
          </button>
        )}
      </div>

      {onToggleExpandedCluster ? (
        <button
          type="button"
          onClick={onToggleExpandedCluster}
          className="flex h-7 w-full items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/80 px-2.5 font-mono text-[10px] font-semibold text-zinc-300 hover:bg-zinc-800 hover:text-white"
        >
          <span>Full OEM Cluster</span>
          <span className="text-sky-400">{expandedCluster ? "ON" : "OFF"}</span>
        </button>
      ) : null}

      {showKeybinds ? (
        <div className="border-t border-zinc-800 pt-1.5 font-mono text-[9px] leading-relaxed text-zinc-400">
          W Gas · S Brake/Rev · A/D Steer · B Bomba · SPACE Drift · Q/E Shift · Z/C Signal · L Beam · V POV · F Park
        </div>
      ) : null}
    </div>
  );
}

/**
 * Single non-wrapping action dock directly below the bottom-right desktop gauge.
 */
export function DesktopMotoActionRow({
  vehicle,
  cameraMode,
  controlsOpen,
  backdropBlur = true,
  onToggleControls,
  onTogglePov,
  onToggleMontage,
  onToggleFeature,
  onBombaChange,
  onHonk,
  onDismount,
}: {
  vehicle: WorldVehicleHudState;
  cameraMode: WorldCameraMode;
  controlsOpen: boolean;
  backdropBlur?: boolean;
  onToggleControls: () => void;
  onTogglePov: () => void;
  onToggleMontage?: () => void;
  onToggleFeature: () => void;
  onBombaChange: (active: boolean) => void;
  onHonk: () => void;
  onDismount: () => void;
}) {
  const isPov = cameraMode === "first-person";
  return (
    <div className={cn("flex items-center justify-between gap-1 rounded-lg border border-zinc-700/85 bg-zinc-950/94 p-1 text-zinc-100 shadow-lg", backdropBlur && "backdrop-blur-sm")}>
      <button
        type="button"
        onClick={onTogglePov}
        title="First-Person Cockpit POV (V)"
        className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 font-mono text-[10px] font-bold transition-colors ${
          isPov
            ? "border-sky-400 bg-sky-500/25 text-sky-200"
            : "border-zinc-700/80 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
        }`}
      >
        <Eye className="h-3 w-3" aria-hidden="true" />
        <span>{isPov ? "POV" : "3RD"}</span>
      </button>

      <button
        type="button"
        onPointerDown={() => onBombaChange(true)}
        onPointerUp={() => onBombaChange(false)}
        onPointerLeave={() => onBombaChange(false)}
        onPointerCancel={() => onBombaChange(false)}
        title="Hold to Bomba / Rev-Bomb (B)"
        aria-label="Hold to Bomba rev-bomb"
        className="inline-flex h-7 items-center gap-1 rounded-md border border-orange-500/50 bg-orange-500/15 px-2 font-mono text-[10px] font-bold text-orange-200 transition-colors select-none hover:bg-orange-500/25 active:bg-orange-500/40"
      >
        <Flame className="h-3 w-3 text-orange-400" aria-hidden="true" />
        <span>Bomba</span>
      </button>

      {onToggleMontage ? (
        <button
          type="button"
          onClick={onToggleMontage}
          title="Cinema Motorcycle Montage Edit"
          aria-label="Play motorcycle montage edit"
          className="inline-flex h-7 items-center gap-1 rounded-lg border border-amber-400/60 bg-amber-500/18 px-2 font-mono text-[10px] font-bold text-amber-200 transition-colors hover:bg-amber-500/28"
        >
          <Film className="h-3 w-3 text-amber-400" aria-hidden="true" />
          <span>Montage</span>
        </button>
      ) : null}

      <button
        type="button"
        onClick={onToggleFeature}
        title="Cycle Mode / ISS (X)"
        className="inline-flex h-7 items-center gap-1 rounded-lg border border-zinc-700/80 bg-zinc-900 px-2 font-mono text-[10px] font-bold text-zinc-200 hover:bg-zinc-800"
      >
        <Settings2 className="h-3 w-3 text-amber-400" aria-hidden="true" />
        <span>{getMotoModeLabel(vehicle)}</span>
      </button>

      <button
        type="button"
        onClick={onHonk}
        title="Horn (H)"
        aria-label="Honk horn (H)"
        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-700/80 bg-zinc-900 text-sky-400 hover:bg-zinc-800"
      >
        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={onToggleControls}
        aria-expanded={controlsOpen}
        aria-label="More bike switches and keybinds"
        title="Signals, Lights & Controls"
        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-colors ${
          controlsOpen
            ? "border-sky-400 bg-sky-500/20 text-sky-200"
            : "border-zinc-700/80 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
        }`}
      >
        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={onDismount}
        title="Park Motorcycle (F)"
        aria-label="Park motorcycle (F)"
        className="inline-flex h-7 items-center gap-1 rounded-lg bg-primary px-2.5 font-mono text-[10px] font-bold text-primary-foreground hover:opacity-90"
      >
        <LogOut className="h-3 w-3" aria-hidden="true" />
        <span>Park</span>
      </button>
    </div>
  );
}
