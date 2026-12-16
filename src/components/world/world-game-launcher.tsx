"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

interface GameLauncherDialogProps {
  title: string;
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
 * Quiet Swiss pre-match launcher dialog shared across /world mini-games.
 * Theme-aware (light + dark tokens), flat 1px hairlines, zero neon/gradient slop.
 */
export function GameLauncherDialog({
  title,
  uiFx,
  headerAction,
  banner,
  footerLeft,
  footerRight,
  maxWidthClass = "max-w-[404px]",
  onClose,
  children,
}: GameLauncherDialogProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className={cn(
        "pointer-events-auto absolute inset-0 z-40 flex items-center justify-center p-3 [@media(max-height:520px)]:p-1.5",
        uiFx.scrimClass,
      )}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-2xl border border-border bg-surface text-foreground [@media(max-height:520px)]:max-h-[96dvh] [@media(max-height:520px)]:max-w-[520px]",
          maxWidthClass,
          uiFx.cardShadows && "shadow-[var(--shadow-popover)]",
        )}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-3.5 [@media(max-height:520px)]:px-4 [@media(max-height:520px)]:py-2.5">
          <h2 className="truncate text-[15px] font-semibold tracking-[-0.02em] text-foreground">
            {title}
          </h2>
          <div className="flex shrink-0 items-center gap-1.5">
            {headerAction}
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${title}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground active:scale-95"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {banner}

        <div className="divide-y divide-border/70 overflow-y-auto px-5 py-1 [@media(max-height:520px)]:px-4">
          {children}
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-canvas/65 px-5 py-3 [@media(max-height:520px)]:px-4 [@media(max-height:520px)]:py-2.5">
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
  onChange,
  disabled = false,
  className,
}: {
  ariaLabel: string;
  value: T;
  options: ReadonlyArray<{ id: T; label: string }>;
  onChange: (next: T) => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      className={cn("grid gap-1 rounded-lg bg-subtle/85 p-1", className)}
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
              "h-8 rounded-md px-2.5 text-xs transition-[transform,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-55 sm:h-7",
              active
                ? "seg-active font-semibold text-foreground"
                : "font-medium text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function GameOpenInviteBanner({
  text,
  actionLabel = "Join",
  onJoin,
}: {
  text: string;
  actionLabel?: string;
  onJoin: () => void;
}) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-2.5 border-b border-border bg-accent-soft/65 px-5 py-2.5 [@media(max-height:520px)]:px-4">
      <div className="flex min-w-0 items-center gap-2">
        <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
        <p className="truncate text-xs font-medium text-foreground">{text}</p>
      </div>
      <button
        type="button"
        onClick={onJoin}
        className="inline-flex h-7 shrink-0 items-center rounded-md bg-primary px-2.5 text-[11.5px] font-semibold text-primary-foreground transition-opacity hover:opacity-92 active:scale-[0.97]"
      >
        {actionLabel}
      </button>
    </div>
  );
}
