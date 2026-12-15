"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { UploadTagMode } from "@/components/upload/batch-apply-bar";
import type { UploadQueueItem } from "@/components/upload/upload-item-card";
import { isHeicFile, type CompressedPhotoVariants } from "@/lib/media/compress-webp";
import {
  executePhotoItemUpload,
  prepareUploadQueueItems,
} from "@/lib/media/upload-item";

const UPLOAD_CONCURRENCY = 3;

export function useUploadQueue(fallbackDate: string | null) {
  const router = useRouter();
  const [items, setItems] = useState<UploadQueueItem[]>([]);
  const [clearedFallbackFor, setClearedFallbackFor] = useState<string | null>(null);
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

  return {
    items,
    activeFallbackDate,
    clearFallbackDate: () => setClearedFallbackFor(fallbackDate),
    batchDateDraft,
    setBatchDateDraft: (value: string) =>
      setBatchDateDraftState({ forProp: fallbackDate, value }),
    effectiveTagMode,
    setTagModePref,
    actionableItems,
    actionableCount,
    uploadedCount,
    failedCount,
    progressPercent,
    uploadedDates,
    isRunningBatch,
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
    handleRetryFailed,
    handleRetryOne,
    handleClearUploaded,
    handleToggleTagForPending,
    handleApplyCaptionToPending,
    handleApplyDateToPending,
  };
}
