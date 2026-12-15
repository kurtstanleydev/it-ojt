"use client";

import { Check, Minus, Plus, X, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { getWorldUiFxProfile } from "@/lib/world/graphics-profile";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import { cn } from "@/lib/utils";

export function StoreModalShell({
  title,
  icon: Icon,
  iconClassName,
  walletBalance,
  graphicsQuality = "balanced",
  onClose,
  size = "md",
  hideHeader = false,
  className,
  children,
}: {
  title: string;
  icon: LucideIcon;
  iconClassName: string;
  walletBalance: number;
  graphicsQuality?: WorldGraphicsQuality;
  onClose: () => void;
  size?: "md" | "kiosk";
  hideHeader?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const uiFx = getWorldUiFxProfile(graphicsQuality);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className={cn(
        "fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-3 [@media(max-height:520px)]:items-center [@media(max-height:520px)]:p-1.5",
        uiFx.scrimClass,
      )}
      onClick={onClose}
    >
      <div
        className={cn(
          "flex w-full flex-col overflow-hidden border border-border bg-surface text-foreground",
          uiFx.cardShadows && "shadow-[var(--shadow-popover)]",
          size === "kiosk"
            ? "h-[94dvh] rounded-t-2xl sm:h-[min(93dvh,840px)] sm:max-w-[440px] sm:rounded-[26px] sm:ring-[5px] sm:ring-zinc-900/90 dark:sm:ring-zinc-800 [@media(max-height:520px)]:h-[96dvh] [@media(max-height:520px)]:max-w-[min(92vw,540px)] [@media(max-height:520px)]:rounded-xl [@media(max-height:520px)]:ring-0"
            : "max-h-[90dvh] max-w-md rounded-t-2xl sm:rounded-xl [@media(max-height:520px)]:max-h-[95dvh] [@media(max-height:520px)]:max-w-lg [@media(max-height:520px)]:rounded-xl",
          className,
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {size === "kiosk" ? (
          <div
            aria-hidden="true"
            className="hidden shrink-0 items-center justify-center gap-1.5 bg-zinc-950 py-1.5 sm:flex [@media(max-height:520px)]:hidden"
          >
            <span className="h-1 w-10 rounded-full bg-zinc-700" />
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500/80" />
          </div>
        ) : null}
        {!hideHeader ? (
          <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3">
            <div className="flex min-w-0 items-center gap-2">
              <Icon className={`h-4 w-4 shrink-0 ${iconClassName}`} aria-hidden="true" />
              <h2 className="truncate text-sm font-semibold">{title}</h2>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="rounded-full bg-subtle px-2 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums">
                ₱{walletBalance.toLocaleString()}
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${title}`}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.94] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : null}
        {children}
      </div>
    </div>
  );
}

export function KioskStepBar<T extends string>({
  steps,
  activeStep,
  accentClass = "bg-primary text-primary-foreground",
  doneClass = "bg-foreground/80 text-background",
  onSelectStep,
}: {
  steps: ReadonlyArray<{ id: T; label: string }>;
  activeStep: T;
  accentClass?: string;
  doneClass?: string;
  onSelectStep?: (step: T) => void;
}) {
  const activeIdx = steps.findIndex((s) => s.id === activeStep);
  return (
    <div className="flex shrink-0 items-center justify-between gap-1 border-b border-border bg-subtle/60 px-3 py-1.5 font-mono text-[10px]">
      {steps.map((s, idx) => {
        const isActive = idx === activeIdx;
        const isDone = idx < activeIdx;
        const canClick = Boolean(onSelectStep && isDone);
        return (
          <button
            key={s.id}
            type="button"
            disabled={!canClick}
            onClick={() => canClick && onSelectStep?.(s.id)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1 rounded-md py-0.5 font-bold transition-colors",
              isActive
                ? "text-foreground"
                : isDone
                  ? "text-foreground/75 hover:bg-subtle"
                  : "text-muted-foreground/55",
              !canClick && "cursor-default",
            )}
          >
            <span
              className={cn(
                "flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[8.5px] tabular-nums",
                isActive ? accentClass : isDone ? doneClass : "bg-border text-muted-foreground",
              )}
            >
              {isDone ? <Check className="h-2.5 w-2.5" aria-hidden="true" /> : idx + 1}
            </span>
            <span className="truncate text-[9.5px]">{s.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function StoreProductImage({
  src,
  alt,
  className,
  bgClassName = "bg-white",
  priority = false,
}: {
  src: string;
  alt: string;
  className?: string;
  bgClassName?: string;
  priority?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden select-none",
        bgClassName,
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        width={320}
        height={320}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className="h-full w-full object-cover transition-transform duration-200 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.04]"
      />
    </div>
  );
}

export function StoreBarcodeGraphic({
  code,
  className,
}: {
  code: string;
  className?: string;
}) {
  // Deterministic Code-128-style bar rhythm derived from transaction reference code.
  const bars: Array<{ x: number; w: number }> = [];
  let x = 6;
  const seed = `${code}-711-CLQ-PH`;
  for (let i = 0; i < 42; i += 1) {
    const ch = seed.charCodeAt(i % seed.length) + i * 13;
    const w = ch % 5 === 0 ? 3 : ch % 2 === 0 ? 2 : 1;
    const gap = (ch >> 1) % 3 === 0 ? 2 : 1;
    bars.push({ x, w });
    x += w + gap;
  }
  const width = x + 6;
  return (
    <svg
      viewBox={`0 0 ${width} 46`}
      className={cn("h-12 w-full max-w-[240px]", className)}
      role="img"
      aria-label={`Barcode ${code}`}
    >
      <rect width={width} height={46} fill="#FFFFFF" />
      {bars.map((b, idx) => (
        <rect
          key={idx}
          x={b.x}
          y={4}
          width={b.w}
          height={38}
          fill="#111113"
        />
      ))}
    </svg>
  );
}

export function StoreQtyStepper({
  qty,
  label,
  addText = "Add",
  plusClassName = "bg-primary text-primary-foreground",
  onAdd,
  onRemove,
}: {
  qty: number;
  label: string;
  addText?: string;
  plusClassName?: string;
  onAdd: () => void;
  onRemove: () => void;
}) {
  if (qty <= 0) {
    return (
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={onAdd}
        className="h-7 px-2.5 text-xs transition-transform duration-150 active:scale-[0.96]"
      >
        {addText}
      </Button>
    );
  }
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label}`}
        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-surface transition-[transform,background-color] duration-150 active:scale-[0.94] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="w-5 text-center font-mono text-xs font-bold tabular-nums">
        {qty}
      </span>
      <button
        type="button"
        onClick={onAdd}
        aria-label={`Add ${label}`}
        className={cn(
          "inline-flex h-7 w-7 items-center justify-center rounded-md transition-transform duration-150 active:scale-[0.94]",
          plusClassName,
        )}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
