"use client";

import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toManilaDateParts } from "@/lib/time";
import type { TimelinePhotoItem } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";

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

  const effectivePresets =
    presetTags && presetTags.length > 0 ? presetTags : FALLBACK_PRESETS;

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
  }, [activeIndex, onNavigate, photos.length]);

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

  function handleCustomTagKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      handleAddCustomTag();
    }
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

  async function handleSaveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!photo) return;
    setIsMutating(true);
    setErrorMessage("");

    try {
      const safeTime = /^\d{2}:\d{2}$/.test(timeValue) ? timeValue : "00:00";
      const capturedAt = new Date(`${logDate}T${safeTime}:00+08:00`).toISOString();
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
  const customTags = tags.filter(
    (item) => !effectivePresets.some((p) => p.toLowerCase() === item.toLowerCase()),
  );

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
      className="m-auto max-h-[92vh] w-[min(96vw,56rem)] overflow-y-auto rounded-lg border border-border bg-card p-0 text-foreground shadow-xl"
    >
      {photo ? (
        <div className="flex flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {photo.authorName ?? "Intern"}
              </p>
              <p className="font-mono text-xs text-muted-foreground tabular-nums">
                {displayParts?.logDate} · {displayTime} PHT
                {activeIndex !== null ? ` · ${activeIndex + 1} / ${photos.length}` : ""}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={activeIndex === null || activeIndex <= 0}
                onClick={() => stepPhoto(-1)}
                aria-label="Previous photo"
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
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => dialogRef.current?.close()}
                aria-label="Close lightbox"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div className="flex max-h-[60vh] items-center justify-center bg-zinc-950 p-2 sm:p-4">
            {photo.fullUrl || photo.thumbUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photo.fullUrl ?? photo.thumbUrl}
                alt={photo.caption || `Photo from ${photo.log_date}`}
                className="max-h-[56vh] w-auto max-w-full rounded object-contain"
              />
            ) : (
              <div className="py-16 text-sm text-zinc-400">Image unavailable</div>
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
              <form onSubmit={handleSaveEdit} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="lb-date" className="text-xs text-muted-foreground">Date</Label>
                    <Input id="lb-date" type="date" required value={logDate} onChange={(e) => setLogDate(e.target.value)} className="font-mono text-xs tabular-nums" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="lb-time" className="text-xs text-muted-foreground">Time</Label>
                    <Input id="lb-time" type="time" required value={timeValue} onChange={(e) => setTimeValue(e.target.value)} className="font-mono text-xs tabular-nums" />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="lb-caption" className="text-xs text-muted-foreground">Caption</Label>
                  <Input id="lb-caption" type="text" maxLength={500} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Add a caption..." />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="lb-custom-tag" className="text-xs text-muted-foreground">
                    Tags ({tags.length}/{MAX_TAGS})
                  </Label>
                  <div className="flex flex-wrap gap-1.5">
                    {effectivePresets.map((preset) => {
                      const selected = tags.some((t) => t.toLowerCase() === preset.toLowerCase());
                      return (
                        <button
                          key={preset}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => toggleTag(preset)}
                          className={cn(
                            "min-h-9 rounded-md border px-2.5 text-xs font-medium transition-[transform,colors] duration-150 active:scale-[0.97] sm:min-h-8",
                            selected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-secondary text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {preset}
                        </button>
                      );
                    })}
                    {customTags.map((custom) => (
                      <button
                        key={custom}
                        type="button"
                        onClick={() => toggleTag(custom)}
                        className="inline-flex min-h-9 items-center gap-1 rounded-md border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-[transform,opacity] duration-150 active:scale-[0.97] sm:min-h-8"
                      >
                        {custom}
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      id="lb-custom-tag"
                      type="text"
                      maxLength={32}
                      value={customTagInput}
                      onChange={(e) => setCustomTagInput(e.target.value)}
                      onKeyDown={handleCustomTagKeyDown}
                      disabled={tags.length >= MAX_TAGS}
                      placeholder="Custom tag..."
                      className="h-9 text-xs"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={tags.length >= MAX_TAGS || !customTagInput.trim()}
                      onClick={handleAddCustomTag}
                      className="h-9 shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add
                    </Button>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <Button type="button" variant="outline" onClick={() => setIsEditing(false)} disabled={isMutating}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isMutating}>
                    {isMutating ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Save className="h-4 w-4" aria-hidden="true" />
                    )}
                    Save
                  </Button>
                </div>
              </form>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-2">
                  <p className="text-sm text-foreground">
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
