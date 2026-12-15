"use client";

import {
  AlertCircle,
  CalendarClock,
  Check,
  ImagePlus,
  Loader2,
  Lock,
  RotateCcw,
  Shield,
  Users,
  X,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { uploadFeedDraftFiles } from "@/components/feed/feed-upload-client";
import {
  manilaInputToIso,
  toManilaInputParts,
  VISIBILITY_OPTIONS,
} from "@/components/feed/feed-utils";
import { Button } from "@/components/ui/button";
import type { FeedPostItem } from "@/lib/feed/feed-types";
import {
  isHeicFile,
  UnsupportedImageFormatError,
} from "@/lib/media/compress-webp";
import { cn } from "@/lib/utils";
import { MAX_FEED_MEDIA_PER_POST } from "@/lib/media/media-constants";
import type { FeedPostVisibility } from "@/types/database.types";

interface NewDraftMedia {
  id: string;
  file: File;
  previewUrl: string | null;
}

interface FeedPostEditFormProps {
  post: FeedPostItem;
  onCancel: () => void;
  onSaved: (updated: FeedPostItem) => void;
}

function VisibilityIcon({
  visibility,
  className,
}: {
  visibility: FeedPostVisibility;
  className?: string;
}) {
  if (visibility === "only_me") {
    return <Lock className={className} aria-hidden="true" />;
  }
  if (visibility === "admins") {
    return <Shield className={className} aria-hidden="true" />;
  }
  return <Users className={className} aria-hidden="true" />;
}

export function FeedPostEditForm({
  post,
  onCancel,
  onSaved,
}: FeedPostEditFormProps) {
  const initialParts = toManilaInputParts(post.posted_at);
  const [body, setBody] = useState(post.body);
  const [visibility, setVisibility] = useState<FeedPostVisibility>(
    post.visibility,
  );
  const [dateValue, setDateValue] = useState(initialParts.date);
  const [timeValue, setTimeValue] = useState(initialParts.time);
  const [removedIds, setRemovedIds] = useState<Set<string>>(() => new Set());
  const [newDrafts, setNewDrafts] = useState<NewDraftMedia[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [progressLabel, setProgressLabel] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const urlsRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    const map = urlsRef.current;
    return () => {
      for (const url of map.values()) {
        URL.revokeObjectURL(url);
      }
      map.clear();
    };
  }, []);

  const keptExistingCount = post.media.filter(
    (m) => !removedIds.has(m.id),
  ).length;
  const totalResultingPhotos = keptExistingCount + newDrafts.length;
  const remainingSlots = MAX_FEED_MEDIA_PER_POST - totalResultingPhotos;
  const canSave =
    !isSaving && (body.trim().length > 0 || totalResultingPhotos > 0);

  function toggleRemoveExisting(mediaId: string) {
    if (removedIds.has(mediaId)) {
      if (totalResultingPhotos >= MAX_FEED_MEDIA_PER_POST) {
        setErrorMessage(
          `Maximum of ${MAX_FEED_MEDIA_PER_POST} photos per post.`,
        );
        return;
      }
      setErrorMessage("");
      setRemovedIds((prev) => {
        const next = new Set(prev);
        next.delete(mediaId);
        return next;
      });
      return;
    }
    setErrorMessage("");
    setRemovedIds((prev) => {
      const next = new Set(prev);
      next.add(mediaId);
      return next;
    });
  }

  function handleSelectFiles(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    const images = selected.filter(
      (f) => f.type.startsWith("image/") || isHeicFile(f),
    );
    if (images.length === 0) return;

    setErrorMessage("");
    if (remainingSlots <= 0) {
      setErrorMessage(
        `Maximum of ${MAX_FEED_MEDIA_PER_POST} photos per post.`,
      );
      return;
    }

    const accepted = images.slice(0, remainingSlots);
    const items: NewDraftMedia[] = accepted.map((file) => {
      const id = crypto.randomUUID();
      const previewUrl = isHeicFile(file) ? null : URL.createObjectURL(file);
      if (previewUrl) urlsRef.current.set(id, previewUrl);
      return { id, file, previewUrl };
    });
    setNewDrafts((prev) => [...prev, ...items]);
  }

  function removeNewDraft(id: string) {
    const url = urlsRef.current.get(id);
    if (url) {
      URL.revokeObjectURL(url);
      urlsRef.current.delete(id);
    }
    setNewDrafts((prev) => prev.filter((item) => item.id !== id));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Escape" && !isSaving) {
      event.preventDefault();
      onCancel();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const postedAt = manilaInputToIso(dateValue, timeValue);
    if (!postedAt) {
      setErrorMessage("Enter a valid date and time.");
      return;
    }
    if (!canSave) {
      setErrorMessage("Post must keep text or at least one photo.");
      return;
    }

    setIsSaving(true);
    setErrorMessage("");
    setProgressLabel("");

    try {
      const addMedia = await uploadFeedDraftFiles(
        newDrafts.map((d) => d.file),
        setProgressLabel,
      );

      setProgressLabel("Saving…");
      const response = await fetch(`/api/feed/${post.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: body.trim(),
          visibility,
          postedAt,
          ...(removedIds.size > 0
            ? { removeMediaIds: Array.from(removedIds) }
            : {}),
          ...(addMedia.length > 0 ? { addMedia } : {}),
        }),
      });
      const payload = (await response.json()) as {
        post?: FeedPostItem;
        error?: string;
      };
      if (!response.ok || !payload.post) {
        throw new Error(payload.error ?? "Unable to save changes.");
      }

      onSaved(payload.post);
    } catch (error) {
      setErrorMessage(
        error instanceof UnsupportedImageFormatError || error instanceof Error
          ? error.message
          : "Unable to save changes right now.",
      );
      setIsSaving(false);
      setProgressLabel("");
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-lg border border-border bg-subtle/35 p-3"
    >
      <textarea
        rows={3}
        maxLength={5000}
        disabled={isSaving}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Update post text…"
        aria-label="Edit post text"
        className="min-h-[76px] w-full resize-none rounded-md border border-border bg-input px-3 py-2 text-base leading-relaxed text-foreground focus:border-primary focus:outline-none [field-sizing:content] sm:text-sm"
      />

      {/* Privacy + Date/Time Controls */}
      <div className="space-y-2 text-xs sm:flex sm:flex-wrap sm:items-center sm:gap-2 sm:space-y-0">
        <label className="inline-flex h-8 w-full items-center gap-1.5 rounded-md border border-border bg-input px-2.5 text-xs text-foreground sm:w-auto">
          <VisibilityIcon
            visibility={visibility}
            className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
          />
          <select
            aria-label="Edit post privacy"
            disabled={isSaving}
            value={visibility}
            onChange={(e) =>
              setVisibility(e.target.value as FeedPostVisibility)
            }
            className="w-full bg-transparent text-xs font-medium text-foreground focus:outline-none sm:w-auto"
          >
            {VISIBILITY_OPTIONS.map((opt) => (
              <option
                key={opt.value}
                value={opt.value}
                className="bg-surface text-foreground"
              >
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-1.5">
          <CalendarClock
            className="hidden h-3.5 w-3.5 text-muted-foreground sm:block"
            aria-hidden="true"
          />
          <input
            type="date"
            value={dateValue}
            disabled={isSaving}
            onChange={(e) => setDateValue(e.target.value)}
            aria-label="Edit post date"
            className="h-8 w-full min-w-0 rounded-md border border-border bg-input px-2 font-mono text-xs text-foreground focus:border-primary focus:outline-none sm:w-auto"
          />
          <input
            type="time"
            value={timeValue}
            disabled={isSaving}
            onChange={(e) => setTimeValue(e.target.value)}
            aria-label="Edit post time"
            className="h-8 w-full min-w-0 rounded-md border border-border bg-input px-2 font-mono text-xs text-foreground focus:border-primary focus:outline-none sm:w-auto"
          />
        </div>
      </div>

      {/* Existing + New Photos Manager */}
      {post.media.length > 0 || newDrafts.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {post.media.map((item, idx) => {
            const markedRemoved = removedIds.has(item.id);
            return (
              <div
                key={item.id}
                className={cn(
                  "relative h-18 w-18 overflow-hidden rounded-lg border border-border bg-subtle transition-opacity",
                  markedRemoved ? "opacity-40" : "",
                )}
              >
                {item.thumbUrl ?? item.fullUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.thumbUrl ?? item.fullUrl}
                    alt={`Existing photo ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                ) : null}
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => toggleRemoveExisting(item.id)}
                  aria-label={
                    markedRemoved ? "Restore photo" : "Remove existing photo"
                  }
                  className="absolute top-1 right-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-zinc-950/80 text-white"
                >
                  {markedRemoved ? (
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <X className="h-3 w-3" aria-hidden="true" />
                  )}
                </button>
              </div>
            );
          })}

          {newDrafts.map((item) => (
            <div
              key={item.id}
              className="relative h-18 w-18 overflow-hidden rounded-lg border border-primary/40 bg-subtle"
            >
              {item.previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.previewUrl}
                  alt={item.file.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center px-1 text-center font-mono text-[9px] text-muted-foreground">
                  {item.file.name}
                </span>
              )}
              <button
                type="button"
                disabled={isSaving}
                onClick={() => removeNewDraft(item.id)}
                aria-label={`Remove ${item.file.name}`}
                className="absolute top-1 right-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-zinc-950/80 text-white"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-1.5 text-xs text-destructive"
        >
          <AlertCircle
            className="mt-0.5 h-3.5 w-3.5 shrink-0"
            aria-hidden="true"
          />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5">
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.heic,.heif"
            multiple
            disabled={isSaving || remainingSlots <= 0}
            onChange={handleSelectFiles}
            className="sr-only"
          />
          <button
            type="button"
            disabled={isSaving || remainingSlots <= 0}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground disabled:opacity-45"
          >
            <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
            Add photos
            <span className="font-mono text-[10.5px] tabular-nums">
              ({totalResultingPhotos}/{MAX_FEED_MEDIA_PER_POST})
            </span>
          </button>
          {progressLabel ? (
            <span className="font-mono text-[11px] text-muted-foreground">
              {progressLabel}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isSaving}
            onClick={onCancel}
            className="h-7 rounded-full px-3 text-xs"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={!canSave}
            className="h-7 rounded-full px-3.5 text-xs"
          >
            {isSaving ? (
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="h-3 w-3" aria-hidden="true" />
            )}
            Save
          </Button>
        </div>
      </div>
    </form>
  );
}
