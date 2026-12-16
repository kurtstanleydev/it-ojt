"use client";

import { Play, Snowflake, Wind, Zap } from "lucide-react";
import type { ReactNode } from "react";
import {
  GameLauncherDialog,
  GameOpenInviteBanner,
  GameSegmentedControl,
  GameSettingRow,
} from "@/components/world/world-game-launcher";
import { GAME_THEME_SPECS } from "@/components/world/world-game-themes";
import {
  BADMINTON_SPIRITS,
  type BadmintonSpiritId,
  type RacquetDifficulty,
  type RacquetMatchMode,
  type RacquetSport,
} from "@/lib/world/games/racquet-sim";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

export interface WorldRacquetSetupProps {
  sport: RacquetSport;
  title: string;
  uiFx: WorldUiFxProfile;
  setupMode: RacquetMatchMode;
  setupDiff: RacquetDifficulty;
  setupSpirit: BadmintonSpiritId;
  pendingHostName: string | null;
  onChangeMode: (mode: RacquetMatchMode) => void;
  onChangeDiff: (diff: RacquetDifficulty) => void;
  onChangeSpirit: (spirit: BadmintonSpiritId) => void;
  onJoinPvp: () => void;
  onStart: () => void;
  onExit: () => void;
}

const SPIRIT_META: Record<BadmintonSpiritId, { label: string; icon: ReactNode }> = {
  curve: { label: "Curve", icon: <Wind className="h-3.5 w-3.5" aria-hidden="true" /> },
  frost: { label: "Frost", icon: <Snowflake className="h-3.5 w-3.5" aria-hidden="true" /> },
  slam: { label: "Slam", icon: <Zap className="h-3.5 w-3.5" aria-hidden="true" /> },
};

export function WorldRacquetSetup({
  sport,
  title,
  uiFx,
  setupMode,
  setupDiff,
  setupSpirit,
  pendingHostName,
  onChangeMode,
  onChangeDiff,
  onChangeSpirit,
  onJoinPvp,
  onStart,
  onExit,
}: WorldRacquetSetupProps) {
  const isBadminton = sport === "badminton";
  const themeSpec = GAME_THEME_SPECS[sport];
  const activeSpirit =
    BADMINTON_SPIRITS.find((s) => s.id === setupSpirit) ?? BADMINTON_SPIRITS[0]!;

  return (
    <GameLauncherDialog
      title={title}
      theme={sport}
      uiFx={uiFx}
      onClose={onExit}
      banner={
        pendingHostName ? (
          <GameOpenInviteBanner
            theme={sport}
            text={`${pendingHostName} opened a 1v1 court`}
            actionLabel="Join 1v1"
            onJoin={onJoinPvp}
          />
        ) : undefined
      }
      footerLeft={
        setupMode === "practice"
          ? "Free rally"
          : setupMode === "pvp"
            ? "1v1 online · First to 7"
            : "First to 7"
      }
      footerRight={
        <button
          type="button"
          onClick={onStart}
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition-colors active:scale-[0.98]",
            themeSpec.ctaClass,
          )}
        >
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          {setupMode === "pvp" ? "Open Lobby" : "Start Match"}
        </button>
      }
    >
      <GameSettingRow label="Mode">
        <GameSegmentedControl
          theme={sport}
          ariaLabel={`${title} mode`}
          value={setupMode}
          onChange={onChangeMode}
          className="sm:w-[228px]"
          options={[
            { id: "practice", label: "Practice" },
            { id: "bot", label: "vs Bot" },
            { id: "pvp", label: "1v1" },
          ]}
        />
      </GameSettingRow>

      {setupMode === "bot" ? (
        <GameSettingRow label="Difficulty">
          <GameSegmentedControl
            theme={sport}
            ariaLabel={`${title} difficulty`}
            value={setupDiff}
            onChange={onChangeDiff}
            className="sm:w-[196px]"
            options={[
              { id: "casual", label: "Casual" },
              { id: "pro", label: "Pro" },
            ]}
          />
        </GameSettingRow>
      ) : null}

      {isBadminton ? (
        <GameSettingRow label="Spirit" hint={activeSpirit.desc}>
          <GameSegmentedControl
            theme={sport}
            ariaLabel="Badminton spirit power"
            value={setupSpirit}
            onChange={onChangeSpirit}
            className="w-full"
            options={BADMINTON_SPIRITS.map((sp) => ({
              id: sp.id,
              label: SPIRIT_META[sp.id].label,
              icon: SPIRIT_META[sp.id].icon,
            }))}
          />
        </GameSettingRow>
      ) : null}
    </GameLauncherDialog>
  );
}
