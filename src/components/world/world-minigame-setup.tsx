"use client";

import { GraduationCap, Play } from "lucide-react";
import { BasketballStyleIcon } from "@/components/world/world-basketball-style-bar";
import {
  GameLauncherDialog,
  GameOpenInviteBanner,
  GameSegmentedControl,
  GameSettingRow,
} from "@/components/world/world-game-launcher";
import type { FullCourtFormat } from "@/lib/world/basketball/fullcourt-types";
import { KUROKO_STYLE_ORDER, KUROKO_STYLES } from "@/lib/world/basketball/kuroko-styles";
import type { KurokoStyleId } from "@/lib/world/basketball/kuroko-types";
import type { BoxingBotDifficulty } from "@/lib/world/games/boxing-sim";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

const BOXING_DIFFS: ReadonlyArray<{ id: BoxingBotDifficulty; label: string }> = [
  { id: "sparring", label: "Sparring" },
  { id: "pro", label: "Pro" },
  { id: "champ", label: "Champ" },
];

export function BoxingPreMatchSetup({
  mode,
  difficulty,
  roundsToWin,
  pendingPvpHost,
  uiFx,
  onSelectMode,
  onSelectDifficulty,
  onSelectRounds,
  onJoinPendingPvp,
  onOpenTutorial,
  onStart,
  onExit,
}: {
  mode: "bot" | "pvp";
  difficulty: BoxingBotDifficulty;
  roundsToWin: 1 | 2;
  pendingPvpHost: string | null;
  uiFx: WorldUiFxProfile;
  onSelectMode: (next: "bot" | "pvp") => void;
  onSelectDifficulty: (next: BoxingBotDifficulty) => void;
  onSelectRounds: (next: 1 | 2) => void;
  onJoinPendingPvp: () => void;
  onOpenTutorial?: () => void;
  onStart: () => void;
  onExit: () => void;
}) {
  return (
    <GameLauncherDialog
      title="Boxing Ring"
      uiFx={uiFx}
      onClose={onExit}
      headerAction={
        onOpenTutorial ? (
          <button
            type="button"
            onClick={onOpenTutorial}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-canvas px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground active:scale-95"
          >
            <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
            Practice
          </button>
        ) : undefined
      }
      banner={
        pendingPvpHost ? (
          <GameOpenInviteBanner
            text={`${pendingPvpHost} is waiting in the ring`}
            actionLabel="Join 1v1"
            onJoin={onJoinPendingPvp}
          />
        ) : undefined
      }
      footerLeft={roundsToWin === 1 ? "Single round" : "Best of 3 rounds"}
      footerRight={
        <button
          type="button"
          onClick={onStart}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-92 active:scale-[0.98]"
        >
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          {mode === "bot" ? "Enter Ring" : "Open Lobby"}
        </button>
      }
    >
      <GameSettingRow label="Mode">
        <GameSegmentedControl
          ariaLabel="Boxing mode"
          value={mode}
          onChange={onSelectMode}
          className="sm:w-[196px]"
          options={[
            { id: "bot", label: "vs Bot" },
            { id: "pvp", label: "1v1 Online" },
          ]}
        />
      </GameSettingRow>

      {mode === "bot" ? (
        <GameSettingRow label="Difficulty">
          <GameSegmentedControl
            ariaLabel="Boxing bot difficulty"
            value={difficulty}
            onChange={onSelectDifficulty}
            className="sm:w-[228px]"
            options={BOXING_DIFFS}
          />
        </GameSettingRow>
      ) : (
        <div className="py-3 text-xs text-muted-foreground">
          Opens a Blue Corner lobby so any teammate in Moby Gym can join.
        </div>
      )}

      <GameSettingRow label="Format">
        <GameSegmentedControl
          ariaLabel="Bout length"
          value={String(roundsToWin) as "1" | "2"}
          onChange={(v) => onSelectRounds(v === "2" ? 2 : 1)}
          className="sm:w-[196px]"
          options={[
            { id: "1", label: "1 Round" },
            { id: "2", label: "Best of 3" },
          ]}
        />
      </GameSettingRow>
    </GameLauncherDialog>
  );
}

