"use client";

import { Camera, RotateCcw, Shuffle, Sparkles } from "lucide-react";
import type { SavedWorldDeskStyle } from "@/lib/preferences/constants";
import { playDeskCustomizeSfx, type DeskCustomizeSfxKind } from "@/lib/world/sfx-desk";
import type { DeskShowcasePreset } from "@/lib/world/studio/desk-showcase-camera";
import {
  DEFAULT_WORLD_DESK_STYLE,
  DESK_CHAIR_SWATCHES,
  DESK_LAMP_OPTIONS,
  DESK_MAT_SWATCHES,
  DESK_PET_OPTIONS,
  DESK_QUICK_PRESETS,
  DESK_RGB_SWATCHES,
  DESK_WALLPAPER_OPTIONS,
  DESK_WOOD_OPTIONS,
  resolveWorldDeskStyle,
} from "@/lib/world/studio/desk-catalog";
import { cn } from "@/lib/utils";

interface WorldDeskCustomizerProps {
  deskStyle: SavedWorldDeskStyle | null | undefined;
  deskTier: number;
  memberFirstName: string;
  onChange: (next: SavedWorldDeskStyle) => void;
}

function ColorRow({
  label,
  swatches,
  value,
  onSelect,
}: {
  label: string;
  swatches: ReadonlyArray<{ label: string; hex: string }>;
  value: string;
  onSelect: (hex: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-foreground">{label}</span>
        <label className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[10.5px] text-muted-foreground hover:text-foreground">
          <span>{value.toUpperCase()}</span>
          <input
            type="color"
            aria-label={`Custom ${label.toLowerCase()}`}
            value={value}
            onChange={(e) => onSelect(e.target.value)}
            className="h-5 w-5 cursor-pointer rounded border border-border bg-transparent p-0"
          />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {swatches.map((s) => {
          const active = value.toLowerCase() === s.hex.toLowerCase();
          return (
            <button
              key={s.hex}
              type="button"
              title={s.label}
              aria-label={`${label}: ${s.label}`}
              aria-pressed={active}
              onClick={() => onSelect(s.hex)}
              className={cn(
                "h-7 w-7 rounded-md border transition-transform active:scale-95",
                active
                  ? "border-foreground ring-2 ring-primary ring-offset-1 ring-offset-surface"
                  : "border-border/80 hover:scale-105",
              )}
              style={{ backgroundColor: s.hex }}
            />
          );
        })}
      </div>
    </div>
  );
}

export function WorldDeskCustomizer({
  deskStyle,
  deskTier,
  memberFirstName,
  onChange,
}: WorldDeskCustomizerProps) {
  const resolved = resolveWorldDeskStyle(deskStyle, deskTier);

  function patch(partial: Partial<SavedWorldDeskStyle>, sfxKind: DeskCustomizeSfxKind = "color") {
    const next: SavedWorldDeskStyle = { ...resolved, ...partial };
    if (partial.nameplateTag !== undefined) {
      const cleaned = partial.nameplateTag.slice(0, 14);
      if (cleaned.trim().length > 0) next.nameplateTag = cleaned;
      else delete next.nameplateTag;
    }
    playDeskCustomizeSfx(sfxKind);
    onChange(next);
  }

  function handleRandomize() {
    const pick = <T,>(arr: readonly T[]): T =>
      arr[Math.floor(Math.random() * arr.length)]!;
    playDeskCustomizeSfx("preset");
    onChange({
      woodFinish: pick(DESK_WOOD_OPTIONS).id,
      chairColor: pick(DESK_CHAIR_SWATCHES).hex,
      matColor: pick(DESK_MAT_SWATCHES).hex,
      rgbColor: pick(DESK_RGB_SWATCHES).hex,
      wallpaper: pick(DESK_WALLPAPER_OPTIONS).id,
      deskPet: pick(DESK_PET_OPTIONS).id,
      lampStyle: pick(DESK_LAMP_OPTIONS).id,
      ...(resolved.nameplateTag ? { nameplateTag: resolved.nameplateTag } : {}),
    });
  }

  function handleReset() {
    playDeskCustomizeSfx("wood");
    onChange({ ...DEFAULT_WORLD_DESK_STYLE });
  }

  return (
    <div className="space-y-4">
      {/* Quick Presets + Actions */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-foreground">Presets</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleRandomize}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-canvas px-2 text-[11px] font-medium text-foreground hover:bg-subtle active:scale-95"
            >
              <Shuffle className="h-3 w-3" aria-hidden="true" />
              Shuffle
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-canvas px-2 text-[11px] font-medium text-muted-foreground hover:bg-subtle hover:text-foreground active:scale-95"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {DESK_QUICK_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                playDeskCustomizeSfx("preset");
                onChange({
                  ...preset.style,
                  ...(resolved.nameplateTag ? { nameplateTag: resolved.nameplateTag } : {}),
                });
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-canvas px-2.5 text-[11.5px] font-medium text-foreground transition-colors hover:bg-subtle active:scale-95"
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full border border-black/20 dark:border-white/25"
                style={{ backgroundColor: preset.style.chairColor }}
              />
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Desk Wood Surface */}
      <div className="space-y-1.5 border-t border-border pt-3">
        <span className="text-xs font-medium text-foreground">Desktop Finish</span>
        <div className="grid grid-cols-5 gap-1.5">
          {DESK_WOOD_OPTIONS.map((w) => {
            const active = resolved.woodFinish === w.id;
            return (
              <button
                key={w.id}
                type="button"
                aria-pressed={active}
                onClick={() => patch({ woodFinish: w.id }, "wood")}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-lg border px-1 py-1.5 text-[10.5px] transition-colors active:scale-95",
                  active
                    ? "border-primary bg-primary/8 font-semibold text-foreground"
                    : "border-border bg-canvas text-muted-foreground hover:bg-subtle hover:text-foreground",
                )}
              >
                <span
                  aria-hidden="true"
                  className="h-5 w-8 rounded border border-black/20 dark:border-white/20"
                  style={{ backgroundColor: w.topHex }}
                />
                <span className="truncate">{w.label.split(" ").pop()}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chair, Desk Mat & Ambient Glow Colors */}
      <div className="space-y-3 border-t border-border pt-3">
        <ColorRow
          label="Chair Fabric"
          swatches={DESK_CHAIR_SWATCHES}
          value={resolved.chairColor}
          onSelect={(chairColor) => patch({ chairColor }, "chair")}
        />
        <ColorRow
          label="Desk Mat & Divider"
          swatches={DESK_MAT_SWATCHES}
          value={resolved.matColor}
          onSelect={(matColor) => patch({ matColor }, "color")}
        />
        <ColorRow
          label="Accent Glow"
          swatches={DESK_RGB_SWATCHES}
          value={resolved.rgbColor}
          onSelect={(rgbColor) => patch({ rgbColor }, "color")}
        />
      </div>

      {/* Screen Wallpaper */}
      <div className="space-y-1.5 border-t border-border pt-3">
        <span className="text-xs font-medium text-foreground">Monitor Screen</span>
        <div className="grid grid-cols-5 gap-1 rounded-lg bg-subtle/85 p-1">
          {DESK_WALLPAPER_OPTIONS.map((wp) => {
            const active = resolved.wallpaper === wp.id;
            return (
              <button
                key={wp.id}
                type="button"
                aria-pressed={active}
                onClick={() => patch({ wallpaper: wp.id }, "wallpaper")}
                className={cn(
                  "flex h-8 items-center justify-center rounded-md px-1 text-[11px] transition-colors",
                  active
                    ? "seg-active font-semibold text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span className="truncate">{wp.label.replace("IDE ", "")}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desk Item / Companion */}
      <div className="space-y-1.5 border-t border-border pt-3">
        <span className="text-xs font-medium text-foreground">Desk Item</span>
        <div className="grid grid-cols-4 gap-1.5">
          {DESK_PET_OPTIONS.map((pet) => {
            const active = resolved.deskPet === pet.id;
            return (
              <button
                key={pet.id}
                type="button"
                aria-pressed={active}
                onClick={() => patch({ deskPet: pet.id }, "pet")}
                className={cn(
                  "h-8 rounded-md border px-2 text-[11px] transition-colors active:scale-95",
                  active
                    ? "border-primary bg-primary/10 font-semibold text-foreground"
                    : "border-border bg-canvas text-muted-foreground hover:bg-subtle hover:text-foreground",
                )}
              >
                <span className="truncate">{pet.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desk Lamp */}
      <div className="space-y-1.5 border-t border-border pt-3">
        <span className="text-xs font-medium text-foreground">Desk Lamp</span>
        <div className="grid grid-cols-4 gap-1 rounded-lg bg-subtle/85 p-1">
          {DESK_LAMP_OPTIONS.map((lamp) => {
            const active = resolved.lampStyle === lamp.id;
            return (
              <button
                key={lamp.id}
                type="button"
                aria-pressed={active}
                onClick={() => patch({ lampStyle: lamp.id }, "lamp")}
                className={cn(
                  "h-8 rounded-md px-1 text-[11px] transition-colors",
                  active
                    ? "seg-active font-semibold text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {lamp.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Nameplate Text */}
      <div className="space-y-1.5 border-t border-border pt-3">
        <label htmlFor="world-desk-nameplate" className="text-xs font-medium text-foreground">
          Nameplate Label
        </label>
        <input
          id="world-desk-nameplate"
          type="text"
          maxLength={14}
          value={resolved.nameplateTag ?? ""}
          onChange={(e) => patch({ nameplateTag: e.target.value })}
          placeholder={memberFirstName}
          className="h-9 w-full rounded-md border border-input bg-field px-2.5 text-xs text-foreground placeholder:text-muted-foreground/75 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20"
        />
      </div>
    </div>
  );
}

const SHOWCASE_ANGLES: ReadonlyArray<{ id: DeskShowcasePreset; label: string }> = [
  { id: "hero", label: "Front" },
  { id: "item", label: "Desk Item" },
  { id: "chair", label: "Chair" },
  { id: "top", label: "Top" },
];

export function DeskShowcaseViewBar({
  angle,
  onSelectAngle,
  onBoop,
}: {
  angle: DeskShowcasePreset;
  onSelectAngle: (next: DeskShowcasePreset) => void;
  onBoop?: () => void;
}) {
  return (
    <div className="pointer-events-none flex flex-col items-center gap-1.5 pt-11 md:fixed md:bottom-5 md:left-5 md:items-start md:pt-0">
      <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 rounded-full border border-border bg-surface/94 p-1 shadow-[var(--shadow-popover)]">
        <span className="hidden items-center gap-1 pl-2 pr-1 text-[11px] font-medium text-muted-foreground sm:inline-flex">
          <Camera className="h-3 w-3" aria-hidden="true" />
          View
        </span>
        {SHOWCASE_ANGLES.map((a) => (
          <button
            key={a.id}
            type="button"
            aria-pressed={angle === a.id}
            onClick={() => {
              onSelectAngle(a.id);
              playDeskCustomizeSfx("camera");
            }}
            className={cn(
              "h-7 rounded-full px-2.5 text-[11px] transition-colors active:scale-95",
              angle === a.id
                ? "bg-primary font-semibold text-primary-foreground"
                : "font-medium text-muted-foreground hover:bg-subtle hover:text-foreground",
            )}
          >
            {a.label}
          </button>
        ))}
        {onBoop ? (
          <button
            type="button"
            onClick={onBoop}
            className="inline-flex h-7 items-center gap-1 rounded-full border border-border bg-canvas px-2.5 text-[11px] font-semibold text-foreground transition-colors hover:bg-subtle active:scale-95"
          >
            <Sparkles className="h-3 w-3 text-amber-500" aria-hidden="true" />
            Boop
          </button>
        ) : null}
      </div>
      <span className="hidden rounded-full bg-black/55 px-2.5 py-0.5 text-[10.5px] font-medium text-white/85 md:inline-block">
        Drag to orbit · Tap desk to bounce
      </span>
    </div>
  );
}
