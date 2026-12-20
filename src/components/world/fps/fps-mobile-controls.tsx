"use client";

import { useRef, useState } from "react";
import { Crosshair, RefreshCw, Shield, ArrowUp } from "lucide-react";
import type {
  FpsControlSettings,
  FpsMobileSlotId,
  FpsWeaponSlot,
} from "@/lib/world/fps/fps-types";

interface FpsMobileControlsProps {
  settings: FpsControlSettings;
  editingLayout: boolean;
  onFinishEditLayout: () => void;
  onUpdateSlotOffset: (slotId: FpsMobileSlotId, dxPct: number, dyPct: number) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onControlPatch: (patch: {
    moveX?: number;
    moveZ?: number;
    fireHeld?: boolean;
    crouchHeld?: boolean;
    jump?: boolean;
    scope?: boolean;
    reload?: boolean;
    switchSlot?: FpsWeaponSlot;
    quickSwitch?: boolean;
  }) => void;
  crouching: boolean;
  scoped: boolean;
  weaponShortName: string;
}

const BASE_SLOTS: Readonly<Record<FpsMobileSlotId, { xPct: number; yPct: number }>> = {
  moveStick: { xPct: 14, yPct: 76 },
  fireBtn: { xPct: 86, yPct: 74 },
  scopeBtn: { xPct: 74, yPct: 60 },
  jumpBtn: { xPct: 89, yPct: 54 },
  crouchBtn: { xPct: 74, yPct: 82 },
  reloadBtn: { xPct: 63, yPct: 74 },
  weaponBtn: { xPct: 50, yPct: 86 },
};

function resolveSlot(
  id: FpsMobileSlotId,
  settings: FpsControlSettings,
): { xPct: number; yPct: number } {
  const base = BASE_SLOTS[id];
  const baseX = settings.leftHanded ? 100 - base.xPct : base.xPct;
  const off = settings.mobileLayout[id];
  return {
    xPct: Math.max(8, Math.min(92, baseX + (off?.dxPct ?? 0))),
    yPct: Math.max(18, Math.min(90, base.yPct + (off?.dyPct ?? 0))),
  };
}

