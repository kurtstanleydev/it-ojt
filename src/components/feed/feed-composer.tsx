"use client";

import { AlertCircle, CalendarClock, ImagePlus, Loader2, Lock, Plus, Send, Shield, Users, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type ClipboardEvent, type DragEvent, type FormEvent, type KeyboardEvent, type RefObject } from "react";
import { uploadFeedDraftFiles } from "@/components/feed/feed-upload-client";
import { manilaInputToIso, toManilaInputParts, VISIBILITY_OPTIONS } from "@/components/feed/feed-utils";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { Button } from "@/components/ui/button";
import type { FeedPostItem } from "@/lib/feed/feed-types";
import { isHeicFile, UnsupportedImageFormatError } from "@/lib/media/compress-webp";
import { cn } from "@/lib/utils";
import { MAX_FEED_MEDIA_PER_POST } from "@/lib/validators/feed";
import type { FeedPostVisibility } from "@/types/database.types";

interface DraftMedia {
  id: string;
  file: File;
  previewUrl: string | null;
}

export interface FeedComposerDraftSummary {
  preview: string;
  photoCount: number;
}

interface FeedComposerProps {
  currentUserId: string;
  currentUserName: string;
  currentUserAvatarUrl?: string | null;
  serverNowIso: string;
  variant?: "card" | "sheet";
  initialFiles?: File[];
  appendFilesRef?: RefObject<((files: File[]) => void) | null>;
  onDraftChange?: (summary: FeedComposerDraftSummary) => void;
  onPostCreated: (post: FeedPostItem) => void;
}

function VisibilityIcon({ visibility, className }: { visibility: FeedPostVisibility; className?: string }) {
  if (visibility === "only_me") return <Lock className={className} aria-hidden="true" />;
  if (visibility === "admins") return <Shield className={className} aria-hidden="true" />;
  return <Users className={className} aria-hidden="true" />;
}

