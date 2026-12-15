"use client";

import {
  RotateCcw,
  Scissors,
  Shirt,
  Shuffle,
  Smile,
  Sparkles,
  User,
} from "lucide-react";
import { useState } from "react";
import { WorldAvatarPreview3D } from "@/components/world/world-avatar-preview-3d";
import {
  AvatarOptionChips,
  AvatarSwatchGrid,
} from "@/components/world/world-avatar-style-controls";
import {
  AVATAR_HAIR_SWATCHES,
  AVATAR_PANTS_SWATCHES,
  AVATAR_QUICK_PRESETS,
  AVATAR_SHIRT_SWATCHES,
  AVATAR_SHOE_SWATCHES,
  AVATAR_SKIN_SWATCHES,
  AVATAR_WHEELCHAIR_SWATCHES,
  BACK_ITEM_OPTIONS,
  BODY_BUILD_OPTIONS,
  CHIN_OPTIONS,
  EYE_STYLE_OPTIONS,
  EYEWEAR_OPTIONS,
  FACE_EXTRA_OPTIONS,
  FACIAL_HAIR_OPTIONS,
  GENDER_OPTIONS,
  HAIR_STYLE_OPTIONS,
  HAT_ACCESSORY_OPTIONS,
  HEIGHT_OPTIONS,
  MOBILITY_OPTIONS,
  normalizeStyleForEditor,
  OUTFIT_OPTIONS,
  POSTURE_OPTIONS,
} from "@/lib/world/avatar/avatar-style-catalog";
import type { WorldAvatarStyle } from "@/lib/world/types";
import { cn } from "@/lib/utils";

type StyleSubTab = "presets" | "body" | "face" | "hair" | "fit";

