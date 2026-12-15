"use client";

import { ArrowUp } from "lucide-react";
import { useRef, useState } from "react";

interface WorldMobileControlsProps {
  onMove: (dx: number, dy: number) => void;
  onJump: () => void;
}

const MAX_RADIUS = 24;

export function WorldMobileControls({
  onMove,
  onJump,
}: WorldMobileControlsProps) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const originRef = useRef<{ id: number; cx: number; cy: number } | null>(null);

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
    setKnob({ x: kx, y: ky });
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
    event.currentTarget.setPointerCapture(event.pointerId);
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
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  }

  return (
    <>
      {/* Bottom-Left Compact Virtual Thumbstick (Mobile & Touch Landscape) */}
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
          aria-hidden="true"
          style={{
            transform: `translate3d(${knob.x.toFixed(1)}px, ${knob.y.toFixed(1)}px, 0)`,
          }}
          className="h-7 w-7 rounded-full border border-primary/40 bg-primary/85 shadow-sm sm:h-8 sm:w-8 [@media(max-height:540px)]:h-6 [@media(max-height:540px)]:w-6"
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
}
