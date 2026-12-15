"use client";

import { AlertCircle, Check, Loader2, Undo2, X } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type SyntheticEvent,
} from "react";
import { PhotoCropStage } from "@/components/ui/photo-crop-stage";
import {
  PhotoEditorControls,
  type EditorTab,
} from "@/components/ui/photo-editor-controls";
import type { CompressedPhotoVariants } from "@/lib/media/compress-webp";
import {
  computeExportDimensions,
  createEditorPreviewSource,
  DEFAULT_PHOTO_EDIT_STATE,
  exportEditedPhotoFile,
  fitCropToAspect,
  getOrientedDimensions,
  hasPhotoEdits,
  PHOTO_FILTER_PRESETS,
  rotateStep,
  type CropAspectPreset,
  type DecodedPreviewBitmap,
  type PhotoEditState,
  type PhotoFilterPreset,
} from "@/lib/media/image-editor";

export interface PhotoEditorApplyResult {
  file: File;
  width: number;
  height: number;
  replaced: boolean;
  variants: CompressedPhotoVariants;
}

interface PhotoEditorDialogProps {
  open: boolean;
  sourceFile: File | null;
  isLoadingSource?: boolean;
  loadError?: string;
  allowReplace?: boolean;
  onCancel: () => void;
  onApply: (result: PhotoEditorApplyResult) => void;
}

