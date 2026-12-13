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
      {/* Bottom-Left Compact Virtual Thumbstick (Mobile Only) */}
      <div
        role="group"
        aria-label="Movement thumbstick"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="absolute bottom-3 left-3 z-20 flex h-[74px] w-[74px] touch-none items-center justify-center rounded-full border border-border/90 bg-surface/80 shadow-[var(--shadow-popover)] md:hidden"
      >
        <span
          aria-hidden="true"
          style={{
            transform: `translate3d(${knob.x.toFixed(1)}px, ${knob.y.toFixed(1)}px, 0)`,
          }}
          className="h-8 w-8 rounded-full border border-primary/40 bg-primary/85 shadow-sm"
        />
      </div>

      {/* Bottom-Right Tactile Jump Button (Mobile Only) */}
      <button
        type="button"
        onPointerDown={(e) => {
          e.stopPropagation();
          onJump();
        }}
        aria-label="Jump"
        className="absolute right-3 bottom-3 z-20 flex h-11 w-11 touch-none items-center justify-center rounded-full border border-border/90 bg-surface/95 text-primary shadow-[var(--shadow-popover)] active:scale-95 md:hidden"
      >
        <ArrowUp className="h-4.5 w-4.5" aria-hidden="true" />
      </button>
    </>
  );
}
