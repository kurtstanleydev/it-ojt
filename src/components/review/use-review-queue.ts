"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import type {
  ReviewAuthorOption,
  ReviewViewMode,
} from "@/components/review/review-toolbar";
import type { ReviewUndoToastState } from "@/components/review/review-undo-toast";
import {
  useReviewFullResSigning,
  useReviewKeyboardShortcuts,
} from "@/components/review/use-review-effects";
import {
  getNextActiveReviewId,
  groupReviewItemsByDate,
} from "@/lib/photos/review-display";
import type {
  ReviewQueuePageData,
  ReviewQueuePhotoItem,
} from "@/lib/photos/review-service";
import { confirmAction } from "@/lib/ui/confirm";
import type { PhotoApprovalStatus } from "@/types/database.types";

export function useReviewQueue(initialData: ReviewQueuePageData) {
  const router = useRouter();
  const [items, setItems] = useState<ReviewQueuePhotoItem[]>(initialData.items);
  const [counts, setCounts] = useState(initialData.counts);
  const [authorFilter, setAuthorFilter] = useState<string>("");
  const [viewMode, setViewMode] = useState<ReviewViewMode>("studio");
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [activePhotoId, setActivePhotoId] = useState<string | null>(
    initialData.items[0]?.id ?? null,
  );
  const [inlineRejectOpen, setInlineRejectOpen] = useState(false);
  const [inlineRejectNote, setInlineRejectNote] = useState("");
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const [isApprovingAll, setIsApprovingAll] = useState(false);
  const [isUndoing, setIsUndoing] = useState(false);
  const [rejectTargets, setRejectTargets] = useState<ReviewQueuePhotoItem[]>(
    [],
  );
  const [rejectSheetNote, setRejectSheetNote] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [previewPhotoId, setPreviewPhotoId] = useState<string | null>(null);
  const [undoToast, setUndoToast] = useState<ReviewUndoToastState | null>(null);

  const dismissUndoToast = useCallback(() => setUndoToast(null), []);

  const authorOptions = useMemo<ReviewAuthorOption[]>(() => {
    const map = new Map<string, ReviewAuthorOption>();
    for (const item of items) {
      const existing = map.get(item.user_id);
      if (existing) existing.count += 1;
      else {
        map.set(item.user_id, {
          id: item.user_id,
          name: item.authorName,
          avatarUrl: item.authorAvatarUrl ?? null,
          count: 1,
        });
      }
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

  const dateGroups = useMemo(
    () => groupReviewItemsByDate(visibleItems),
    [visibleItems],
  );

  const activeIndex = useMemo(() => {
    if (visibleItems.length === 0) return -1;
    const idx = activePhotoId
      ? visibleItems.findIndex((item) => item.id === activePhotoId)
      : -1;
    return idx >= 0 ? idx : 0;
  }, [visibleItems, activePhotoId]);

  const activePhoto =
    activeIndex >= 0 ? (visibleItems[activeIndex] ?? null) : null;

  const previewIndex = useMemo(() => {
    if (!previewPhotoId) return -1;
    return visibleItems.findIndex((item) => item.id === previewPhotoId);
  }, [visibleItems, previewPhotoId]);

  const previewPhoto =
    previewIndex >= 0 ? (visibleItems[previewIndex] ?? null) : null;

  const visibleSelectedItems = useMemo(() => {
    if (selectedIds.size === 0) return [];
    return visibleItems.filter((item) => selectedIds.has(item.id));
  }, [selectedIds, visibleItems]);

  const photoToSign =
    previewPhoto ?? (viewMode === "studio" ? activePhoto : null);
  const { signedFullById, signingFullId } = useReviewFullResSigning(
    photoToSign,
    Boolean(previewPhoto && photoToSign?.id === previewPhoto.id),
  );

  const selectActivePhoto = useCallback((photoId: string) => {
    setActivePhotoId(photoId);
    setInlineRejectOpen(false);
    setInlineRejectNote("");
  }, []);

  const stepActive = useCallback(
    (delta: 1 | -1) => {
      if (visibleItems.length <= 1 || activeIndex < 0) return;
      const next =
        visibleItems[
          (activeIndex + delta + visibleItems.length) % visibleItems.length
        ];
      if (next) selectActivePhoto(next.id);
    },
    [visibleItems, activeIndex, selectActivePhoto],
  );

  const stepPreview = useCallback(
    (delta: 1 | -1) => {
      if (visibleItems.length <= 1 || previewIndex < 0) return;
      const next =
        visibleItems[
          (previewIndex + delta + visibleItems.length) % visibleItems.length
        ];
      if (next) {
        setPreviewPhotoId(next.id);
        setActivePhotoId(next.id);
      }
    },
    [visibleItems, previewIndex],
  );

  const toggleSelectItem = useCallback((photoId: string) => {
    setSelectionMode(true);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(photoId)) next.delete(photoId);
      else next.add(photoId);
      return next;
    });
  }, []);

  const submitDecision = useCallback(
    async (
      photoIds: string[],
      decision: "approved" | "rejected",
      reviewNote = "",
    ) => {
      if (photoIds.length === 0) return;
      setErrorMessage("");
      setBusyIds((prev) => {
        const next = new Set(prev);
        for (const id of photoIds) next.add(id);
        return next;
      });

      const targetSnapshot = items.filter((item) => photoIds.includes(item.id));
      const currentActiveId = activePhoto ? activePhoto.id : null;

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
        const affectedItems = targetSnapshot.filter((item) =>
          updatedSet.has(item.id),
        );

        if (initialData.activeTab === "all") {
          setItems((prev) =>
            prev.map((item) =>
              updatedSet.has(item.id)
                ? {
                    ...item,
                    status: decision,
                    review_note: decision === "rejected" ? reviewNote : "",
                  }
                : item,
            ),
          );
        } else {
          const nextActiveId = getNextActiveReviewId(
            visibleItems,
            updatedSet,
            currentActiveId,
          );
          setItems((prev) => prev.filter((item) => !updatedSet.has(item.id)));
          setActivePhotoId(nextActiveId);
          if (previewPhotoId && updatedSet.has(previewPhotoId)) {
            setPreviewPhotoId(nextActiveId);
          }
        }

        setCounts((prev) => {
          const next = { ...prev };
          for (const item of affectedItems) {
            if (item.status === decision) continue;
            next[item.status] = Math.max(0, next[item.status] - 1);
            next[decision] += 1;
          }
          return next;
        });

        setInlineRejectOpen(false);
        setInlineRejectNote("");
        setSelectedIds((prev) => {
          if (prev.size === 0) return prev;
          const next = new Set(prev);
          for (const id of updatedSet) next.delete(id);
          return next;
        });
        setRejectTargets((prev) =>
          prev.filter((item) => !updatedSet.has(item.id)),
        );
        setRejectSheetNote("");

        if (affectedItems.length > 0) {
          const verb = decision === "approved" ? "Approved" : "Rejected";
          setUndoToast({
            id: Date.now(),
            items: affectedItems,
            appliedDecision: decision,
            label:
              affectedItems.length === 1
                ? verb
                : `${verb} ${affectedItems.length} photos`,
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
    },
    [
      items,
      visibleItems,
      activePhoto,
      initialData.activeTab,
      previewPhotoId,
      router,
    ],
  );

  const handleUndo = useCallback(async () => {
    if (!undoToast || isUndoing) return;
    const entry = undoToast;
    setIsUndoing(true);
    setUndoToast(null);
    setErrorMessage("");

    try {
      const byPrevStatus = new Map<PhotoApprovalStatus, ReviewQueuePhotoItem[]>();
      for (const item of entry.items) {
        const list = byPrevStatus.get(item.status) ?? [];
        list.push(item);
        byPrevStatus.set(item.status, list);
      }

      const restoredIds = new Set<string>();
      let failedMessage = "";
      for (const [prevStatus, group] of byPrevStatus.entries()) {
        const ids = group.map((item) => item.id);
        const restoreNote =
          prevStatus === "rejected"
            ? (group[0]?.review_note ?? "Revision requested")
            : "";
        const response = await fetch("/api/photos/review", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            photoIds: ids,
            decision: prevStatus,
            reviewNote: restoreNote,
          }),
        });
        const payload = (await response.json()) as {
          updatedIds?: string[];
          error?: string;
        };
        if (!response.ok) {
          failedMessage = payload.error ?? "Unable to undo review decision.";
          break;
        }
        for (const id of payload.updatedIds ?? ids) {
          restoredIds.add(id);
        }
      }

      if (failedMessage) {
        setErrorMessage(failedMessage);
      }

      if (restoredIds.size === 0) {
        return;
      }

      const restoredItems = entry.items.filter((item) =>
        restoredIds.has(item.id),
      );

      if (initialData.activeTab === "all") {
        const byId = new Map(restoredItems.map((item) => [item.id, item]));
        setItems((prev) => prev.map((item) => byId.get(item.id) ?? item));
      } else {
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
        if (restoredItems[0]) {
          setActivePhotoId(restoredItems[0].id);
        }
      }

      setCounts((prev) => {
        const next = { ...prev };
        for (const item of restoredItems) {
          if (item.status === entry.appliedDecision) continue;
          next[entry.appliedDecision] = Math.max(
            0,
            next[entry.appliedDecision] - 1,
          );
          next[item.status] += 1;
        }
        return next;
      });
      router.refresh();
    } catch {
      setErrorMessage("Network error while undoing decision.");
    } finally {
      setIsUndoing(false);
    }
  }, [undoToast, isUndoing, initialData.activeTab, router]);

  useReviewKeyboardShortcuts({
    activePhoto,
    viewMode,
    hasOpenRejectSheet: rejectTargets.length > 0,
    undoToast,
    isUndoing,
    busyIds,
    inlineRejectOpen,
    onStepActive: stepActive,
    onOpenPreview: setPreviewPhotoId,
    onApprove: (photoId) => void submitDecision([photoId], "approved"),
    onOpenInlineReject: (photo) => {
      setInlineRejectOpen(true);
      setInlineRejectNote(photo.review_note || "");
    },
    onCloseInlineReject: () => setInlineRejectOpen(false),
    onUndo: () => void handleUndo(),
  });

  async function handleApproveAllPending() {
    if (initialData.activeTab !== "pending" || visibleItems.length === 0) return;
    const batchCount = Math.min(100, visibleItems.length);
    if (batchCount > 1) {
      const confirmed = await confirmAction({
        title: `Approve all ${batchCount} pending photos?`,
        description:
          "Approved photos immediately appear in All Team, Reports, and active Share Links.",
        confirmLabel: `Approve ${batchCount} photos`,
      });
      if (!confirmed) return;
    }
    setIsApprovingAll(true);
    await submitDecision(
      visibleItems.slice(0, 100).map((item) => item.id),
      "approved",
    );
    setIsApprovingAll(false);
  }

  function handleSelectAllVisible() {
    if (visibleSelectedItems.length >= visibleItems.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(visibleItems.slice(0, 100).map((item) => item.id)));
    }
  }

  return {
    items,
    counts,
    authorOptions,
    effectiveAuthorFilter,
    visibleItems,
    dateGroups,
    activeIndex,
    activePhoto,
    previewIndex,
    previewPhoto,
    viewMode,
    selectionMode,
    selectedIds,
    visibleSelectedItems,
    inlineRejectOpen,
    inlineRejectNote,
    busyIds,
    isApprovingAll,
    isUndoing,
    rejectTargets,
    rejectSheetNote,
    errorMessage,
    signedFullById,
    signingFullId,
    undoToast,
    setAuthorFilter,
    setViewMode,
    setSelectionMode,
    setSelectedIds,
    setInlineRejectOpen,
    setInlineRejectNote,
    setRejectTargets,
    setRejectSheetNote,
    setPreviewPhotoId,
    dismissUndoToast,
    selectActivePhoto,
    stepActive,
    stepPreview,
    toggleSelectItem,
    submitDecision,
    handleUndo,
    handleApproveAllPending,
    handleSelectAllVisible,
  };
}
