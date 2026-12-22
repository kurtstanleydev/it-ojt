"use client";

import { Shield } from "lucide-react";
import { FpsHealthIcon, FpsWeaponIcon } from "@/components/world/fps/fps-icons";
import type { FpsLiveFrame, FpsWeaponSlot } from "@/lib/world/fps/fps-types";
import { getFpsWeaponSpec } from "@/lib/world/fps/fps-weapons";

interface FpsHudBottomBarProps {
  frame: FpsLiveFrame;
  isTouchDevice: boolean;
  reloadPct: number;
  magPct: number;
  isLowAmmo: boolean;
  onControlPatch: (patch: {
    throwHe?: boolean;
    throwFlash?: boolean;
    switchSlot?: FpsWeaponSlot;
  }) => void;
}

/**
 * Clean CS2-inspired bottom HUD:
 * - Mobile: single ultra-slim safe-area bottom-center status strip.
 * - Desktop: borderless typographic vitals (bottom-left) & inline weapon/ammo cluster (bottom-right).
 */
export function FpsHudBottomBar({
  frame,
  isTouchDevice,
  reloadPct,
  magPct,
  isLowAmmo,
  onControlPatch,
}: FpsHudBottomBarProps) {
  const { self } = frame;
  const spec = getFpsWeaponSpec(self.weapon);

  if (isTouchDevice) {
    return (
      <div className="pointer-events-none absolute bottom-[max(0.25rem,env(safe-area-inset-bottom))] left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded bg-[#0B0D10]/65 px-2.5 py-0.5 font-mono text-[10.5px]">
        <span className={`inline-flex items-center gap-1 font-bold tabular-nums ${self.hp <= 30 ? "text-rose-400" : "text-white"}`}>
          <FpsHealthIcon className={`h-2.5 w-2.5 ${self.hp <= 30 ? "text-rose-400" : "text-emerald-400"}`} />
          {self.hp}
        </span>
        <span className="text-white/20">|</span>
        <span className="inline-flex items-center gap-0.5 font-semibold tabular-nums text-zinc-300">
          <FpsWeaponIcon weapon="armor" className="h-2.5 w-2.5 text-zinc-400" />
          {self.armor}
        </span>
        <span className="text-white/20">|</span>
        <span className="font-bold tabular-nums text-emerald-400">${self.money}</span>
        {!spec.isMelee && (
          <>
            <span className="text-white/20">|</span>
            <span className={`font-bold tabular-nums ${isLowAmmo ? "text-amber-400" : "text-white"}`}>
              {self.reloadTimer > 0 ? `${Math.round(reloadPct * 100)}%` : `${self.ammoInMag}/${self.ammoReserve}`}
            </span>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-end justify-between bg-gradient-to-t from-black/55 via-black/15 to-transparent px-5 pb-3.5 pt-8">
      {/* Bottom-Left: Cash + Typographic HP & Armor */}
      <div className="flex flex-col items-start gap-1.5 font-mono">
        {self.spawnShieldTimer > 0 && self.alive && (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
            <Shield className="h-3 w-3" />
            Shield {self.spawnShieldTimer.toFixed(1)}s
          </span>
        )}
        <div className="flex items-center gap-2 text-xs">
          <span className="font-bold tabular-nums text-emerald-400">
            ${self.money.toLocaleString()}
          </span>
          {self.moneyDeltaText && (
            <span className="text-[10px] font-semibold text-emerald-300/90">
              {self.moneyDeltaText}
            </span>
          )}
        </div>

        <div className="flex items-end gap-5">
          {/* HP */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <FpsHealthIcon className={`h-3.5 w-3.5 ${self.hp <= 30 ? "text-rose-400" : "text-zinc-300"}`} />
              <span className={`text-2xl font-black leading-none tracking-tight tabular-nums ${self.hp <= 30 ? "text-rose-400" : "text-white"}`}>
                {self.hp}
              </span>
            </div>
            <div className="h-[3px] w-16 overflow-hidden bg-white/15">
              <div
                className={`h-full transition-all duration-150 ${self.hp <= 30 ? "bg-rose-500" : "bg-white"}`}
                style={{ width: `${Math.max(0, Math.min(100, self.hp))}%` }}
              />
            </div>
          </div>

          <div className="h-7 w-px bg-white/15" />

          {/* Armor */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <FpsWeaponIcon weapon="armor" className="h-3.5 w-3.5 text-zinc-400" />
              <span className="text-lg font-bold leading-none tabular-nums text-zinc-200">
                {self.armor}
              </span>
            </div>
            <div className="h-[3px] w-12 overflow-hidden bg-white/15">
              <div
                className="h-full bg-zinc-300 transition-all duration-150"
                style={{ width: `${Math.max(0, Math.min(100, self.armor))}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom-Right: Inline Weapon Slots + Clean Ammo Readout */}
      <div className="flex flex-col items-end gap-1.5 font-mono">
        {frame.scavengerText && (
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
            {frame.scavengerText}
          </span>
        )}

        {/* Minimal Inline Hotbar */}
        <div className="pointer-events-auto flex items-center gap-2 text-[10px]">
          {(
            [
              { slot: 1 as const, id: self.loadout.primary },
              { slot: 2 as const, id: self.loadout.secondary },
              { slot: 3 as const, id: "knife" as const },
            ]
          ).map((item) => {
            const active = self.weapon === item.id;
            return (
              <button
                key={item.slot}
                type="button"
                onClick={() => onControlPatch({ switchSlot: item.slot })}
                className={`flex items-center gap-1 border-b-2 px-1 py-0.5 transition ${
                  active
                    ? "border-amber-400 text-white"
                    : "border-transparent text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <span className="text-[9px] opacity-60">{item.slot}</span>
                <FpsWeaponIcon weapon={item.id} className="h-3 w-6" />
              </button>
            );
          })}
          <span className="h-3 w-px bg-white/15" />
          <button
            type="button"
            disabled={self.heGrenades <= 0}
            onClick={() => onControlPatch({ throwHe: true })}
            className="inline-flex items-center gap-0.5 text-zinc-300 transition hover:text-amber-300 disabled:opacity-30"
          >
            <FpsWeaponIcon weapon="hegrenade" className="h-3 w-3" />
            <span className="tabular-nums">{self.heGrenades}</span>
          </button>
          <button
            type="button"
            disabled={self.flashbangs <= 0}
            onClick={() => onControlPatch({ throwFlash: true })}
            className="inline-flex items-center gap-0.5 text-zinc-300 transition hover:text-white disabled:opacity-30"
          >
            <FpsWeaponIcon weapon="flashbang" className="h-3 w-3" />
            <span className="tabular-nums">{self.flashbangs}</span>
          </button>
        </div>

        {/* Active Weapon + Bold Ammo Readout */}
        <div className="flex items-end gap-3">
          <FpsWeaponIcon weapon={self.weapon} className="mb-1 h-4 w-10 text-zinc-300" />
          {!spec.isMelee ? (
            <div className="flex flex-col items-end gap-1">
              {self.reloadTimer > 0 ? (
                <span className="text-sm font-bold uppercase tracking-wider text-amber-400 tabular-nums">
                  Reload {Math.round(reloadPct * 100)}%
                </span>
              ) : (
                <div className="flex items-baseline gap-1 leading-none">
                  <span className={`text-2xl font-black tracking-tight tabular-nums ${isLowAmmo ? "text-amber-400" : "text-white"}`}>
                    {self.ammoInMag}
                  </span>
                  <span className="text-xs font-medium text-zinc-400 tabular-nums">
                    / {self.ammoReserve}
                  </span>
                </div>
              )}
              <div className="h-[3px] w-20 overflow-hidden bg-white/15">
                <div
                  className={`h-full transition-all duration-100 ${isLowAmmo ? "bg-amber-400" : "bg-white"}`}
                  style={{ width: `${self.reloadTimer > 0 ? reloadPct * 100 : magPct}%` }}
                />
              </div>
            </div>
          ) : (
            <span className="text-sm font-bold uppercase tracking-wider text-amber-300">
              {spec.shortName}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
