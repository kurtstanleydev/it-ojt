"use client";

import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type TouchEvent as ReactTouchEvent,
} from "react";
import { PhotoEditForm } from "@/components/timeline/photo-edit-form";
import { Button } from "@/components/ui/button";
import {
  downloadSignedPhoto,
  fetchSignedFullUrls,
} from "@/lib/media/download-photo";
import { toManilaDateParts } from "@/lib/time";
import type { TimelinePhotoItem } from "@/lib/timeline/grouping";

const FALLBACK_PRESETS = ["Development", "Testing", "Documentation", "Meeting", "Support"] as const;
const MAX_TAGS = 10;

interface PhotoLightboxProps {
  photos: TimelinePhotoItem[];
  activeIndex: number | null;
  currentUserId: string;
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
  const [signedFullById, setSignedFullById] = useState<Record<string, string>>({});
  const [failedSrcById, setFailedSrcById] = useState<Record<string, "full" | "all">>({});
  const inFlightSignRef = useRef<Set<string>>(new Set());

  const effectivePresets =
    presetTags && presetTags.length > 0 ? presetTags : FALLBACK_PRESETS;

  const resolvedFullUrl = photo
    ? (signedFullById[photo.id] ?? photo.fullUrl)
    : undefined;
  const failedState = photo ? failedSrcById[photo.id] : undefined;
  const displaySrc = photo
    ? failedState === "all"
      ? undefined
      : failedState === "full"
        ? photo.thumbUrl
        : (resolvedFullUrl ?? photo.thumbUrl)
    : undefined;

  async function requestFreshFullUrl(photoId: string): Promise<string | null> {
    if (inFlightSignRef.current.has(photoId)) {
      return null;
    }
    inFlightSignRef.current.add(photoId);
    try {
      const resolved = await fetchSignedFullUrls([photoId]);
      const url = resolved[photoId] ?? null;
      if (url) {
        setSignedFullById((prev) => ({ ...prev, [photoId]: url }));
        setFailedSrcById((prev) => {
          if (!prev[photoId]) return prev;
          const next = { ...prev };
          delete next[photoId];
          return next;
        });
      }
      return url;
    } catch {
      return null;
    } finally {
      inFlightSignRef.current.delete(photoId);
    }
  }

