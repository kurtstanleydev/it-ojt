"use client";

import { Check, Shuffle } from "lucide-react";
import { useState } from "react";
import { WorldAvatarPreview3D } from "@/components/world/world-avatar-preview-3d";
import {
  ACCESSORY_OPTIONS,
  AVATAR_HAIR_SWATCHES,
  AVATAR_PANTS_SWATCHES,
  AVATAR_QUICK_PRESETS,
  AVATAR_SHIRT_SWATCHES,
  AVATAR_SKIN_SWATCHES,
  BODY_BUILD_OPTIONS,
  CHIN_OPTIONS,
  EYEWEAR_OPTIONS,
  GENDER_OPTIONS,
  HAIR_STYLE_OPTIONS,
  HEIGHT_OPTIONS,
  MOBILITY_OPTIONS,
  OUTFIT_OPTIONS,
  POSTURE_OPTIONS,
  resolveAvatarStyle,
} from "@/lib/world/avatar/avatar-style-catalog";
import type { WorldAvatarStyle } from "@/lib/world/types";
import { cn } from "@/lib/utils";

type StyleSubTab = "body" | "face" | "hair" | "fit";

const SUB_TABS: ReadonlyArray<{ id: StyleSubTab; label: string }> = [
  { id: "body", label: "Body" },
  { id: "face", label: "Face" },
  { id: "hair", label: "Hair" },
  { id: "fit", label: "Fit" },
];

