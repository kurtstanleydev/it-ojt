"use client";

import { Check, Pipette } from "lucide-react";
import { isLightHexColor } from "@/lib/world/avatar/avatar-style-catalog";
import type { WorldAvatarStyle } from "@/lib/world/types";
import { cn } from "@/lib/utils";

export function AvatarSwatchGrid({
  label,
  swatches,
  value,
  allowCustom = false,
  onSelect,
}: {
  label: string;
  swatches: ReadonlyArray<{ hex: string; name: string }>;
  value: string;
  allowCustom?: boolean;
  onSelect: (hex: string) => void;
}) {
  const matched = swatches.find(
    (s) => s.hex.toLowerCase() === value.toLowerCase(),
  );
  const customActive = allowCustom && !matched;

  return (
    <section className="space-y-2 rounded-xl border border-border/75 bg-canvas/85 p-2.5">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-subtle px-2 py-0.5 font-mono text-[9.5px] font-medium text-foreground">
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full border border-black/20 dark:border-white/20"
            style={{ backgroundColor: value }}
          />
          {matched?.name ?? (customActive ? value.toUpperCase() : "Custom")}
        </span>
      </div>
      <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-8">
        {swatches.map(({ hex, name }) => {
          const selected = value.toLowerCase() === hex.toLowerCase();
          const lightSwatch = isLightHexColor(hex);
          return (
            <button
              key={hex}
              type="button"
              aria-label={`${label}: ${name}`}
              aria-pressed={selected}
              title={name}
              onClick={() => onSelect(hex)}
              style={{ backgroundColor: hex }}
              className={cn(
                "flex h-9 items-center justify-center rounded-lg border transition-transform duration-150 active:scale-[0.94] sm:h-8",
                selected
                  ? "border-foreground ring-2 ring-primary ring-offset-1 ring-offset-surface"
                  : "border-black/15 opacity-92 hover:opacity-100 dark:border-white/15",
              )}
            >
              {selected ? (
                <Check
                  className={cn(
                    "h-3.5 w-3.5",
                    lightSwatch
                      ? "text-zinc-900 drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)]"
                      : "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]",
                  )}
                  strokeWidth={2.8}
                  aria-hidden="true"
                />
              ) : null}
            </button>
          );
        })}

        {allowCustom ? (
          <label
            title={`Custom ${label}`}
            className={cn(
              "relative flex h-9 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-border bg-surface text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground sm:h-8",
              customActive && "border-solid border-primary ring-2 ring-primary ring-offset-1 ring-offset-surface",
            )}
            style={customActive ? { backgroundColor: value } : undefined}
          >
            <Pipette
              className={cn(
                "h-3.5 w-3.5",
                customActive
                  ? isLightHexColor(value)
                    ? "text-zinc-900"
                    : "text-white"
                  : "",
              )}
              aria-hidden="true"
            />
            <input
              type="color"
              aria-label={`Custom ${label}`}
              value={value}
              onChange={(e) => onSelect(e.target.value)}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
          </label>
        ) : null}
      </div>
    </section>
  );
}

export function AvatarOptionChips<T extends string>({
  label,
  options,
  value,
  cols = 2,
  onSelect,
}: {
  label: string;
  options: ReadonlyArray<{ id: T; label: string }>;
  value: T;
  cols?: 2 | 3;
  onSelect: (id: T) => void;
}) {
  const activeLabel = options.find((o) => o.id === value)?.label;

  return (
    <section className="space-y-2 rounded-xl border border-border/75 bg-canvas/85 p-2.5">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
        {activeLabel ? (
          <span className="truncate font-mono text-[9.5px] font-medium text-primary">
            {activeLabel}
          </span>
        ) : null}
      </div>
      <div
        className={cn(
          "grid gap-1.5",
          cols === 3 ? "grid-cols-3" : "grid-cols-2",
        )}
      >
        {options.map((opt) => {
          const selected = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onSelect(opt.id)}
              className={cn(
                "flex min-h-9 items-center justify-between gap-1 rounded-lg border px-2.5 py-1.5 text-left text-[11.5px] leading-tight font-medium transition-colors active:scale-[0.97] sm:min-h-8",
                selected
                  ? "border-primary bg-primary/12 text-primary font-semibold"
                  : "border-border/80 bg-surface text-foreground hover:bg-subtle",
              )}
            >
              <span className="line-clamp-2">{opt.label}</span>
              {selected ? (
                <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
              ) : null}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function AvatarPresetCard({
  label,
  caption,
  style,
  onSelect,
}: {
  label: string;
  caption: string;
  style: Partial<WorldAvatarStyle>;
  onSelect: () => void;
}) {
  const dots = [
    style.shirtColor ?? "#5B8DEF",
    style.pantsColor ?? "#334155",
    style.hairColor ?? "#362928",
  ];
  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex flex-col items-start gap-1.5 rounded-xl border border-border/80 bg-canvas p-2.5 text-left transition-colors hover:border-primary/55 hover:bg-subtle active:scale-[0.98]"
    >
      <div className="flex w-full items-center justify-between gap-2">
        <span className="truncate text-xs font-semibold text-foreground">
          {label}
        </span>
        <span className="flex shrink-0 items-center gap-0.5" aria-hidden="true">
          {dots.map((hex, i) => (
            <span
              key={i}
              className="h-2.5 w-2.5 rounded-full border border-black/15 dark:border-white/20"
              style={{ backgroundColor: hex }}
            />
          ))}
        </span>
      </div>
      <span className="text-[10.5px] leading-snug text-muted-foreground">
        {caption}
      </span>
    </button>
  );
}
