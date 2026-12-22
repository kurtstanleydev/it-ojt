"use client";

import { ArrowDown, ArrowUp, Volume2 } from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";
import type { MotoControlCallbacks } from "@/components/world/world-moto-controls";
import {
  BrakeRotorIcon,
  DriftSlideIcon,
  SteerChevronIcon,
  ThrottleChevronIcon,
} from "@/components/world/world-moto-pedal-icons";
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
  const [engaged, setEngaged] = useState(false);

  function setVisual(norm: number) {
    const travel = compact ? 38 : 44;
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
    setEngaged(false);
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
        e.preventDefault();
        e.stopPropagation();
        pointerIdRef.current = e.pointerId;
        setEngaged(true);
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
        "relative flex touch-none items-center justify-center rounded-2xl border bg-zinc-950/88 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_8px_20px_rgba(0,0,0,0.45)] transition-colors",
        engaged ? "border-sky-400/70" : "border-zinc-700/85",
        compact ? "h-12 w-32" : "h-14 w-36",
      )}
    >
      {/* Center detent rail */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-5 h-[3px] rounded-full bg-zinc-800"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute h-3.5 w-[2px] rounded-full bg-zinc-600"
      />
      <SteerChevronIcon dir="left" className="pointer-events-none absolute left-2 h-4 w-4 text-zinc-400" />
      <SteerChevronIcon dir="right" className="pointer-events-none absolute right-2 h-4 w-4 text-zinc-400" />
      <span
        ref={knobRef}
        aria-hidden="true"
        className={cn(
          "relative z-10 flex items-center justify-center rounded-xl border bg-zinc-900 shadow-md will-change-transform",
          engaged ? "border-sky-400 bg-sky-500/25" : "border-zinc-500/80",
          compact ? "h-9 w-9" : "h-10 w-10",
        )}
      >
        <span className={cn("h-4 w-1 rounded-full", engaged ? "bg-sky-300" : "bg-zinc-300")} />
      </span>
    </div>
  );
}

