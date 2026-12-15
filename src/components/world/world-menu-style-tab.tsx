"use client";

import { Check, RotateCcw, Shuffle } from "lucide-react";
import { useState } from "react";
import { WorldAvatarPreview3D } from "@/components/world/world-avatar-preview-3d";
import {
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
  HAT_ACCESSORY_OPTIONS,
  HEIGHT_OPTIONS,
  isLightHexColor,
  MOBILITY_OPTIONS,
  normalizeStyleForEditor,
  OUTFIT_OPTIONS,
  POSTURE_OPTIONS,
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
  onSelect,
}: {
  label: string;
  swatches: ReadonlyArray<{ hex: string; name: string }>;
  value: string;
  onSelect: (hex: string) => void;
}) {
  return (
    <section className="space-y-1.5">
      <div className="flex items-center justify-between px-0.5">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
        <span className="font-mono text-[10px] text-muted-foreground/85">
          {swatches.find((s) => s.hex.toLowerCase() === value.toLowerCase())?.name ?? ""}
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
  layout?: "stacked" | "split" | "responsive";
  lowPowerPreview?: boolean;
}

export function WorldMenuStyleTab({
  selfStyle,
  onChangeStyle,
  previewHeightClass = "h-36 sm:h-40",
  layout = "stacked",
  lowPowerPreview = false,
}: WorldMenuStyleTabProps) {
  const [subTab, setSubTab] = useState<StyleSubTab>("body");
  const resolved = normalizeStyleForEditor(selfStyle);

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
      accessory: pick(HAT_ACCESSORY_OPTIONS).id,
      hideBackpack: Math.random() < 0.35,
    });
  }

  function handleReset() {
    onChangeStyle({
      shirtColor: resolved.shirtColor,
      skinColor: "#F5D0B5",
      pantsColor: "#334155",
      hairColor: "#362928",
      hairStyle: "classic",
      bodyBuild: "regular",
      heightPreset: "regular",
      posture: "upright",
      chinStyle: "normal",
      genderStyle: "unisex",
      outfitStyle: "sweater",
      mobility: "standing",
      eyewear: "none",
      accessory: "none",
      hideBackpack: false,
    });
  }

  const previewColumn = (
    <div
      className={cn(
        "shrink-0 space-y-2.5",
        layout === "split"
          ? "w-[188px] sm:w-[230px]"
          : layout === "responsive"
            ? "w-full md:w-[280px] lg:w-[320px]"
            : "w-full",
      )}
    >
      <WorldAvatarPreview3D
        style={resolved}
        heightClass={
          layout === "split"
            ? "h-44 sm:h-52"
            : layout === "responsive"
              ? "h-36 md:h-[296px]"
              : previewHeightClass
        }
        lowPower={lowPowerPreview}
      />

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        <button
          type="button"
          onClick={handleRandomize}
          className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2.5 font-mono text-[10.5px] font-semibold text-primary active:scale-95"
        >
          <Shuffle className="h-3 w-3" aria-hidden="true" />
          Shuffle
        </button>
        <button
          type="button"
          onClick={handleReset}
          title="Reset avatar traits"
          className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full border border-border bg-canvas px-2 font-mono text-[10.5px] font-medium text-muted-foreground hover:bg-subtle hover:text-foreground active:scale-95"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Reset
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
    </div>
  );

  const controlsColumn = (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5">
      {/* Category Sub-Tabs */}
      <div className="grid shrink-0 grid-cols-4 gap-1 rounded-lg bg-subtle/80 p-1">
        {SUB_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={cn(
              "h-8 rounded-md font-mono text-[11px] font-semibold transition-colors sm:h-7",
              subTab === t.id
                ? "seg-active text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Scrollable Option Body (keeps 3D preview always visible!) */}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain pr-0.5 pb-2">
        {subTab === "body" ? (
          <>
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
          </>
        ) : null}

        {subTab === "face" ? (
          <>
            <OptionChips
              label="Style & Features"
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
          </>
        ) : null}

        {subTab === "hair" ? (
          <>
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
          </>
        ) : null}

        {subTab === "fit" ? (
          <>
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
              options={HAT_ACCESSORY_OPTIONS}
              value={resolved.accessory}
              onSelect={(accessory) => patchStyle({ accessory })}
            />
            <button
              type="button"
              onClick={() => patchStyle({ hideBackpack: !resolved.hideBackpack })}
              className="flex h-9 w-full items-center justify-between rounded-lg border border-border bg-canvas px-3 text-xs font-medium text-foreground hover:bg-subtle sm:h-8"
            >
              <span>OJT Backpack</span>
              <span className="font-mono text-[10.5px] font-semibold text-primary">
                {resolved.hideBackpack ? "Hidden" : "Equipped"}
              </span>
            </button>
          </>
        ) : null}
      </div>
    </div>
  );

  return (
    <div
      className={cn(
        "flex h-full min-h-0 gap-4",
        layout === "split"
          ? "flex-row items-stretch"
          : layout === "responsive"
            ? "flex-col md:flex-row md:items-stretch"
            : "flex-col",
      )}
    >
      {previewColumn}
      {controlsColumn}
    </div>
  );
}