export type BasketballLaunchChoice = "fullcourt" | "online" | "kuroko";

const HOOPS_FORMATS: ReadonlyArray<{ id: FullCourtFormat; label: string }> = [
  { id: "1v1", label: "1v1" },
  { id: "2v2", label: "2v2" },
  { id: "3v3", label: "3v3" },
];

export function BasketballPreMatchSetup({
  choice,
  format,
  kurokoStyle,
  uiFx,
  onSelectChoice,
  onSelectFormat,
  onSelectKurokoStyle,
  onOpenTutorial,
  onStart,
  onExit,
}: {
  choice: BasketballLaunchChoice;
  format: FullCourtFormat;
  kurokoStyle: KurokoStyleId;
  uiFx: WorldUiFxProfile;
  onSelectChoice: (next: BasketballLaunchChoice) => void;
  onSelectFormat: (next: FullCourtFormat) => void;
  onSelectKurokoStyle: (next: KurokoStyleId) => void;
  onOpenTutorial?: () => void;
  onStart: () => void;
  onExit: () => void;
}) {
  const activeStyle = KUROKO_STYLES[kurokoStyle];

  return (
    <GameLauncherDialog
      title="Basketball"
      uiFx={uiFx}
      maxWidthClass="max-w-[436px]"
      onClose={onExit}
      headerAction={
        onOpenTutorial ? (
          <button
            type="button"
            onClick={onOpenTutorial}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-canvas px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground active:scale-95"
          >
            <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
            Practice
          </button>
        ) : undefined
      }
      footerLeft={
        choice === "kuroko"
          ? `${activeStyle.shortName} · ${activeStyle.signatureName}`
          : choice === "online"
            ? `${format} · Bots fill open slots`
            : `${format} · First to ${format === "3v3" ? 15 : 11}`
      }
      footerRight={
        <button
          type="button"
          onClick={onStart}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-92 active:scale-[0.98]"
        >
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          {choice === "fullcourt"
            ? `Tip-Off`
            : choice === "online"
              ? "Open Lobby"
              : "Start 1v1"}
        </button>
      }
    >
      <GameSettingRow label="Mode">
        <GameSegmentedControl
          ariaLabel="Basketball mode"
          value={choice}
          onChange={onSelectChoice}
          className="sm:w-[264px]"
          options={[
            { id: "fullcourt", label: "Full-Court" },
            { id: "online", label: "Online" },
            { id: "kuroko", label: "Kuroko 1v1" },
          ]}
        />
      </GameSettingRow>

      {choice !== "kuroko" ? (
        <GameSettingRow
          label="Team size"
          hint={choice === "online" ? "Open slots auto-fill with bots." : undefined}
        >
          <GameSegmentedControl
            ariaLabel="Basketball team size"
            value={format}
            onChange={onSelectFormat}
            className="sm:w-[196px]"
            options={HOOPS_FORMATS}
          />
        </GameSettingRow>
      ) : (
        <div className="space-y-2 py-3">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[13px] font-medium text-foreground">Archetype</p>
            <span className="text-xs text-muted-foreground">
              {activeStyle.title}
            </span>
          </div>
          <div
            role="group"
            aria-label="Kuroko 1v1 archetype"
            className="grid grid-cols-5 gap-1 rounded-lg bg-subtle/85 p-1"
          >
            {KUROKO_STYLE_ORDER.map((id) => {
              const spec = KUROKO_STYLES[id];
              const active = kurokoStyle === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectKurokoStyle(id)}
                  className={cn(
                    "flex h-11 flex-col items-center justify-center rounded-md px-1 text-[10.5px] transition-[transform,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97]",
                    active
                      ? "seg-active font-semibold text-foreground"
                      : "font-medium text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                  )}
                >
                  <BasketballStyleIcon
                    id={id}
                    className="h-3.5 w-3.5"
                    style={{ color: active ? spec.accentHex : undefined }}
                  />
                  <span className="mt-0.5 truncate">{spec.shortName}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </GameLauncherDialog>
  );
}
