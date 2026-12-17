"use client";

import { ImagePlus, Plus, Upload } from "lucide-react";
import dynamic from "next/dynamic";
import { useRef, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { UploadBatchPanel } from "@/components/upload/batch-apply-bar";
import { UploadDropzone } from "@/components/upload/dropzone";
import { UploadGridCard } from "@/components/upload/upload-grid-card";
import {
  OJT_TAG_PRESETS,
  UploadItemCard,
} from "@/components/upload/upload-item-card";
import { UploadItemSheet } from "@/components/upload/upload-item-sheet";
import { UploadMobileGrid } from "@/components/upload/upload-mobile-grid";
import { UploadQueueHeader } from "@/components/upload/upload-queue-header";
import { useUploadDropPaste } from "@/components/upload/use-upload-drop-paste";
import { useUploadQueue } from "@/components/upload/use-upload-queue";

const PhotoEditorDialog = dynamic(
  () =>
    import("@/components/ui/photo-editor-dialog").then(
      (m) => m.PhotoEditorDialog,
    ),
  { ssr: false },
);

interface BatchUploaderProps {
  presetTags?: string[];
  fallbackDate?: string | null;
  todayManila?: string;
  ojtStartDate?: string | null;
  isAdmin?: boolean;
}

export function BatchUploader({
  presetTags,
  fallbackDate = null,
  todayManila,
  ojtStartDate = null,
  isAdmin = false,
}: BatchUploaderProps) {
  const queue = useUploadQueue(fallbackDate);
  const addMoreInputRef = useRef<HTMLInputElement | null>(null);
  const mobileCameraInputRef = useRef<HTMLInputElement | null>(null);

  const hasItems = queue.items.length > 0;
  const { isWindowDragging } = useUploadDropPaste({
    enabled: !queue.isRunningBatch,
    windowDropEnabled: hasItems,
    onFilesAdded: (files) => void queue.handleFilesSelected(files),
  });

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
    <div className="space-y-4">
      <input
        ref={addMoreInputRef}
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

      {/* Full-window drag overlay when photos are already staged */}
      {isWindowDragging ? (
        <div
          aria-live="polite"
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-canvas/85 p-6 backdrop-blur-sm"
        >
          <div className="flex flex-col items-center gap-2.5 rounded-2xl border-2 border-dashed border-primary bg-surface px-10 py-8 text-center shadow-[var(--shadow-popover)]">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-primary">
              <ImagePlus className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="text-sm font-semibold text-foreground">
              Drop photos anywhere to add to queue
            </p>
            <p className="font-mono text-xs text-muted-foreground">
              JPG · PNG · WebP · HEIC
            </p>
          </div>
        </div>
      ) : null}

      {/* Unified Sticky Staging Masthead */}
      <UploadQueueHeader
        totalCount={queue.items.length}
        actionableCount={queue.actionableCount}
        invalidDateCount={queue.invalidDateCount}
        uploadedCount={queue.uploadedCount}
        failedCount={queue.failedCount}
        progressPercent={queue.progressPercent}
        totalQueueBytes={queue.totalQueueBytes}
        queueDateSummary={queue.queueDateSummary}
        activeFallbackDate={queue.activeFallbackDate}
        queueNotice={queue.queueNotice}
        viewMode={queue.viewMode}
        isBatchPanelOpen={queue.isBatchPanelOpen}
        selectedCount={queue.selectedCount}
        isRunningBatch={queue.isRunningBatch}
        isAdmin={isAdmin}
        uploadedDates={queue.uploadedDates}
        onClearFallbackDate={queue.clearFallbackDate}
        onDismissQueueNotice={queue.clearQueueNotice}
        onFixInvalidDates={queue.handleFixInvalidDatesToToday}
        onViewModeChange={queue.setViewMode}
        onToggleBatchPanel={queue.toggleBatchPanel}
        onAddMore={() => addMoreInputRef.current?.click()}
        onOpenMobileCamera={() => mobileCameraInputRef.current?.click()}
        onRetryFailed={queue.handleRetryFailed}
        onClearUploaded={queue.handleClearUploaded}
        onClearAll={queue.handleClearAll}
        onUploadPending={queue.handleUploadPending}
      />

      {!hasItems ? (
        <UploadDropzone
          onFilesSelected={(files) => void queue.handleFilesSelected(files)}
          disabled={queue.isRunningBatch}
          isAdmin={isAdmin}
        />
      ) : (
        <div className="space-y-4">
          {queue.actionableCount > 0 &&
          !queue.isRunningBatch &&
          queue.isBatchPanelOpen ? (
            <UploadBatchPanel
              targetItems={queue.batchTargetItems}
              totalActionableCount={queue.actionableCount}
              selectedCount={queue.selectedCount}
              presets={activePresets}
              sharedNote={queue.sharedNote}
              onSharedNoteChange={queue.setSharedNote}
              batchDateDraft={queue.batchDateDraft}
              todayManila={todayManila}
              onBatchDateDraftChange={queue.setBatchDateDraft}
              onSelectAll={queue.selectAllActionable}
              onClearSelection={queue.clearSelection}
              onToggleTagTargets={queue.handleToggleTagForTargets}
              onApplyNoteTargets={queue.handleApplyCaptionToTargets}
              onApplyDateTargets={queue.handleApplyDateToTargets}
            />
          ) : null}

          {/* Mobile 3-col photo grid */}
          <UploadMobileGrid
            items={queue.items}
            isBatchRunning={queue.isRunningBatch}
            onSelectItem={queue.setSelectedItemId}
            onRemoveItem={queue.removeItem}
            onAddMore={() => addMoreInputRef.current?.click()}
          />

          {/* Desktop Contact-Sheet Grid or Compact List */}
          {queue.viewMode === "cards" ? (
            <div className="hidden grid-cols-2 gap-3 md:grid lg:grid-cols-3 2xl:grid-cols-4">
              {queue.items.map((item) => (
                <UploadGridCard
                  key={item.id}
                  item={item}
                  presetTags={presetTags}
                  todayManila={todayManila}
                  ojtStartDate={ojtStartDate}
                  isBatchRunning={queue.isRunningBatch}
                  selected={queue.selectedIds.has(item.id)}
                  hasAnySelection={queue.selectedCount > 0}
                  onToggleSelect={queue.toggleSelectItem}
                  onUpdate={queue.updateItem}
                  onEditImage={queue.setEditingItemId}
                  onRemove={queue.removeItem}
                  onRetry={queue.handleRetryOne}
                />
              ))}

              {!queue.isRunningBatch ? (
                <button
                  type="button"
                  onClick={() => addMoreInputRef.current?.click()}
                  className="flex min-h-[190px] flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border bg-subtle/20 px-4 py-5 text-center text-muted-foreground transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/45 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
                >
                  <Plus className="h-5 w-5" aria-hidden="true" />
                  <span className="text-xs font-medium">Add more photos</span>
                  <span className="font-mono text-[11px] text-muted-foreground/80">
                    Drop anywhere · Ctrl+V
                  </span>
                </button>
              ) : null}
            </div>
          ) : (
            <div className="hidden divide-y divide-border md:block">
              {queue.items.map((item) => (
                <UploadItemCard
                  key={item.id}
                  item={item}
                  presetTags={presetTags}
                  todayManila={todayManila}
                  ojtStartDate={ojtStartDate}
                  isBatchRunning={queue.isRunningBatch}
                  selected={queue.selectedIds.has(item.id)}
                  onToggleSelect={queue.toggleSelectItem}
                  onUpdate={queue.updateItem}
                  onEditImage={queue.setEditingItemId}
                  onRemove={queue.removeItem}
                  onRetry={queue.handleRetryOne}
                />
              ))}
            </div>
          )}

          {/* Mobile floating Upload pill */}
          {queue.actionableCount > 0 ? (
            <div className="pointer-events-none sticky bottom-[calc(6rem+env(safe-area-inset-bottom))] z-20 mx-auto max-w-[364px] pt-2 md:hidden">
              <Button
                type="button"
                size="lg"
                disabled={queue.isRunningBatch || queue.invalidDateCount > 0}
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
      )}

      <UploadItemSheet
        item={queue.selectedItem}
        itemIndex={queue.selectedIndex}
        totalCount={queue.items.length}
        actionableCount={queue.actionableCount}
        presetTags={presetTags}
        todayManila={todayManila}
        isBatchRunning={queue.isRunningBatch}
        onClose={() => queue.setSelectedItemId(null)}
        onNavigate={(nextIdx) => {
          const target = queue.items[nextIdx];
          if (target) queue.setSelectedItemId(target.id);
        }}
        onUpdate={queue.updateItem}
        onEditImage={queue.setEditingItemId}
        onCopyNoteToAll={queue.handleApplyCaptionToAllActionable}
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