/**
 * Sleek machined gunmetal ergonomic motorcycle touch cockpit:
 * - Outer-right vertical GAS pedal with ribbed chevron grip
 * - Circular disc-rotor BRAKE pad tucked left of GAS
 * - Curved DRIFT pad nested directly above BRAKE (natural right-thumb sweep)
 * - Left chamfered steer wings (or analog rail) + compact D/N/R switchgear
 * - Full Customize Controls compatibility (drag offsets, scale, opacity, left-handed).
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
  const [pressed, setPressed] = useState({
    left: false,
    right: false,
    brake: false,
    drift: false,
    gas: false,
  });

  const isManual = vehicle.transmission === "manual-6";
  const isYecvt = vehicle.transmission === "yecvt";
  const driveMode: MotoDriveMode = vehicle.driveMode ?? "D";
  const scale = controlSettings.buttonScale;
  const opacity = controlSettings.controlOpacity;
  const useCustom = hasCustomControlOffsets(controlSettings);

  function bindHold(
    key: keyof typeof pressed,
    downPatch: Parameters<MotoControlCallbacks["onMotoControl"]>[0],
    upPatch: Parameters<MotoControlCallbacks["onMotoControl"]>[0],
  ) {
    return {
      onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
        e.preventDefault();
        e.stopPropagation();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore unsupported capture.
        }
        setPressed((p) => (p[key] ? p : { ...p, [key]: true }));
        onMotoControl(downPatch);
      },
      onPointerUp: (e: PointerEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        setPressed((p) => (p[key] ? { ...p, [key]: false } : p));
        onMotoControl(upPatch);
      },
      onPointerCancel: () => {
        setPressed((p) => (p[key] ? { ...p, [key]: false } : p));
        onMotoControl(upPatch);
      },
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

  const wingClass = isCompactLandscape ? "h-[52px] w-[62px]" : "h-[58px] w-[68px]";

  const steerWidget =
    controlSettings.motoSteerMode === "analog" ? (
      <AnalogSteerPad
        compact={isCompactLandscape}
        onSteer={(steer) => onMotoControl({ steer })}
      />
    ) : (
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label="Steer left"
          {...bindHold("left", { steer: 1 }, { steer: 0 })}
          className={cn(
            "relative flex touch-none items-center justify-center rounded-l-2xl rounded-r-lg border bg-zinc-950/88 text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_8px_18px_rgba(0,0,0,0.45)] transition-transform duration-75",
            wingClass,
            pressed.left
              ? "scale-[0.95] border-sky-400/90 bg-sky-500/22 text-sky-200"
              : "border-zinc-700/85 hover:border-zinc-500",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "absolute inset-y-2.5 left-1.5 w-[2.5px] rounded-full transition-colors",
              pressed.left ? "bg-sky-400" : "bg-zinc-700/90",
            )}
          />
          <SteerChevronIcon dir="left" className="h-6 w-6" />
        </button>

        <button
          type="button"
          aria-label="Steer right"
          {...bindHold("right", { steer: -1 }, { steer: 0 })}
          className={cn(
            "relative flex touch-none items-center justify-center rounded-l-lg rounded-r-2xl border bg-zinc-950/88 text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_8px_18px_rgba(0,0,0,0.45)] transition-transform duration-75",
            wingClass,
            pressed.right
              ? "scale-[0.95] border-sky-400/90 bg-sky-500/22 text-sky-200"
              : "border-zinc-700/85 hover:border-zinc-500",
          )}
        >
          <SteerChevronIcon dir="right" className="h-6 w-6" />
          <span
            aria-hidden="true"
            className={cn(
              "absolute inset-y-2.5 right-1.5 w-[2.5px] rounded-full transition-colors",
              pressed.right ? "bg-sky-400" : "bg-zinc-700/90",
            )}
          />
        </button>
      </div>
    );

  const gearWidget = (
    <div className="flex items-center gap-1">
      <div
        role="group"
        aria-label="Drive Neutral Reverse selector"
        className="flex items-center gap-0.5 rounded-xl border border-zinc-700/85 bg-zinc-950/90 p-0.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_6px_14px_rgba(0,0,0,0.4)]"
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
                "flex h-6 w-6 items-center justify-center rounded-lg font-mono text-[10px] font-black transition-colors active:scale-95",
                active
                  ? m === "R"
                    ? "bg-rose-500/90 text-white"
                    : m === "N"
                      ? "bg-amber-400 text-zinc-950"
                      : "bg-emerald-500/90 text-zinc-950"
                  : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100",
              )}
            >
              {m}
            </button>
          );
        })}
      </div>

      {isManual || isYecvt ? (
        <div className="flex items-center gap-0.5 rounded-xl border border-zinc-700/85 bg-zinc-950/90 p-0.5 shadow-md">
          <button
            type="button"
            onClick={() => onShiftGear(-1)}
            aria-label={isManual ? "Downshift" : "Y-Shift boost"}
            className="flex h-6 items-center gap-0.5 rounded-lg px-1.5 font-mono text-[9.5px] font-bold text-amber-300 hover:bg-zinc-800 active:scale-95"
          >
            <ArrowDown className="h-3 w-3" aria-hidden="true" />
            <span>{isManual ? "DN" : "Y+"}</span>
          </button>
          <button
            type="button"
            onClick={() => onShiftGear(1)}
            aria-label={isManual ? "Upshift" : "Relax Y-Shift"}
            className="flex h-6 items-center gap-0.5 rounded-lg px-1.5 font-mono text-[9.5px] font-bold text-sky-300 hover:bg-zinc-800 active:scale-95"
          >
            <ArrowUp className="h-3 w-3" aria-hidden="true" />
            <span>{isManual ? "UP" : "Y-"}</span>
          </button>
        </div>
      ) : null}

      <button
        type="button"
        onClick={onHonk}
        aria-label="Honk horn"
        className="flex h-7 w-7 items-center justify-center rounded-xl border border-zinc-700/85 bg-zinc-950/90 text-zinc-200 shadow-md hover:border-zinc-500 active:scale-95 active:border-sky-400 active:text-sky-300"
      >
        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );

  // Circular Machined Disc-Rotor BRAKE Pad (tucked left of vertical GAS pedal)
  const brakeButton = (
    <button
      type="button"
      aria-label="Brake"
      {...bindHold("brake", { brake: 1 }, { brake: 0 })}
      className={cn(
        "relative flex touch-none flex-col items-center justify-center gap-0.5 rounded-full border-2 bg-zinc-950/90 font-mono text-[8.5px] font-black tracking-wider shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_8px_20px_rgba(0,0,0,0.48)] transition-transform duration-75",
        isCompactLandscape ? "h-[56px] w-[56px]" : "h-[64px] w-[64px]",
        pressed.brake
          ? "scale-[0.94] border-rose-400 bg-rose-600/32 text-rose-100"
          : "border-rose-500/65 text-rose-200",
      )}
    >
      <BrakeRotorIcon className={cn(isCompactLandscape ? "h-5 w-5" : "h-5.5 w-5.5", "text-rose-400")} />
      <span className="leading-none">BRAKE</span>
    </button>
  );

  // Curved Arc-Nested DRIFT Pad (sits cleanly above BRAKE, adjacent to upper GAS)
  const driftButton = (
    <button
      type="button"
      aria-label="Drift handbrake"
      {...bindHold("drift", { drift: 1 }, { drift: 0 })}
      className={cn(
        "relative flex touch-none flex-col items-center justify-center gap-0.5 rounded-t-2xl rounded-b-xl border bg-zinc-950/88 font-mono text-[8.5px] font-black tracking-wider shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_6px_16px_rgba(0,0,0,0.44)] transition-transform duration-75",
        isCompactLandscape ? "h-[42px] w-[56px]" : "h-[46px] w-[64px]",
        pressed.drift
          ? "scale-[0.94] border-amber-400 bg-amber-500/28 text-amber-100"
          : "border-amber-500/55 text-amber-200",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-1 inset-x-3 h-[2px] rounded-full",
          pressed.drift ? "bg-amber-300" : "bg-amber-500/65",
        )}
      />
      <DriftSlideIcon className="h-3.5 w-3.5 text-amber-400" />
      <span className="leading-none">DRIFT</span>
    </button>
  );

  // Outer-Right Tall Vertical Machined GAS Pedal with Tactile Tread Ribs
  const gasAccent =
    driveMode === "R"
      ? {
          idle: "border-rose-500/70 text-rose-200",
          active: "border-rose-400 bg-rose-600/30 text-white",
          bar: "bg-rose-400",
          icon: "text-rose-400",
        }
      : driveMode === "N"
        ? {
            idle: "border-amber-500/70 text-amber-200",
            active: "border-amber-400 bg-amber-500/26 text-white",
            bar: "bg-amber-400",
            icon: "text-amber-400",
          }
        : {
            idle: "border-emerald-500/70 text-emerald-100",
            active: "border-emerald-400 bg-emerald-500/26 text-white",
            bar: "bg-emerald-400",
            icon: "text-emerald-400",
          };

  const gasButton = (
    <button
      type="button"
      aria-label={
        driveMode === "R"
          ? "Reverse throttle"
          : driveMode === "N"
            ? "Rev engine in neutral"
            : "Throttle gas"
      }
      {...bindHold("gas", { throttle: 1 }, { throttle: 0 })}
      className={cn(
        "relative flex touch-none flex-col items-center justify-between overflow-hidden rounded-2xl border-2 bg-zinc-950/92 py-2.5 font-mono text-[9.5px] font-black tracking-wider shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_10px_24px_rgba(0,0,0,0.52)] transition-transform duration-75",
        isCompactLandscape ? "h-[102px] w-[54px]" : "h-[116px] w-[62px]",
        pressed.gas ? cn("scale-[0.96]", gasAccent.active) : gasAccent.idle,
      )}
    >
      {/* Top Throttle Engagement Strip */}
      <span
        aria-hidden="true"
        className={cn(
          "h-[3px] w-7 rounded-full transition-opacity",
          gasAccent.bar,
          pressed.gas ? "opacity-100" : "opacity-65",
        )}
      />

      <ThrottleChevronIcon
        reverse={driveMode === "R"}
        className={cn(isCompactLandscape ? "h-6 w-5" : "h-7 w-6", gasAccent.icon)}
      />

      {/* Machined Pedal Grip Ribs */}
      <div aria-hidden="true" className="flex flex-col gap-[3px] opacity-40">
        <span className="h-[1.5px] w-7 rounded-full bg-zinc-300" />
        <span className="h-[1.5px] w-7 rounded-full bg-zinc-300" />
      </div>

      <span className="leading-none">
        {driveMode === "R" ? "REV" : driveMode === "N" ? "REV-N" : "GAS"}
      </span>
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
        "pointer-events-none absolute right-[max(0.6rem,env(safe-area-inset-right))] bottom-[max(0.55rem,env(safe-area-inset-bottom))] left-[max(0.6rem,env(safe-area-inset-left))] z-30 flex items-end justify-between",
        controlSettings.leftHanded ? "flex-row-reverse" : "flex-row",
      )}
    >
      {/* Left Cluster: Compact D/N/R + Shift Switchbar directly over Ergonomic Steer Wings */}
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

      {/* Right Ergonomic Thumb Arc: Stacked DRIFT + Rotor BRAKE nested alongside Tall Vertical GAS */}
      <div
        className={cn(
          "pointer-events-auto flex items-end gap-2",
          controlSettings.leftHanded
            ? "origin-bottom-left flex-row-reverse"
            : "origin-bottom-right flex-row",
        )}
        style={{ transform: `scale(${scale})` }}
      >
        <div className="flex flex-col items-center gap-1.5">
          {driftButton}
          {brakeButton}
        </div>
        {gasButton}
      </div>
    </div>
  );
}
