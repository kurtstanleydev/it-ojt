"use client";

import { ImagePlus } from "lucide-react";
import { useCallback, useRef, useState, type ChangeEvent } from "react";
import {
  FeedComposer,
  type FeedComposerDraftSummary,
} from "@/components/feed/feed-composer";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { MobileSheet } from "@/components/ui/mobile-sheet";
import type { FeedPostItem } from "@/lib/feed/feed-types";
import { cn } from "@/lib/utils";

interface FeedMobileComposerBarProps {
  currentUserId: string;
  currentUserName: string;
  currentUserAvatarUrl?: string | null;
  serverNowIso: string;
  onPostCreated: (post: FeedPostItem) => void;
}

export function FeedMobileComposerBar({
  currentUserId,
  currentUserName,
  currentUserAvatarUrl,
  serverNowIso,
  onPostCreated,
}: FeedMobileComposerBarProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [hasMountedComposer, setHasMountedComposer] = useState(false);
  const [initialFiles, setInitialFiles] = useState<File[] | undefined>(
    undefined,
  );
  const quickPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const composerAppendFilesRef = useRef<((files: File[]) => void) | null>(null);
  const [draft, setDraft] = useState<FeedComposerDraftSummary>({
    preview: "",
    photoCount: 0,
  });

  const handleDraftChange = useCallback((summary: FeedComposerDraftSummary) => {
    setDraft((prev) =>
      prev.preview === summary.preview && prev.photoCount === summary.photoCount
        ? prev
        : summary,
    );
  }, []);

  const hasDraft = draft.preview.length > 0 || draft.photoCount > 0;
  const triggerText = hasDraft
    ? draft.preview ||
      `Draft · ${draft.photoCount} photo${draft.photoCount === 1 ? "" : "s"}`
    : "Share a quick update…";

  function openSheet() {
    setHasMountedComposer(true);
    setSheetOpen(true);
  }

  function handleQuickPhotoSelected(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;
    if (composerAppendFilesRef.current) {
      composerAppendFilesRef.current(files);
    } else {
      setInitialFiles(files);
    }
    setHasMountedComposer(true);
    setSheetOpen(true);
  }

  return (
    <div className="sm:hidden">
      {/* Visible-tree file input ensures synchronous user-gesture picker activation on iOS Safari */}
      <input
        ref={quickPhotoInputRef}
        type="file"
        accept="image/*,.heic,.heif"
        multiple
        onChange={handleQuickPhotoSelected}
        className="sr-only"
      />

      <div
        data-tour="feed-composer"
        className="flex items-center gap-2 rounded-2xl border border-border bg-surface px-3 py-2"
      >
        <button
          type="button"
          onClick={openSheet}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg py-0.5 text-left transition-opacity active:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <SettingsAvatar
            name={currentUserName}
            seed={currentUserId}
            avatarUrl={currentUserAvatarUrl}
            size="sm"
          />
          <span className="flex min-w-0 flex-1 items-center gap-1.5">
            {hasDraft ? (
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
              />
            ) : null}
            <span
              className={cn(
                "truncate text-[13.5px]",
                hasDraft
                  ? "font-medium text-foreground"
                  : "text-muted-foreground/85",
              )}
            >
              {triggerText}
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => quickPhotoInputRef.current?.click()}
          aria-label="Create post with photos"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-subtle/80 text-foreground/80 transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-92 active:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ImagePlus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <MobileSheet
        open={sheetOpen}
        keepMounted={hasMountedComposer}
        onClose={() => setSheetOpen(false)}
        title="New team update"
        subtitle="Casual wall · excluded from official reports"
      >
        {hasMountedComposer ? (
          <FeedComposer
            currentUserId={currentUserId}
            currentUserName={currentUserName}
            currentUserAvatarUrl={currentUserAvatarUrl}
            serverNowIso={serverNowIso}
            variant="sheet"
            initialFiles={initialFiles}
            appendFilesRef={composerAppendFilesRef}
            onDraftChange={handleDraftChange}
            onPostCreated={(post) => {
              onPostCreated(post);
              setInitialFiles(undefined);
              setSheetOpen(false);
            }}
          />
        ) : null}
      </MobileSheet>
    </div>
  );
}
