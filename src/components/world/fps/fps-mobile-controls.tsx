"use client";

import { useEffect, useRef, useState } from "react";
import {
  FpsCrouchIcon,
  FpsFireIcon,
  FpsJumpIcon,
  FpsReloadIcon,
  FpsScopeIcon,
  FpsSprintIcon,
  FpsWeaponIcon,
} from "@/components/world/fps/fps-icons";
import type {
  FpsControlSettings,
  FpsMobileSlotId,
  FpsWeaponId,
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
    sprintHeld?: boolean;
    jump?: boolean;
    scope?: boolean;
    reload?: boolean;
    throwHe?: boolean;
    throwFlash?: boolean;
    switchSlot?: FpsWeaponSlot;
    quickSwitch?: boolean;
  }) => void;
  crouching: boolean;
  sprinting: boolean;
  scoped: boolean;
  weaponId: FpsWeaponId;
  weaponShortName: string;
  heGrenades: number;
  flashbangs: number;
}

const BASE_SLOTS: Readonly<Record<FpsMobileSlotId, { xPct: number; yPct: number }>> = {
  moveStick: { xPct: 14, yPct: 73 },
  fireBtn: { xPct: 87, yPct: 68 },
  scopeBtn: { xPct: 76, yPct: 53 },
  jumpBtn: { xPct: 89, yPct: 44 },
  crouchBtn: { xPct: 76, yPct: 79 },
  reloadBtn: { xPct: 66, yPct: 70 },
  weaponBtn: { xPct: 50, yPct: 79 },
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
    yPct: Math.max(18, Math.min(89, base.yPct + (off?.dyPct ?? 0))),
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
  sprinting,
  scoped,
  weaponId,
  weaponShortName,
  heGrenades,
  flashbangs,
}: FpsMobileControlsProps) {
  const lookPtrRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const firePtrRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const stickPtrRef = useRef<{ id: number; cx: number; cy: number } | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const dragSlotRef = useRef<{ id: FpsMobileSlotId; ptr: number; startX: number; startY: number; initDx: number; initDy: number } | null>(null);

  // Global pointerup/pointercancel safety net: prevents OS 3+ finger gesture interception from permanently locking look/fire/stick!
  useEffect(() => {
    const onGlobalPointerEnd = (e: PointerEvent) => {
      if (lookPtrRef.current?.id === e.pointerId) lookPtrRef.current = null;
      if (firePtrRef.current?.id === e.pointerId) {
        firePtrRef.current = null;
        onControlPatch({ fireHeld: false });
      }
      if (stickPtrRef.current?.id === e.pointerId) {
        stickPtrRef.current = null;
        setKnob({ x: 0, y: 0 });
        onControlPatch({ moveX: 0, moveZ: 0 });
      }
    };
    window.addEventListener("pointerup", onGlobalPointerEnd);
    window.addEventListener("pointercancel", onGlobalPointerEnd);
    return () => {
      window.removeEventListener("pointerup", onGlobalPointerEnd);
      window.removeEventListener("pointercancel", onGlobalPointerEnd);
    };
  }, [onControlPatch]);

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

  const stickSlot = resolveSlot("moveStick", settings);

  return (
    <div className="pointer-events-none absolute inset-0 z-[45] select-none touch-none">
      {/* Right-half look-drag pad (switches to left half when left-handed) */}
      {!editingLayout && (
        <div
          className={`pointer-events-auto absolute top-14 bottom-0 w-[56%] touch-none ${
            settings.leftHanded ? "left-0" : "right-0"
          }`}
          onPointerDown={(e) => {
            e.preventDefault();
            if (lookPtrRef.current) return;
            try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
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
        <div className="pointer-events-auto absolute left-1/2 top-14 z-20 flex -translate-x-1/2 items-center gap-3 rounded-full border border-amber-400/60 bg-zinc-950/95 px-4 py-2 text-xs text-white shadow-xl">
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

      {/* Compact Sprint Toggle offset above-right of Movement Stick (clear of Radar & Buy Cart) */}
      {!editingLayout && (
        <button
          type="button"
          style={{
            left: `${settings.leftHanded ? Math.max(10, stickSlot.xPct - 10) : Math.min(90, stickSlot.xPct + 10)}%`,
            top: `${Math.max(24, stickSlot.yPct - 20)}%`,
            ...scaleStyle,
          }}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onControlPatch({ sprintHeld: !sprinting });
          }}
          aria-label="Toggle sprint"
          className={`pointer-events-auto absolute flex h-8 w-8 items-center justify-center rounded-full border transition active:scale-95 ${
            sprinting
              ? "border-amber-400 bg-amber-500/75 text-zinc-950"
              : "border-white/25 bg-[#0B0D10]/35 text-white"
          }`}
        >
          <FpsSprintIcon className="h-3.5 w-3.5" />
        </button>
      )}

      {/* Virtual Movement Stick */}
      <div
        style={slotPos("moveStick")}
        onPointerDown={(e) => {
          if (editingLayout) { startSlotDrag("moveStick", e); return; }
          e.preventDefault();
          e.stopPropagation();
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
          const rect = e.currentTarget.getBoundingClientRect();
          stickPtrRef.current = { id: e.pointerId, cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2 };
        }}
        onPointerMove={(e) => {
          if (editingLayout) { moveSlotDrag(e); return; }
          const s = stickPtrRef.current;
          if (!s || s.id !== e.pointerId) return;
          const maxR = 40;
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
        className={`pointer-events-auto absolute flex h-22 w-22 items-center justify-center rounded-full border bg-black/15 ${
          editingLayout ? "border-amber-400 border-dashed" : "border-white/30"
        }`}
      >
        <div
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
          className="h-9 w-9 rounded-full border border-white/50 bg-white/20"
        />
      </div>

      {/* FIRE Button (CODM-style drag-to-aim while firing!) */}
      <button
        type="button"
        style={slotPos("fireBtn")}
        onPointerDown={(e) => {
          if (editingLayout) { startSlotDrag("fireBtn", e); return; }
          e.preventDefault();
          e.stopPropagation();
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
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
          if (firePtrRef.current?.id === e.pointerId) {
            firePtrRef.current = null;
            onControlPatch({ fireHeld: false });
          }
        }}
        onPointerCancel={(e) => {
          if (firePtrRef.current?.id === e.pointerId) {
            firePtrRef.current = null;
            onControlPatch({ fireHeld: false });
          }
        }}
        aria-label="Fire weapon"
        className={`pointer-events-auto absolute flex h-14 w-14 items-center justify-center rounded-full border-2 bg-rose-600/45 text-white active:scale-95 ${
          editingLayout ? "border-amber-400 border-dashed" : "border-rose-300/80"
        }`}
      >
        <FpsFireIcon className="h-7 w-7" />
      </button>

      {/* SCOPE / ADS Button */}
      <button
        type="button"
        style={slotPos("scopeBtn")}
        onPointerDown={(e) => {
          if (editingLayout) { startSlotDrag("scopeBtn", e); return; }
          e.preventDefault();
          e.stopPropagation();
          onControlPatch({ scope: true });
        }}
        onPointerMove={moveSlotDrag}
        onPointerUp={endSlotDrag}
        aria-label="Toggle scope"
        className={`pointer-events-auto absolute flex h-10 w-10 items-center justify-center rounded-full border active:scale-95 ${
          scoped ? "border-amber-400 bg-amber-500/65 text-zinc-950" : "border-white/30 bg-black/25 text-white"
        }`}
      >
        <FpsScopeIcon className="h-4 w-4" />
      </button>

      {/* JUMP Button */}
      <button
        type="button"
        style={slotPos("jumpBtn")}
        onPointerDown={(e) => {
          if (editingLayout) { startSlotDrag("jumpBtn", e); return; }
          e.preventDefault();
          e.stopPropagation();
          onControlPatch({ jump: true });
        }}
        onPointerMove={moveSlotDrag}
        onPointerUp={endSlotDrag}
        aria-label="Jump"
        className="pointer-events-auto absolute flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-black/25 text-white active:scale-95"
      >
        <FpsJumpIcon className="h-4 w-4" />
      </button>

      {/* CROUCH Toggle Button */}
      <button
        type="button"
        style={slotPos("crouchBtn")}
        onPointerDown={(e) => {
          if (editingLayout) { startSlotDrag("crouchBtn", e); return; }
          e.preventDefault();
          e.stopPropagation();
          onControlPatch({ crouchHeld: !crouching });
        }}
        onPointerMove={moveSlotDrag}
        onPointerUp={endSlotDrag}
        aria-label="Toggle crouch"
        className={`pointer-events-auto absolute flex h-9 w-9 items-center justify-center rounded-full border active:scale-95 ${
          crouching ? "border-sky-400 bg-sky-500/65 text-zinc-950" : "border-white/30 bg-black/25 text-white"
        }`}
      >
        <FpsCrouchIcon className="h-4 w-4" />
      </button>

      {/* RELOAD Button */}
      <button
        type="button"
        style={slotPos("reloadBtn")}
        onPointerDown={(e) => {
          if (editingLayout) { startSlotDrag("reloadBtn", e); return; }
          e.preventDefault();
          e.stopPropagation();
          onControlPatch({ reload: true });
        }}
        onPointerMove={moveSlotDrag}
        onPointerUp={endSlotDrag}
        aria-label="Reload weapon"
        className="pointer-events-auto absolute flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-black/25 text-white active:scale-95"
      >
        <FpsReloadIcon className="h-4 w-4" />
      </button>

      {/* Compact Weapon Cycle + Grenade Strip (ghost translucent Standoff 2 style) */}
      <div
        style={slotPos("weaponBtn")}
        className="pointer-events-auto absolute flex items-center gap-1"
      >
        <button
          type="button"
          onPointerDown={(e) => {
            if (editingLayout) { startSlotDrag("weaponBtn", e); return; }
            e.stopPropagation();
            onControlPatch({ quickSwitch: true });
          }}
          onPointerMove={moveSlotDrag}
          onPointerUp={endSlotDrag}
          aria-label="Switch weapon"
          className="flex h-8 items-center gap-1 rounded-full border border-white/30 bg-black/35 px-2.5 font-mono text-[10px] font-bold text-amber-200 active:scale-95"
        >
          <FpsWeaponIcon weapon={weaponId} className="h-3.5 w-7 text-amber-200" />
          <span>{weaponShortName}</span>
        </button>

        {!editingLayout && heGrenades > 0 && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onControlPatch({ throwHe: true });
            }}
            aria-label="Throw HE Grenade"
            className="flex h-8 items-center gap-1 rounded-full border border-orange-400/50 bg-black/35 px-2 font-mono text-[10px] font-bold text-orange-300 active:scale-95"
          >
            <FpsWeaponIcon weapon="hegrenade" className="h-3.5 w-3.5" />
            <span>{heGrenades}</span>
          </button>
        )}

        {!editingLayout && flashbangs > 0 && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onControlPatch({ throwFlash: true });
            }}
            aria-label="Throw Flashbang"
            className="flex h-8 items-center gap-1 rounded-full border border-sky-400/50 bg-black/35 px-2 font-mono text-[10px] font-bold text-sky-300 active:scale-95"
          >
            <FpsWeaponIcon weapon="flashbang" className="h-3.5 w-3.5" />
            <span>{flashbangs}</span>
          </button>
        )}
      </div>
    </div>
  );
}
