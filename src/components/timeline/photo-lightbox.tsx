"use client";

import { AlertCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type TouchEvent as ReactTouchEvent } from "react";
import { PhotoEditForm } from "@/components/timeline/photo-edit-form";
import { PhotoLightboxFooter } from "@/components/timeline/photo-lightbox-footer";
import { PhotoLightboxHeader } from "@/components/timeline/photo-lightbox-header";
import {
  commitPhotoUpdate,
  deletePhotoRequest,
  useLightboxMediaUrls,
  usePhotoReplacement,
} from "@/components/timeline/use-photo-replacement";
import { PhotoEditorDialog } from "@/components/ui/photo-editor-dialog";
import { downloadSignedPhoto } from "@/lib/media/download-photo";
import { toManilaDateParts } from "@/lib/time";
import type { TimelinePhotoItem } from "@/lib/timeline/grouping";

const FALLBACK_PRESETS = ["Development", "Testing", "Documentation", "Meeting", "Support"] as const;
const MAX_TAGS = 10;

interface PhotoLightboxProps {
  photos: TimelinePhotoItem[];
  activeIndex: number | null;
  currentUserId: string;
  isAdmin?: boolean;
  presetTags?: readonly string[];
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
  onPhotoUpdated: (photo: TimelinePhotoItem) => void;
  onPhotoDeleted: (photoId: string) => void;
}

