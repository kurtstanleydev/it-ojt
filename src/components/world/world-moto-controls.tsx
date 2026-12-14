"use client";

import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Eye,
  Flame,
  Lightbulb,
  LogOut,
  Settings2,
  SlidersHorizontal,
  TriangleAlert,
  Volume2,
} from "lucide-react";
import type { PointerEvent } from "react";
import type { WorldCameraMode, WorldVehicleHudState } from "@/lib/world/types";

export interface MotoControlCallbacks {
  onHonk: () => void;
  onDismount: () => void;
  onShiftGear: (delta: 1 | -1) => void;
  onToggleShiftAssist: () => void;
  onToggleFeature: () => void;
  onToggleSignal: (dir: "left" | "right" | "hazard") => void;
  onToggleHighBeam: () => void;
  onTogglePov: () => void;
  onMotoControl: (patch: {
    throttle?: number;
    brake?: number;
    drift?: number;
    steer?: number;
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
    <div className="w-[244px] space-y-2 rounded-2xl border border-zinc-700/90 bg-zinc-950/96 p-2.5 text-zinc-100 shadow-2xl backdrop-blur-md">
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
          WASD Drive · SPACE Drift · Q/E Shift · Z/C Signal · L Beam · V POV · F Park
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
  onToggleControls,
  onTogglePov,
  onToggleFeature,
  onHonk,
  onDismount,
}: {
  vehicle: WorldVehicleHudState;
  cameraMode: WorldCameraMode;
  controlsOpen: boolean;
  onToggleControls: () => void;
  onTogglePov: () => void;
  onToggleFeature: () => void;
  onHonk: () => void;
  onDismount: () => void;
}) {
  const isPov = cameraMode === "first-person";
  return (
    <div className="flex items-center justify-between gap-1 rounded-xl border border-zinc-700/85 bg-zinc-950/92 p-1 text-zinc-100 shadow-lg backdrop-blur-sm">
      <button
        type="button"
        onClick={onTogglePov}
        title="First-Person Cockpit POV (V)"
        className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 font-mono text-[10px] font-bold transition-colors ${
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

/**
 * Multi-touch pointer-captured mobile pedals & corner steer pads.
 * Uses setPointerCapture so thumbs never drop gas/steering if they drift slightly!
 */
export function MobileMotoThumbPads({
  vehicle,
  isCompactLandscape,
  onShiftGear,
  onHonk,
  onMotoControl,
}: {
  vehicle: WorldVehicleHudState;
  isCompactLandscape: boolean;
  onShiftGear: (delta: 1 | -1) => void;
  onHonk: () => void;
  onMotoControl: MotoControlCallbacks["onMotoControl"];
}) {
  const isManual = vehicle.transmission === "manual-6";
  const isYecvt = vehicle.transmission === "yecvt";

  function bindHold(
    downPatch: Parameters<MotoControlCallbacks["onMotoControl"]>[0],
    upPatch: Parameters<MotoControlCallbacks["onMotoControl"]>[0],
  ) {
    return {
      onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore unsupported capture.
        }
        onMotoControl(downPatch);
      },
      onPointerUp: (e: PointerEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        onMotoControl(upPatch);
      },
      onPointerCancel: () => onMotoControl(upPatch),
    };
  }

  const steerSize = isCompactLandscape ? "h-12 w-12" : "h-14 w-14";
  const pedalHeight = isCompactLandscape ? "h-12" : "h-14";

  return (
    <div className="pointer-events-none absolute right-[max(0.65rem,env(safe-area-inset-right))] bottom-[max(0.65rem,env(safe-area-inset-bottom))] left-[max(0.65rem,env(safe-area-inset-left))] z-30 flex items-end justify-between">
      {/* Bottom-Left Steering */}
      <div className="pointer-events-auto flex items-center gap-2">
        <button
          type="button"
          aria-label="Steer left"
          {...bindHold({ steer: 1 }, { steer: 0 })}
          className={`flex ${steerSize} touch-none items-center justify-center rounded-2xl border border-zinc-600/80 bg-zinc-950/85 text-white shadow-lg backdrop-blur-sm active:scale-95 active:bg-primary`}
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Steer right"
          {...bindHold({ steer: -1 }, { steer: 0 })}
          className={`flex ${steerSize} touch-none items-center justify-center rounded-2xl border border-zinc-600/80 bg-zinc-950/85 text-white shadow-lg backdrop-blur-sm active:scale-95 active:bg-primary`}
        >
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Bottom-Right Shift / Horn Mini-Row + Drift & Gas Pedals */}
      <div className="pointer-events-auto flex flex-col items-end gap-1.5">
        <div className="flex items-center gap-1.5">
          {isManual || isYecvt ? (
            <>
              <button
                type="button"
                onClick={() => onShiftGear(-1)}
                aria-label={isManual ? "Downshift" : "Y-Shift boost"}
                className="flex h-8 items-center gap-0.5 rounded-xl border border-amber-400/60 bg-zinc-950/88 px-2 font-mono text-[10px] font-bold text-amber-300 shadow active:scale-95"
              >
                <ArrowDown className="h-3 w-3" aria-hidden="true" />
                <span>{isManual ? "DN" : "Y+"}</span>
              </button>
              <button
                type="button"
                onClick={() => onShiftGear(1)}
                aria-label={isManual ? "Upshift" : "Relax Y-Shift"}
                className="flex h-8 items-center gap-0.5 rounded-xl border border-sky-400/60 bg-zinc-950/88 px-2 font-mono text-[10px] font-bold text-sky-300 shadow active:scale-95"
              >
                <ArrowUp className="h-3 w-3" aria-hidden="true" />
                <span>{isManual ? "UP" : "Y-"}</span>
              </button>
            </>
          ) : null}
          <button
            type="button"
            onClick={onHonk}
            aria-label="Honk horn"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-zinc-600/80 bg-zinc-950/88 text-sky-400 shadow active:scale-95"
          >
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Drift and Brake"
            {...bindHold({ drift: 1, brake: 0.45 }, { drift: 0, brake: 0 })}
            className={`flex ${pedalHeight} w-14 touch-none flex-col items-center justify-center rounded-2xl border border-orange-400/75 bg-orange-600/90 font-mono text-[9.5px] font-black text-white shadow-lg active:scale-95`}
          >
            <Flame className="h-4 w-4" aria-hidden="true" />
            <span>DRIFT</span>
          </button>
          <button
            type="button"
            aria-label="Throttle Gas"
            {...bindHold({ throttle: 1 }, { throttle: 0 })}
            className={`flex ${pedalHeight} w-16 touch-none flex-col items-center justify-center rounded-2xl border border-emerald-400/75 bg-emerald-600/90 font-mono text-[9.5px] font-black text-white shadow-lg active:scale-95`}
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
            <span>GAS</span>
          </button>
        </div>
      </div>
    </div>
  );
}
