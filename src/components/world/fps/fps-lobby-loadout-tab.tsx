"use client";

import { useState } from "react";
import { FpsWeaponIcon } from "@/components/world/fps/fps-icons";
import { FPS_BUY_CATALOG, getKillCashReward } from "@/lib/world/fps/fps-economy";
import type {
  FpsPrimaryWeaponId,
  FpsSecondaryWeaponId,
  FpsWeaponId,
} from "@/lib/world/fps/fps-types";
import { getFpsWeaponSpec } from "@/lib/world/fps/fps-weapons";

interface FpsLobbyLoadoutTabProps {
  primary: FpsPrimaryWeaponId;
  secondary: FpsSecondaryWeaponId;
  onSelectPrimary: (id: FpsPrimaryWeaponId) => void;
  onSelectSecondary: (id: FpsSecondaryWeaponId) => void;
}

const PRIMARY_GROUPS: ReadonlyArray<{
  label: string;
  weapons: readonly FpsPrimaryWeaponId[];
}> = [
  { label: "Rifles", weapons: ["ak47", "m4a1", "famas"] },
  { label: "Snipers", weapons: ["awp", "scout"] },
  { label: "SMGs & Shotgun", weapons: ["mp5", "p90", "shotgun"] },
];

const SIDEARMS: readonly FpsSecondaryWeaponId[] = ["deagle", "usp"];