export function PhotoLightbox({
  photos,
  activeIndex,
  currentUserId,
  isAdmin = false,
  presetTags,
  onClose,
  onNavigate,
  onPhotoUpdated,
  onPhotoDeleted,
}: PhotoLightboxProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const swipeRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const photo = activeIndex !== null ? (photos[activeIndex] ?? null) : null;

  const [isEditing, setIsEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [caption, setCaption] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState("");
  const [logDate, setLogDate] = useState("");
  const [timeValue, setTimeValue] = useState("09:00");
  const [isMutating, setIsMutating] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const media = useLightboxMediaUrls(photos, activeIndex);
  const replacement = usePhotoReplacement();

  const effectivePresets = presetTags && presetTags.length > 0 ? presetTags : FALLBACK_PRESETS;
  const resolvedFullUrl = photo ? (media.signedFullById[photo.id] ?? photo.fullUrl) : undefined;
  const failedState = photo ? media.failedSrcById[photo.id] : undefined;
  const baseDisplaySrc = photo
    ? failedState === "all"
      ? undefined
      : failedState === "full"
        ? photo.thumbUrl
        : (resolvedFullUrl ?? photo.thumbUrl)
    : undefined;
  const displaySrc =
    isEditing && replacement.staged?.previewUrl
      ? replacement.staged.previewUrl
      : baseDisplaySrc;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (photo && !dialog.open) dialog.showModal();
    else if (!photo && dialog.open) dialog.close();
  }, [photo]);

  // Safari fallback for light-dismiss when <dialog closedby="any"> is unsupported
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    function handleBackdropClick(event: MouseEvent) {
      if (!dialog || event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) dialog.close();
    }

    dialog.addEventListener("click", handleBackdropClick);
    return () => dialog.removeEventListener("click", handleBackdropClick);
  }, []);

  useEffect(() => {
    if (activeIndex === null) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (isEditing || activeIndex === null) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const delta = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
      const next = activeIndex + delta;
      if (delta === 0 || next < 0 || next >= photos.length) return;
      event.preventDefault();
      setIsEditing(false);
      setConfirmingDelete(false);
      setErrorMessage("");
      onNavigate(next);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, isEditing, onNavigate, photos.length]);

  function openEditMode(target: TimelinePhotoItem) {
    const parts = toManilaDateParts(target.captured_at);
    replacement.clearStaged();
    setCaption(target.caption);
    setTags(target.tags);
    setCustomTagInput("");
    setLogDate(parts.logDate);
    setTimeValue(`${parts.timeHHmm.slice(0, 2)}:${parts.timeHHmm.slice(2, 4)}`);
    setConfirmingDelete(false);
    setErrorMessage("");
    setIsEditing(true);
  }

  function toggleTag(label: string) {
    setTags((prev) =>
      prev.some((t) => t.toLowerCase() === label.toLowerCase())
        ? prev.filter((t) => t.toLowerCase() !== label.toLowerCase())
        : prev.length < MAX_TAGS
          ? [...prev, label]
          : prev,
    );
  }

  function handleAddCustomTag() {
    const trimmed = customTagInput.trim().slice(0, 32);
    if (!trimmed) return;
    setTags((prev) =>
      prev.length >= MAX_TAGS || prev.some((t) => t.toLowerCase() === trimmed.toLowerCase())
        ? prev
        : [...prev, trimmed],
    );
    setCustomTagInput("");
  }

  function stepPhoto(delta: -1 | 1) {
    if (activeIndex === null) return;
    const next = activeIndex + delta;
    if (next < 0 || next >= photos.length) return;
    replacement.clearStaged();
    setIsEditing(false);
    setConfirmingDelete(false);
    setErrorMessage("");
    onNavigate(next);
  }

  function handleTouchStart(event: ReactTouchEvent<HTMLDivElement>) {
    if (isEditing || event.touches.length !== 1) {
      swipeRef.current = null;
      return;
    }
    if ((window.visualViewport?.scale ?? 1) > 1.05) {
      swipeRef.current = null;
      return;
    }
    const touch = event.touches[0];
    if (!touch) return;
    swipeRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
  }

  function handleTouchEnd(event: ReactTouchEvent<HTMLDivElement>) {
    const start = swipeRef.current;
    swipeRef.current = null;
    if (isEditing || !start || event.changedTouches.length === 0) return;
    if ((window.visualViewport?.scale ?? 1) > 1.05) return;
    const end = event.changedTouches[0];
    if (!end) return;
    const dx = end.clientX - start.x;
    const dy = end.clientY - start.y;
    const elapsed = Math.max(1, Date.now() - start.time);
    if (dy > 0 && dy > Math.abs(dx) * 1.4) {
      const verticalVelocity = dy / elapsed;
      if (dy >= 96 || (dy >= 48 && verticalVelocity > 0.35)) {
        dialogRef.current?.close();
      }
      return;
    }
    if (Math.abs(dx) < Math.abs(dy) * 1.2) return;
    const velocity = Math.abs(dx) / elapsed;
    if (Math.abs(dx) >= 56 || (Math.abs(dx) >= 28 && velocity > 0.3)) {
      stepPhoto(dx < 0 ? 1 : -1);
    }
  }

  async function handleSaveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!photo) return;
    const safeTime = /^\d{2}:\d{2}$/.test(timeValue) ? timeValue : "00:00";
    const parsedDate = new Date(`${logDate}T${safeTime}:00+08:00`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(logDate) || Number.isNaN(parsedDate.getTime())) {
      setErrorMessage("Enter a valid date and time.");
      return;
    }

    setIsMutating(true);
    setErrorMessage("");

    try {
      const result = await commitPhotoUpdate({
        photo,
        caption,
        tags,
        logDate,
        capturedAt: parsedDate.toISOString(),
        stagedFile: replacement.staged?.file ?? null,
      });
      if (!result.ok) {
        setErrorMessage(result.error);
        setIsMutating(false);
        return;
      }
      if (result.fullUrl) {
        media.setFreshFullUrl(photo.id, result.fullUrl);
      } else if (result.replaced) {
        media.clearFailedState(photo.id);
      }
      onPhotoUpdated(result.photo);
      replacement.clearStaged();
      setIsEditing(false);
      setIsMutating(false);
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Network error while updating photo.",
      );
      setIsMutating(false);
    }
  }

  async function handleDelete() {
    if (!photo) return;
    setIsMutating(true);
    setErrorMessage("");
    try {
      const result = await deletePhotoRequest(photo.id);
      if (!result.ok) {
        setErrorMessage(result.error);
        setIsMutating(false);
        return;
      }
      setConfirmingDelete(false);
      setIsEditing(false);
      setIsMutating(false);
      onPhotoDeleted(photo.id);
      router.refresh();
    } catch {
      setErrorMessage("Network error while deleting photo.");
      setIsMutating(false);
    }
  }

  const isOwner = photo ? photo.user_id === currentUserId : false;
  const displayParts = photo ? toManilaDateParts(photo.captured_at) : null;
  const displayTime = displayParts
    ? `${displayParts.timeHHmm.slice(0, 2)}:${displayParts.timeHHmm.slice(2, 4)}`
    : "";

  async function handleDownloadActive() {
    if (!photo) return;
    const targetUrl =
      resolvedFullUrl ?? (await media.requestFreshFullUrl(photo.id)) ?? photo.thumbUrl;
    if (!targetUrl) return;
    const filename = `${displayParts?.logDate ?? photo.log_date}_${displayParts?.timeHHmm ?? "photo"}.webp`;
    try {
      await downloadSignedPhoto({
        initialUrl: targetUrl,
        filename,
        refreshUrl: () => media.requestFreshFullUrl(photo.id),
      });
    } catch {
      setErrorMessage("Unable to download photo right now. Please refresh.");
    }
  }

  return (
    <>
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      onClose={(event) => {
        if (event.target !== dialogRef.current) return;
        replacement.clearStaged();
        setIsEditing(false);
        setConfirmingDelete(false);
        setCustomTagInput("");
        setErrorMessage("");
        onClose();
      }}
      aria-label="Photo details"
      className="fixed inset-0 m-0 h-dvh w-full max-h-none max-w-none overflow-y-auto rounded-none border-0 bg-zinc-950 p-0 text-zinc-50 sm:inset-auto sm:m-auto sm:h-auto sm:max-h-[92dvh] sm:w-[min(96vw,56rem)] sm:rounded-lg sm:border sm:border-border sm:bg-surface sm:text-foreground sm:shadow-[var(--shadow-popover)]"
    >
      {photo ? (
        <div className="flex min-h-full flex-col sm:min-h-0">
          <PhotoLightboxHeader
            authorName={photo.authorName ?? "Intern"}
            logDate={displayParts?.logDate}
            displayTime={displayTime}
            activeIndex={activeIndex}
            totalPhotos={photos.length}
            canDownload={Boolean(resolvedFullUrl || photo.thumbUrl)}
            onDownload={() => void handleDownloadActive()}
            onStep={stepPhoto}
            onClose={() => dialogRef.current?.close()}
          />

          {/* Photo Stage */}
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="flex flex-1 items-center justify-center bg-zinc-950 p-0 [touch-action:pan-y_pinch-zoom] sm:max-h-[60dvh] sm:min-h-[260px] sm:flex-initial sm:p-4"
          >
            {displaySrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${photo.id}-${displaySrc}`}
                src={displaySrc}
                alt={photo.caption || `Photo from ${photo.log_date}`}
                decoding="async"
                onError={() => {
                  if (displaySrc === resolvedFullUrl && photo.thumbUrl && displaySrc !== photo.thumbUrl) {
                    media.markFailed(photo.id, "full");
                    void media.requestFreshFullUrl(photo.id);
                  } else {
                    media.markFailed(photo.id, "all");
                  }
                }}
                className={`w-auto max-w-full rounded-none object-contain sm:max-h-[56dvh] sm:rounded-lg ${isEditing ? "max-h-[24dvh]" : "max-h-[64dvh]"}`}
              />
            ) : (
              <div className="py-12 text-sm text-zinc-400">Image unavailable</div>
            )}
          </div>

          {/* Caption + Thumb-Zone Controls */}
          <div
            className={`shrink-0 space-y-3.5 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-5 ${
              isEditing
                ? "mt-auto rounded-t-2xl bg-surface text-foreground sm:mt-0 sm:rounded-none"
                : "border-t border-white/10 bg-zinc-950 text-zinc-100 sm:border-border sm:bg-surface sm:text-foreground"
            }`}
          >
            {isEditing ? (
              <div aria-hidden="true" className="mx-auto -mt-0.5 mb-1 h-1 w-9 rounded-full bg-border sm:hidden" />
            ) : null}
            {errorMessage && !isEditing ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-400/35 bg-red-500/15 px-3 py-2 text-xs text-red-200 sm:border-destructive/30 sm:bg-destructive/10 sm:text-destructive"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            ) : null}

            {isEditing ? (
              <PhotoEditForm
                logDate={logDate}
                timeValue={timeValue}
                caption={caption}
                tags={tags}
                customTagInput={customTagInput}
                effectivePresets={effectivePresets}
                isMutating={isMutating}
                isResubmit={photo.status === "rejected"}
                reentersApprovalOnImageChange={!isAdmin && photo.status === "approved"}
                stagedImageMode={replacement.staged?.mode ?? null}
                errorMessage={errorMessage}
                onLogDateChange={setLogDate}
                onTimeValueChange={setTimeValue}
                onCaptionChange={setCaption}
                onToggleTag={toggleTag}
                onCustomTagInputChange={setCustomTagInput}
                onAddCustomTag={handleAddCustomTag}
                onOpenImageEditor={() =>
                  void replacement.openEditor({
                    currentUrl: resolvedFullUrl,
                    refreshUrl: () => media.requestFreshFullUrl(photo.id),
                  })
                }
                onReplaceFileSelected={(file) => {
                  setErrorMessage("");
                  replacement.stageFile(file, "replaced");
                }}
                onClearStagedImage={replacement.clearStaged}
                onCancel={() => {
                  replacement.clearStaged();
                  setIsEditing(false);
                }}
                onSubmit={handleSaveEdit}
              />
            ) : (
              <PhotoLightboxFooter
                photo={photo}
                activeIndex={activeIndex}
                totalPhotos={photos.length}
                isOwner={isOwner}
                canDownload={Boolean(resolvedFullUrl || photo.thumbUrl)}
                confirmingDelete={confirmingDelete}
                isMutating={isMutating}
                onStep={stepPhoto}
                onDownload={() => void handleDownloadActive()}
                onEdit={() => openEditMode(photo)}
                onRequestDelete={() => setConfirmingDelete(true)}
                onCancelDelete={() => setConfirmingDelete(false)}
                onConfirmDelete={() => void handleDelete()}
              />
            )}
          </div>
        </div>
      ) : null}
    </dialog>

    <PhotoEditorDialog
      open={replacement.editorOpen}
      sourceFile={replacement.editorSourceFile}
      isLoadingSource={replacement.isLoadingSource}
      loadError={replacement.sourceLoadError}
      onCancel={replacement.closeEditor}
      onApply={replacement.handleApplyEdit}
    />
    </>
  );
}
