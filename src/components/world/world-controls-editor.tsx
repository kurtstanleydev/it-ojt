"use client";

import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Gamepad2,
  GripHorizontal,
  Lock,
  Move,
  RotateCcw,
  Save,
  Unlock,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import {
  BrakeRotorIcon,
  DriftSlideIcon,
  SteerChevronIcon,
  ThrottleChevronIcon,
} from "@/components/world/world-moto-pedal-icons";
import {
  clampSlotOffset,
  DEFAULT_CONTROL_SLOT_POSITIONS,
  DEFAULT_WORLD_CONTROL_SETTINGS,
  resolveControlSlotCoords,
  type WorldControlSettings,
  type WorldControlSlotId,
} from "@/lib/world/control-settings";
import { cn } from "@/lib/utils";

interface WorldControlsEditorProps {
  settings: WorldControlSettings;
  onSave: (next: WorldControlSettings) => void;
  onCancel: () => void;
}

const FOOT_SLOTS: readonly WorldControlSlotId[] = ["stick", "jump"];
const MOTO_SLOTS: readonly WorldControlSlotId[] = [
  "motoGear",
  "motoSteer",
  "motoBrake",
  "motoDrift",
  "motoGas",
];

function SlotPreviewBadge({
  slotId,
  settings,
}: {
  slotId: WorldControlSlotId;
  settings: WorldControlSettings;
}) {
  if (slotId === "stick") {
    return (
      <div className="relative flex h-[72px] w-[72px] items-center justify-center rounded-full border-2 border-primary bg-surface/90 shadow-lg">
        <span className="h-7 w-7 rounded-full bg-primary/85" />
        <span className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-zinc-950/90 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
          {settings.analogLocked ? "Analog (Locked)" : "Analog (Float)"}
        </span>
      </div>
    );
  }
  if (slotId === "jump") {
    return (
      <div className="relative flex h-12 w-12 items-center justify-center rounded-full border-2 border-primary bg-surface/95 text-primary shadow-lg">
        <ArrowUp className="h-5 w-5" />
        <span className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-zinc-950/90 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
          Jump
        </span>
      </div>
    );
  }
  if (slotId === "motoGear") {
    return (
      <div className="relative flex items-center gap-1 rounded-xl border-2 border-amber-400 bg-zinc-950/92 px-2 py-1.5 font-mono text-[10px] font-black text-white shadow-lg">
        <span className="rounded bg-emerald-500 px-1.5 py-0.5">D</span>
        <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-300">N</span>
        <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-300">R</span>
        <span className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-zinc-950/90 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
          D / N / R
        </span>
      </div>
    );
  }
  if (slotId === "motoSteer") {
    return (
      <div className="relative flex items-center gap-1.5 rounded-2xl border-2 border-sky-400 bg-zinc-950/90 p-1.5 text-white shadow-lg">
        {settings.motoSteerMode === "analog" ? (
          <div className="flex h-10 w-24 items-center justify-between px-2">
            <ArrowLeft className="h-3.5 w-3.5 text-zinc-400" />
            <span className="h-7 w-7 rounded-full bg-primary" />
            <ArrowRight className="h-3.5 w-3.5 text-zinc-400" />
          </div>
        ) : (
          <>
            <span className="flex h-11 w-12 items-center justify-center rounded-l-xl rounded-r-md border border-zinc-700 bg-zinc-900">
              <SteerChevronIcon dir="left" className="h-5 w-5" />
            </span>
            <span className="flex h-11 w-12 items-center justify-center rounded-l-md rounded-r-xl border border-zinc-700 bg-zinc-900">
              <SteerChevronIcon dir="right" className="h-5 w-5" />
            </span>
          </>
        )}
        <span className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-zinc-950/90 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
          Steer
        </span>
      </div>
    );
  }
  if (slotId === "motoBrake") {
    return (
      <div className="flex h-15 w-15 flex-col items-center justify-center gap-0.5 rounded-full border-2 border-rose-500/80 bg-zinc-950/92 font-mono text-[8.5px] font-black text-rose-200 shadow-lg">
        <BrakeRotorIcon className="h-5 w-5 text-rose-400" />
        <span>BRAKE</span>
      </div>
    );
  }
  if (slotId === "motoDrift") {
    return (
      <div className="flex h-11 w-15 flex-col items-center justify-center gap-0.5 rounded-t-2xl rounded-b-xl border border-amber-500/75 bg-zinc-950/92 font-mono text-[8.5px] font-black text-amber-200 shadow-lg">
        <DriftSlideIcon className="h-3.5 w-3.5 text-amber-400" />
        <span>DRIFT</span>
      </div>
    );
  }
  return (
    <div className="flex h-[104px] w-14 flex-col items-center justify-between rounded-2xl border-2 border-emerald-500/80 bg-zinc-950/92 py-2.5 font-mono text-[9px] font-black text-emerald-100 shadow-lg">
      <span className="h-[3px] w-6 rounded-full bg-emerald-400/80" />
      <ThrottleChevronIcon className="h-6 w-5 text-emerald-400" />
      <span>GAS</span>
    </div>
  );
}