function SwatchGrid({
  label,
  swatches,
  value,
  darkCheck = false,
  onSelect,
}: {
  label: string;
  swatches: ReadonlyArray<{ hex: string; name: string }>;
  value: string;
  darkCheck?: boolean;
  onSelect: (hex: string) => void;
}) {
  return (
    <section className="space-y-1.5">
      <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-8">
        {swatches.map(({ hex, name }) => {
          const selected = value.toLowerCase() === hex.toLowerCase();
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
                "flex h-8 items-center justify-center rounded-lg border transition-transform duration-150 active:scale-[0.94]",
                selected
                  ? "border-foreground ring-2 ring-foreground/30 ring-offset-1 ring-offset-surface"
                  : "border-black/15 opacity-90 hover:opacity-100",
              )}
            >
              {selected ? (
                <Check
                  className={cn(
                    "h-3.5 w-3.5",
                    darkCheck
                      ? "text-zinc-900 drop-shadow-[0_1px_1px_rgba(255,255,255,0.75)]"
                      : "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]",
                  )}
                  strokeWidth={2.7}
                  aria-hidden="true"
                />
              ) : null}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function OptionChips<T extends string>({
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
      <div className={cn("grid gap-1.5", cols === 3 ? "grid-cols-3" : "grid-cols-2")}>
        {options.map((opt) => {
          const selected = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onSelect(opt.id)}
              className={cn(
                "flex h-8 items-center justify-between gap-1.5 rounded-lg border px-2.5 text-left text-[11.5px] font-medium transition-colors active:scale-[0.97]",
                selected
                  ? "border-primary bg-primary/12 text-primary"
                  : "border-border bg-canvas text-foreground hover:bg-subtle",
              )}
            >
              <span className="truncate">{opt.label}</span>
              {selected ? <Check className="h-3 w-3 shrink-0" aria-hidden="true" /> : null}
            </button>
          );
        })}
      </div>
    </section>
  );
}

interface WorldMenuStyleTabProps {
  selfStyle: WorldAvatarStyle;
  onChangeStyle: (next: WorldAvatarStyle) => void;
  previewHeightClass?: string;
}

export function WorldMenuStyleTab({
  selfStyle,
  onChangeStyle,
  previewHeightClass = "h-40",
}: WorldMenuStyleTabProps) {
  const [subTab, setSubTab] = useState<StyleSubTab>("body");
  const resolved = resolveAvatarStyle(selfStyle);

  function patchStyle(patch: Partial<WorldAvatarStyle>) {
    onChangeStyle({ ...resolved, ...patch });
  }

  function handleRandomize() {
    const pick = <T,>(arr: readonly T[]): T =>
      arr[Math.floor(Math.random() * arr.length)]!;
    onChangeStyle({
      skinColor: pick(AVATAR_SKIN_SWATCHES).hex,
      shirtColor: pick(AVATAR_SHIRT_SWATCHES).hex,
      pantsColor: pick(AVATAR_PANTS_SWATCHES).hex,
      hairColor: pick(AVATAR_HAIR_SWATCHES).hex,
      hairStyle: pick(HAIR_STYLE_OPTIONS).id,
      bodyBuild: pick(BODY_BUILD_OPTIONS).id,
      heightPreset: pick(HEIGHT_OPTIONS).id,
      posture: pick(POSTURE_OPTIONS).id,
      chinStyle: pick(CHIN_OPTIONS).id,
      genderStyle: pick(GENDER_OPTIONS).id,
      outfitStyle: pick(OUTFIT_OPTIONS).id,
      mobility: Math.random() < 0.2 ? "wheelchair" : "standing",
      eyewear: pick(EYEWEAR_OPTIONS).id,
      accessory: pick(ACCESSORY_OPTIONS).id,
      hideBackpack: Math.random() < 0.35,
    });
  }

  return (
    <div className="space-y-3">
      {/* Live Interactive 3D Avatar Turntable + Quick Presets */}
      <WorldAvatarPreview3D style={resolved} heightClass={previewHeightClass} />

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        <button
          type="button"
          onClick={handleRandomize}
          className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2.5 font-mono text-[10.5px] font-semibold text-primary active:scale-95"
        >
          <Shuffle className="h-3 w-3" aria-hidden="true" />
          Shuffle
        </button>
        {AVATAR_QUICK_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => patchStyle(preset.style)}
            className="inline-flex h-7 shrink-0 items-center rounded-full border border-border bg-canvas px-2.5 font-mono text-[10.5px] font-medium text-foreground hover:bg-subtle active:scale-95"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Category Sub-Tabs */}
      <div className="grid grid-cols-4 gap-1 rounded-lg bg-subtle/80 p-1">
        {SUB_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={cn(
              "h-7 rounded-md font-mono text-[11px] font-semibold transition-colors",
              subTab === t.id
                ? "seg-active text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === "body" ? (
        <div className="space-y-3">
          <SwatchGrid
            label="Skin Tone"
            swatches={AVATAR_SKIN_SWATCHES}
            value={resolved.skinColor}
            onSelect={(skinColor) => patchStyle({ skinColor })}
          />
          <OptionChips
            label="Body Build"
            options={BODY_BUILD_OPTIONS}
            value={resolved.bodyBuild}
            onSelect={(bodyBuild) => patchStyle({ bodyBuild })}
          />
          <OptionChips
            label="Height"
            options={HEIGHT_OPTIONS}
            value={resolved.heightPreset}
            cols={3}
            onSelect={(heightPreset) => patchStyle({ heightPreset })}
          />
          <OptionChips
            label="Posture"
            options={POSTURE_OPTIONS}
            value={resolved.posture}
            cols={3}
            onSelect={(posture) => patchStyle({ posture })}
          />
          <OptionChips
            label="Mobility"
            options={MOBILITY_OPTIONS}
            value={resolved.mobility}
            onSelect={(mobility) => patchStyle({ mobility })}
          />
        </div>
      ) : null}

      {subTab === "face" ? (
        <div className="space-y-3">
          <OptionChips
            label="Style / Expression"
            options={GENDER_OPTIONS}
            value={resolved.genderStyle}
            cols={3}
            onSelect={(genderStyle) => patchStyle({ genderStyle })}
          />
          <OptionChips
            label="Jaw & Chin Shape"
            options={CHIN_OPTIONS}
            value={resolved.chinStyle}
            onSelect={(chinStyle) => patchStyle({ chinStyle })}
          />
          <OptionChips
            label="Eyewear"
            options={EYEWEAR_OPTIONS}
            value={resolved.eyewear}
            cols={3}
            onSelect={(eyewear) => patchStyle({ eyewear })}
          />
        </div>
      ) : null}

      {subTab === "hair" ? (
        <div className="space-y-3">
          <OptionChips
            label="Hairstyle"
            options={HAIR_STYLE_OPTIONS}
            value={resolved.hairStyle}
            cols={3}
            onSelect={(hairStyle) => patchStyle({ hairStyle })}
          />
          <SwatchGrid
            label="Hair Color"
            swatches={AVATAR_HAIR_SWATCHES}
            value={resolved.hairColor}
            onSelect={(hairColor) => patchStyle({ hairColor })}
          />
        </div>
      ) : null}

      {subTab === "fit" ? (
        <div className="space-y-3">
          <OptionChips
            label="Outfit Top"
            options={OUTFIT_OPTIONS}
            value={resolved.outfitStyle}
            cols={3}
            onSelect={(outfitStyle) => patchStyle({ outfitStyle })}
          />
          <SwatchGrid
            label="Top Color"
            swatches={AVATAR_SHIRT_SWATCHES}
            value={resolved.shirtColor}
            onSelect={(shirtColor) => patchStyle({ shirtColor })}
          />
          <SwatchGrid
            label="Pants / Skirt Color"
            swatches={AVATAR_PANTS_SWATCHES}
            value={resolved.pantsColor}
            onSelect={(pantsColor) => patchStyle({ pantsColor })}
          />
          <OptionChips
            label="Hat & Headgear"
            options={ACCESSORY_OPTIONS}
            value={resolved.accessory}
            onSelect={(accessory) => patchStyle({ accessory })}
          />
          <button
            type="button"
            onClick={() => patchStyle({ hideBackpack: !resolved.hideBackpack })}
            className="flex h-8 w-full items-center justify-between rounded-lg border border-border bg-canvas px-3 text-xs font-medium text-foreground hover:bg-subtle"
          >
            <span>OJT Backpack</span>
            <span className="font-mono text-[10.5px] font-semibold text-primary">
              {resolved.hideBackpack ? "Hidden" : "Equipped"}
            </span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
