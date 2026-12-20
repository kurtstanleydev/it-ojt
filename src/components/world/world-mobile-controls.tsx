"use client";

import { ArrowUp, Lock } from "lucide-react";
import { memo, useRef } from "react";
import {
  DEFAULT_WORLD_CONTROL_SETTINGS,
  hasCustomControlOffsets,
  resolveControlSlotCoords,
  type WorldControlSettings,
} from "@/lib/world/control-settings";
import { cn } from "@/lib/utils";

interface WorldMobileControlsProps {
  onMove: (dx: number, dy: number) => void;
  onJump: () => void;
  controlSettings?: WorldControlSettings;
}

const MAX_RADIUS = 24;

export const WorldMobileControls = memo(function WorldMobileControls({
  onMove,
  onJump,
  controlSettings = DEFAULT_WORLD_CONTROL_SETTINGS,
}: WorldMobileControlsProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLSpanElement | null>(null);
  const originRef = useRef<{ id: number; cx: number; cy: number } | null>(null);

  const locked = controlSettings.analogLocked;
  const scale = controlSettings.buttonScale;
  const opacity = controlSettings.controlOpacity;
  const leftHanded = controlSettings.leftHanded;
  const useCustom = hasCustomControlOffsets(controlSettings);
  const stickCoords = resolveControlSlotCoords("stick", controlSettings);
  const jumpCoords = resolveControlSlotCoords("jump", controlSettings);

  function setKnobTransform(kx: number, ky: number) {
    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${kx.toFixed(1)}px, ${ky.toFixed(1)}px, 0)`;
    }
  }

  function setFloatingBaseOffset(ox: number, oy: number) {
    if (baseRef.current) {
      const anchor = useCustom ? "translate(-50%, -50%) " : "";
      baseRef.current.style.transform = `${anchor}translate3d(${ox.toFixed(1)}px, ${oy.toFixed(1)}px, 0) scale(${scale})`;
    }
  }

  function updateStick(clientX: number, clientY: number) {
    const origin = originRef.current;
    if (!origin) return;
    const rawX = clientX - origin.cx;
    const rawY = clientY - origin.cy;
    const dist = Math.hypot(rawX, rawY);
    const maxR = MAX_RADIUS * scale;
    const clamped = Math.min(maxR, dist);
    const nx = dist > 1 ? rawX / dist : 0;
    const ny = dist > 1 ? rawY / dist : 0;
    const kx = nx * clamped;
    const ky = ny * clamped;
    setKnobTransform(kx / scale, ky / scale);
    onMove(kx / maxR, ky / maxR);
  }

  function handleLockedPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    const rect = event.currentTarget.getBoundingClientRect();
    originRef.current = {
      id: event.pointerId,
      cx: rect.left + rect.width * 0.5,
      cy: rect.top + rect.height * 0.5,
    };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore synthetic or detached pointers.
    }
    updateStick(event.clientX, event.clientY);
  }

  function handleFloatingPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    const baseEl = baseRef.current;
    if (baseEl) {
      setFloatingBaseOffset(0, 0);
      const restRect = baseEl.getBoundingClientRect();
      const restCx = restRect.left + restRect.width * 0.5;
      const restCy = restRect.top + restRect.height * 0.5;
      setFloatingBaseOffset(event.clientX - restCx, event.clientY - restCy);
    }
    originRef.current = {
      id: event.pointerId,
      cx: event.clientX,
      cy: event.clientY,
    };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore synthetic or detached pointers.
    }
    setKnobTransform(0, 0);
    onMove(0, 0);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!originRef.current || originRef.current.id !== event.pointerId) return;
    event.stopPropagation();
    updateStick(event.clientX, event.clientY);
  }

  function handlePointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (!originRef.current || originRef.current.id !== event.pointerId) return;
    event.stopPropagation();
    originRef.current = null;
    setKnobTransform(0, 0);
    if (!locked) setFloatingBaseOffset(0, 0);
    onMove(0, 0);
  }

  const stickPosStyle: React.CSSProperties = useCustom
    ? {
        left: `${stickCoords.xPct}%`,
        top: `${stickCoords.yPct}%`,
        opacity,
        transform: `translate(-50%, -50%) scale(${scale})`,
      }
    : {
        opacity,
        transform: `scale(${scale})`,
      };

  const jumpPosStyle: React.CSSProperties = useCustom
    ? {
        left: `${jumpCoords.xPct}%`,
        top: `${jumpCoords.yPct}%`,
        opacity,
        transform: `translate(-50%, -50%) scale(${scale})`,
      }
    : {
        opacity,
        transform: `scale(${scale})`,
      };

  const defaultStickSide = leftHanded
    ? "right-[max(0.75rem,env(safe-area-inset-right))] origin-bottom-right"
    : "left-[max(0.75rem,env(safe-area-inset-left))] origin-bottom-left";
  const defaultJumpSide = leftHanded
    ? "left-[max(0.75rem,env(safe-area-inset-left))] origin-bottom-left"
    : "right-[max(0.75rem,env(safe-area-inset-right))] origin-bottom-right";

  return (
    <>
      {locked ? (
        <div
          role="group"
          aria-label="Locked movement thumbstick"
          onPointerDown={handleLockedPointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={stickPosStyle}
          className={cn(
            "absolute z-20 flex h-[70px] w-[70px] touch-none items-center justify-center rounded-full border border-border/90 bg-surface/84 shadow-[var(--shadow-popover)] sm:h-[76px] sm:w-[76px] [@media(max-height:540px)]:h-[62px] [@media(max-height:540px)]:w-[62px] [@media(hover:hover)_and_(pointer:fine)]:hidden",
            !useCustom &&
              `bottom-[max(0.75rem,env(safe-area-inset-bottom))] [@media(max-height:540px)]:bottom-[max(0.5rem,env(safe-area-inset-bottom))] ${defaultStickSide}`,
          )}
        >
          <span
            ref={knobRef}
            aria-hidden="true"
            className="h-7 w-7 rounded-full border border-primary/40 bg-primary/88 shadow-sm will-change-transform sm:h-8 sm:w-8 [@media(max-height:540px)]:h-6 [@media(max-height:540px)]:w-6"
          />
          <Lock
            aria-hidden="true"
            className="pointer-events-none absolute top-1.5 right-1.5 h-2.5 w-2.5 text-muted-foreground/65"
          />
        </div>
      ) : (
        /* Floating Thumbstick Zone: touching anywhere in the movement corner centers the stick under thumb! */
        <div
          role="group"
          aria-label="Floating movement thumbstick zone"
          onPointerDown={handleFloatingPointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={cn(
            "absolute bottom-0 z-[19] h-[46%] w-[44%] touch-none [@media(hover:hover)_and_(pointer:fine)]:hidden",
            leftHanded ? "right-0" : "left-0",
          )}
        >
          <div
            ref={baseRef}
            style={
              useCustom
                ? {
                    left: `${Math.min(92, Math.max(8, leftHanded ? ((stickCoords.xPct - 56) / 44) * 100 : (stickCoords.xPct / 44) * 100))}%`,
                    top: `${Math.min(92, Math.max(8, ((stickCoords.yPct - 54) / 46) * 100))}%`,
                    opacity,
                    transform: `translate(-50%, -50%) scale(${scale})`,
                  }
                : { opacity, transform: `scale(${scale})` }
            }
            className={cn(
              "pointer-events-none absolute flex h-[70px] w-[70px] items-center justify-center rounded-full border border-dashed border-primary/60 bg-surface/72 shadow-[var(--shadow-popover)] will-change-transform sm:h-[76px] sm:w-[76px] [@media(max-height:540px)]:h-[62px] [@media(max-height:540px)]:w-[62px]",
              !useCustom &&
                `bottom-[max(0.75rem,env(safe-area-inset-bottom))] [@media(max-height:540px)]:bottom-[max(0.5rem,env(safe-area-inset-bottom))] ${defaultStickSide}`,
            )}
          >
            <span
              ref={knobRef}
              aria-hidden="true"
              className="h-7 w-7 rounded-full border border-primary/40 bg-primary/85 shadow-sm will-change-transform sm:h-8 sm:w-8 [@media(max-height:540px)]:h-6 [@media(max-height:540px)]:w-6"
            />
          </div>
        </div>
      )}

      {/* Tactile Jump Button (honors custom layout, scale, opacity, and handedness!) */}
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onJump();
        }}
        aria-label="Jump"
        style={jumpPosStyle}
        className={cn(
          "absolute z-20 flex h-11 w-11 touch-none items-center justify-center rounded-full border border-border/90 bg-surface/95 text-primary shadow-[var(--shadow-popover)] active:scale-95 [@media(max-height:540px)]:h-10 [@media(max-height:540px)]:w-10 [@media(hover:hover)_and_(pointer:fine)]:hidden",
          !useCustom &&
            `bottom-[max(0.75rem,env(safe-area-inset-bottom))] [@media(max-height:540px)]:bottom-[max(0.5rem,env(safe-area-inset-bottom))] ${defaultJumpSide}`,
        )}
      >
        <ArrowUp className="h-4.5 w-4.5" aria-hidden="true" />
      </button>
    </>
  );
});