  useEffect(() => {
    if (!photo || photo.fullUrl || signedFullById[photo.id]) {
      return;
    }
    const photoId = photo.id;
    const controller = new AbortController();
    fetchSignedFullUrls([photoId], { signal: controller.signal })
      .then((resolved) => {
        const url = resolved[photoId];
        if (url && !controller.signal.aborted) {
          setSignedFullById((prev) => ({ ...prev, [photoId]: url }));
        }
      })
      .catch(() => {
        // Soft fallback to thumbnail already rendered.
      });
    return () => controller.abort();
  }, [photo, signedFullById]);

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
    const neighbors = [photos[activeIndex - 1], photos[activeIndex + 1]];
    for (const neighbor of neighbors) {
      if (neighbor?.fullUrl) {
        const img = new window.Image();
        img.decoding = "async";
        img.src = neighbor.fullUrl;
      }
    }
  }, [activeIndex, photos]);

  useEffect(() => {
    if (activeIndex === null) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (isEditing) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (event.key === "ArrowLeft" && activeIndex !== null && activeIndex > 0) {
        event.preventDefault();
        setIsEditing(false);
        setConfirmingDelete(false);
        setErrorMessage("");
        onNavigate(activeIndex - 1);
      } else if (
        event.key === "ArrowRight" &&
        activeIndex !== null &&
        activeIndex < photos.length - 1
      ) {
        event.preventDefault();
        setIsEditing(false);
        setConfirmingDelete(false);
        setErrorMessage("");
        onNavigate(activeIndex + 1);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, isEditing, onNavigate, photos.length]);

  function openEditMode(target: TimelinePhotoItem) {
    const parts = toManilaDateParts(target.captured_at);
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
    setIsEditing(false);
    setConfirmingDelete(false);
    setErrorMessage("");
    onNavigate(next);
  }

  function handleTouchStart(event: ReactTouchEvent<HTMLDivElement>) {
    if (event.touches.length !== 1) {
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
    if (!start || event.changedTouches.length === 0) return;
    if ((window.visualViewport?.scale ?? 1) > 1.05) return;
    const end = event.changedTouches[0];
    if (!end) return;
    const dx = end.clientX - start.x;
    const dy = end.clientY - start.y;
    if (Math.abs(dx) < Math.abs(dy) * 1.2) return;
    const elapsed = Math.max(1, Date.now() - start.time);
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
      const capturedAt = parsedDate.toISOString();
      const response = await fetch(`/api/photos/${photo.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caption: caption.trim(), tags, capturedAt }),
      });
      const payload = (await response.json()) as {
        photo?: Partial<TimelinePhotoItem>;
        error?: string;
      };
      if (!response.ok || !payload.photo) {
        setErrorMessage(payload.error ?? "Unable to save changes.");
        setIsMutating(false);
        return;
      }
      onPhotoUpdated({
        ...photo,
        caption: payload.photo.caption ?? caption.trim(),
        tags: payload.photo.tags ?? tags,
        captured_at: payload.photo.captured_at ?? capturedAt,
        log_date: payload.photo.log_date ?? logDate,
        captured_hour: payload.photo.captured_hour ?? photo.captured_hour,
      });
      setIsEditing(false);
      setIsMutating(false);
      router.refresh();
    } catch {
      setErrorMessage("Network error while updating photo.");
      setIsMutating(false);
    }
  }

  async function handleDelete() {
    if (!photo) return;
    setIsMutating(true);
    setErrorMessage("");

    try {
      const response = await fetch(`/api/photos/${photo.id}`, { method: "DELETE" });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setErrorMessage(payload.error ?? "Unable to delete photo.");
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

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      onClose={() => {
        setIsEditing(false);
        setConfirmingDelete(false);
        setCustomTagInput("");
        setErrorMessage("");
        onClose();
      }}
      aria-label="Photo details"
      className="m-auto max-h-[92dvh] w-[min(calc(100vw-1rem-env(safe-area-inset-left)-env(safe-area-inset-right)),56rem)] overflow-y-auto rounded-2xl border border-border/80 bg-surface p-0 text-foreground shadow-2xl"
    >
      {photo ? (
        <div className="flex flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-border/80 px-3.5 py-2.5 sm:px-4 sm:py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">
                {photo.authorName ?? "Intern"}
              </p>
              <p className="truncate font-mono text-xs text-muted-foreground tabular-nums">
                {displayParts?.logDate} · {displayTime} PHT
                {activeIndex !== null ? ` · ${activeIndex + 1}/${photos.length}` : ""}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {resolvedFullUrl || photo.thumbUrl ? (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={async () => {
                    const targetUrl =
                      resolvedFullUrl ??
                      (await requestFreshFullUrl(photo.id)) ??
                      photo.thumbUrl;
                    if (!targetUrl) {
                      return;
                    }
                    const filename = `${displayParts?.logDate ?? photo.log_date}_${displayParts?.timeHHmm ?? "photo"}.webp`;
                    try {
                      await downloadSignedPhoto({
                        initialUrl: targetUrl,
                        filename,
                        refreshUrl: () => requestFreshFullUrl(photo.id),
                      });
                    } catch {
                      setErrorMessage(
                        "Unable to download photo right now. Please refresh.",
                      );
                    }
                  }}
                  aria-label="Download photo"
                  title="Download photo"
                  className="h-11 w-11 rounded-xl sm:h-9 sm:w-9"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                </Button>
              ) : null}
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={activeIndex === null || activeIndex <= 0}
                onClick={() => stepPhoto(-1)}
                aria-label="Previous photo"
                className="h-11 w-11 rounded-xl sm:h-9 sm:w-9"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={activeIndex === null || activeIndex >= photos.length - 1}
                onClick={() => stepPhoto(1)}
                aria-label="Next photo"
                className="h-11 w-11 rounded-xl sm:h-9 sm:w-9"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => dialogRef.current?.close()}
                aria-label="Close lightbox"
                className="h-11 w-11 rounded-xl sm:h-9 sm:w-9"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="flex max-h-[60dvh] min-h-[160px] items-center justify-center bg-zinc-950 p-2 [touch-action:pan-y_pinch-zoom] sm:min-h-[240px] sm:p-4"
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
                    setFailedSrcById((prev) => ({ ...prev, [photo.id]: "full" }));
                    void requestFreshFullUrl(photo.id);
                  } else {
                    setFailedSrcById((prev) => ({ ...prev, [photo.id]: "all" }));
                  }
                }}
                className="max-h-[56dvh] w-auto max-w-full rounded-lg object-contain"
              />
            ) : (
              <div className="py-12 text-sm text-zinc-400">Image unavailable</div>
            )}
          </div>

          <div className="space-y-4 p-4 sm:p-5">
            {errorMessage ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive"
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
                onLogDateChange={setLogDate}
                onTimeValueChange={setTimeValue}
                onCaptionChange={setCaption}
                onToggleTag={toggleTag}
                onCustomTagInputChange={setCustomTagInput}
                onAddCustomTag={handleAddCustomTag}
                onCancel={() => setIsEditing(false)}
                onSubmit={handleSaveEdit}
              />
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-2">
                  <p className="[overflow-wrap:anywhere] text-sm text-foreground">
                    {photo.caption || <span className="text-muted-foreground">No caption</span>}
                  </p>
                  {photo.tags.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {photo.tags.map((item) => (
                        <span
                          key={item}
                          className="rounded-md border border-border bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>

                {isOwner ? (
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {confirmingDelete ? (
                      <>
                        <Button type="button" variant="outline" size="sm" onClick={() => setConfirmingDelete(false)} disabled={isMutating} className="min-h-11 sm:min-h-9">
                          Cancel
                        </Button>
                        <Button type="button" variant="destructive" size="sm" onClick={handleDelete} disabled={isMutating} className="min-h-11 sm:min-h-9">
                          {isMutating ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Trash2 className="h-4 w-4" aria-hidden="true" />}
                          Delete photo
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button type="button" variant="outline" size="sm" onClick={() => openEditMode(photo)} className="min-h-11 sm:min-h-9">
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button type="button" variant="outline" size="sm" onClick={() => setConfirmingDelete(true)} className="min-h-11 text-destructive hover:text-destructive sm:min-h-9">
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete
                        </Button>
                      </>
                    )}
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
