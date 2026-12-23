"use client";

import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import {
  GAME_THEME_SPECS,
  GameThemeHeaderArt,
  type GameThemeId,
} from "@/components/world/world-game-themes";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

interface GameLauncherDialogProps {
  title: string;
  theme: GameThemeId;
  uiFx: WorldUiFxProfile;
  headerAction?: ReactNode;
  banner?: ReactNode;
  footerLeft?: ReactNode;
  footerRight: ReactNode;
  maxWidthClass?: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Bespoke themed pre-match launcher dialog shared across /world mini-games.
 * Pairs a crisp venue-specific vector stage header and authentic game accent with
 * clean light/dark theme tokens and flat 1px hairlines.
 */
export function GameLauncherDialog({
  title,
  theme,
  uiFx,
  headerAction,
  banner,
  footerLeft,
  footerRight,
  maxWidthClass = "max-w-[412px]",
  onClose,
  children,
}: GameLauncherDialogProps) {
  const spec = GAME_THEME_SPECS[theme];

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className={cn(
        "pointer-events-auto absolute inset-0 z-40 flex items-center justify-center p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] [@media(max-height:520px)]:p-1.5",
        uiFx.scrimClass,
      )}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-2xl border bg-surface text-foreground [@media(max-height:520px)]:max-h-[96dvh] [@media(max-height:520px)]:max-w-[520px]",
          spec.cardRingClass,
          maxWidthClass,
          uiFx.cardShadows && "popover-enter shadow-[var(--shadow-popover)]",
        )}
      >
        <header
          className={cn(
            "relative flex shrink-0 items-center justify-between gap-3 overflow-hidden border-b px-5 py-4 text-white [@media(max-height:520px)]:px-4 [@media(max-height:520px)]:py-2.5",
            spec.headerBg,
            spec.headerBorder,
          )}
        >
          <GameThemeHeaderArt theme={theme} />
          <div className="relative z-10 min-w-0">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-white/72">
              {spec.venueLabel}
            </p>
            <h2 className="mt-0.5 truncate text-[17px] font-bold tracking-[-0.02em] text-white [@media(max-height:520px)]:text-[15px]">
              {title}
            </h2>
          </div>
          <div className="relative z-10 flex shrink-0 items-center gap-1.5">
            {headerAction}
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${title}`}
              className="inline-flex h-9 w-9 touch-manipulation items-center justify-center rounded-lg bg-black/25 text-white/85 transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-black/40 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white active:scale-95 [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:w-8"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {banner}

        <div className="divide-y divide-border/70 overflow-y-auto overscroll-contain px-4 py-1 sm:px-5 [@media(max-height:520px)]:px-4">
          {children}
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-canvas/75 px-4 py-3 sm:px-5 [@media(max-height:520px)]:px-4 [@media(max-height:520px)]:py-2">
          <div className="min-w-0 text-xs text-muted-foreground tabular-nums">
            {footerLeft}
          </div>
          <div className="flex shrink-0 items-center gap-2">{footerRight}</div>
        </footer>
      </div>
    </div>
  );
}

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