export function FeedComposer({
  currentUserId,
  currentUserName,
  currentUserAvatarUrl,
  serverNowIso,
  variant = "card",
  initialFiles,
  appendFilesRef,
  onDraftChange,
  onPostCreated,
}: FeedComposerProps) {
  const initialParts = toManilaInputParts(serverNowIso);
  const [body, setBody] = useState("");
  const [visibility, setVisibility] = useState<FeedPostVisibility>("team");
  const [useCustomTime, setUseCustomTime] = useState(false);
  const [customDate, setCustomDate] = useState(initialParts.date);
  const [customTime, setCustomTime] = useState(initialParts.time);
  const [draftMedia, setDraftMedia] = useState<DraftMedia[]>(() => {
    if (!initialFiles || initialFiles.length === 0) return [];
    return initialFiles
      .filter((file) => file.type.startsWith("image/") || isHeicFile(file))
      .slice(0, MAX_FEED_MEDIA_PER_POST)
      .map((file) => ({
        id: crypto.randomUUID(),
        file,
        previewUrl: isHeicFile(file) ? null : URL.createObjectURL(file),
      }));
  });
  const [isDragOver, setIsDragOver] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const [progressLabel, setProgressLabel] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const urlsRef = useRef<Map<string, string>>(new Map());
  const draftCountRef = useRef(draftMedia.length);

  useEffect(() => {
    draftCountRef.current = draftMedia.length;
    for (const item of draftMedia) {
      if (item.previewUrl && !urlsRef.current.has(item.id)) {
        urlsRef.current.set(item.id, item.previewUrl);
      }
    }
  }, [draftMedia]);

  useEffect(() => {
    const map = urlsRef.current;
    return () => {
      for (const url of map.values()) URL.revokeObjectURL(url);
      map.clear();
    };
  }, []);

  useEffect(() => {
    onDraftChange?.({ preview: body.trim().slice(0, 60), photoCount: draftMedia.length });
  }, [body, draftMedia.length, onDraftChange]);

  const appendFiles = useCallback((rawFiles: File[]) => {
    const imageFiles = rawFiles.filter(
      (file) => file.type.startsWith("image/") || isHeicFile(file),
    );
    if (imageFiles.length === 0) return;

    setErrorMessage("");
    const remainingSlots = MAX_FEED_MEDIA_PER_POST - draftCountRef.current;
    if (remainingSlots <= 0) {
      setErrorMessage(
        `You can attach up to ${MAX_FEED_MEDIA_PER_POST} photos per post.`,
      );
      return;
    }

    const accepted = imageFiles.slice(0, remainingSlots);
    if (imageFiles.length > remainingSlots) {
      setErrorMessage(
        `Only the first ${remainingSlots} photo${remainingSlots === 1 ? "" : "s"} were added (max ${MAX_FEED_MEDIA_PER_POST}).`,
      );
    }

    const nextItems: DraftMedia[] = accepted.map((file) => {
      const id = crypto.randomUUID();
      const previewUrl = isHeicFile(file) ? null : URL.createObjectURL(file);
      if (previewUrl) urlsRef.current.set(id, previewUrl);
      return { id, file, previewUrl };
    });

    setDraftMedia((prev) => [...prev, ...nextItems]);
  }, []);

  useEffect(() => {
    if (!appendFilesRef) return;
    appendFilesRef.current = appendFiles;
    return () => {
      appendFilesRef.current = null;
    };
  }, [appendFilesRef, appendFiles]);

  function handleSelectFiles(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    appendFiles(selected);
  }

  function handlePaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    if (isPosting) return;
    const pastedFiles = Array.from(event.clipboardData?.files ?? []);
    if (pastedFiles.length > 0) appendFiles(pastedFiles);
  }

  function handleDragOver(event: DragEvent<HTMLFormElement>) {
    if (isPosting) return;
    event.preventDefault();
    if (!isDragOver) setIsDragOver(true);
  }

  function handleDragLeave(event: DragEvent<HTMLFormElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragOver(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsDragOver(false);
    if (isPosting) return;
    appendFiles(Array.from(event.dataTransfer.files ?? []));
  }

  function toggleCustomTime() {
    if (!useCustomTime) {
      const fresh = toManilaInputParts(new Date().toISOString());
      setCustomDate(fresh.date);
      setCustomTime(fresh.time);
    }
    setUseCustomTime((prev) => !prev);
  }

  function removeDraft(id: string) {
    const url = urlsRef.current.get(id);
    if (url) {
      URL.revokeObjectURL(url);
      urlsRef.current.delete(id);
    }
    setDraftMedia((prev) => prev.filter((item) => item.id !== id));
  }

  const canPost =
    !isPosting && (body.trim().length > 0 || draftMedia.length > 0);
  const canAddMorePhotos =
    !isPosting && draftMedia.length < MAX_FEED_MEDIA_PER_POST;

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter" && canPost) {
      event.preventDefault();
      formRef.current?.requestSubmit();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedBody = body.trim();
    if (!trimmedBody && draftMedia.length === 0) return;

    let postedAt: string | undefined;
    if (useCustomTime) {
      const converted = manilaInputToIso(customDate, customTime);
      if (!converted) {
        setErrorMessage("Enter a valid date and time.");
        return;
      }
      postedAt = converted;
    }

    setIsPosting(true);
    setErrorMessage("");
    setProgressLabel("");

    try {
      const uploadedMedia = await uploadFeedDraftFiles(
        draftMedia.map((d) => d.file),
        setProgressLabel,
      );

      setProgressLabel("Posting…");
      const response = await fetch("/api/feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: trimmedBody,
          visibility,
          ...(postedAt ? { postedAt } : {}),
          media: uploadedMedia,
        }),
      });
      const payload = (await response.json()) as {
        post?: FeedPostItem;
        error?: string;
      };
      if (!response.ok || !payload.post) {
        throw new Error(payload.error ?? "Unable to publish post.");
      }

      for (const url of urlsRef.current.values()) {
        URL.revokeObjectURL(url);
      }
      urlsRef.current.clear();
      setBody("");
      setDraftMedia([]);
      setUseCustomTime(false);
      setProgressLabel("");
      onPostCreated(payload.post);
    } catch (error) {
      setErrorMessage(
        error instanceof UnsupportedImageFormatError || error instanceof Error
          ? error.message
          : "Unable to publish post right now.",
      );
    } finally {
      setIsPosting(false);
      setProgressLabel("");
    }
  }

  const isSheet = variant === "sheet";

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        "space-y-3 transition-colors duration-150",
        isSheet
          ? ""
          : cn(
              "rounded-xl border bg-surface p-3.5 focus-within:border-foreground/25 sm:p-4",
              isDragOver ? "border-primary bg-accent-soft/40" : "border-border",
            ),
      )}
    >
      <div className="flex items-start gap-2.5 sm:gap-3">
        <SettingsAvatar
          name={currentUserName}
          seed={currentUserId}
          avatarUrl={currentUserAvatarUrl}
          size="md"
          className="mt-0.5"
        />

        <textarea
          rows={isSheet ? 4 : 2}
          maxLength={5000}
          disabled={isPosting}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onPaste={handlePaste}
          onKeyDown={handleKeyDown}
          placeholder="What's happening with the team?"
          aria-label="Write a team feed post"
          className={cn(
            "w-full min-w-0 flex-1 resize-none bg-transparent pt-1 text-base leading-relaxed text-foreground placeholder:text-muted-foreground/75 focus:outline-none [field-sizing:content] sm:pt-1.5 sm:text-[14.5px]",
            isSheet ? "min-h-[108px]" : "min-h-[48px] sm:min-h-[54px]",
          )}
        />
      </div>

      {useCustomTime ? (
        <div className="space-y-2 rounded-lg border border-border/80 bg-subtle/45 px-3 py-2 text-xs sm:flex sm:flex-wrap sm:items-center sm:gap-2 sm:space-y-0">
          <div className="flex items-center justify-between gap-2 sm:contents">
            <span className="font-medium text-muted-foreground">
              Date &amp; time (PHT)
            </span>
            <button
              type="button"
              disabled={isPosting}
              onClick={() => setUseCustomTime(false)}
              className="text-[11px] font-medium text-primary hover:underline sm:order-last sm:ml-auto"
            >
              Use now
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <input
              type="date"
              value={customDate}
              disabled={isPosting}
              onChange={(e) => setCustomDate(e.target.value)}
              aria-label="Post date"
              className="h-8 w-full min-w-0 rounded-md border border-border bg-input px-2 font-mono text-xs text-foreground focus:border-primary focus:outline-none sm:h-7 sm:w-auto"
            />
            <input
              type="time"
              value={customTime}
              disabled={isPosting}
              onChange={(e) => setCustomTime(e.target.value)}
              aria-label="Post time"
              className="h-8 w-full min-w-0 rounded-md border border-border bg-input px-2 font-mono text-xs text-foreground focus:border-primary focus:outline-none sm:h-7 sm:w-auto"
            />
          </div>
        </div>
      ) : null}

      {draftMedia.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {draftMedia.map((item) => (
            <div
              key={item.id}
              className="relative h-18 w-18 overflow-hidden rounded-lg bg-subtle ring-1 ring-inset ring-black/8 dark:ring-white/10 sm:h-22 sm:w-22"
            >
              {item.previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.previewUrl}
                  alt={item.file.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center px-1.5 text-center font-mono text-[10px] text-muted-foreground">
                  {item.file.name}
                </div>
              )}
              <button
                type="button"
                disabled={isPosting}
                onClick={() => removeDraft(item.id)}
                aria-label={`Remove ${item.file.name}`}
                className="absolute top-1 right-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-zinc-950/75 text-white transition-transform duration-150 active:scale-90"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          ))}
          {canAddMorePhotos ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Add more photos"
              className="flex h-18 w-18 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground active:scale-[0.97] sm:h-22 sm:w-22"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span className="font-mono text-[10px] tabular-nums">
                {draftMedia.length}/{MAX_FEED_MEDIA_PER_POST}
              </span>
            </button>
          ) : null}
        </div>
      ) : null}

      {errorMessage ? (
        <div role="alert" className="flex items-start gap-1.5 text-xs text-destructive">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-2.5">
        <div className="flex min-w-0 items-center gap-1">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.heic,.heif"
            multiple
            disabled={!canAddMorePhotos}
            onChange={handleSelectFiles}
            className="sr-only"
          />
          <button
            type="button"
            disabled={!canAddMorePhotos}
            onClick={() => fileInputRef.current?.click()}
            title="Attach photos"
            aria-label="Attach photos"
            className={cn(
              "inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-full text-xs font-medium text-muted-foreground transition-colors duration-150 active:scale-[0.95] disabled:pointer-events-none disabled:opacity-45 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
              draftMedia.length > 0 ? "px-2 sm:px-2.5" : "w-8 px-0 sm:w-auto sm:px-2.5",
            )}
          >
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Photo</span>
            {draftMedia.length > 0 ? (
              <span className="font-mono text-[11px] tabular-nums">
                {draftMedia.length}
                <span className="hidden sm:inline">/{MAX_FEED_MEDIA_PER_POST}</span>
              </span>
            ) : null}
          </button>

          <button
            type="button"
            disabled={isPosting}
            onClick={toggleCustomTime}
            aria-pressed={useCustomTime}
            title={useCustomTime ? "Custom post date & time" : "Set custom date & time"}
            aria-label="Set custom date and time"
            className={cn(
              "inline-flex h-8 w-8 shrink-0 items-center justify-center gap-1.5 rounded-full text-xs font-medium transition-colors duration-150 active:scale-[0.95] sm:w-auto sm:px-2.5",
              useCustomTime
                ? "bg-accent-soft text-primary"
                : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
            )}
          >
            <CalendarClock className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">
              {useCustomTime ? "Custom time" : "Now"}
            </span>
          </button>

          <label className="relative inline-flex h-8 min-w-0 items-center gap-1 rounded-full bg-subtle/65 px-2.5 text-xs font-medium text-foreground/85 transition-colors focus-within:ring-2 focus-within:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle">
            <VisibilityIcon
              visibility={visibility}
              className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
            />
            <select
              aria-label="Post privacy"
              disabled={isPosting}
              value={visibility}
              onChange={(e) =>
                setVisibility(e.target.value as FeedPostVisibility)
              }
              className="max-w-[96px] cursor-pointer truncate bg-transparent text-xs font-medium text-foreground focus:outline-none sm:max-w-none"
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

          {progressLabel ? (
            <span className="truncate pl-1 font-mono text-[11px] text-muted-foreground">
              {progressLabel}
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          {canPost ? (
            <span className="hidden text-[11px] text-muted-foreground/70 xl:inline">
              Ctrl + Enter
            </span>
          ) : null}
          <Button
            type="submit"
            size="sm"
            disabled={!canPost}
            className="h-8 rounded-full px-4 text-xs font-medium transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.97]"
          >
            {isPosting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Post
          </Button>
        </div>
      </div>
    </form>
  );
}
