"use client";

import { Play } from "lucide-react";
import { useMemo, useState } from "react";
import {
  GameLauncherDialog,
  GameSegmentedControl,
  GameSettingRow,
} from "@/components/world/world-game-launcher";
import { GAME_THEME_SPECS } from "@/components/world/world-game-themes";
import { cn } from "@/lib/utils";
import { getWorldUiFxProfile } from "@/lib/world/graphics-profile";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import {
  GP_BOOST_PADS,
  GP_ITEM_BOX_SLOTS,
  GP_JUMP_RAMPS,
  GP_RADAR_VIEWBOX,
  GP_SPLINE_POINTS,
  GP_START_FINISH_POS,
} from "@/lib/world/vehicles/kart-gp-layout";
import type {
  KartRaceConfig,
  KartRaceDifficulty,
  KartRaceMode,
} from "@/lib/world/vehicles/kart-physics";

interface WorldKartSetupProps {
  initialConfig: KartRaceConfig;
  graphicsQuality?: WorldGraphicsQuality;
  onStart: (config: KartRaceConfig) => void;
  onClose: () => void;
}

export function WorldKartSetup({
  initialConfig,
  graphicsQuality = "balanced",
  onStart,
  onClose,
}: WorldKartSetupProps) {
  const uiFx = getWorldUiFxProfile(graphicsQuality);
  const [mode, setMode] = useState<KartRaceMode>(initialConfig.mode ?? "gp");
  const [difficulty, setDifficulty] = useState<KartRaceDifficulty>(
    initialConfig.difficulty ?? "club",
  );

  const trackPath = useMemo(
    () =>
      `${GP_SPLINE_POINTS.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(" ")} Z`,
    [],
  );

  const isGp = mode === "gp";
  const sf = GP_START_FINISH_POS;

  return (
    <GameLauncherDialog
      title="Karting Grand Prix"
      theme="karting"
      uiFx={uiFx}
      onClose={onClose}
      footerLeft={isGp ? "3 laps · 1.1 km · 4 karts" : "3 laps · 1.1 km · solo"}
      footerRight={
        <button
          type="button"
          onClick={() => onStart({ mode, difficulty })}
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition-colors active:scale-[0.98]",
            GAME_THEME_SPECS.karting.ctaClass,
          )}
        >
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          Start Race
        </button>
      }
    >
      {/* Bespoke 1.1km Circuit Silhouette Preview */}
      <div className="flex items-center gap-4 py-3.5 [@media(max-height:520px)]:py-2.5">
        <div className="flex h-[88px] w-[104px] shrink-0 items-center justify-center rounded-xl border border-border bg-[#141519] p-1.5 text-white">
          <svg viewBox={GP_RADAR_VIEWBOX} className="h-full w-full" aria-hidden="true">
            <path
              d={trackPath}
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.18"
              strokeWidth="15"
              strokeLinejoin="round"
            />
            <path
              d={trackPath}
              fill="none"
              stroke="#EF4444"
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            {GP_BOOST_PADS.map((pad, idx) => (
              <circle key={`pad-${idx}`} cx={pad.x} cy={pad.z} r="5" fill="#38BDF8" />
            ))}
            {GP_JUMP_RAMPS.map((ramp, idx) => (
              <circle key={`ramp-${idx}`} cx={ramp.x} cy={ramp.z} r="6" fill="#F97316" />
            ))}
            {GP_ITEM_BOX_SLOTS.filter((_, i) => i % 3 === 1).map((slot) => (
              <circle key={`box-${slot.id}`} cx={slot.x} cy={slot.z} r="4.5" fill="#FACC15" />
            ))}
            <line
              x1={sf.x - 10}
              y1={sf.z}
              x2={sf.x + 10}
              y2={sf.z}
              stroke="#FFFFFF"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <div className="min-w-0 space-y-1">
          <p className="text-[13px] font-medium text-foreground">
            OJT International Circuit
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            1.1 km championship layout with jump ramps, oil slicks, item boxes, and sharp rivals.
          </p>
        </div>
      </div>

      <GameSettingRow label="Mode">
        <GameSegmentedControl
          theme="karting"
          ariaLabel="Karting mode"
          value={mode}
          onChange={setMode}
          className="sm:w-[216px]"
          options={[
            { id: "gp", label: "Grand Prix" },
            { id: "time-trial", label: "Time Trial" },
          ]}
        />
      </GameSettingRow>

      {isGp ? (
        <GameSettingRow
          label="Class"
          hint={
            difficulty === "apex"
              ? "Relentless rivals using drift turbos, oil dodges, and items."
              : difficulty === "pro"
                ? "Fast rivals hugging apex lines and firing track items."
                : "Balanced pace across a 4-kart grid."
          }
        >
          <GameSegmentedControl
            theme="karting"
            ariaLabel="Karting class"
            value={difficulty}
            onChange={setDifficulty}
            className="w-full"
            options={[
              { id: "club", label: "Club" },
              { id: "pro", label: "Pro GP" },
              { id: "apex", label: "Apex" },
            ]}
          />
        </GameSettingRow>
      ) : null}
    </GameLauncherDialog>
  );
}
