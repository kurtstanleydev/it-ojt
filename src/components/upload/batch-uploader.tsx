"use client";

import { Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { PhotoEditorDialog } from "@/components/ui/photo-editor-dialog";
import {
  UploadBatchPanel,
  type UploadTagMode,
} from "@/components/upload/batch-apply-bar";
import { UploadDropzone } from "@/components/upload/dropzone";
import {
  OJT_TAG_PRESETS,
  UploadItemCard,
  type UploadQueueItem,
} from "@/components/upload/upload-item-card";
import { UploadItemSheet } from "@/components/upload/upload-item-sheet";
import { UploadMobileGrid } from "@/components/upload/upload-mobile-grid";
import { UploadQueueHeader } from "@/components/upload/upload-queue-header";
import { isHeicFile } from "@/lib/media/compress-webp";
import {
  executePhotoItemUpload,
  prepareUploadQueueItems,
} from "@/lib/media/upload-item";
import { formatDayHeading } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";

const UPLOAD_CONCURRENCY = 3;

interface BatchUploaderProps {
  presetTags?: string[];
  fallbackDate?: string | null;
  isAdmin?: boolean;
}

export function BatchUploader({
  presetTags,
  fallbackDate = null,
  isAdmin = false,
}: BatchUploaderProps) {
  const router = useRouter();
  const [items, setItems] = useState<UploadQueueItem[]>([]);
  const [clearedFallbackFor, setClearedFallbackFor] = useState<string | null>(
    null,
  );
  const [batchDateDraftState, setBatchDateDraftState] = useState<{
    forProp: string | null;
    value: string;
  }>({ forProp: fallbackDate, value: fallbackDate ?? "" });
  const [tagModePref, setTagModePref] = useState<UploadTagMode | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [isRunningBatch, setIsRunningBatch] = useState(false);

  const previewUrlsRef = useRef<Map<string, string>>(new Map());
  const itemsRef = useRef<UploadQueueItem[]>(items);
  const isMountedRef = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);
  const mobileAddInputRef = useRef<HTMLInputElement | null>(null);
  const mobileCameraInputRef = useRef<HTMLInputElement | null>(null);

  const activeFallbackDate =
    fallbackDate && clearedFallbackFor === fallbackDate ? null : fallbackDate;
  const batchDateDraft =
    batchDateDraftState.forProp === fallbackDate
      ? batchDateDraftState.value
      : (fallbackDate ?? "");

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const hasUnsavedUploads =
    isRunningBatch ||
    items.some((item) => item.status === "ready" || item.status === "error");

  useEffect(() => {
    if (!hasUnsavedUploads) return;
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedUploads]);

  useEffect(() => {
    isMountedRef.current = true;
    const urlMap = previewUrlsRef.current;
    return () => {
      isMountedRef.current = false;
      abortControllerRef.current?.abort();
      for (const url of urlMap.values()) {
        URL.revokeObjectURL(url);
      }
      urlMap.clear();
    };
  }, []);

  async function handleFilesSelected(files: File[]) {
    const { prepared, createdUrls } = await prepareUploadQueueItems(
      files,
      activeFallbackDate,
    );
    if (!isMountedRef.current) {
      for (const { url } of createdUrls) URL.revokeObjectURL(url);
      return;
    }
    for (const { id, url } of createdUrls) {
      previewUrlsRef.current.set(id, url);
    }
    setItems((prev) => [...prev, ...prepared]);
  }

  function handleHiddenInputChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length > 0) {
      void handleFilesSelected(files);
    }
    event.target.value = "";
  }

  function updateItem(id: string, patch: Partial<UploadQueueItem>) {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }

  function handleReplaceItemFile(id: string, nextFile: File) {
    const prevUrl = previewUrlsRef.current.get(id);
    if (prevUrl) {
      URL.revokeObjectURL(prevUrl);
      previewUrlsRef.current.delete(id);
    }
    let nextUrl: string | null = null;
    if (!isHeicFile(nextFile)) {
      nextUrl = URL.createObjectURL(nextFile);
      previewUrlsRef.current.set(id, nextUrl);
    }
    updateItem(id, {
      file: nextFile,
      previewUrl: nextUrl,
      compressedSizeBytes: null,
      status: "ready",
      errorMessage: null,
    });
  }

  function removeItem(id: string) {
    const existingUrl = previewUrlsRef.current.get(id);
    if (existingUrl) {
      URL.revokeObjectURL(existingUrl);
      previewUrlsRef.current.delete(id);
    }
    const snapshot = itemsRef.current;
    const idx = snapshot.findIndex((item) => item.id === id);
    const remaining = snapshot.filter((item) => item.id !== id);
    setItems((prev) => prev.filter((item) => item.id !== id));
    if (selectedItemId === id) {
      const fallback = remaining[Math.min(Math.max(0, idx), remaining.length - 1)];
      setSelectedItemId(fallback ? fallback.id : null);
    }
  }

  async function runQueue(targetIds: string[]) {
    if (targetIds.length === 0) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsRunningBatch(true);
    let cursor = 0;
    let uploadedAny = false;

    async function worker() {
      while (cursor < targetIds.length) {
        if (controller.signal.aborted || !isMountedRef.current) return;
        const targetId = targetIds[cursor];
        cursor += 1;
        if (!targetId) continue;
        const current = itemsRef.current.find((entry) => entry.id === targetId);
        if (!current || current.status === "uploaded") continue;
        const ok = await executePhotoItemUpload({
          item: current,
          signal: controller.signal,
          isMounted: () => isMountedRef.current,
          onPatch: updateItem,
        });
        if (ok) uploadedAny = true;
      }
    }

    const workerCount = Math.min(UPLOAD_CONCURRENCY, targetIds.length);
    await Promise.all(Array.from({ length: workerCount }, () => worker()));
    if (!isMountedRef.current) return;
    setIsRunningBatch(false);
    if (uploadedAny) {
      router.refresh();
    }
  }

  function handleUploadPending() {
    const pendingIds = items
      .filter((item) => item.status === "ready" || item.status === "error")
      .map((item) => item.id);
    void runQueue(pendingIds);
  }

  function handleRetryFailed() {
    const failedIds = items
      .filter((item) => item.status === "error")
      .map((item) => item.id);
    void runQueue(failedIds);
  }

  function handleRetryOne(id: string) {
    if (!isRunningBatch && items.some((item) => item.id === id)) {
      void runQueue([id]);
    }
  }

  function handleClearUploaded() {
    const uploadedIds = items
      .filter((item) => item.status === "uploaded")
      .map((item) => item.id);
    for (const id of uploadedIds) {
      const url = previewUrlsRef.current.get(id);
      if (url) {
        URL.revokeObjectURL(url);
        previewUrlsRef.current.delete(id);
      }
    }
    setItems((prev) => prev.filter((item) => item.status !== "uploaded"));
  }

  function handleToggleTagForPending(tag: string) {
    const lower = tag.toLowerCase();
    setItems((prev) => {
      const actionable = prev.filter(
        (item) => item.status === "ready" || item.status === "error",
      );
      const allHave =
        actionable.length > 0 &&
        actionable.every((item) =>
          item.tags.some((t) => t.toLowerCase() === lower),
        );

      return prev.map((item) => {
        if (item.status !== "ready" && item.status !== "error") return item;
        if (allHave) {
          return {
            ...item,
            tags: item.tags.filter((t) => t.toLowerCase() !== lower),
          };
        }
        if (
          item.tags.length >= 10 ||
          item.tags.some((t) => t.toLowerCase() === lower)
        ) {
          return item;
        }
        return { ...item, tags: [...item.tags, tag] };
      });
    });
  }

  function handleApplyCaptionToPending(caption: string) {
    setItems((prev) =>
      prev.map((item) =>
        item.status === "ready" || item.status === "error"
          ? { ...item, caption }
          : item,
      ),
    );
  }

  function handleApplyDateToPending(nextDate: string) {
    if (!nextDate) return;
    setItems((prev) =>
      prev.map((item) =>
        item.status === "ready" || item.status === "error"
          ? { ...item, logDate: nextDate, timeSource: "manual" }
          : item,
      ),
    );
  }

  const activePresets =
    presetTags && presetTags.length > 0 ? presetTags : OJT_TAG_PRESETS;
  const actionableItems = items.filter(
    (item) => item.status === "ready" || item.status === "error",
  );
  const uploadedCount = items.filter((item) => item.status === "uploaded").length;
  const failedCount = items.filter((item) => item.status === "error").length;
  const actionableCount = actionableItems.length;
  const effectiveTagMode: UploadTagMode =
    tagModePref ?? (actionableCount >= 2 ? "all" : "individual");
  const progressPercent =
    items.length > 0 ? Math.round((uploadedCount / items.length) * 100) : 0;
  const uploadedDates = [
    ...new Set(
      items
        .filter((item) => item.status === "uploaded")
        .map((item) => item.logDate),
    ),
  ].sort();

  const selectedIndex = selectedItemId
    ? items.findIndex((item) => item.id === selectedItemId)
    : -1;
  const selectedItem = selectedIndex >= 0 ? (items[selectedIndex] ?? null) : null;
  const editingItem = editingItemId
    ? (items.find((item) => item.id === editingItemId) ?? null)
    : null;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Hidden pickers for mobile grid + Add tile & Camera button */}
      <input
        ref={mobileAddInputRef}
        type="file"
        accept="image/*,.heic,.heif"
        multiple
        disabled={isRunningBatch}
        onChange={handleHiddenInputChange}
        className="sr-only"
      />
      <input
        ref={mobileCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        disabled={isRunningBatch}
        onChange={handleHiddenInputChange}
        className="sr-only"
      />

      <header
        className={cn(
          "flex-wrap items-baseline justify-between gap-2 sm:flex sm:border-b sm:border-border sm:pb-4",
          activeFallbackDate ? "flex" : "hidden",
        )}
      >
        <div className="hidden sm:block">
          <h1 className="text-[20px] font-semibold tracking-[-0.025em] text-foreground sm:text-xl">
            Upload photos
          </h1>
        </div>

        {activeFallbackDate ? (
          <div className="inline-flex items-center gap-1.5 rounded-md border border-border bg-subtle px-2.5 py-1 text-xs text-foreground">
            <span className="text-muted-foreground">Fallback date:</span>
            <span className="font-mono font-medium tabular-nums">
              {formatDayHeading(activeFallbackDate)}
            </span>
            <button
              type="button"
              onClick={() => setClearedFallbackFor(fallbackDate)}
              aria-label="Clear fallback date"
              className="ml-0.5 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </header>

      <UploadDropzone
        onFilesSelected={(files) => void handleFilesSelected(files)}
        disabled={isRunningBatch}
        compact={items.length > 0}
        isAdmin={isAdmin}
      />

      {items.length > 0 ? (
        <div className="space-y-3.5">
          <UploadQueueHeader
            totalCount={items.length}
            actionableCount={actionableCount}
            uploadedCount={uploadedCount}
            failedCount={failedCount}
            progressPercent={progressPercent}
            isRunningBatch={isRunningBatch}
            isAdmin={isAdmin}
            uploadedDates={uploadedDates}
            onOpenMobileCamera={() => mobileCameraInputRef.current?.click()}
            onRetryFailed={handleRetryFailed}
            onClearUploaded={handleClearUploaded}
            onUploadPending={handleUploadPending}
          />

          {/* Two-Mode Tagging Header (Apply to All / Per Photo) */}
          {actionableCount > 0 && !isRunningBatch ? (
            <UploadBatchPanel
              mode={effectiveTagMode}
              onModeChange={setTagModePref}
              actionableItems={actionableItems}
              presets={activePresets}
              batchDateDraft={batchDateDraft}
              onBatchDateDraftChange={(value) =>
                setBatchDateDraftState({ forProp: fallbackDate, value })
              }
              onToggleTagAll={handleToggleTagForPending}
              onApplyNoteAll={handleApplyCaptionToPending}
              onApplyDateAll={handleApplyDateToPending}
            />
          ) : null}

          {/* Mobile 3-Column Thumbnail Strip */}
          <UploadMobileGrid
            items={items}
            isBatchRunning={isRunningBatch}
            onSelectItem={setSelectedItemId}
            onRemoveItem={removeItem}
            onAddMore={() => mobileAddInputRef.current?.click()}
          />

          {/* Desktop Flat Hairline Queue Rows */}
          <div className="hidden divide-y divide-border md:block">
            {items.map((item) => (
              <UploadItemCard
                key={item.id}
                item={item}
                presetTags={presetTags}
                isBatchRunning={isRunningBatch}
                onUpdate={updateItem}
                onEditImage={setEditingItemId}
                onRemove={removeItem}
                onRetry={handleRetryOne}
              />
            ))}
          </div>

          {/* Mobile Floating Upload CTA */}
          {actionableCount > 0 ? (
            <div className="pointer-events-none sticky bottom-[calc(6rem+env(safe-area-inset-bottom))] z-20 mx-auto max-w-[364px] pt-2 md:hidden">
              <Button
                type="button"
                size="lg"
                disabled={isRunningBatch}
                onClick={handleUploadPending}
                className="pointer-events-auto w-full rounded-full shadow-[0_10px_28px_-6px_rgb(9_9_11_/_0.42)] dark:shadow-[0_12px_32px_-4px_rgb(0_0_0_/_0.75)]"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                {isRunningBatch
                  ? `Uploading (${uploadedCount}/${items.length})…`
                  : `Upload ${actionableCount} photo${actionableCount === 1 ? "" : "s"}`}
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Mobile Per-Photo Editor Bottom Sheet */}
      <UploadItemSheet
        item={selectedItem}
        itemIndex={selectedIndex}
        totalCount={items.length}
        actionableCount={actionableCount}
        presetTags={presetTags}
        isBatchRunning={isRunningBatch}
        onClose={() => setSelectedItemId(null)}
        onNavigate={(nextIdx) => {
          const target = items[nextIdx];
          if (target) setSelectedItemId(target.id);
        }}
        onUpdate={updateItem}
        onEditImage={setEditingItemId}
        onCopyNoteToAll={handleApplyCaptionToPending}
        onRemove={removeItem}
        onRetry={handleRetryOne}
      />

      <PhotoEditorDialog
        open={Boolean(editingItem)}
        sourceFile={editingItem?.file ?? null}
        onCancel={() => setEditingItemId(null)}
        onApply={({ file }) => {
          if (editingItem) handleReplaceItemFile(editingItem.id, file);
          setEditingItemId(null);
        }}
      />
    </div>
  );
}
