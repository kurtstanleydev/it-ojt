"use client";

import {
  Camera,
  Crop,
  FlipHorizontal2,
  FlipVertical2,
  ImagePlus,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
} from "lucide-react";
import {
  PHOTO_FILTER_PRESETS,
  type CropAspectPreset,
  type PhotoEditState,
  type PhotoFilterPreset,
} from "@/lib/media/image-editor";
import { cn } from "@/lib/utils";

export type EditorTab = "crop" | "adjust";

const ASPECT_OPTIONS: ReadonlyArray<{ id: CropAspectPreset; label: string }> = [
  { id: "free", label: "Free" },
  { id: "original", label: "Original" },
  { id: "4:3", label: "4:3" },
  { id: "16:9", label: "16:9" },
  { id: "1:1", label: "1:1" },
];

const FILTER_OPTIONS: ReadonlyArray<PhotoFilterPreset> = [
  "original",
  "enhance",
  "document",
  "bw",
];

const ADJUST_SLIDERS = [
  { key: "brightness", label: "Brightness", min: -40, max: 40 },
  { key: "contrast", label: "Contrast", min: -40, max: 40 },
  { key: "saturation", label: "Saturation", min: -100, max: 50 },
] as const;

interface PhotoEditorControlsProps {
  tab: EditorTab;
  editState: PhotoEditState;
  previewReady: boolean;
  isExporting: boolean;
  allowReplace: boolean;
  onTabChange: (tab: EditorTab) => void;
  onRotate: (delta: -1 | 1) => void;
  onToggleFlipX: () => void;
  onToggleFlipY: () => void;
  onAspectChange: (preset: CropAspectPreset) => void;
  onSelectFilter: (preset: PhotoFilterPreset) => void;
  onSliderChange: (
    key: "brightness" | "contrast" | "saturation",
    value: number,
  ) => void;
  onOpenGallery: () => void;
  onOpenCamera: () => void;
}

export function PhotoEditorControls({
  tab,
  editState,
  previewReady,
  isExporting,
  allowReplace,
  onTabChange,
  onRotate,
  onToggleFlipX,
  onToggleFlipY,
  onAspectChange,
  onSelectFilter,
  onSliderChange,
  onOpenGallery,
  onOpenCamera,
}: PhotoEditorControlsProps) {
  const disabled = !previewReady || isExporting;

  return (
    <footer className="shrink-0 space-y-3 border-t border-white/10 bg-zinc-950/95 px-3.5 pt-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] sm:px-5 sm:pb-4">
      <div className="flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Photo editor tools"
          className="inline-flex h-8 items-center rounded-lg bg-white/8 p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "crop"}
            onClick={() => onTabChange("crop")}
            className={cn(
              "inline-flex h-full items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors",
              tab === "crop"
                ? "bg-white text-zinc-950"
                : "text-zinc-300 hover:text-white",
            )}
          >
            <Crop className="h-3.5 w-3.5" aria-hidden="true" />
            Crop &amp; Rotate
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "adjust"}
            onClick={() => onTabChange("adjust")}
            className={cn(
              "inline-flex h-full items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors",
              tab === "adjust"
                ? "bg-white text-zinc-950"
                : "text-zinc-300 hover:text-white",
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Adjust
          </button>
        </div>

        {allowReplace ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isExporting}
              onClick={onOpenGallery}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-2.5 text-xs font-medium text-zinc-100 transition-colors active:bg-white/15 hover:bg-white/15 disabled:opacity-40"
            >
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Replace</span>
            </button>
            <button
              type="button"
              disabled={isExporting}
              onClick={onOpenCamera}
              aria-label="Take replacement photo"
              title="Take photo"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/8 text-zinc-100 transition-colors active:bg-white/15 hover:bg-white/15 disabled:opacity-40 sm:hidden"
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>

      {tab === "crop" ? (
        <div className="space-y-2.5">
          <div className="grid grid-cols-4 gap-1.5 sm:flex sm:items-center sm:gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onRotate(-1)}
              aria-label="Rotate left 90 degrees"
              title="Rotate left"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-white/6 px-2.5 text-xs font-medium text-zinc-200 transition-colors active:bg-white/15 hover:bg-white/12 hover:text-white disabled:opacity-35 sm:h-8"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Rotate L</span>
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onRotate(1)}
              aria-label="Rotate right 90 degrees"
              title="Rotate right"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-white/6 px-2.5 text-xs font-medium text-zinc-200 transition-colors active:bg-white/15 hover:bg-white/12 hover:text-white disabled:opacity-35 sm:h-8"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Rotate R</span>
            </button>
            <button
              type="button"
              disabled={disabled}
              aria-pressed={editState.flipX}
              aria-label="Flip horizontally"
              title="Flip horizontal"
              onClick={onToggleFlipX}
              className={cn(
                "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors disabled:opacity-35 sm:h-8",
                editState.flipX
                  ? "border-primary bg-primary/25 text-white"
                  : "border-white/12 bg-white/6 text-zinc-200 active:bg-white/15 hover:bg-white/12 hover:text-white",
              )}
            >
              <FlipHorizontal2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Flip H</span>
            </button>
            <button
              type="button"
              disabled={disabled}
              aria-pressed={editState.flipY}
              aria-label="Flip vertically"
              title="Flip vertical"
              onClick={onToggleFlipY}
              className={cn(
                "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors disabled:opacity-35 sm:h-8",
                editState.flipY
                  ? "border-primary bg-primary/25 text-white"
                  : "border-white/12 bg-white/6 text-zinc-200 active:bg-white/15 hover:bg-white/12 hover:text-white",
              )}
            >
              <FlipVertical2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Flip V</span>
            </button>
          </div>

          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            {ASPECT_OPTIONS.map((option) => {
              const active = editState.aspectPreset === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  disabled={disabled}
                  aria-pressed={active}
                  onClick={() => onAspectChange(option.id)}
                  className={cn(
                    "inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-xs font-medium transition-colors disabled:opacity-35 sm:h-7",
                    active
                      ? "border-white bg-white text-zinc-950"
                      : "border-white/12 bg-white/5 text-zinc-300 active:bg-white/15 hover:bg-white/10 hover:text-white",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            {FILTER_OPTIONS.map((preset) => {
              const active = editState.filterPreset === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  disabled={disabled}
                  aria-pressed={active}
                  onClick={() => onSelectFilter(preset)}
                  className={cn(
                    "inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-xs font-medium transition-colors disabled:opacity-35 sm:h-7",
                    active
                      ? "border-white bg-white text-zinc-950"
                      : "border-white/12 bg-white/5 text-zinc-300 active:bg-white/15 hover:bg-white/10 hover:text-white",
                  )}
                >
                  {PHOTO_FILTER_PRESETS[preset].label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-4">
            {ADJUST_SLIDERS.map((slider) => {
              const val = editState[slider.key];
              return (
                <div key={slider.key} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <button
                      type="button"
                      onClick={() => onSliderChange(slider.key, 0)}
                      className="font-medium text-zinc-300 hover:text-white"
                    >
                      {slider.label}
                    </button>
                    <span className="font-mono text-zinc-400 tabular-nums">
                      {val > 0 ? `+${val}` : val}
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label={slider.label}
                    min={slider.min}
                    max={slider.max}
                    step={1}
                    value={val}
                    disabled={disabled}
                    onChange={(e) =>
                      onSliderChange(slider.key, Number(e.target.value))
                    }
                    className="h-1.5 w-full cursor-pointer accent-primary"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </footer>
  );
}
