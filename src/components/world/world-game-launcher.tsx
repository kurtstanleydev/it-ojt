"use client";

import type { ReactNode } from "react";
import { GAME_THEME_SPECS, type GameThemeId } from "@/components/world/world-game-themes";
import { cn } from "@/lib/utils";

export function GameSettingRow({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  if (hint) {
    return (
      <div className="space-y-2 py-3 [@media(max-height:520px)]:py-2">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-foreground">{label}</p>
          <p className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground">
            {hint}
          </p>
        </div>
        <div className="w-full">{children}</div>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 [@media(max-height:520px)]:py-2">
      <p className="text-[13px] font-medium text-foreground">{label}</p>
      <div className="w-full shrink-0 sm:w-auto">{children}</div>
    </div>
  );
}

export function GameSegmentedControl<T extends string>({
  ariaLabel,
  value,
  options,
  theme,
  onChange,
  disabled = false,
  className,
}: {
  ariaLabel: string;
  value: T;
  options: ReadonlyArray<{ id: T; label: string; icon?: ReactNode }>;
  theme?: GameThemeId;
  onChange: (next: T) => void;
  disabled?: boolean;
  className?: string;
}) {
  const activeClass = theme
    ? GAME_THEME_SPECS[theme].activePillClass
    : "seg-active text-foreground";

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      className={cn("grid gap-1 rounded-lg border border-border/60 bg-subtle/80 p-1", className)}
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            disabled={disabled}
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
            className={cn(
              "inline-flex h-9 touch-manipulation items-center justify-center gap-1.5 rounded-md px-2.5 text-xs transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-55 sm:h-8 [@media(max-height:520px)]:h-7",
              active
                ? cn("font-semibold", activeClass)
                : "font-medium text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
            )}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function GameOpenInviteBanner({
  text,
  actionLabel = "Join",
  theme,
  onJoin,
}: {
  text: string;
  actionLabel?: string;
  theme?: GameThemeId;
  onJoin: () => void;
}) {
  const spec = theme ? GAME_THEME_SPECS[theme] : null;
  return (
    <div className="flex shrink-0 items-center justify-between gap-2.5 border-b border-border bg-subtle/60 px-5 py-2.5 [@media(max-height:520px)]:px-4">
      <div className="flex min-w-0 items-center gap-2">
        <span
          className={cn("h-2 w-2 shrink-0 rounded-full", spec?.inviteDotClass ?? "bg-emerald-500")}
          aria-hidden="true"
        />
        <p className="truncate text-xs font-medium text-foreground">{text}</p>
      </div>
      <button
        type="button"
        onClick={onJoin}
        className={cn(
          "inline-flex h-7 shrink-0 items-center rounded-md px-2.5 text-[11.5px] font-semibold transition-colors active:scale-[0.97]",
          spec ? spec.ctaClass : "bg-primary text-primary-foreground hover:opacity-92",
        )}
      >
        {actionLabel}
      </button>
    </div>
  );
}
