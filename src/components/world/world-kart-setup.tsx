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
  getKartTrackSpec,
  KART_TRACK_CATALOG,
  KART_TRACK_IDS,
  type KartTrackId,
} from "@/lib/world/vehicles/kart-gp-tracks";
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

const DIFF_LABELS: Record<1 | 2 | 3, string> = {
  1: "Fast",
  2: "Balanced",
  3: "Technical",
};

export function WorldKartSetup({
  initialConfig,
  graphicsQuality = "balanced",
  onStart,
  onClose,
}: WorldKartSetupProps) {
  const uiFx = getWorldUiFxProfile(graphicsQuality);
  const [trackId, setTrackId] = useState<KartTrackId>(
    initialConfig.trackId ?? "ojt-international",
  );
  const [mode, setMode] = useState<KartRaceMode>(initialConfig.mode ?? "gp");
  const [difficulty, setDifficulty] = useState<KartRaceDifficulty>(
    initialConfig.difficulty ?? "club",
  );

  const track = getKartTrackSpec(trackId);
  const trackPath = useMemo(
    () =>
      `${track.splinePoints.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(" ")} Z`,
    [track],
  );

  const isGp = mode === "gp";
  const sf = track.startFinishPos;

  return (
    <GameLauncherDialog
      title="Karting Grand Prix"
      theme="karting"
      uiFx={uiFx}
      onClose={onClose}
      footerLeft={
        isGp
          ? `3 laps · ${track.lengthKmLabel} · 4 karts`
          : `3 laps · ${track.lengthKmLabel} · solo`
      }
      footerRight={
        <button
          type="button"
          onClick={() => onStart({ mode, difficulty, trackId })}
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
      {/* Selected Circuit Blueprint Preview + Compact 6-Map Selector */}
      <div className="space-y-3 py-3 [@media(max-height:520px)]:space-y-2 [@media(max-height:520px)]:py-2">
        <div className="flex items-center gap-3.5">
          <div className="flex h-[84px] w-[100px] shrink-0 items-center justify-center rounded-xl border border-border bg-[#141519] p-1.5 text-white">
            <svg viewBox={track.radarViewBox} className="h-full w-full" aria-hidden="true">
              <path
                d={trackPath}
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity="0.18"
                strokeWidth="16"
                strokeLinejoin="round"
              />
              <path
                d={trackPath}
                fill="none"
                stroke={track.accentHex}
                strokeWidth="5"
                strokeLinejoin="round"
              />
              {track.boostPads.map((pad, idx) => (
                <circle key={`pad-${idx}`} cx={pad.x} cy={pad.z} r="5.5" fill="#38BDF8" />
              ))}
              {track.jumpRamps.map((ramp, idx) => (
                <circle key={`ramp-${idx}`} cx={ramp.x} cy={ramp.z} r="6.5" fill="#F97316" />
              ))}
              {track.itemBoxSlots.filter((_, i) => i % 3 === 1).map((slot) => (
                <circle key={`box-${slot.id}`} cx={slot.x} cy={slot.z} r="4.5" fill="#FACC15" />
              ))}
              <line
                x1={sf.x - 11}
                y1={sf.z}
                x2={sf.x + 11}
                y2={sf.z}
                stroke="#FFFFFF"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate text-[13px] font-semibold text-foreground">
                {track.name}
              </p>
              <span className="rounded-md border border-border bg-subtle px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground tabular-nums">
                {track.lengthKmLabel} · {DIFF_LABELS[track.difficultyStars]}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {track.tagline}
            </p>
          </div>
        </div>

        {/* 6 Distinct Circuit Chips */}
        <div role="radiogroup" aria-label="Select racing circuit" className="grid grid-cols-3 gap-1.5">
          {KART_TRACK_IDS.map((id) => {
            const spec = KART_TRACK_CATALOG[id];
            const active = id === trackId;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setTrackId(id)}
                className={cn(
                  "flex h-9 items-center gap-1.5 rounded-lg border px-2 text-left text-[11.5px] font-medium transition-colors active:scale-[0.98]",
                  active
                    ? "border-primary/60 bg-subtle text-foreground shadow-xs"
                    : "border-border/80 bg-canvas/70 text-muted-foreground hover:bg-subtle/70 hover:text-foreground",
                )}
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: spec.accentHex }}
                />
                <span className="truncate">{spec.shortName}</span>
              </button>
            );
          })}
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
