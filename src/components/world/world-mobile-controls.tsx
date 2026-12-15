"use client";

import { ArrowUp } from "lucide-react";
import { memo, useRef } from "react";

interface WorldMobileControlsProps {
  onMove: (dx: number, dy: number) => void;
  onJump: () => void;
}

const MAX_RADIUS = 24;

export const WorldMobileControls = memo(function WorldMobileControls({
  onMove,
  onJump,
}: WorldMobileControlsProps) {
  const knobRef = useRef<HTMLSpanElement | null>(null);
  const originRef = useRef<{ id: number; cx: number; cy: number } | null>(null);

  function setKnobTransform(kx: number, ky: number) {
    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${kx.toFixed(1)}px, ${ky.toFixed(1)}px, 0)`;
    }
  }

  function updateStick(clientX: number, clientY: number) {
    const origin = originRef.current;
    if (!origin) return;
    const rawX = clientX - origin.cx;
    const rawY = clientY - origin.cy;
    const dist = Math.hypot(rawX, rawY);
    const clamped = Math.min(MAX_RADIUS, dist);
    const nx = dist > 1 ? rawX / dist : 0;
    const ny = dist > 1 ? rawY / dist : 0;
    const kx = nx * clamped;
    const ky = ny * clamped;
    setKnobTransform(kx, ky);
    onMove(kx / MAX_RADIUS, ky / MAX_RADIUS);
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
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
    onMove(0, 0);
  }

  return (
    <>
      {/* Bottom-Left Compact Virtual Thumbstick (Zero-rerender direct transform!) */}
      <div
        role="group"
        aria-label="Movement thumbstick"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] z-20 flex h-[68px] w-[68px] touch-none items-center justify-center rounded-full border border-border/90 bg-surface/82 shadow-[var(--shadow-popover)] sm:h-[74px] sm:w-[74px] [@media(max-height:540px)]:bottom-[max(0.5rem,env(safe-area-inset-bottom))] [@media(max-height:540px)]:h-[60px] [@media(max-height:540px)]:w-[60px] [@media(hover:hover)_and_(pointer:fine)]:hidden"
      >
        <span
          ref={knobRef}
          aria-hidden="true"
          className="h-7 w-7 rounded-full border border-primary/40 bg-primary/85 shadow-sm will-change-transform sm:h-8 sm:w-8 [@media(max-height:540px)]:h-6 [@media(max-height:540px)]:w-6"
        />
      </div>

      {/* Bottom-Right Tactile Jump Button (Mobile & Touch Landscape) */}
      <button
        type="button"
        onPointerDown={(e) => {
          e.stopPropagation();
          onJump();
        }}
        aria-label="Jump"
        className="absolute right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 flex h-11 w-11 touch-none items-center justify-center rounded-full border border-border/90 bg-surface/95 text-primary shadow-[var(--shadow-popover)] active:scale-95 [@media(max-height:540px)]:bottom-[max(0.5rem,env(safe-area-inset-bottom))] [@media(max-height:540px)]:h-10 [@media(max-height:540px)]:w-10 [@media(hover:hover)_and_(pointer:fine)]:hidden"
      >
        <ArrowUp className="h-4.5 w-4.5" aria-hidden="true" />
      </button>
    </>
  );
});
