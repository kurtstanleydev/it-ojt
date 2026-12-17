"use client";

import { AlertCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState, type FormEvent } from "react";
import { PhotoEditForm } from "@/components/timeline/photo-edit-form";
import { PhotoLightboxFooter } from "@/components/timeline/photo-lightbox-footer";
import { PhotoLightboxHeader } from "@/components/timeline/photo-lightbox-header";
import { PhotoRevisionForm } from "@/components/timeline/photo-revision-form";
import {
  commitPhotoUpdate,
  deletePhotoRequest,
  useLightboxMediaUrls,
  usePhotoReplacement,
} from "@/components/timeline/use-photo-replacement";
import { PhotoEditorDialog } from "@/components/ui/photo-editor-dialog";
import { useLightboxDialog } from "@/components/ui/use-lightbox-dialog";
import { downloadSignedPhoto } from "@/lib/media/download-photo";
import { toManilaDateParts } from "@/lib/time";
import { toast } from "@/lib/ui/toast";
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
  const photo = activeIndex !== null ? (photos[activeIndex] ?? null) : null;

  const [isEditing, setIsEditing] = useState(false);
  const [isRequestingRevision, setIsRequestingRevision] = useState(false);
  const [revisionNote, setRevisionNote] = useState("");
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

  const clearStagedReplacement = replacement.clearStaged;
  const stepPhoto = useCallback(
    (delta: -1 | 1) => {
      if (activeIndex === null) return;
      const next = activeIndex + delta;
      if (next < 0 || next >= photos.length) return;
      clearStagedReplacement();
      setIsEditing(false);
      setIsRequestingRevision(false);
      setRevisionNote("");
      setConfirmingDelete(false);
      setErrorMessage("");
      onNavigate(next);
    },
    [activeIndex, photos.length, clearStagedReplacement, onNavigate],
  );

  const { dialogRef, closeDialog, handleTouchStart, handleTouchEnd } =
    useLightboxDialog({
      open: Boolean(photo),
      activeIndex,
      totalCount: photos.length,
      disabled: isEditing || isRequestingRevision,
      onStep: stepPhoto,
    });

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
        staged: replacement.staged,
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
      toast.success("Photo updated", { id: "photo-update" });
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
      toast.info("Photo deleted", { id: "photo-delete" });
      router.refresh();
    } catch {
      setErrorMessage("Network error while deleting photo.");
      setIsMutating(false);
    }
  }

  async function handleRequestRevisionSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!photo) return;
    const trimmed = revisionNote.trim();
    if (!trimmed) {
      setErrorMessage("Choose at least one item or enter what needs revision.");
      return;
    }
    setIsMutating(true);
    setErrorMessage("");
    try {
      const response = await fetch("/api/photos/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          photoIds: [photo.id],
          decision: "rejected",
          reviewNote: trimmed,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setErrorMessage(payload.error ?? "Unable to send revision request.");
        setIsMutating(false);
        return;
      }
      onPhotoUpdated({
        ...photo,
        status: "rejected",
        review_note: trimmed,
      });
      setIsRequestingRevision(false);
      setRevisionNote("");
      setIsMutating(false);
      toast.info("Revision requested", {
        id: "photo-revision",
        description: `${photo.authorName ?? "Intern"} will be notified to update this photo.`,
      });
      router.refresh();
    } catch {
      setErrorMessage("Network error while sending revision request.");
      setIsMutating(false);
    }
  }

  const isOwner = photo ? photo.user_id === currentUserId : false;
  const canRequestRevision = Boolean(isAdmin && photo && !isOwner);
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

  if (!photo) {
    return null;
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
        setIsRequestingRevision(false);
        setRevisionNote("");
        setConfirmingDelete(false);
        setCustomTagInput("");
        setErrorMessage("");
        onClose();
      }}
      aria-label="Photo details"
      className="fixed inset-0 m-0 h-dvh w-full max-h-none max-w-none overflow-y-auto rounded-none border-0 bg-zinc-950 p-0 text-zinc-50 sm:inset-auto sm:m-auto sm:h-auto sm:max-h-[92dvh] sm:w-[min(96vw,56rem)] sm:rounded-lg sm:border sm:border-border sm:bg-surface sm:text-foreground sm:shadow-[var(--shadow-popover)]"
    >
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
            onClose={closeDialog}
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
              isEditing || isRequestingRevision
                ? "mt-auto rounded-t-2xl bg-surface text-foreground sm:mt-0 sm:rounded-none"
                : "border-t border-white/10 bg-zinc-950 text-zinc-100 sm:border-border sm:bg-surface sm:text-foreground"
            }`}
          >
            {isEditing || isRequestingRevision ? (
              <div aria-hidden="true" className="mx-auto -mt-0.5 mb-1 h-1 w-9 rounded-full bg-border sm:hidden" />
            ) : null}
            {errorMessage && !isEditing && !isRequestingRevision ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-400/35 bg-red-500/15 px-3 py-2 text-xs text-red-200 sm:border-destructive/30 sm:bg-destructive/10 sm:text-destructive"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            ) : null}

            {isRequestingRevision ? (
              <PhotoRevisionForm
                authorName={photo.authorName ?? "Intern"}
                revisionNote={revisionNote}
                isSubmitting={isMutating}
                errorMessage={errorMessage}
                onRevisionNoteChange={setRevisionNote}
                onCancel={() => {
                  setIsRequestingRevision(false);
                  setRevisionNote("");
                  setErrorMessage("");
                }}
                onSubmit={handleRequestRevisionSubmit}
              />
            ) : isEditing ? (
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
                canRequestRevision={canRequestRevision}
                canDownload={Boolean(resolvedFullUrl || photo.thumbUrl)}
                confirmingDelete={confirmingDelete}
                isMutating={isMutating}
                onStep={stepPhoto}
                onDownload={() => void handleDownloadActive()}
                onEdit={() => openEditMode(photo)}
                onRequestRevision={() => {
                  setRevisionNote(photo.review_note ?? "");
                  setErrorMessage("");
                  setConfirmingDelete(false);
                  setIsRequestingRevision(true);
                }}
                onRequestDelete={() => setConfirmingDelete(true)}
                onCancelDelete={() => setConfirmingDelete(false)}
                onConfirmDelete={() => void handleDelete()}
              />
            )}
          </div>
        </div>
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