const SUB_TABS: ReadonlyArray<{
  id: StyleSubTab;
  label: string;
  icon: typeof User;
}> = [
  { id: "presets", label: "Presets", icon: Sparkles },
  { id: "body", label: "Katawan", icon: User },
  { id: "face", label: "Mukha", icon: Smile },
  { id: "hair", label: "Buhok", icon: Scissors },
  { id: "fit", label: "Suot", icon: Shirt },
];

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
    const next: WorldAvatarStyle = { ...resolved, ...patch };
    if (patch.backItem !== undefined) {
      next.hideBackpack = patch.backItem === "none";
    }
    onChangeStyle(next);
  }

  function handleRandomize() {
    const pick = <T,>(arr: readonly T[]): T =>
      arr[Math.floor(Math.random() * arr.length)]!;
    const backItem = pick(BACK_ITEM_OPTIONS).id;
    onChangeStyle({
      skinColor: pick(AVATAR_SKIN_SWATCHES).hex,
      shirtColor: pick(AVATAR_SHIRT_SWATCHES).hex,
      pantsColor: pick(AVATAR_PANTS_SWATCHES).hex,
      hairColor: pick(AVATAR_HAIR_SWATCHES).hex,
      shoeColor: pick(AVATAR_SHOE_SWATCHES).hex,
      wheelchairColor: pick(AVATAR_WHEELCHAIR_SWATCHES).hex,
      hairStyle: pick(HAIR_STYLE_OPTIONS).id,
      bodyBuild: pick(BODY_BUILD_OPTIONS).id,
      heightPreset: pick(HEIGHT_OPTIONS).id,
      posture: pick(POSTURE_OPTIONS).id,
      chinStyle: pick(CHIN_OPTIONS).id,
      genderStyle: pick(GENDER_OPTIONS).id,
      eyeStyle: pick(EYE_STYLE_OPTIONS).id,
      facialHair: Math.random() < 0.45 ? pick(FACIAL_HAIR_OPTIONS).id : "none",
      faceExtra: Math.random() < 0.35 ? pick(FACE_EXTRA_OPTIONS).id : "none",
      outfitStyle: pick(OUTFIT_OPTIONS).id,
      mobility: Math.random() < 0.18 ? "wheelchair" : "standing",
      eyewear: pick(EYEWEAR_OPTIONS).id,
      accessory: pick(HAT_ACCESSORY_OPTIONS).id,
      backItem,
      hideBackpack: backItem === "none",
    });
  }

  function handleReset() {
    onChangeStyle({
      shirtColor: resolved.shirtColor,
      skinColor: "#F5D0B5",
      pantsColor: "#334155",
      hairColor: "#362928",
      shoeColor: "#334362",
      wheelchairColor: "#2563EB",
      hairStyle: "classic",
      bodyBuild: "regular",
      heightPreset: "regular",
      posture: "upright",
      chinStyle: "normal",
      genderStyle: "unisex",
      eyeStyle: "classic",
      facialHair: "none",
      faceExtra: "none",
      outfitStyle: "sweater",
      mobility: "standing",
      eyewear: "none",
      accessory: "none",
      backItem: "backpack",
      hideBackpack: false,
    });
  }

  const previewColumn = (
    <div
      className={cn(
        "shrink-0 space-y-2",
        layout === "split"
          ? "w-[188px] sm:w-[232px]"
          : layout === "responsive"
            ? "w-full md:w-[276px] lg:w-[316px]"
            : "w-full",
      )}
    >
      <WorldAvatarPreview3D
        style={resolved}
        heightClass={
          layout === "split"
            ? "h-44 sm:h-52"
            : layout === "responsive"
              ? "h-36 md:h-[304px]"
              : previewHeightClass
        }
        lowPower={lowPowerPreview}
      />

      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={handleRandomize}
          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-2.5 font-mono text-[10.5px] font-semibold text-primary hover:bg-primary/15 active:scale-[0.97]"
        >
          <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Randomize</span>
        </button>
        <button
          type="button"
          onClick={handleReset}
          title="Reset avatar to default"
          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-border bg-canvas px-2.5 font-mono text-[10.5px] font-medium text-muted-foreground hover:bg-subtle hover:text-foreground active:scale-[0.97]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );

  const controlsColumn = (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5">
      {/* 5 Clean Category Tabs */}
      <div className="grid shrink-0 grid-cols-5 gap-1 rounded-lg bg-subtle/85 p-1">
        {SUB_TABS.map(({ id, label, icon: Icon }) => {
          const active = subTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={cn(
                "flex h-8 items-center justify-center gap-1 rounded-md px-1 font-mono text-[10px] font-semibold transition-colors sm:text-[10.5px]",
                active
                  ? "seg-active text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon
                className={cn("hidden h-3 w-3 shrink-0 sm:block", active ? "text-primary" : "")}
                aria-hidden="true"
              />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Option Body (keeps 3D turntable pinned & visible!) */}
      <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-contain pr-0.5 pb-2">
        {subTab === "presets" ? (
          <section className="space-y-2">
            <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              1-Tap Starter Looks
            </p>
            <div className="grid grid-cols-2 gap-2">
              {AVATAR_QUICK_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => patchStyle(preset.style)}
                  className="flex flex-col items-start rounded-xl border border-border bg-canvas p-2.5 text-left transition-colors hover:border-primary/50 hover:bg-subtle active:scale-[0.98]"
                >
                  <span className="text-xs font-semibold text-foreground">
                    {preset.label}
                  </span>
                  <span className="mt-0.5 text-[10.5px] text-muted-foreground">
                    {preset.caption}
                  </span>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {subTab === "body" ? (
          <>
            <AvatarSwatchGrid
              label="Kulay ng Balat"
              swatches={AVATAR_SKIN_SWATCHES}
              value={resolved.skinColor}
              onSelect={(skinColor) => patchStyle({ skinColor })}
            />
            <AvatarOptionChips
              label="Katawan"
              options={BODY_BUILD_OPTIONS}
              value={resolved.bodyBuild}
              cols={3}
              onSelect={(bodyBuild) => patchStyle({ bodyBuild })}
            />
            <AvatarOptionChips
              label="Tangkad"
              options={HEIGHT_OPTIONS}
              value={resolved.heightPreset}
              cols={3}
              onSelect={(heightPreset) => patchStyle({ heightPreset })}
            />
            <AvatarOptionChips
              label="Tindig / Likod"
              options={POSTURE_OPTIONS}
              value={resolved.posture}
              cols={3}
              onSelect={(posture) => patchStyle({ posture })}
            />
            <AvatarOptionChips
              label="Galaw"
              options={MOBILITY_OPTIONS}
              value={resolved.mobility}
              onSelect={(mobility) => patchStyle({ mobility })}
            />
            {resolved.mobility === "wheelchair" ? (
              <AvatarSwatchGrid
                label="Kulay ng Wheelchair"
                swatches={AVATAR_WHEELCHAIR_SWATCHES}
                value={resolved.wheelchairColor}
                allowCustom
                onSelect={(wheelchairColor) => patchStyle({ wheelchairColor })}
              />
            ) : null}
          </>
        ) : null}

        {subTab === "face" ? (
          <>
            <AvatarOptionChips
              label="Anyo"
              options={GENDER_OPTIONS}
              value={resolved.genderStyle}
              cols={3}
              onSelect={(genderStyle) => patchStyle({ genderStyle })}
            />
            <AvatarOptionChips
              label="Mata"
              options={EYE_STYLE_OPTIONS}
              value={resolved.eyeStyle}
              onSelect={(eyeStyle) => patchStyle({ eyeStyle })}
            />
            <AvatarOptionChips
              label="Baba"
              options={CHIN_OPTIONS}
              value={resolved.chinStyle}
              onSelect={(chinStyle) => patchStyle({ chinStyle })}
            />
            <AvatarOptionChips
              label="Bigote at Balbas"
              options={FACIAL_HAIR_OPTIONS}
              value={resolved.facialHair}
              cols={3}
              onSelect={(facialHair) => patchStyle({ facialHair })}
            />
            <AvatarOptionChips
              label="Salamin"
              options={EYEWEAR_OPTIONS}
              value={resolved.eyewear}
              cols={3}
              onSelect={(eyewear) => patchStyle({ eyewear })}
            />
            <AvatarOptionChips
              label="Mukha Extra"
              options={FACE_EXTRA_OPTIONS}
              value={resolved.faceExtra}
              onSelect={(faceExtra) => patchStyle({ faceExtra })}
            />
          </>
        ) : null}

        {subTab === "hair" ? (
          <>
            <AvatarOptionChips
              label="Gupit / Buhok"
              options={HAIR_STYLE_OPTIONS}
              value={resolved.hairStyle}
              cols={3}
              onSelect={(hairStyle) => patchStyle({ hairStyle })}
            />
            <AvatarSwatchGrid
              label="Kulay ng Buhok"
              swatches={AVATAR_HAIR_SWATCHES}
              value={resolved.hairColor}
              allowCustom
              onSelect={(hairColor) => patchStyle({ hairColor })}
            />
          </>
        ) : null}

        {subTab === "fit" ? (
          <>
            <AvatarOptionChips
              label="Damit"
              options={OUTFIT_OPTIONS}
              value={resolved.outfitStyle}
              cols={3}
              onSelect={(outfitStyle) => patchStyle({ outfitStyle })}
            />
            <AvatarSwatchGrid
              label="Kulay ng Damit"
              swatches={AVATAR_SHIRT_SWATCHES}
              value={resolved.shirtColor}
              allowCustom
              onSelect={(shirtColor) => patchStyle({ shirtColor })}
            />
            <AvatarSwatchGrid
              label="Pantalon / Palda"
              swatches={AVATAR_PANTS_SWATCHES}
              value={resolved.pantsColor}
              allowCustom
              onSelect={(pantsColor) => patchStyle({ pantsColor })}
            />
            <AvatarSwatchGrid
              label="Sapatos"
              swatches={AVATAR_SHOE_SWATCHES}
              value={resolved.shoeColor}
              allowCustom
              onSelect={(shoeColor) => patchStyle({ shoeColor })}
            />
            <AvatarOptionChips
              label="Sumbrero / Gamit"
              options={HAT_ACCESSORY_OPTIONS}
              value={resolved.accessory}
              cols={3}
              onSelect={(accessory) => patchStyle({ accessory })}
            />
            <AvatarOptionChips
              label="Bag / Likod"
              options={BACK_ITEM_OPTIONS}
              value={resolved.backItem}
              onSelect={(backItem) => patchStyle({ backItem })}
            />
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