export function FpsMobileControls({
  settings,
  editingLayout,
  onFinishEditLayout,
  onUpdateSlotOffset,
  onLookDelta,
  onControlPatch,
  crouching,
  scoped,
  weaponShortName,
}: FpsMobileControlsProps) {
  const lookPtrRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const firePtrRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const stickPtrRef = useRef<{ id: number; cx: number; cy: number } | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const dragSlotRef = useRef<{ id: FpsMobileSlotId; ptr: number; startX: number; startY: number; initDx: number; initDy: number } | null>(null);

  const scaleStyle = {
    transform: `translate(-50%, -50%) scale(${settings.buttonScale})`,
    opacity: editingLayout ? 1 : settings.controlOpacity,
  };

  const startSlotDrag = (slotId: FpsMobileSlotId, e: React.PointerEvent) => {
    if (!editingLayout) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const off = settings.mobileLayout[slotId] ?? { dxPct: 0, dyPct: 0 };
    dragSlotRef.current = {
      id: slotId,
      ptr: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      initDx: off.dxPct,
      initDy: off.dyPct,
    };
  };

  const moveSlotDrag = (e: React.PointerEvent) => {
    const d = dragSlotRef.current;
    if (!d || d.ptr !== e.pointerId) return;
    e.stopPropagation();
    const dxPct = d.initDx + ((e.clientX - d.startX) / Math.max(320, window.innerWidth)) * 100;
    const dyPct = d.initDy + ((e.clientY - d.startY) / Math.max(320, window.innerHeight)) * 100;
    onUpdateSlotOffset(d.id, dxPct, dyPct);
  };

  const endSlotDrag = (e: React.PointerEvent) => {
    if (dragSlotRef.current?.ptr === e.pointerId) {
      dragSlotRef.current = null;
    }
  };

  const slotPos = (id: FpsMobileSlotId) => {
    const { xPct, yPct } = resolveSlot(id, settings);
    return { left: `${xPct}%`, top: `${yPct}%`, ...scaleStyle };
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-[45] select-none touch-none">
      {/* Right-half look-drag pad (switches to left half when left-handed) */}
      {!editingLayout && (
        <div
          className={`pointer-events-auto absolute top-14 bottom-0 w-[56%] touch-none ${
            settings.leftHanded ? "left-0" : "right-0"
          }`}
          onPointerDown={(e) => {
            if (lookPtrRef.current) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            lookPtrRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            const p = lookPtrRef.current;
            if (!p || p.id !== e.pointerId) return;
            const dx = e.clientX - p.x;
            const dy = e.clientY - p.y;
            p.x = e.clientX;
            p.y = e.clientY;
            const mult = 0.0052 * settings.touchSensitivity;
            onLookDelta(-dx * mult, -dy * mult);
          }}
          onPointerUp={(e) => {
            if (lookPtrRef.current?.id === e.pointerId) lookPtrRef.current = null;
          }}
          onPointerCancel={(e) => {
            if (lookPtrRef.current?.id === e.pointerId) lookPtrRef.current = null;
          }}
        />
      )}

      {/* Edit-layout banner */}
      {editingLayout && (
        <div className="pointer-events-auto absolute top-14 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-full border border-amber-400/60 bg-zinc-950/95 px-4 py-2 text-xs text-white shadow-xl">
          <span>Drag any button to reposition</span>
          <button
            type="button"
            onClick={onFinishEditLayout}
            className="rounded-full bg-amber-500 px-3 py-1 font-bold text-zinc-950"
          >
            Done
          </button>
        </div>
      )}

      {/* Virtual Movement Stick */}
      <div
        style={slotPos("moveStick")}
        onPointerDown={(e) => {
          if (editingLayout) { startSlotDrag("moveStick", e); return; }
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          const rect = e.currentTarget.getBoundingClientRect();
          stickPtrRef.current = { id: e.pointerId, cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2 };
        }}
        onPointerMove={(e) => {
          if (editingLayout) { moveSlotDrag(e); return; }
          const s = stickPtrRef.current;
          if (!s || s.id !== e.pointerId) return;
          const maxR = 42;
          const dx = e.clientX - s.cx;
          const dy = e.clientY - s.cy;
          const dist = Math.hypot(dx, dy);
          const clamped = Math.min(maxR, dist);
          const nx = dist > 1 ? (dx / dist) * (clamped / maxR) : 0;
          const ny = dist > 1 ? (dy / dist) * (clamped / maxR) : 0;
          setKnob({ x: nx * maxR, y: ny * maxR });
          onControlPatch({ moveX: nx, moveZ: -ny });
        }}
        onPointerUp={(e) => {
          if (editingLayout) { endSlotDrag(e); return; }
          if (stickPtrRef.current?.id === e.pointerId) {
            stickPtrRef.current = null;
            setKnob({ x: 0, y: 0 });
            onControlPatch({ moveX: 0, moveZ: 0 });
          }
        }}
        onPointerCancel={(e) => {
          if (stickPtrRef.current?.id === e.pointerId) {
            stickPtrRef.current = null;
            setKnob({ x: 0, y: 0 });
            onControlPatch({ moveX: 0, moveZ: 0 });
          }
        }}
        className={`pointer-events-auto absolute flex h-28 w-28 items-center justify-center rounded-full border-2 bg-black/35 ${
          editingLayout ? "border-amber-400 border-dashed" : "border-white/25"
        }`}
      >
        <div
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
          className="h-11 w-11 rounded-full border border-white/40 bg-white/30 shadow"
        />
      </div>

      {/* FIRE Button (supports CODM-style drag-to-aim while firing!) */}
      <button
        type="button"
        style={slotPos("fireBtn")}
        onPointerDown={(e) => {
          if (editingLayout) { startSlotDrag("fireBtn", e); return; }
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          firePtrRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          onControlPatch({ fireHeld: true });
        }}
        onPointerMove={(e) => {
          if (editingLayout) { moveSlotDrag(e); return; }
          const fp = firePtrRef.current;
          if (!fp || fp.id !== e.pointerId) return;
          const dx = e.clientX - fp.x;
          const dy = e.clientY - fp.y;
          fp.x = e.clientX;
          fp.y = e.clientY;
          const mult = 0.0052 * settings.touchSensitivity;
          onLookDelta(-dx * mult, -dy * mult);
        }}
        onPointerUp={(e) => {
          if (editingLayout) { endSlotDrag(e); return; }
          if (firePtrRef.current?.id === e.pointerId) firePtrRef.current = null;
          onControlPatch({ fireHeld: false });
        }}
        onPointerCancel={() => {
          firePtrRef.current = null;
          onControlPatch({ fireHeld: false });
        }}
        aria-label="Fire weapon"
        className={`pointer-events-auto absolute flex h-16 w-16 items-center justify-center rounded-full border-2 bg-rose-600/80 text-white shadow-lg active:scale-95 ${
          editingLayout ? "border-amber-400 border-dashed" : "border-rose-300/70"
        }`}
      >
        <Crosshair className="h-7 w-7" />
      </button>

      {/* SCOPE / ADS Button */}
      <button
        type="button"
        style={slotPos("scopeBtn")}
        onPointerDown={(e) => {
          if (editingLayout) { startSlotDrag("scopeBtn", e); return; }
          e.stopPropagation();
          onControlPatch({ scope: true });
        }}
        onPointerMove={moveSlotDrag}
        onPointerUp={endSlotDrag}
        aria-label="Toggle scope"
        className={`pointer-events-auto absolute flex h-12 w-12 items-center justify-center rounded-full border text-[10px] font-bold text-white shadow ${
          scoped ? "border-amber-400 bg-amber-500/75 text-zinc-950" : "border-white/30 bg-black/55"
        }`}
      >
        ADS
      </button>

      {/* JUMP Button */}
      <button
        type="button"
        style={slotPos("jumpBtn")}
        onPointerDown={(e) => {
          if (editingLayout) { startSlotDrag("jumpBtn", e); return; }
          e.stopPropagation();
          onControlPatch({ jump: true });
        }}
        onPointerMove={moveSlotDrag}
        onPointerUp={endSlotDrag}
        aria-label="Jump"
        className="pointer-events-auto absolute flex h-12 w-12 items-center justify-center rounded-full border border-white/30 bg-black/55 text-white shadow active:scale-95"
      >
        <ArrowUp className="h-5 w-5" />
      </button>

      {/* CROUCH Toggle Button */}
      <button
        type="button"
        style={slotPos("crouchBtn")}
        onPointerDown={(e) => {
          if (editingLayout) { startSlotDrag("crouchBtn", e); return; }
          e.stopPropagation();
          onControlPatch({ crouchHeld: !crouching });
        }}
        onPointerMove={moveSlotDrag}
        onPointerUp={endSlotDrag}
        aria-label="Toggle crouch"
        className={`pointer-events-auto absolute flex h-11 w-11 items-center justify-center rounded-full border text-white shadow ${
          crouching ? "border-sky-400 bg-sky-500/70" : "border-white/30 bg-black/55"
        }`}
      >
        <Shield className="h-4 w-4" />
      </button>

      {/* RELOAD Button */}
      <button
        type="button"
        style={slotPos("reloadBtn")}
        onPointerDown={(e) => {
          if (editingLayout) { startSlotDrag("reloadBtn", e); return; }
          e.stopPropagation();
          onControlPatch({ reload: true });
        }}
        onPointerMove={moveSlotDrag}
        onPointerUp={endSlotDrag}
        aria-label="Reload weapon"
        className="pointer-events-auto absolute flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-black/55 text-white shadow active:scale-95"
      >
        <RefreshCw className="h-4 w-4" />
      </button>

      {/* Quick Weapon Cycle Pill */}
      <button
        type="button"
        style={slotPos("weaponBtn")}
        onPointerDown={(e) => {
          if (editingLayout) { startSlotDrag("weaponBtn", e); return; }
          e.stopPropagation();
          onControlPatch({ quickSwitch: true });
        }}
        onPointerMove={moveSlotDrag}
        onPointerUp={endSlotDrag}
        className="pointer-events-auto absolute flex h-9 items-center gap-1.5 rounded-full border border-white/30 bg-black/65 px-3 font-mono text-[11px] font-bold text-amber-300 shadow"
      >
        {weaponShortName} ⇄
      </button>
    </div>
  );
}
