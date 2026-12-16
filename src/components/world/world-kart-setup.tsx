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
  GP_RADAR_VIEWBOX,
  GP_SPLINE_POINTS,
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

  return (
    <GameLauncherDialog
      title="Karting Grand Prix"
      theme="karting"
      uiFx={uiFx}
      onClose={onClose}
      footerLeft={isGp ? "3 laps · 4 karts" : "3 laps · solo"}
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
      {/* Bespoke Circuit Silhouette Preview */}
      <div className="flex items-center gap-4 py-3.5 [@media(max-height:520px)]:py-2.5">
        <div className="flex h-[88px] w-[104px] shrink-0 items-center justify-center rounded-xl border border-border bg-[#141519] p-1.5 text-white">
          <svg viewBox={GP_RADAR_VIEWBOX} className="h-full w-full" aria-hidden="true">
            <path
              d={trackPath}
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.16"
              strokeWidth="12"
              strokeLinejoin="round"
            />
            <path
              d={trackPath}
              fill="none"
              stroke="#EF4444"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            {GP_BOOST_PADS.map((pad, idx) => (
              <circle
                key={idx}
                cx={pad.x}
                cy={pad.z}
                r="4"
                fill="#38BDF8"
              />
            ))}
            <line
              x1="50"
              y1="10"
              x2="66"
              y2="10"
              stroke="#FFFFFF"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <div className="min-w-0 space-y-1">
          <p className="text-[13px] font-medium text-foreground">
            OJT International Circuit
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Full-scale 500 m track with gravel traps, hairpin braking, and turbo pads.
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
            difficulty === "pro"
              ? "Fast rivals hugging tight apex lines."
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
            ]}
          />
        </GameSettingRow>
      ) : null}
    </GameLauncherDialog>
  );
}
