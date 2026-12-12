"use client";

import { AlertCircle, CheckCheck, Loader2, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ReviewItemCard } from "@/components/review/review-item-card";
import { ReviewPhotoDialog } from "@/components/review/review-photo-dialog";
import { ReviewRejectSheet } from "@/components/review/review-reject-sheet";
import {
  ReviewUndoToast,
  type ReviewUndoToastState,
} from "@/components/review/review-undo-toast";
import { Button } from "@/components/ui/button";
import { fetchSignedFullUrls } from "@/lib/media/download-photo";
import type {
  ReviewQueuePageData,
  ReviewQueuePhotoItem,
} from "@/lib/photos/review-service";
import { cn } from "@/lib/utils";
import type { PhotoApprovalStatus } from "@/types/database.types";

interface ReviewQueueClientProps {
  initialData: ReviewQueuePageData;
}

const TABS: ReadonlyArray<{ id: PhotoApprovalStatus; label: string }> = [
  { id: "pending", label: "Pending" },
  { id: "rejected", label: "Rejected" },
  { id: "approved", label: "Approved" },
];

export function ReviewQueueClient({ initialData }: ReviewQueueClientProps) {
  const router = useRouter();
  const [items, setItems] = useState<ReviewQueuePhotoItem[]>(initialData.items);
  const [counts, setCounts] = useState(initialData.counts);
  const [authorFilter, setAuthorFilter] = useState<string>("");
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const [isApprovingAll, setIsApprovingAll] = useState(false);
  const [isUndoing, setIsUndoing] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<ReviewQueuePhotoItem | null>(
    null,
  );
  const [rejectNote, setRejectNote] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [previewPhoto, setPreviewPhoto] = useState<ReviewQueuePhotoItem | null>(
    null,
  );
  const [signedFullById, setSignedFullById] = useState<Record<string, string>>(
    {},
  );
  const [undoToast, setUndoToast] = useState<ReviewUndoToastState | null>(null);
  const dismissUndoToast = useCallback(() => setUndoToast(null), []);

  const authorOptions = useMemo(() => {
    const map = new Map<string, { id: string; name: string; count: number }>();
    for (const item of items) {
      const existing = map.get(item.user_id);
      if (existing) existing.count += 1;
      else
        map.set(item.user_id, {
          id: item.user_id,
          name: item.authorName,
          count: 1,
        });
    }
    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }, [items]);

  const effectiveAuthorFilter = authorOptions.some(
    (author) => author.id === authorFilter,
  )
    ? authorFilter
    : "";

  const visibleItems = useMemo(
    () =>
      effectiveAuthorFilter
        ? items.filter((i) => i.user_id === effectiveAuthorFilter)
        : items,
    [items, effectiveAuthorFilter],
  );

  useEffect(() => {
    if (
      !previewPhoto ||
      previewPhoto.fullUrl ||
      signedFullById[previewPhoto.id]
    ) {
      return;
    }
    const controller = new AbortController();
    fetchSignedFullUrls([previewPhoto.id], { signal: controller.signal })
      .then((resolved) => {
        if (!controller.signal.aborted && resolved[previewPhoto.id]) {
          setSignedFullById((prev) => ({ ...prev, ...resolved }));
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [previewPhoto, signedFullById]);

  async function submitDecision(
    photoIds: string[],
    decision: "approved" | "rejected",
    reviewNote = "",
  ) {
    if (photoIds.length === 0) return;
    setErrorMessage("");
    setBusyIds((prev) => {
      const next = new Set(prev);
      for (const id of photoIds) next.add(id);
      return next;
    });

    const targetSnapshot = items.filter((item) => photoIds.includes(item.id));

    try {
      const response = await fetch("/api/photos/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoIds, decision, reviewNote }),
      });

      const payload = (await response.json()) as {
        updatedIds?: string[];
        error?: string;
      };
      if (!response.ok) {
        setErrorMessage(payload.error ?? "Unable to save review decision.");
        return;
      }

      const updatedSet = new Set(payload.updatedIds ?? photoIds);
      const removedItems = targetSnapshot.filter((item) =>
        updatedSet.has(item.id),
      );
      const removedCount = updatedSet.size;
      setItems((prev) => prev.filter((item) => !updatedSet.has(item.id)));
      setCounts((prev) => ({
        ...prev,
        [initialData.activeTab]: Math.max(
          0,
          prev[initialData.activeTab] - removedCount,
        ),
        [decision]: prev[decision] + removedCount,
      }));
      if (rejectTarget && updatedSet.has(rejectTarget.id)) {
        setRejectTarget(null);
        setRejectNote("");
      }
      if (previewPhoto && updatedSet.has(previewPhoto.id)) {
        setPreviewPhoto(null);
      }
      if (removedItems.length > 0) {
        const verb = decision === "approved" ? "Approved" : "Rejected";
        setUndoToast({
          id: Date.now(),
          items: removedItems,
          previousStatus: initialData.activeTab,
          appliedDecision: decision,
          label:
            removedItems.length === 1
              ? verb
              : `${verb} ${removedItems.length} photos`,
        });
      }
      router.refresh();
    } catch {
      setErrorMessage("Network error while updating review status.");
    } finally {
      setBusyIds((prev) => {
        const next = new Set(prev);
        for (const id of photoIds) next.delete(id);
        return next;
      });
    }
  }

  async function handleUndo() {
    if (!undoToast || isUndoing) return;
    const entry = undoToast;
    setIsUndoing(true);
    setUndoToast(null);
    setErrorMessage("");

    try {
      const ids = entry.items.map((item) => item.id);
      const restoreNote =
        entry.previousStatus === "rejected" && entry.items.length === 1
          ? (entry.items[0]?.review_note ?? "")
          : "";
      const response = await fetch("/api/photos/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          photoIds: ids,
          decision: entry.previousStatus,
          reviewNote: restoreNote,
        }),
      });
      const payload = (await response.json()) as {
        updatedIds?: string[];
        error?: string;
      };
      if (!response.ok) {
        setErrorMessage(payload.error ?? "Unable to undo review decision.");
        return;
      }

      const restoredSet = new Set(payload.updatedIds ?? ids);
      const restoredItems = entry.items.filter((item) =>
        restoredSet.has(item.id),
      );
      setItems((prev) => {
        const existingIds = new Set(prev.map((item) => item.id));
        const merged = [
          ...restoredItems.filter((item) => !existingIds.has(item.id)),
          ...prev,
        ];
        return merged.sort((a, b) =>
          initialData.activeTab === "pending"
            ? a.created_at.localeCompare(b.created_at)
            : b.created_at.localeCompare(a.created_at),
        );
      });
      setCounts((prev) => ({
        ...prev,
        [entry.appliedDecision]: Math.max(
          0,
          prev[entry.appliedDecision] - restoredItems.length,
        ),
        [entry.previousStatus]: prev[entry.previousStatus] + restoredItems.length,
      }));
      router.refresh();
    } catch {
      setErrorMessage("Network error while undoing decision.");
    } finally {
      setIsUndoing(false);
    }
  }

  async function handleApproveAllPending() {
    if (initialData.activeTab !== "pending" || visibleItems.length === 0) return;
    setIsApprovingAll(true);
    await submitDecision(
      visibleItems.slice(0, 100).map((item) => item.id),
      "approved",
    );
    setIsApprovingAll(false);
  }

  const previewSrc = previewPhoto
    ? (signedFullById[previewPhoto.id] ??
      previewPhoto.fullUrl ??
      previewPhoto.thumbUrl)
    : undefined;

  return (
    <div className="w-full space-y-4 sm:space-y-5">
      <header
        className={cn(
          "flex-col gap-3 sm:flex sm:flex-row sm:items-center sm:justify-between sm:border-b sm:border-border sm:pb-4",
          initialData.activeTab === "pending" && visibleItems.length > 0
            ? "flex"
            : "hidden",
        )}
      >
        <div className="hidden sm:block">
          <h1 className="text-[20px] font-semibold tracking-[-0.025em] text-foreground">
            Review Queue
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Approve intern documentation photos before they appear in official
            team docs, reports, and supervisor share links.
          </p>
        </div>

        {initialData.activeTab === "pending" && visibleItems.length > 0 ? (
          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 font-mono text-xs font-semibold text-primary tabular-nums sm:hidden">
              {visibleItems.length} left
            </span>
            <Button
              type="button"
              size="sm"
              disabled={isApprovingAll || isUndoing}
              onClick={() => void handleApproveAllPending()}
              className="h-9 sm:h-8"
            >
              {isApprovingAll ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Approve all ({visibleItems.length})
            </Button>
          </div>
        ) : null}
      </header>

      {/* Unified Status Segmented Control Card */}
      <section
        aria-label="Review queue filters"
        className="rounded-xl border border-border bg-surface p-2.5 sm:p-3"
      >
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label="Review status"
            className="grid grid-cols-3 rounded-lg bg-subtle/80 p-0.5 sm:inline-flex"
          >
            {TABS.map(({ id, label }) => {
              const active = initialData.activeTab === id;
              const count = counts[id];
              return (
                <Link
                  key={id}
                  href={id === "pending" ? "/review" : `/review?status=${id}`}
                  role="tab"
                  aria-selected={active}
                  className={cn(
                    "inline-flex h-8 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "seg-active"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span>{label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 font-mono text-[10.5px] leading-none tabular-nums",
                      active && id === "pending" && count > 0
                        ? "bg-accent-soft text-primary"
                        : "bg-subtle text-muted-foreground",
                    )}
                  >
                    {count}
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {initialData.activeTab === "pending" && visibleItems.length > 0 ? (
              <span className="hidden rounded-full bg-accent-soft px-2.5 py-1 font-mono text-[11px] font-semibold text-primary tabular-nums sm:inline-flex">
                {visibleItems.length} left
              </span>
            ) : null}
            {authorOptions.length > 1 ? (
              <select
                aria-label="Filter submissions by intern"
                value={effectiveAuthorFilter}
                onChange={(e) => setAuthorFilter(e.target.value)}
                className="select-field h-8 w-full rounded-lg border border-border bg-input px-2.5 text-base font-medium text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/15 sm:w-auto sm:text-xs"
              >
                <option value="">All interns ({items.length})</option>
                {authorOptions.map((author) => (
                  <option key={author.id} value={author.id}>
                    {author.name} ({author.count})
                  </option>
                ))}
              </select>
            ) : null}
          </div>
        </div>
      </section>

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3.5 py-2.5 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {visibleItems.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-surface/50 px-6 py-12 text-center">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-subtle text-muted-foreground"
          >
            <ShieldCheck className="h-4.5 w-4.5" />
          </span>
          <p className="mt-3 text-sm font-medium text-foreground">
            {initialData.activeTab === "pending"
              ? "All caught up"
              : initialData.activeTab === "rejected"
                ? "No rejected photos"
                : "No approved photos yet"}
          </p>
          <p className="mt-1 max-w-xs text-xs text-muted-foreground">
            {initialData.activeTab === "pending"
              ? "New intern uploads will show up here for approval before appearing in reports or team docs."
              : "Switch tabs above to inspect other submission statuses."}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5 sm:space-y-3">
          {visibleItems.map((item) => (
            <ReviewItemCard
              key={item.id}
              item={item}
              isBusy={busyIds.has(item.id)}
              onOpenPreview={() => setPreviewPhoto(item)}
              onApprove={() => void submitDecision([item.id], "approved")}
              onOpenRejectSheet={() => {
                setRejectTarget(item);
                setRejectNote(item.review_note || "");
              }}
            />
          ))}
        </div>
      )}

      {/* 1-tap Rejection Reason Bottom Sheet */}
      <ReviewRejectSheet
        photo={rejectTarget}
        note={rejectNote}
        isBusy={rejectTarget ? busyIds.has(rejectTarget.id) : false}
        onNoteChange={setRejectNote}
        onClose={() => {
          setRejectTarget(null);
          setRejectNote("");
        }}
        onConfirm={() => {
          if (!rejectTarget) return;
          void submitDecision([rejectTarget.id], "rejected", rejectNote.trim());
        }}
      />

      <ReviewPhotoDialog
        photo={previewPhoto}
        previewSrc={previewSrc}
        isBusy={previewPhoto ? busyIds.has(previewPhoto.id) : false}
        onApprove={(photoId) => void submitDecision([photoId], "approved")}
        onReject={(photo) => {
          setPreviewPhoto(null);
          setRejectTarget(photo);
          setRejectNote(photo.review_note || "");
        }}
        onClose={() => setPreviewPhoto(null)}
      />

      {/* Lightweight 4s Undo Snackbar */}
      <ReviewUndoToast
        toast={undoToast}
        isUndoing={isUndoing}
        onDismiss={dismissUndoToast}
        onUndo={() => void handleUndo()}
      />
    </div>
  );
}
