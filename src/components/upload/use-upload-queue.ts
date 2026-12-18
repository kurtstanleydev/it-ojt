"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { UploadQueueItem } from "@/components/upload/upload-item-card";
import {
  dedupeAndCapUploadFiles,
  formatShortDateSpan,
  getItemDateGate,
  isActionableStatus,
} from "@/components/upload/upload-queue-helpers";
import { isHeicFile, type CompressedPhotoVariants } from "@/lib/media/compress-webp";
import {
  executePhotoItemUpload,
  prepareUploadQueueItems,
} from "@/lib/media/upload-item";
import { getTodayInManila } from "@/lib/time";
import { toast } from "@/lib/ui/toast";

const UPLOAD_CONCURRENCY = 3;

export type UploadViewMode = "cards" | "list";

export function useUploadQueue(fallbackDate: string | null) {
  const router = useRouter();
  const [items, setItems] = useState<UploadQueueItem[]>([]);
  const [clearedFallbackFor, setClearedFallbackFor] = useState<string | null>(null);
  const [batchDateDraftState, setBatchDateDraftState] = useState<{
    forProp: string | null;
    value: string;
  }>({ forProp: fallbackDate, value: fallbackDate ?? "" });
  const [viewMode, setViewMode] = useState<UploadViewMode>("cards");
  const [batchPanelPref, setBatchPanelPref] = useState<boolean | null>(null);
  const [sharedNote, setSharedNote] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [isRunningBatch, setIsRunningBatch] = useState(false);
  const [queueNotice, setQueueNotice] = useState<string | null>(null);

  const previewUrlsRef = useRef<Map<string, string>>(new Map());
  const itemsRef = useRef<UploadQueueItem[]>(items);
  const isMountedRef = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);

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
    isRunningBatch || items.some((item) => isActionableStatus(item.status));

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
    if (files.length === 0) return;
    const { accepted, notice } = dedupeAndCapUploadFiles(files, itemsRef.current);
    setQueueNotice(notice);
    if (accepted.length === 0) return;
    const { prepared, createdUrls } = await prepareUploadQueueItems(
      accepted,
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

  function updateItem(id: string, patch: Partial<UploadQueueItem>) {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }

  function handleReplaceItemFile(
    id: string,
    nextFile: File,
    precompressedVariants?: CompressedPhotoVariants | null,
  ) {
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
      precompressedVariants: precompressedVariants ?? null,
      previewUrl: nextUrl,
      compressedSizeBytes: precompressedVariants?.fullSizeBytes ?? null,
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
    setSelectedIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    if (selectedItemId === id) {
      const fallback = remaining[Math.min(Math.max(0, idx), remaining.length - 1)];
      setSelectedItemId(fallback ? fallback.id : null);
    }
  }

  function toggleSelectItem(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function selectAllActionable() {
    const actionableIds = itemsRef.current
      .filter((item) => isActionableStatus(item.status))
      .map((item) => item.id);
    setSelectedIds(new Set(actionableIds));
  }

  function clearSelection() {
    setSelectedIds(new Set());
  }

  async function runQueue(targetIds: string[]) {
    if (targetIds.length === 0) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsRunningBatch(true);
    let cursor = 0;
    let uploadedCountBatch = 0;
    let failedCountBatch = 0;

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
        if (ok) {
          uploadedCountBatch += 1;
          setSelectedIds((prev) => {
            if (!prev.has(targetId)) return prev;
            const next = new Set(prev);
            next.delete(targetId);
            return next;
          });
        } else if (!controller.signal.aborted) {
          failedCountBatch += 1;
        }
      }
    }

    const workerCount = Math.min(UPLOAD_CONCURRENCY, targetIds.length);
    await Promise.all(Array.from({ length: workerCount }, () => worker()));
    if (!isMountedRef.current || abortControllerRef.current !== controller) {
      return;
    }
    setIsRunningBatch(false);
    if (uploadedCountBatch > 0 && failedCountBatch === 0) {
      toast.success(
        `Uploaded ${uploadedCountBatch} photo${uploadedCountBatch === 1 ? "" : "s"}`,
        { id: "upload-batch" },
      );
      router.refresh();
    } else if (uploadedCountBatch > 0 && failedCountBatch > 0) {
      toast.warning(
        `Uploaded ${uploadedCountBatch}, ${failedCountBatch} failed`,
        { description: "Retry failed photos from the queue.", id: "upload-batch" },
      );
      router.refresh();
    } else if (failedCountBatch > 0) {
      toast.error(
        `Failed to upload ${failedCountBatch} photo${failedCountBatch === 1 ? "" : "s"}`,
        { id: "upload-batch" },
      );
    }
  }

  function handleUploadPending() {
    const trimmedShared = sharedNote.trim();
    if (trimmedShared) {
      const matchesTarget = getBatchTargetFilter();
      const updated = itemsRef.current.map((item) =>
        matchesTarget(item) && item.caption.trim().length === 0
          ? { ...item, caption: trimmedShared }
          : item,
      );
      itemsRef.current = updated;
      setItems(updated);
      setSharedNote("");
    }
    const pendingIds = itemsRef.current
      .filter(
        (item) => isActionableStatus(item.status) && getItemDateGate(item).ok,
      )
      .map((item) => item.id);
    void runQueue(pendingIds);
  }

  function handleFixInvalidDatesToToday() {
    const today = getTodayInManila();
    setItems((prev) =>
      prev.map((item) =>
        isActionableStatus(item.status) && !getItemDateGate(item).ok
          ? { ...item, logDate: today, timeSource: "manual" }
          : item,
      ),
    );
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

  function handleClearAll() {
    if (isRunningBatch) return;
    for (const url of previewUrlsRef.current.values()) {
      URL.revokeObjectURL(url);
    }
    previewUrlsRef.current.clear();
    setItems([]);
    setSelectedIds(new Set());
    setSelectedItemId(null);
    setEditingItemId(null);
    setBatchPanelPref(null);
    setSharedNote("");
    setQueueNotice(null);
  }

  function getBatchTargetFilter(): (item: UploadQueueItem) => boolean {
    const activeSelection = new Set(
      itemsRef.current
        .filter((item) => isActionableStatus(item.status) && selectedIds.has(item.id))
        .map((item) => item.id),
    );
    if (activeSelection.size > 0) {
      return (item) => isActionableStatus(item.status) && activeSelection.has(item.id);
    }
    return (item) => isActionableStatus(item.status);
  }

  function handleToggleTagForTargets(tag: string) {
    const lower = tag.toLowerCase();
    const matchesTarget = getBatchTargetFilter();
    setItems((prev) => {
      const targets = prev.filter(matchesTarget);
      const allHave =
        targets.length > 0 &&
        targets.every((item) =>
          item.tags.some((t) => t.toLowerCase() === lower),
        );

      return prev.map((item) => {
        if (!matchesTarget(item)) return item;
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

  function handleApplyCaptionToTargets(caption: string) {
    const matchesTarget = getBatchTargetFilter();
    setItems((prev) =>
      prev.map((item) => (matchesTarget(item) ? { ...item, caption } : item)),
    );
  }

  function handleApplyCaptionToAllActionable(caption: string) {
    setItems((prev) =>
      prev.map((item) =>
        isActionableStatus(item.status) ? { ...item, caption } : item,
      ),
    );
  }

  function handleApplyDateToTargets(nextDate: string) {
    if (!nextDate) return;
    const matchesTarget = getBatchTargetFilter();
    setItems((prev) =>
      prev.map((item) =>
        matchesTarget(item)
          ? { ...item, logDate: nextDate, timeSource: "manual" }
          : item,
      ),
    );
  }

  const actionableItems = useMemo(
    () => items.filter((item) => isActionableStatus(item.status)),
    [items],
  );
  const invalidDateCount = useMemo(
    () => actionableItems.filter((item) => !getItemDateGate(item).ok).length,
    [actionableItems],
  );
  const selectedActionableItems = useMemo(
    () => actionableItems.filter((item) => selectedIds.has(item.id)),
    [actionableItems, selectedIds],
  );
  const batchTargetItems =
    selectedActionableItems.length > 0 ? selectedActionableItems : actionableItems;

  const uploadedCount = items.filter((item) => item.status === "uploaded").length;
  const failedCount = items.filter((item) => item.status === "error").length;
  const actionableCount = actionableItems.length;
  const selectedCount = selectedActionableItems.length;
  const isBatchPanelOpen =
    selectedCount > 0 ? true : (batchPanelPref ?? false);
  const progressPercent =
    items.length > 0 ? Math.round((uploadedCount / items.length) * 100) : 0;

  const totalQueueBytes = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + (item.compressedSizeBytes ?? item.file.size),
        0,
      ),
    [items],
  );

  const queueDateSummary = useMemo(() => {
    const sorted = [...new Set(items.map((item) => item.logDate))].sort();
    return formatShortDateSpan(sorted);
  }, [items]);

  const uploadedDates = useMemo(
    () =>
      [
        ...new Set(
          items
            .filter((item) => item.status === "uploaded")
            .map((item) => item.logDate),
        ),
      ].sort(),
    [items],
  );

  const selectedIndex = selectedItemId
    ? items.findIndex((item) => item.id === selectedItemId)
    : -1;
  const selectedItem = selectedIndex >= 0 ? (items[selectedIndex] ?? null) : null;
  const editingItem = editingItemId
    ? (items.find((item) => item.id === editingItemId) ?? null)
    : null;

  return {
    items,
    activeFallbackDate,
    clearFallbackDate: () => setClearedFallbackFor(fallbackDate),
    batchDateDraft,
    setBatchDateDraft: (value: string) =>
      setBatchDateDraftState({ forProp: fallbackDate, value }),
    viewMode,
    setViewMode,
    isBatchPanelOpen,
    toggleBatchPanel: () => setBatchPanelPref((prev) => !(prev ?? false)),
    sharedNote,
    setSharedNote,
    selectedIds,
    selectedCount,
    toggleSelectItem,
    selectAllActionable,
    clearSelection,
    actionableItems,
    batchTargetItems,
    actionableCount,
    invalidDateCount,
    uploadedCount,
    failedCount,
    progressPercent,
    totalQueueBytes,
    queueDateSummary,
    uploadedDates,
    isRunningBatch,
    queueNotice,
    clearQueueNotice: () => setQueueNotice(null),
    selectedIndex,
    selectedItem,
    setSelectedItemId,
    editingItem,
    setEditingItemId,
    handleFilesSelected,
    updateItem,
    handleReplaceItemFile,
    removeItem,
    handleUploadPending,
    handleFixInvalidDatesToToday,
    handleRetryFailed,
    handleRetryOne,
    handleClearUploaded,
    handleClearAll,
    handleToggleTagForTargets,
    handleApplyCaptionToTargets,
    handleApplyCaptionToAllActionable,
    handleApplyDateToTargets,
  };
}
