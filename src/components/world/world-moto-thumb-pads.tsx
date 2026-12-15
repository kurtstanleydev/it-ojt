"use client";

import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Flame,
  Octagon,
  Volume2,
} from "lucide-react";
import { useRef, type PointerEvent } from "react";
import type { MotoControlCallbacks } from "@/components/world/world-moto-controls";
import {
  DEFAULT_WORLD_CONTROL_SETTINGS,
  hasCustomControlOffsets,
  resolveControlSlotCoords,
  type WorldControlSettings,
  type WorldControlSlotId,
} from "@/lib/world/control-settings";
import type { WorldVehicleHudState } from "@/lib/world/types";
import type { MotoDriveMode } from "@/lib/world/vehicles/motorcycle-physics";
import { cn } from "@/lib/utils";

const DRIVE_MODES: readonly MotoDriveMode[] = ["D", "N", "R"];

function AnalogSteerPad({
  compact,
  onSteer,
}: {
  compact: boolean;
  onSteer: (steer: number) => void;
}) {
  const knobRef = useRef<HTMLSpanElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);

  function setVisual(norm: number) {
    const travel = compact ? 34 : 40;
    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${(norm * travel).toFixed(1)}px, 0, 0)`;
    }
  }

  function updateFromClientX(clientX: number) {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return;
    const half = Math.max(16, rect.width * 0.42);
    const norm = Math.max(-1, Math.min(1, (clientX - (rect.left + rect.width * 0.5)) / half));
    setVisual(norm);
    onSteer(-norm);
  }

  function release(e?: PointerEvent<HTMLDivElement>) {
    if (e && pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    setVisual(0);
    onSteer(0);
  }

  return (
    <div
      ref={trackRef}
      role="slider"
      aria-label="Analog steering"
      aria-valuemin={-100}
      aria-valuemax={100}
      aria-valuenow={0}
      onPointerDown={(e) => {
        e.stopPropagation();
        pointerIdRef.current = e.pointerId;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore unsupported pointer capture.
        }
        updateFromClientX(e.clientX);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        updateFromClientX(e.clientX);
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        release(e);
      }}
      onPointerCancel={() => release()}
      className={cn(
        "relative flex touch-none items-center justify-center rounded-full border border-zinc-600/85 bg-zinc-950/88 shadow-lg",
        compact ? "h-12 w-28" : "h-14 w-32",
      )}
    >
      <ArrowLeft className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
      <ArrowRight className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
      <span
        ref={knobRef}
        aria-hidden="true"
        className={cn(
          "rounded-full border border-sky-300/75 bg-primary shadow-md will-change-transform",
          compact ? "h-8 w-8" : "h-9 w-9",
        )}
      />
    </div>
  );
}

/**
 * Multi-touch pointer-captured mobile motorcycle controls with:
 * - Dedicated Transmission / Drive selector (D / N / R + UP/DN or Y+/Y- shift)
 * - Separated BRAKE, DRIFT, and GAS pedals
 * - Full Customize Controls support (position, scale, opacity, handedness, analog steer).
 */
export function MobileMotoThumbPads({
  vehicle,
  isCompactLandscape,
  controlSettings = DEFAULT_WORLD_CONTROL_SETTINGS,
  onSetDriveMode,
  onShiftGear,
  onHonk,
  onMotoControl,
}: {
  vehicle: WorldVehicleHudState;
  isCompactLandscape: boolean;
  controlSettings?: WorldControlSettings;
  onSetDriveMode: (mode: MotoDriveMode) => void;
  onShiftGear: (delta: 1 | -1) => void;
  onHonk: () => void;
  onMotoControl: MotoControlCallbacks["onMotoControl"];
}) {
  const isManual = vehicle.transmission === "manual-6";
  const isYecvt = vehicle.transmission === "yecvt";
  const driveMode: MotoDriveMode = vehicle.driveMode ?? "D";
  const scale = controlSettings.buttonScale;
  const opacity = controlSettings.controlOpacity;
  const useCustom = hasCustomControlOffsets(controlSettings);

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

  function slotStyle(slotId: WorldControlSlotId): React.CSSProperties {
    const pos = resolveControlSlotCoords(slotId, controlSettings);
    return {
      left: `${pos.xPct}%`,
      top: `${pos.yPct}%`,
      opacity,
      transform: `translate(-50%, -50%) scale(${scale})`,
    };
  }

  const steerSize = isCompactLandscape ? "h-12 w-12" : "h-14 w-14";
  const pedalHeight = isCompactLandscape ? "h-12" : "h-14";

  const steerWidget =
    controlSettings.motoSteerMode === "analog" ? (
      <AnalogSteerPad
        compact={isCompactLandscape}
        onSteer={(steer) => onMotoControl({ steer })}
      />
    ) : (
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Steer left"
          {...bindHold({ steer: 1 }, { steer: 0 })}
          className={`flex ${steerSize} touch-none items-center justify-center rounded-2xl border border-zinc-600/80 bg-zinc-950/88 text-white shadow-lg active:scale-95 active:bg-primary`}
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Steer right"
          {...bindHold({ steer: -1 }, { steer: 0 })}
          className={`flex ${steerSize} touch-none items-center justify-center rounded-2xl border border-zinc-600/80 bg-zinc-950/88 text-white shadow-lg active:scale-95 active:bg-primary`}
        >
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    );

  const gearWidget = (
    <div className="flex items-center gap-1.5">
      {/* Dedicated Drive / Neutral / Reverse Selector */}
      <div
        role="group"
        aria-label="Drive Neutral Reverse selector"
        className="flex items-center gap-0.5 rounded-xl border border-zinc-600/80 bg-zinc-950/92 p-0.5 shadow-lg"
      >
        {DRIVE_MODES.map((m) => {
          const active = driveMode === m;
          return (
            <button
              key={m}
              type="button"
              aria-pressed={active}
              onClick={() => onSetDriveMode(m)}
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-lg font-mono text-[10.5px] font-black transition-colors active:scale-95",
                active
                  ? m === "R"
                    ? "bg-rose-500 text-white"
                    : m === "N"
                      ? "bg-amber-400 text-zinc-950"
                      : "bg-emerald-500 text-white"
                  : "text-zinc-300 hover:bg-zinc-800",
              )}
            >
              {m}
            </button>
          );
        })}
      </div>

      {isManual || isYecvt ? (
        <>
          <button
            type="button"
            onClick={() => onShiftGear(-1)}
            aria-label={isManual ? "Downshift" : "Y-Shift boost"}
            className="flex h-8 items-center gap-0.5 rounded-xl border border-amber-400/60 bg-zinc-950/90 px-2 font-mono text-[10px] font-bold text-amber-300 shadow active:scale-95"
          >
            <ArrowDown className="h-3 w-3" aria-hidden="true" />
            <span>{isManual ? "DN" : "Y+"}</span>
          </button>
          <button
            type="button"
            onClick={() => onShiftGear(1)}
            aria-label={isManual ? "Upshift" : "Relax Y-Shift"}
            className="flex h-8 items-center gap-0.5 rounded-xl border border-sky-400/60 bg-zinc-950/90 px-2 font-mono text-[10px] font-bold text-sky-300 shadow active:scale-95"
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
        className="flex h-8 w-8 items-center justify-center rounded-xl border border-zinc-600/80 bg-zinc-950/90 text-sky-400 shadow active:scale-95"
      >
        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );

  const brakeButton = (
    <button
      type="button"
      aria-label="Brake"
      {...bindHold({ brake: 1 }, { brake: 0 })}
      className={`flex ${pedalHeight} w-13 touch-none flex-col items-center justify-center rounded-2xl border border-rose-400/75 bg-rose-600/92 font-mono text-[9px] font-black text-white shadow-lg active:scale-95`}
    >
      <Octagon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>BRAKE</span>
    </button>
  );

  const driftButton = (
    <button
      type="button"
      aria-label="Drift handbrake"
      {...bindHold({ drift: 1 }, { drift: 0 })}
      className={`flex ${pedalHeight} w-13 touch-none flex-col items-center justify-center rounded-2xl border border-orange-400/75 bg-orange-600/92 font-mono text-[9px] font-black text-white shadow-lg active:scale-95`}
    >
      <Flame className="h-3.5 w-3.5" aria-hidden="true" />
      <span>DRIFT</span>
    </button>
  );

  const gasButton = (
    <button
      type="button"
      aria-label={driveMode === "R" ? "Reverse throttle" : driveMode === "N" ? "Rev engine in neutral" : "Throttle gas"}
      {...bindHold({ throttle: 1 }, { throttle: 0 })}
      className={cn(
        `flex ${pedalHeight} w-15 touch-none flex-col items-center justify-center rounded-2xl border font-mono text-[9.5px] font-black text-white shadow-lg active:scale-95`,
        driveMode === "R"
          ? "border-rose-300/80 bg-rose-700/92"
          : driveMode === "N"
            ? "border-amber-300/80 bg-amber-600/92"
            : "border-emerald-400/75 bg-emerald-600/92",
      )}
    >
      {driveMode === "R" ? (
        <ArrowDown className="h-4 w-4" aria-hidden="true" />
      ) : (
        <ArrowUp className="h-4 w-4" aria-hidden="true" />
      )}
      <span>{driveMode === "R" ? "REV" : driveMode === "N" ? "REV-N" : "GAS"}</span>
    </button>
  );

  if (useCustom) {
    return (
      <div className="pointer-events-none absolute inset-0 z-30">
        <div className="pointer-events-auto absolute" style={slotStyle("motoGear")}>
          {gearWidget}
        </div>
        <div className="pointer-events-auto absolute" style={slotStyle("motoSteer")}>
          {steerWidget}
        </div>
        <div className="pointer-events-auto absolute" style={slotStyle("motoBrake")}>
          {brakeButton}
        </div>
        <div className="pointer-events-auto absolute" style={slotStyle("motoDrift")}>
          {driftButton}
        </div>
        <div className="pointer-events-auto absolute" style={slotStyle("motoGas")}>
          {gasButton}
        </div>
      </div>
    );
  }

  return (
    <div
      style={{ opacity }}
      className={cn(
        "pointer-events-none absolute right-[max(0.6rem,env(safe-area-inset-right))] bottom-[max(0.6rem,env(safe-area-inset-bottom))] left-[max(0.6rem,env(safe-area-inset-left))] z-30 flex items-end justify-between",
        controlSettings.leftHanded ? "flex-row-reverse" : "flex-row",
      )}
    >
      {/* Left Cluster: D/N/R + Gear Shift above Steering */}
      <div
        className={cn(
          "pointer-events-auto flex flex-col gap-1.5",
          controlSettings.leftHanded
            ? "origin-bottom-right items-end"
            : "origin-bottom-left items-start",
        )}
        style={{ transform: `scale(${scale})` }}
      >
        {gearWidget}
        {steerWidget}
      </div>

      {/* Right Cluster: Clearly Separated BRAKE, DRIFT, and GAS Pedals */}
      <div
        className={cn(
          "pointer-events-auto flex items-center gap-1.5",
          controlSettings.leftHanded ? "origin-bottom-left" : "origin-bottom-right",
        )}
        style={{ transform: `scale(${scale})` }}
      >
        {brakeButton}
        {driftButton}
        {gasButton}
      </div>
    </div>
  );
}
