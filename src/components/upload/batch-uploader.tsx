"use client";

import { Upload, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useRef, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { UploadBatchPanel } from "@/components/upload/batch-apply-bar";

const PhotoEditorDialog = dynamic(
  () =>
    import("@/components/ui/photo-editor-dialog").then(
      (m) => m.PhotoEditorDialog,
    ),
  { ssr: false },
);
import { UploadDropzone } from "@/components/upload/dropzone";
import {
  OJT_TAG_PRESETS,
  UploadItemCard,
} from "@/components/upload/upload-item-card";
import { UploadItemSheet } from "@/components/upload/upload-item-sheet";
import { UploadMobileGrid } from "@/components/upload/upload-mobile-grid";
import { UploadQueueHeader } from "@/components/upload/upload-queue-header";
import { useUploadQueue } from "@/components/upload/use-upload-queue";
import { formatDayHeading } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";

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
  const queue = useUploadQueue(fallbackDate);
  const mobileAddInputRef = useRef<HTMLInputElement | null>(null);
  const mobileCameraInputRef = useRef<HTMLInputElement | null>(null);

  function handleHiddenInputChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length > 0) {
      void queue.handleFilesSelected(files);
    }
    event.target.value = "";
  }

  const activePresets =
    presetTags && presetTags.length > 0 ? presetTags : OJT_TAG_PRESETS;

  return (
    <div className="space-y-4 sm:space-y-5">
      <input
        ref={mobileAddInputRef}
        type="file"
        accept="image/*,.heic,.heif"
        multiple
        disabled={queue.isRunningBatch}
        onChange={handleHiddenInputChange}
        className="sr-only"
      />
      <input
        ref={mobileCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        disabled={queue.isRunningBatch}
        onChange={handleHiddenInputChange}
        className="sr-only"
      />

      <header
        className={cn(
          "flex-wrap items-baseline justify-between gap-2 sm:flex sm:border-b sm:border-border sm:pb-4",
          queue.activeFallbackDate ? "flex" : "hidden",
        )}
      >
        <div className="hidden sm:block">
          <h1 className="text-[20px] font-semibold tracking-[-0.025em] text-foreground sm:text-xl">
            Upload photos
          </h1>
        </div>

        {queue.activeFallbackDate ? (
          <div className="inline-flex items-center gap-1.5 rounded-md border border-border bg-subtle px-2.5 py-1 text-xs text-foreground">
            <span className="text-muted-foreground">Fallback date:</span>
            <span className="font-mono font-medium tabular-nums">
              {formatDayHeading(queue.activeFallbackDate)}
            </span>
            <button
              type="button"
              onClick={queue.clearFallbackDate}
              aria-label="Clear fallback date"
              className="ml-0.5 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </header>

      <UploadDropzone
        onFilesSelected={(files) => void queue.handleFilesSelected(files)}
        disabled={queue.isRunningBatch}
        compact={queue.items.length > 0}
        isAdmin={isAdmin}
      />

      {queue.items.length > 0 ? (
        <div className="space-y-3.5">
          <UploadQueueHeader
            totalCount={queue.items.length}
            actionableCount={queue.actionableCount}
            uploadedCount={queue.uploadedCount}
            failedCount={queue.failedCount}
            progressPercent={queue.progressPercent}
            isRunningBatch={queue.isRunningBatch}
            isAdmin={isAdmin}
            uploadedDates={queue.uploadedDates}
            onOpenMobileCamera={() => mobileCameraInputRef.current?.click()}
            onRetryFailed={queue.handleRetryFailed}
            onClearUploaded={queue.handleClearUploaded}
            onUploadPending={queue.handleUploadPending}
          />

          {queue.actionableCount > 0 && !queue.isRunningBatch ? (
            <UploadBatchPanel
              mode={queue.effectiveTagMode}
              onModeChange={queue.setTagModePref}
              actionableItems={queue.actionableItems}
              presets={activePresets}
              batchDateDraft={queue.batchDateDraft}
              onBatchDateDraftChange={queue.setBatchDateDraft}
              onToggleTagAll={queue.handleToggleTagForPending}
              onApplyNoteAll={queue.handleApplyCaptionToPending}
              onApplyDateAll={queue.handleApplyDateToPending}
            />
          ) : null}

          <UploadMobileGrid
            items={queue.items}
            isBatchRunning={queue.isRunningBatch}
            onSelectItem={queue.setSelectedItemId}
            onRemoveItem={queue.removeItem}
            onAddMore={() => mobileAddInputRef.current?.click()}
          />

          <div className="hidden divide-y divide-border md:block">
            {queue.items.map((item) => (
              <UploadItemCard
                key={item.id}
                item={item}
                presetTags={presetTags}
                isBatchRunning={queue.isRunningBatch}
                onUpdate={queue.updateItem}
                onEditImage={queue.setEditingItemId}
                onRemove={queue.removeItem}
                onRetry={queue.handleRetryOne}
              />
            ))}
          </div>

          {queue.actionableCount > 0 ? (
            <div className="pointer-events-none sticky bottom-[calc(6rem+env(safe-area-inset-bottom))] z-20 mx-auto max-w-[364px] pt-2 md:hidden">
              <Button
                type="button"
                size="lg"
                disabled={queue.isRunningBatch}
                onClick={queue.handleUploadPending}
                className="pointer-events-auto w-full rounded-full shadow-[0_10px_28px_-6px_rgb(9_9_11_/_0.42)] dark:shadow-[0_12px_32px_-4px_rgb(0_0_0_/_0.75)]"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                {queue.isRunningBatch
                  ? `Uploading (${queue.uploadedCount}/${queue.items.length})…`
                  : `Upload ${queue.actionableCount} photo${queue.actionableCount === 1 ? "" : "s"}`}
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      <UploadItemSheet
        item={queue.selectedItem}
        itemIndex={queue.selectedIndex}
        totalCount={queue.items.length}
        actionableCount={queue.actionableCount}
        presetTags={presetTags}
        isBatchRunning={queue.isRunningBatch}
        onClose={() => queue.setSelectedItemId(null)}
        onNavigate={(nextIdx) => {
          const target = queue.items[nextIdx];
          if (target) queue.setSelectedItemId(target.id);
        }}
        onUpdate={queue.updateItem}
        onEditImage={queue.setEditingItemId}
        onCopyNoteToAll={queue.handleApplyCaptionToPending}
        onRemove={queue.removeItem}
        onRetry={queue.handleRetryOne}
      />

      {queue.editingItem ? (
        <PhotoEditorDialog
          open
          sourceFile={queue.editingItem.file}
          onCancel={() => queue.setEditingItemId(null)}
          onApply={({ file, variants }) => {
            if (queue.editingItem) {
              queue.handleReplaceItemFile(queue.editingItem.id, file, variants);
            }
            queue.setEditingItemId(null);
          }}
        />
      ) : null}
    </div>
  );
}