/**
 * Interactive full-viewport HUD Controls Customizer.
 * Drag any on-foot or motorcycle touch pad directly over the live world canvas,
 * toggle Analog Lock / Left-Handed / Steer style, resize, and save cleanly.
 */
export function WorldControlsEditor({
  settings,
  onSave,
  onCancel,
}: WorldControlsEditorProps) {
  const [draft, setDraft] = useState<WorldControlSettings>(() => ({
    ...settings,
    customLayout: { ...(settings.customLayout ?? {}) },
  }));
  const [mode, setMode] = useState<"foot" | "moto">("foot");
  const [activeSlot, setActiveSlot] = useState<WorldControlSlotId | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    slotId: WorldControlSlotId;
    pointerId: number;
    startX: number;
    startY: number;
    origDx: number;
    origDy: number;
  } | null>(null);

  const slots = mode === "foot" ? FOOT_SLOTS : MOTO_SLOTS;

  function beginDrag(slotId: WorldControlSlotId, e: React.PointerEvent<HTMLDivElement>) {
    e.stopPropagation();
    const cur = draft.customLayout?.[slotId];
    dragRef.current = {
      slotId,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origDx: cur?.dxPct ?? 0,
      origDy: cur?.dyPct ?? 0,
    };
    setActiveSlot(slotId);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore unsupported pointer capture.
    }
  }

  function handleMove(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    const stage = stageRef.current;
    if (!drag || !stage || drag.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const rect = stage.getBoundingClientRect();
    const deltaXPct = ((e.clientX - drag.startX) / Math.max(1, rect.width)) * 100;
    const deltaYPct = ((e.clientY - drag.startY) / Math.max(1, rect.height)) * 100;
    const base = DEFAULT_CONTROL_SLOT_POSITIONS[drag.slotId];
    const baseX = draft.leftHanded ? 100 - base.xPct : base.xPct;
    const clampedX = Math.max(6, Math.min(94, baseX + drag.origDx + deltaXPct));
    const clampedY = Math.max(18, Math.min(93, base.yPct + drag.origDy + deltaYPct));
    const dxPct = clampSlotOffset(clampedX - baseX);
    const dyPct = clampSlotOffset(clampedY - base.yPct);
    setDraft((prev) => ({
      ...prev,
      customLayout: {
        ...(prev.customLayout ?? {}),
        [drag.slotId]: { dxPct, dyPct },
      },
    }));
  }

  function endDrag(e: React.PointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
      setActiveSlot(null);
    }
  }

  return (
    <div
      ref={stageRef}
      role="dialog"
      aria-modal="true"
      aria-label="Customize touch controls layout"
      className="absolute inset-0 z-50 overflow-hidden bg-black/58 select-none"
    >
      {/* Subtle Alignment Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)",
          backgroundSize: "10% 10%",
        }}
      />

      {/* Compact Top Control Bar */}
      <div className="pointer-events-auto relative z-20 mx-2 mt-2 flex max-w-[780px] flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-surface/96 px-3 py-2 text-foreground shadow-[var(--shadow-popover)] sm:mx-auto sm:mt-2.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-primary/12 text-primary">
            <Gamepad2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="grid grid-cols-2 gap-0.5 rounded-lg bg-subtle p-0.5">
            <button
              type="button"
              onClick={() => setMode("foot")}
              className={cn(
                "rounded-md px-2.5 py-1 font-mono text-[10.5px] font-semibold transition-colors",
                mode === "foot" ? "seg-active text-foreground" : "text-muted-foreground",
              )}
            >
              On Foot
            </button>
            <button
              type="button"
              onClick={() => setMode("moto")}
              className={cn(
                "rounded-md px-2.5 py-1 font-mono text-[10.5px] font-semibold transition-colors",
                mode === "moto" ? "seg-active text-foreground" : "text-muted-foreground",
              )}
            >
              Motorcycle
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {mode === "foot" ? (
            <button
              type="button"
              onClick={() =>
                setDraft((prev) => ({ ...prev, analogLocked: !prev.analogLocked }))
              }
              className={cn(
                "inline-flex h-7 items-center gap-1 rounded-lg border px-2 font-mono text-[10px] font-semibold",
                draft.analogLocked
                  ? "border-primary bg-primary/12 text-primary"
                  : "border-border bg-canvas text-foreground",
              )}
            >
              {draft.analogLocked ? (
                <Lock className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Unlock className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{draft.analogLocked ? "Stick Locked" : "Stick Floating"}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                setDraft((prev) => ({
                  ...prev,
                  motoSteerMode: prev.motoSteerMode === "analog" ? "buttons" : "analog",
                }))
              }
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-border bg-canvas px-2 font-mono text-[10px] font-semibold text-foreground"
            >
              <GripHorizontal className="h-3 w-3 text-primary" aria-hidden="true" />
              <span>Steer: {draft.motoSteerMode === "analog" ? "Analog" : "Arrows"}</span>
            </button>
          )}

          <label className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-border bg-canvas px-2 font-mono text-[10px] text-muted-foreground">
            <span>Size {Math.round(draft.buttonScale * 100)}%</span>
            <input
              type="range"
              min={80}
              max={130}
              step={5}
              value={Math.round(draft.buttonScale * 100)}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  buttonScale: Number(e.target.value) / 100,
                }))
              }
              className="w-14 accent-primary"
            />
          </label>

          <button
            type="button"
            onClick={() =>
              setDraft({ ...DEFAULT_WORLD_CONTROL_SETTINGS, customLayout: {} })
            }
            title="Reset positions and sizes"
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-border bg-canvas px-2 font-mono text-[10px] font-medium text-muted-foreground hover:bg-subtle hover:text-foreground"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel controls edit"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-canvas text-muted-foreground hover:bg-subtle hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onSave(draft)}
            className="inline-flex h-7 items-center gap-1 rounded-lg bg-primary px-2.5 font-mono text-[10.5px] font-semibold text-primary-foreground hover:opacity-90"
          >
            <Save className="h-3 w-3" aria-hidden="true" />
            <span>Save</span>
          </button>
        </div>
      </div>

      {/* Center Instruction Chip */}
      <div className="pointer-events-none mt-2 flex justify-center px-2 [@media(max-height:500px)]:hidden">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-zinc-950/82 px-3 py-1 font-mono text-[10.5px] font-medium text-white">
          <Move className="h-3 w-3 text-sky-400" aria-hidden="true" />
          Drag any button to reposition · Works on mobile portrait &amp; landscape
        </span>
      </div>

      {/* Draggable Live Control Pads */}
      {slots.map((slotId) => {
        const pos = resolveControlSlotCoords(slotId, draft);
        const isDragging = activeSlot === slotId;
        return (
          <div
            key={slotId}
            role="button"
            tabIndex={0}
            aria-label={`Drag ${DEFAULT_CONTROL_SLOT_POSITIONS[slotId].label}`}
            onPointerDown={(e) => beginDrag(slotId, e)}
            onPointerMove={handleMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            style={{
              left: `${pos.xPct}%`,
              top: `${pos.yPct}%`,
              opacity: draft.controlOpacity,
              transform: `translate(-50%, -50%) scale(${draft.buttonScale})`,
            }}
            className={cn(
              "absolute z-10 cursor-grab touch-none transition-shadow active:cursor-grabbing",
              isDragging ? "z-30 ring-4 ring-primary/50 rounded-2xl" : "",
            )}
          >
            <SlotPreviewBadge slotId={slotId} settings={draft} />
            {isDragging ? (
              <span className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 rounded bg-primary px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-primary-foreground tabular-nums">
                <Check className="mr-0.5 inline h-2.5 w-2.5" />
                {Math.round(pos.xPct)}%, {Math.round(pos.yPct)}%
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
