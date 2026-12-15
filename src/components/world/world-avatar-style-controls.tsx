"use client";

import { Check, Pipette } from "lucide-react";
import { isLightHexColor } from "@/lib/world/avatar/avatar-style-catalog";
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
    <section className="space-y-1.5">
      <div className="flex items-center justify-between px-0.5">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
        <span className="font-mono text-[10px] text-muted-foreground/90">
          {matched?.name ?? (customActive ? value.toUpperCase() : "")}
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
              "relative flex h-9 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-border bg-canvas text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground sm:h-8",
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
  return (
    <section className="space-y-1.5">
      <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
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
                  ? "border-primary bg-primary/12 text-primary"
                  : "border-border bg-canvas text-foreground hover:bg-subtle",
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