export function PhotoEditorDialog({
  open,
  sourceFile,
  isLoadingSource = false,
  loadError = "",
  allowReplace = true,
  onCancel,
  onApply,
}: PhotoEditorDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const [tab, setTab] = useState<EditorTab>("crop");
  const [replacedFile, setReplacedFile] = useState<File | null>(null);
  const [editState, setEditState] = useState<PhotoEditState>(
    DEFAULT_PHOTO_EDIT_STATE,
  );
  const [decodedPreview, setDecodedPreview] = useState<{
    forFile: File | null;
    bitmap: DecodedPreviewBitmap | null;
    error: string;
  }>({ forFile: null, bitmap: null, error: "" });
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  const activeFile = replacedFile ?? sourceFile;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Decode and downscale once to <= 1280px so mobile browsers never hold
  // a raw 12-48MP RGBA bitmap in RAM while editing.
  useEffect(() => {
    if (!open || !activeFile) return;

    let cancelled = false;
    let created: DecodedPreviewBitmap | null = null;
    createEditorPreviewSource(activeFile)
      .then((bitmap) => {
        if (cancelled) {
          bitmap.release();
          return;
        }
        created = bitmap;
        setDecodedPreview({ forFile: activeFile, bitmap, error: "" });
      })
      .catch(() => {
        if (cancelled) return;
        setDecodedPreview({
          forFile: activeFile,
          bitmap: null,
          error: "Unable to preview this image format. Try JPG, PNG, or WebP.",
        });
      });

    return () => {
      cancelled = true;
      created?.release();
    };
  }, [open, activeFile]);

  const previewReady =
    Boolean(activeFile) &&
    decodedPreview.forFile === activeFile &&
    decodedPreview.bitmap !== null;
  const previewError =
    decodedPreview.forFile === activeFile ? decodedPreview.error : "";
  const naturalWidth = previewReady ? decodedPreview.bitmap!.naturalWidth : 0;
  const naturalHeight = previewReady ? decodedPreview.bitmap!.naturalHeight : 0;

  const isModified = hasPhotoEdits(editState) || replacedFile !== null;
  const exportDims =
    naturalWidth > 0 && naturalHeight > 0
      ? computeExportDimensions(naturalWidth, naturalHeight, editState)
      : null;

  function resetAllState() {
    setTab("crop");
    setReplacedFile(null);
    setEditState(DEFAULT_PHOTO_EDIT_STATE);
    setDecodedPreview({ forFile: null, bitmap: null, error: "" });
    setExportError("");
  }

  function handleDialogClose(event: SyntheticEvent<HTMLDialogElement>) {
    event.stopPropagation();
    if (!open) return;
    resetAllState();
    onCancel();
  }

  function handlePickReplacement(event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.files?.[0];
    event.target.value = "";
    if (!next) return;
    setReplacedFile(next);
    setEditState(DEFAULT_PHOTO_EDIT_STATE);
    setExportError("");
  }

  function handleRotate(delta: -1 | 1) {
    setEditState((prev) => {
      const nextRotation = rotateStep(prev.rotation, delta);
      const nextOriented = getOrientedDimensions(
        naturalWidth,
        naturalHeight,
        nextRotation,
      );
      return {
        ...prev,
        rotation: nextRotation,
        crop:
          prev.aspectPreset === "free"
            ? { x: 0, y: 0, width: 1, height: 1 }
            : fitCropToAspect(
                nextOriented.width,
                nextOriented.height,
                prev.aspectPreset,
              ),
      };
    });
  }

  function handleAspectChange(preset: CropAspectPreset) {
    const oriented = getOrientedDimensions(
      naturalWidth,
      naturalHeight,
      editState.rotation,
    );
    setEditState((prev) => ({
      ...prev,
      aspectPreset: preset,
      crop:
        preset === "free"
          ? prev.crop
          : fitCropToAspect(oriented.width, oriented.height, preset),
    }));
  }

  function handleSelectFilter(preset: PhotoFilterPreset) {
    const config = PHOTO_FILTER_PRESETS[preset];
    setEditState((prev) => ({
      ...prev,
      filterPreset: preset,
      brightness: config.brightness,
      contrast: config.contrast,
      saturation: config.saturation,
    }));
  }

  function handleSliderChange(
    key: "brightness" | "contrast" | "saturation",
    value: number,
  ) {
    setEditState((prev) => ({ ...prev, [key]: value, filterPreset: "original" }));
  }

  async function handleApply() {
    if (!activeFile) return;
    setIsExporting(true);
    setExportError("");
    try {
      const stateToExport =
        !hasPhotoEdits(editState) && replacedFile
          ? DEFAULT_PHOTO_EDIT_STATE
          : editState;
      const result = await exportEditedPhotoFile(
        activeFile,
        stateToExport,
        activeFile.name,
      );
      const wasReplaced = replacedFile !== null;
      resetAllState();
      onApply({ ...result, replaced: wasReplaced });
    } catch (error) {
      setExportError(
        error instanceof Error ? error.message : "Unable to export edited photo.",
      );
    } finally {
      setIsExporting(false);
    }
  }

  if (!open) {
    return null;
  }

  const displayError = exportError || loadError || previewError;

  return (
    <dialog
      ref={dialogRef}
      onClose={handleDialogClose}
      aria-label="Edit photo"
      className="fixed inset-0 z-50 m-0 hidden h-dvh w-full max-h-none max-w-none flex-col overflow-hidden rounded-none border-0 bg-zinc-950 p-0 text-zinc-100 open:flex backdrop:bg-black/80 sm:inset-auto sm:m-auto sm:h-[min(90dvh,760px)] sm:w-[min(96vw,52rem)] sm:rounded-2xl sm:border sm:border-white/12 sm:shadow-[var(--shadow-popover)]"
    >
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*,.heic,.heif"
        onChange={handlePickReplacement}
        className="sr-only"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handlePickReplacement}
        className="sr-only"
      />

      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-3 pt-[max(0.65rem,env(safe-area-inset-top))] pb-2.5 sm:px-4 sm:py-3">
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          disabled={isExporting}
          className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium text-zinc-300 transition-colors active:bg-white/10 hover:bg-white/10 hover:text-white disabled:opacity-40"
        >
          <X className="h-4 w-4" aria-hidden="true" />
          <span>Cancel</span>
        </button>

        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-xs font-semibold text-white">
            Edit photo
          </span>
          {exportDims ? (
            <span className="hidden rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10.5px] text-zinc-300 tabular-nums sm:inline">
              {exportDims.width} × {exportDims.height}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          {hasPhotoEdits(editState) ? (
            <button
              type="button"
              onClick={() => setEditState(DEFAULT_PHOTO_EDIT_STATE)}
              disabled={isExporting}
              aria-label="Reset edits"
              title="Reset edits"
              className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium text-zinc-300 transition-colors active:bg-white/10 hover:bg-white/10 hover:text-white disabled:opacity-40"
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          ) : null}

          <button
            type="button"
            disabled={!previewReady || !isModified || isExporting}
            onClick={() => void handleApply()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground transition-opacity active:opacity-85 disabled:opacity-40"
          >
            {isExporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Apply</span>
          </button>
        </div>
      </header>

      {isLoadingSource || (Boolean(activeFile) && !previewReady && !displayError) ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 bg-zinc-950 text-xs text-zinc-400">
          <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden="true" />
          <span>Loading photo…</span>
        </div>
      ) : previewReady ? (
        <PhotoCropStage
          previewSource={decodedPreview.bitmap!.canvas}
          naturalWidth={naturalWidth}
          naturalHeight={naturalHeight}
          state={editState}
          showCropOverlay={tab === "crop"}
          onCropChange={(nextCrop) =>
            setEditState((prev) => ({ ...prev, crop: nextCrop }))
          }
        />
      ) : (
        <div className="flex min-h-0 flex-1 items-center justify-center bg-zinc-950 px-6 text-center text-xs text-zinc-400">
          {displayError || "No photo loaded."}
        </div>
      )}

      {displayError && previewReady ? (
        <div
          role="alert"
          className="mx-4 mb-2 flex items-center gap-2 rounded-lg border border-red-400/35 bg-red-500/15 px-3 py-2 text-xs text-red-200"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{displayError}</span>
        </div>
      ) : null}

      <PhotoEditorControls
        tab={tab}
        editState={editState}
        previewReady={previewReady}
        isExporting={isExporting}
        allowReplace={allowReplace}
        onTabChange={setTab}
        onRotate={handleRotate}
        onToggleFlipX={() =>
          setEditState((prev) => ({ ...prev, flipX: !prev.flipX }))
        }
        onToggleFlipY={() =>
          setEditState((prev) => ({ ...prev, flipY: !prev.flipY }))
        }
        onAspectChange={handleAspectChange}
        onSelectFilter={handleSelectFilter}
        onSliderChange={handleSliderChange}
        onOpenGallery={() => galleryInputRef.current?.click()}
        onOpenCamera={() => cameraInputRef.current?.click()}
      />
    </dialog>
  );
}
