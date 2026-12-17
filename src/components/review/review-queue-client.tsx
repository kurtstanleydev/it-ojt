"use client";

import { AlertCircle, ShieldCheck } from "lucide-react";
import { ReviewBulkBar } from "@/components/review/review-bulk-bar";
import { ReviewInspectorPane } from "@/components/review/review-inspector-pane";
import { ReviewItemCard } from "@/components/review/review-item-card";
import { ReviewPhotoDialog } from "@/components/review/review-photo-dialog";
import { ReviewRejectSheet } from "@/components/review/review-reject-sheet";
import { ReviewToolbar } from "@/components/review/review-toolbar";
import { ReviewUndoToast } from "@/components/review/review-undo-toast";
import { useReviewQueue } from "@/components/review/use-review-queue";
import type { ReviewQueuePageData } from "@/lib/photos/review-service";

interface ReviewQueueClientProps {
  initialData: ReviewQueuePageData;
}

export function ReviewQueueClient({ initialData }: ReviewQueueClientProps) {
  const q = useReviewQueue(initialData);
  const isAllTab = initialData.activeTab === "all";

  const stageSrc = q.activePhoto
    ? (q.signedFullById[q.activePhoto.id] ??
      q.activePhoto.fullUrl ??
      q.activePhoto.thumbUrl)
    : undefined;

  const previewSrc = q.previewPhoto
    ? (q.signedFullById[q.previewPhoto.id] ??
      q.previewPhoto.fullUrl ??
      q.previewPhoto.thumbUrl)
    : undefined;

  const anySelectedBusy = q.visibleSelectedItems.some((item) =>
    q.busyIds.has(item.id),
  );
  const rejectSheetBusy = q.rejectTargets.some((item) =>
    q.busyIds.has(item.id),
  );
  const canBulkApprove = q.visibleSelectedItems.some(
    (item) => item.status !== "approved",
  );
  const canBulkReject = q.visibleSelectedItems.some(
    (item) => item.status !== "rejected",
  );

  const emptyMessage =
    initialData.activeTab === "pending"
      ? "All caught up"
      : initialData.activeTab === "rejected"
        ? "No rejected photos"
        : initialData.activeTab === "approved"
          ? "No approved photos yet"
          : "No submitted photos yet";

  return (
    <div className="w-full space-y-4">
      <ReviewToolbar
        activeTab={initialData.activeTab}
        counts={q.counts}
        totalTabItems={q.items.length}
        visibleCount={q.visibleItems.length}
        authorOptions={q.authorOptions}
        activeAuthorId={q.effectiveAuthorFilter}
        viewMode={q.viewMode}
        selectionMode={q.selectionMode}
        selectedCount={q.visibleSelectedItems.length}
        isApprovingAll={q.isApprovingAll}
        isBusyGlobal={q.isUndoing || anySelectedBusy}
        onSelectAuthor={(id) => {
          q.setAuthorFilter(id);
          q.setInlineRejectOpen(false);
        }}
        onViewModeChange={(mode) => {
          q.setViewMode(mode);
          q.setInlineRejectOpen(false);
        }}
        onToggleSelectionMode={() => {
          q.setSelectionMode((prev) => {
            if (prev) q.setSelectedIds(new Set());
            return !prev;
          });
        }}
        onSelectAllVisible={q.handleSelectAllVisible}
        onApproveAllPending={() => void q.handleApproveAllPending()}
      />

      {q.errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3.5 py-2.5 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{q.errorMessage}</span>
        </div>
      ) : null}

      {q.visibleItems.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-surface/50 px-6 py-14 text-center">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-subtle text-muted-foreground"
          >
            <ShieldCheck className="h-4.5 w-4.5" />
          </span>
          <p className="mt-3 text-sm font-medium text-foreground">
            {emptyMessage}
          </p>
        </div>
      ) : q.viewMode === "grid" ? (
        <div className="space-y-5">
          {q.dateGroups.map((group) => (
            <section key={group.logDate} className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-1.5">
                <h2 className="text-xs font-semibold tracking-[-0.01em] text-foreground">
                  {group.label}
                </h2>
                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {group.items.length}{" "}
                  {group.items.length === 1 ? "submission" : "submissions"}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
                {group.items.map((item) => (
                  <ReviewItemCard
                    key={item.id}
                    item={item}
                    variant="grid"
                    showStatusBadge={isAllTab}
                    isSelected={q.selectedIds.has(item.id)}
                    selectionMode={q.selectionMode}
                    isBusy={q.busyIds.has(item.id)}
                    onActivate={() => q.selectActivePhoto(item.id)}
                    onToggleSelect={() => q.toggleSelectItem(item.id)}
                    onOpenPreview={() => {
                      q.selectActivePhoto(item.id);
                      q.setPreviewPhotoId(item.id);
                    }}
                    onApprove={() => void q.submitDecision([item.id], "approved")}
                    onOpenRejectSheet={() => {
                      q.setRejectTargets([item]);
                      q.setRejectSheetNote(item.review_note || "");
                    }}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
          <div className="min-w-0 flex-1 space-y-5">
            {q.dateGroups.map((group) => (
              <section key={group.logDate} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-1.5">
                  <h2 className="text-xs font-semibold tracking-[-0.01em] text-foreground">
                    {group.label}
                  </h2>
                  <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {group.items.length}{" "}
                    {group.items.length === 1 ? "submission" : "submissions"}
                  </span>
                </div>

                <div className="hidden space-y-2 lg:block">
                  {group.items.map((item) => (
                    <ReviewItemCard
                      key={item.id}
                      item={item}
                      variant="studio"
                      showStatusBadge={isAllTab}
                      isActive={q.activePhoto?.id === item.id}
                      isSelected={q.selectedIds.has(item.id)}
                      selectionMode={q.selectionMode}
                      isBusy={q.busyIds.has(item.id)}
                      onActivate={() => q.selectActivePhoto(item.id)}
                      onToggleSelect={() => q.toggleSelectItem(item.id)}
                      onOpenPreview={() => q.setPreviewPhotoId(item.id)}
                      onApprove={() =>
                        void q.submitDecision([item.id], "approved")
                      }
                      onOpenRejectSheet={() => {
                        q.selectActivePhoto(item.id);
                        q.setInlineRejectOpen(true);
                        q.setInlineRejectNote(item.review_note || "");
                      }}
                    />
                  ))}
                </div>

                <div className="space-y-3.5 lg:hidden">
                  {group.items.map((item) => (
                    <ReviewItemCard
                      key={item.id}
                      item={item}
                      variant="mobile"
                      isSelected={q.selectedIds.has(item.id)}
                      selectionMode={q.selectionMode}
                      isBusy={q.busyIds.has(item.id)}
                      onActivate={() => q.selectActivePhoto(item.id)}
                      onToggleSelect={() => q.toggleSelectItem(item.id)}
                      onOpenPreview={() => {
                        q.selectActivePhoto(item.id);
                        q.setPreviewPhotoId(item.id);
                      }}
                      onApprove={() =>
                        void q.submitDecision([item.id], "approved")
                      }
                      onOpenRejectSheet={() => {
                        q.setRejectTargets([item]);
                        q.setRejectSheetNote(item.review_note || "");
                      }}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>

          {q.activePhoto ? (
            <ReviewInspectorPane
              item={q.activePhoto}
              index={q.activeIndex}
              total={q.visibleItems.length}
              stageSrc={stageSrc}
              isSigningFull={q.signingFullId === q.activePhoto.id}
              isBusy={q.busyIds.has(q.activePhoto.id)}
              inlineRejectOpen={q.inlineRejectOpen}
              inlineRejectNote={q.inlineRejectNote}
              onPrev={() => q.stepActive(-1)}
              onNext={() => q.stepActive(1)}
              onOpenLightbox={() => {
                if (q.activePhoto) q.setPreviewPhotoId(q.activePhoto.id);
              }}
              onApprove={() => {
                if (q.activePhoto) {
                  void q.submitDecision([q.activePhoto.id], "approved");
                }
              }}
              onOpenInlineReject={() => {
                if (!q.activePhoto) return;
                q.setInlineRejectOpen(true);
                q.setInlineRejectNote(q.activePhoto.review_note || "");
              }}
              onCloseInlineReject={() => q.setInlineRejectOpen(false)}
              onInlineRejectNoteChange={q.setInlineRejectNote}
              onConfirmInlineReject={() => {
                if (!q.activePhoto) return;
                void q.submitDecision(
                  [q.activePhoto.id],
                  "rejected",
                  q.inlineRejectNote.trim(),
                );
              }}
            />
          ) : null}
        </div>
      )}

      <ReviewBulkBar
        selectedCount={q.visibleSelectedItems.length}
        totalVisible={q.visibleItems.length}
        canApprove={canBulkApprove}
        canReject={canBulkReject}
        isBusy={anySelectedBusy}
        onSelectAll={q.handleSelectAllVisible}
        onClear={() => {
          q.setSelectedIds(new Set());
          q.setSelectionMode(false);
        }}
        onApproveSelected={() => {
          const ids = q.visibleSelectedItems
            .filter((item) => item.status !== "approved")
            .slice(0, 100)
            .map((item) => item.id);
          void q.submitDecision(ids, "approved");
        }}
        onRejectSelected={() => {
          const targets = q.visibleSelectedItems.filter(
            (item) => item.status !== "rejected",
          );
          if (targets.length === 0) return;
          q.setRejectTargets(targets.slice(0, 100));
          q.setRejectSheetNote("");
        }}
      />

      <ReviewRejectSheet
        photos={q.rejectTargets}
        note={q.rejectSheetNote}
        isBusy={rejectSheetBusy}
        onNoteChange={q.setRejectSheetNote}
        onClose={() => {
          q.setRejectTargets([]);
          q.setRejectSheetNote("");
        }}
        onConfirm={() => {
          if (q.rejectTargets.length === 0) return;
          void q.submitDecision(
            q.rejectTargets.map((item) => item.id),
            "rejected",
            q.rejectSheetNote.trim(),
          );
        }}
      />

      <ReviewPhotoDialog
        photo={q.previewPhoto}
        index={q.previewIndex}
        total={q.visibleItems.length}
        previewSrc={previewSrc}
        isBusy={q.previewPhoto ? q.busyIds.has(q.previewPhoto.id) : false}
        onPrev={() => q.stepPreview(-1)}
        onNext={() => q.stepPreview(1)}
        onApprove={(photoId) => void q.submitDecision([photoId], "approved")}
        onReject={(photo) => {
          q.setPreviewPhotoId(null);
          q.setRejectTargets([photo]);
          q.setRejectSheetNote(photo.review_note || "");
        }}
        onClose={() => q.setPreviewPhotoId(null)}
      />

      <ReviewUndoToast
        toast={q.undoToast}
        isUndoing={q.isUndoing}
        onDismiss={q.dismissUndoToast}
        onUndo={() => void q.handleUndo()}
      />
    </div>
  );
}
