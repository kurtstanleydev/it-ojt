"use client";

import { Shield } from "lucide-react";
import { FpsHealthIcon, FpsWeaponIcon } from "@/components/world/fps/fps-icons";
import type { FpsLiveFrame, FpsWeaponSlot } from "@/lib/world/fps/fps-types";
import { getFpsWeaponSpec } from "@/lib/world/fps/fps-weapons";

interface FpsHudBottomBarProps {
  frame: FpsLiveFrame;
  reloadPct: number;
  magPct: number;
  isLowAmmo: boolean;
  onControlPatch: (patch: {
    throwHe?: boolean;
    throwFlash?: boolean;
    switchSlot?: FpsWeaponSlot;
  }) => void;
}

/** Bottom-left vitals (HP/Armor bars) & bottom-right Classic CS cash, 3-slot weapon hotbar, grenades & ammo bar. */
export function FpsHudBottomBar({
  frame,
  reloadPct,
  magPct,
  isLowAmmo,
  onControlPatch,
}: FpsHudBottomBarProps) {
  const { self } = frame;
  const spec = getFpsWeaponSpec(self.weapon);

  return (
    <>
      {/* Ultra-slim Mobile Bottom-Center Status Strip (leaves left/right thumb zones 100% open!) */}
      <div className="pointer-events-none absolute bottom-1.5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-zinc-950/65 px-3 py-1 font-mono text-[11px] sm:hidden">
        <span className={`inline-flex items-center gap-1 font-black tabular-nums ${self.hp <= 30 ? "text-rose-400" : "text-emerald-400"}`}>
          <FpsHealthIcon className="h-3 w-3" />
          {self.hp}
        </span>
        <span className="text-white/20">·</span>
        <span className="inline-flex items-center gap-0.5 font-bold tabular-nums text-sky-400">
          <FpsWeaponIcon weapon="armor" className="h-3 w-3" />
          {self.armor}
        </span>
        <span className="text-white/20">·</span>
        <span className="font-bold tabular-nums text-emerald-300">${self.money}</span>
        {!spec.isMelee && (
          <>
            <span className="text-white/20">·</span>
            <span className={`font-black tabular-nums ${isLowAmmo ? "text-amber-400" : "text-white"}`}>
              {self.reloadTimer > 0 ? `${Math.round(reloadPct * 100)}%` : `${self.ammoInMag}/${self.ammoReserve}`}
            </span>
          </>
        )}
      </div>

      {/* Desktop Swiss-Tactical Bottom Vitals + Hotbar + Ammo */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5 z-30 hidden items-end justify-between sm:flex">
      <div className="flex flex-col items-start gap-1">
        {self.spawnShieldTimer > 0 && self.alive && (
          <span className="inline-flex items-center gap-1 rounded border border-sky-400/50 bg-sky-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-300">
            <Shield className="h-3 w-3" />
            SHIELD {self.spawnShieldTimer.toFixed(1)}s
          </span>
        )}
        <div className="flex items-center gap-3 rounded-lg border border-white/15 bg-zinc-950/85 px-3 py-1.5 font-mono text-xs">
          <div className="flex items-center gap-1.5">
            <FpsHealthIcon className={`h-3.5 w-3.5 ${self.hp <= 30 ? "text-rose-400" : "text-emerald-400"}`} />
            <div className="flex flex-col">
              <span className={`text-sm font-black leading-none tabular-nums ${self.hp <= 30 ? "text-rose-400" : "text-emerald-400"}`}>
                {self.hp}
              </span>
              <div className="mt-0.5 h-1 w-10 overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full ${self.hp <= 30 ? "bg-rose-400" : "bg-emerald-400"}`}
                  style={{ width: `${Math.max(0, Math.min(100, self.hp))}%` }}
                />
              </div>
            </div>
          </div>
          <div className="h-5 w-px bg-white/15" />
          <div className="flex items-center gap-1.5">
            <FpsWeaponIcon weapon="armor" className="h-3.5 w-3.5 text-sky-400" />
            <div className="flex flex-col">
              <span className="text-sm font-black leading-none tabular-nums text-sky-400">{self.armor}</span>
              <div className="mt-0.5 h-1 w-10 overflow-hidden rounded-full bg-white/10">
                <div className="h-full bg-sky-400" style={{ width: `${Math.max(0, Math.min(100, self.armor))}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col items-end gap-1">
        <div className="hidden items-center gap-1.5 font-mono sm:flex">
          {self.moneyDeltaText && (
            <span className="rounded bg-emerald-500/25 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
              {self.moneyDeltaText}
            </span>
          )}
          <span className="rounded-md border border-emerald-400/35 bg-zinc-950/85 px-2.5 py-0.5 text-xs font-black tabular-nums text-emerald-400">
            ${self.money.toLocaleString()}
          </span>
        </div>

        {frame.scavengerText && (
          <span className="rounded border border-emerald-400/50 bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
            {frame.scavengerText}
          </span>
        )}

        {/* Desktop 3-Slot Weapon Hotbar + Grenades with SVG Icons */}
        <div className="pointer-events-auto hidden items-center gap-1 font-mono text-[10px] sm:flex">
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
                className={`flex items-center gap-1.5 rounded-md border px-2 py-1 transition ${
                  active
                    ? "border-amber-400 bg-amber-400/20 font-bold text-amber-200"
                    : "border-white/10 bg-zinc-950/75 text-zinc-400 hover:bg-zinc-900"
                }`}
              >
                <span className="text-[9px] opacity-70">{item.slot}</span>
                <FpsWeaponIcon weapon={item.id} className="h-3 w-7" />
              </button>
            );
          })}
          <button
            type="button"
            disabled={self.heGrenades <= 0}
            onClick={() => onControlPatch({ throwHe: true })}
            className="inline-flex items-center gap-1 rounded-md border border-orange-400/40 bg-zinc-950/80 px-2 py-1 text-orange-300 hover:bg-orange-500/20 disabled:opacity-35"
          >
            <FpsWeaponIcon weapon="hegrenade" className="h-3.5 w-3.5" />
            <span>G:{self.heGrenades}</span>
          </button>
          <button
            type="button"
            disabled={self.flashbangs <= 0}
            onClick={() => onControlPatch({ throwFlash: true })}
            className="inline-flex items-center gap-1 rounded-md border border-sky-400/40 bg-zinc-950/80 px-2 py-1 text-sky-300 hover:bg-sky-500/20 disabled:opacity-35"
          >
            <FpsWeaponIcon weapon="flashbang" className="h-3.5 w-3.5" />
            <span>F:{self.flashbangs}</span>
          </button>
        </div>

        <div className={`flex items-center gap-2.5 rounded-lg border bg-zinc-950/85 px-3 py-1.5 font-mono text-xs ${isLowAmmo ? "border-amber-400/60" : "border-white/15"}`}>
          <FpsWeaponIcon weapon={self.weapon} className="h-4 w-9 text-amber-300" />
          {!spec.isMelee ? (
            <div className="flex flex-col items-end">
              <span className={`text-sm font-black leading-none tabular-nums ${isLowAmmo ? "text-amber-400" : "text-white"}`}>
                {self.reloadTimer > 0 ? `RELOAD ${Math.round(reloadPct * 100)}%` : `${self.ammoInMag} / ${self.ammoReserve}`}
              </span>
              <div className="mt-0.5 h-1 w-14 overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full ${isLowAmmo ? "bg-amber-400" : "bg-zinc-200"}`}
                  style={{ width: `${self.reloadTimer > 0 ? reloadPct * 100 : magPct}%` }}
                />
              </div>
            </div>
          ) : (
            <span className="font-bold text-amber-300">{spec.shortName}</span>
          )}
        </div>
      </div>
    </div>
    </>
  );
}
