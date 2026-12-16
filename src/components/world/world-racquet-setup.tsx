"use client";

import { Play } from "lucide-react";
import {
  GameLauncherDialog,
  GameOpenInviteBanner,
  GameSegmentedControl,
  GameSettingRow,
} from "@/components/world/world-game-launcher";
import {
  BADMINTON_SPIRITS,
  type BadmintonSpiritId,
  type RacquetDifficulty,
  type RacquetMatchMode,
  type RacquetSport,
} from "@/lib/world/games/racquet-sim";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";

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

const SPIRIT_LABELS: Record<BadmintonSpiritId, string> = {
  curve: "Curve",
  frost: "Frost",
  slam: "Slam",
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
  const activeSpirit =
    BADMINTON_SPIRITS.find((s) => s.id === setupSpirit) ?? BADMINTON_SPIRITS[0]!;

  return (
    <GameLauncherDialog
      title={title}
      uiFx={uiFx}
      onClose={onExit}
      banner={
        pendingHostName ? (
          <GameOpenInviteBanner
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
            ? "1v1 online · First to 11"
            : "First to 11"
      }
      footerRight={
        <button
          type="button"
          onClick={onStart}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-92 active:scale-[0.98]"
        >
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          {setupMode === "pvp" ? "Open Lobby" : "Start Match"}
        </button>
      }
    >
      <GameSettingRow label="Mode">
        <GameSegmentedControl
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
            ariaLabel="Badminton spirit power"
            value={setupSpirit}
            onChange={onChangeSpirit}
            className="w-full"
            options={BADMINTON_SPIRITS.map((sp) => ({
              id: sp.id,
              label: SPIRIT_LABELS[sp.id],
            }))}
          />
        </GameSettingRow>
      ) : null}
    </GameLauncherDialog>
  );
}