function ArmoryStatBar({ label, value, accent = false }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between font-mono text-[10px] text-zinc-400">
        <span>{label}</span>
        <span className="tabular-nums text-zinc-200">{Math.round(value)}</span>
      </div>
      <div className="h-1 w-full overflow-hidden bg-white/10">
        <div
          className={`h-full transition-all ${accent ? "bg-amber-400" : "bg-zinc-200"}`}
          style={{ width: `${Math.max(8, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
}

/** Visual Armory Showcase: disciplined matte grid + live spec readout. */
export function FpsLobbyLoadoutTab({
  primary,
  secondary,
  onSelectPrimary,
  onSelectSecondary,
}: FpsLobbyLoadoutTabProps) {
  const [inspected, setInspected] = useState<FpsWeaponId>(primary);
  const spec = getFpsWeaponSpec(inspected);
  const catalog = FPS_BUY_CATALOG.find((e) => e.id === inspected);
  const killReward = getKillCashReward(inspected, false);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_1fr] lg:gap-8 [@media(max-height:520px)]:grid-cols-[1.3fr_1fr] [@media(max-height:520px)]:gap-4">
      {/* Left: Categorized Primary + Sidearm Grid */}
      <div className="min-w-0 space-y-4 [@media(max-height:520px)]:space-y-3">
        {PRIMARY_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1.5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
              {group.label}
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {group.weapons.map((wid) => {
                const wSpec = getFpsWeaponSpec(wid);
                const selected = primary === wid;
                const price = FPS_BUY_CATALOG.find((e) => e.id === wid)?.price ?? 0;
                return (
                  <button
                    key={wid}
                    type="button"
                    onMouseEnter={() => setInspected(wid)}
                    onClick={() => {
                      onSelectPrimary(wid);
                      setInspected(wid);
                    }}
                    className={`group flex min-w-0 touch-manipulation flex-col justify-between rounded-md border p-2 text-left transition sm:p-2.5 ${
                      selected
                        ? "border-amber-400 bg-amber-400/10 text-white"
                        : "border-white/10 bg-white/[0.02] text-zinc-300 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.05]"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1 font-mono text-[10px]">
                      <span className="truncate font-semibold">{wSpec.shortName}</span>
                      <span className="shrink-0 tabular-nums text-emerald-400">${price}</span>
                    </div>
                    <div className="my-1.5 flex h-7 items-center justify-center sm:my-2 sm:h-8">
                      <FpsWeaponIcon
                        weapon={wid}
                        className={`h-5 w-14 transition sm:h-6 sm:w-18 ${
                          selected ? "text-white" : "text-zinc-400 group-hover:text-zinc-100"
                        }`}
                      />
                    </div>
                    <div className="flex items-center justify-between font-mono text-[9px] text-zinc-500">
                      <span>DMG {wSpec.damage}{wSpec.pellets > 1 ? `×${wSpec.pellets}` : ""}</span>
                      <span>{wSpec.magSize}/{wSpec.reserveAmmo}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {/* Sidearm Selector */}
        <div className="space-y-1.5 border-t border-white/10 pt-3">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            Sidearm (Slot 2)
          </p>
          <div className="grid grid-cols-2 gap-2">
            {SIDEARMS.map((sid) => {
              const sSpec = getFpsWeaponSpec(sid);
              const selected = secondary === sid;
              return (
                <button
                  key={sid}
                  type="button"
                  onMouseEnter={() => setInspected(sid)}
                  onClick={() => {
                    onSelectSecondary(sid);
                    setInspected(sid);
                  }}
                  className={`flex items-center justify-between rounded-md border px-3 py-2 text-left transition ${
                    selected
                      ? "border-amber-400 bg-amber-400/10 text-white"
                      : "border-white/10 bg-white/[0.02] text-zinc-300 hover:border-white/25 hover:bg-white/[0.05]"
                  }`}
                >
                  <div>
                    <p className="font-mono text-xs font-semibold">{sSpec.name}</p>
                    <p className="font-mono text-[10px] text-zinc-500">
                      DMG {sSpec.damage} · {sSpec.magSize} rd
                    </p>
                  </div>
                  <FpsWeaponIcon weapon={sid} className="h-5 w-12 text-zinc-200" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: Weapon Spec Sheet (no nested card wall) */}
      <div className="flex min-w-0 flex-col justify-between border-t border-white/10 pt-4 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0 [@media(max-height:520px)]:border-l [@media(max-height:520px)]:border-t-0 [@media(max-height:520px)]:pl-4 [@media(max-height:520px)]:pt-0">
        <div>
          <div className="flex items-start justify-between gap-2 font-mono">
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-amber-400">
                {spec.slot === 1 ? "Primary" : "Sidearm"}
              </p>
              <h3 className="mt-0.5 text-base font-bold text-white">{spec.name}</h3>
            </div>
            {catalog && (
              <span className="font-mono text-sm font-bold tabular-nums text-emerald-400">
                ${catalog.price.toLocaleString()}
              </span>
            )}
          </div>

          <div className="my-3 flex h-18 items-center justify-center rounded-md border border-white/10 bg-white/[0.02] p-3 sm:my-4 sm:h-24 sm:p-4">
            <FpsWeaponIcon weapon={inspected} className="h-11 w-36 text-zinc-100 sm:h-14 sm:w-44" />
          </div>

          {catalog && (
            <p className="text-xs leading-relaxed text-zinc-400">{catalog.desc}</p>
          )}

          <div className="mt-4 space-y-2.5">
            <ArmoryStatBar
              label="Damage"
              value={Math.min(100, spec.damage * (spec.pellets > 1 ? 4.5 : 0.92))}
              accent
            />
            <ArmoryStatBar
              label="Fire Rate"
              value={Math.min(100, (1 / spec.fireIntervalSec) * 7.2)}
            />
            <ArmoryStatBar
              label="Accuracy"
              value={Math.max(18, 100 - spec.baseSpreadRad * 1400)}
            />
            <ArmoryStatBar
              label="Mobility"
              value={spec.moveSpeedMult * 88}
            />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/10 pt-3 font-mono text-[10px]">
          <div>
            <p className="text-zinc-500">MAG</p>
            <p className="mt-0.5 font-semibold text-white">{spec.magSize}/{spec.reserveAmmo}</p>
          </div>
          <div>
            <p className="text-zinc-500">KILL AWARD</p>
            <p className="mt-0.5 font-semibold text-emerald-400">+${killReward}</p>
          </div>
          <div>
            <p className="text-zinc-500">HEADSHOT</p>
            <p className="mt-0.5 font-semibold text-amber-400">{spec.headshotMult}×</p>
          </div>
        </div>
      </div>
    </div>
  );
}
