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

function ArmoryStatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between font-mono text-[10px] text-zinc-400">
        <span>{label}</span>
        <span className="tabular-nums text-zinc-100">{Math.round(value)}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full transition-all ${color}`}
          style={{ width: `${Math.max(8, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
}

/** Visual Armory Showcase: categorized SVG weapon cards + live stat inspection & sidearm toggle. */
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
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.3fr_1fr]">
      {/* Left: Categorized Primary + Sidearm Grid */}
      <div className="space-y-4">
        {PRIMARY_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1.5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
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
                    className={`group flex flex-col justify-between rounded-xl border p-2.5 text-left transition ${
                      selected
                        ? "border-amber-400 bg-amber-400/15 text-white shadow-sm"
                        : "border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25 hover:bg-white/[0.07]"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between font-mono text-[10px]">
                      <span className="font-bold">{wSpec.shortName}</span>
                      <span className="tabular-nums text-emerald-400">${price}</span>
                    </div>
                    <div className="my-2 flex h-9 items-center justify-center">
                      <FpsWeaponIcon
                        weapon={wid}
                        className={`h-7 w-20 transition ${
                          selected ? "text-amber-200" : "text-zinc-300 group-hover:text-white"
                        }`}
                      />
                    </div>
                    <div className="flex items-center justify-between font-mono text-[9px] text-zinc-400">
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
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            Starting Sidearm (Slot 2)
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
                  className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition ${
                    selected
                      ? "border-sky-400 bg-sky-400/15 text-white"
                      : "border-white/10 bg-white/[0.03] text-zinc-300 hover:bg-white/[0.07]"
                  }`}
                >
                  <div>
                    <p className="font-mono text-xs font-bold">{sSpec.name}</p>
                    <p className="font-mono text-[10px] text-zinc-400">
                      DMG {sSpec.damage} · {sSpec.magSize} rd mag
                    </p>
                  </div>
                  <FpsWeaponIcon weapon={sid} className="h-6 w-14 text-sky-200" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: Featured Weapon Inspection Showcase */}
      <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-black/45 p-4">
        <div>
          <div className="flex items-start justify-between gap-2 font-mono">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-amber-400">
                {spec.slot === 1 ? "Primary Weapon" : "Sidearm"}
              </p>
              <h3 className="text-base font-black text-white">{spec.name}</h3>
            </div>
            {catalog && (
              <span className="rounded-md border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-xs font-black tabular-nums text-emerald-300">
                ${catalog.price.toLocaleString()}
              </span>
            )}
          </div>

          <div className="my-4 flex h-28 items-center justify-center rounded-xl border border-white/10 bg-zinc-900/70 p-4">
            <FpsWeaponIcon weapon={inspected} className="h-16 w-48 text-amber-100" />
          </div>

          {catalog && (
            <p className="text-xs leading-relaxed text-zinc-300">{catalog.desc}</p>
          )}

          <div className="mt-4 space-y-2.5">
            <ArmoryStatBar
              label="Damage"
              value={Math.min(100, spec.damage * (spec.pellets > 1 ? 4.5 : 0.92))}
              color="bg-amber-400"
            />
            <ArmoryStatBar
              label="Fire Rate"
              value={Math.min(100, (1 / spec.fireIntervalSec) * 7.2)}
              color="bg-sky-400"
            />
            <ArmoryStatBar
              label="Accuracy"
              value={Math.max(18, 100 - spec.baseSpreadRad * 1400)}
              color="bg-emerald-400"
            />
            <ArmoryStatBar
              label="Mobility"
              value={spec.moveSpeedMult * 88}
              color="bg-violet-400"
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center font-mono text-[10px]">
          <div className="rounded-lg bg-white/5 py-1.5">
            <p className="text-zinc-400">MAGAZINE</p>
            <p className="font-bold text-white">{spec.magSize} / {spec.reserveAmmo}</p>
          </div>
          <div className="rounded-lg bg-white/5 py-1.5">
            <p className="text-zinc-400">KILL AWARD</p>
            <p className="font-bold text-emerald-400">+${killReward}</p>
          </div>
          <div className="rounded-lg bg-white/5 py-1.5">
            <p className="text-zinc-400">HEADSHOT</p>
            <p className="font-bold text-amber-300">{spec.headshotMult}×</p>
          </div>
        </div>
      </div>
    </div>
  );
}
