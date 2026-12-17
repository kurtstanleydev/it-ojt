"use client";

import { useEffect, useState } from "react";
import type { ReviewViewMode } from "@/components/review/review-toolbar";
import type { ReviewUndoToastState } from "@/components/review/review-undo-toast";
import { fetchSignedFullUrls } from "@/lib/media/download-photo";
import type { ReviewQueuePhotoItem } from "@/lib/photos/review-service";

export function useReviewFullResSigning(
  photoToSign: ReviewQueuePhotoItem | null,
  isDialogPreview: boolean,
) {
  const [signedFullById, setSignedFullById] = useState<Record<string, string>>(
    {},
  );
  const [signingFullId, setSigningFullId] = useState<string | null>(null);

  useEffect(() => {
    if (!photoToSign) return;
    const isDesktopStage =
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 1024px)").matches;
    if (!isDialogPreview && !isDesktopStage) return;
    if (photoToSign.fullUrl || signedFullById[photoToSign.id]) return;

    const controller = new AbortController();
    const targetId = photoToSign.id;
    let active = true;

    Promise.resolve()
      .then(() => {
        if (active) setSigningFullId(targetId);
        return fetchSignedFullUrls([targetId], { signal: controller.signal });
      })
      .then((resolved) => {
        if (active && !controller.signal.aborted && resolved[targetId]) {
          setSignedFullById((prev) => ({ ...prev, ...resolved }));
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) {
          setSigningFullId((curr) => (curr === targetId ? null : curr));
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [photoToSign, isDialogPreview, signedFullById]);

  return { signedFullById, signingFullId };
}

interface UseReviewKeyboardOptions {
  activePhoto: ReviewQueuePhotoItem | null;
  viewMode: ReviewViewMode;
  hasOpenRejectSheet: boolean;
  undoToast: ReviewUndoToastState | null;
  isUndoing: boolean;
  busyIds: ReadonlySet<string>;
  inlineRejectOpen: boolean;
  onStepActive: (delta: 1 | -1) => void;
  onOpenPreview: (photoId: string) => void;
  onApprove: (photoId: string) => void;
  onOpenInlineReject: (photo: ReviewQueuePhotoItem) => void;
  onCloseInlineReject: () => void;
  onUndo: () => void;
}

export function useReviewKeyboardShortcuts({
  activePhoto,
  viewMode,
  hasOpenRejectSheet,
  undoToast,
  isUndoing,
  busyIds,
  inlineRejectOpen,
  onStepActive,
  onOpenPreview,
  onApprove,
  onOpenInlineReject,
  onCloseInlineReject,
  onUndo,
}: UseReviewKeyboardOptions) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (document.querySelector("dialog[open]") || hasOpenRejectSheet) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = event.key;
      if (key === "z" || key === "Z") {
        if (undoToast && !isUndoing) {
          event.preventDefault();
          onUndo();
        }
        return;
      }
      if (!activePhoto || viewMode !== "studio") return;
      if (!window.matchMedia("(min-width: 1024px)").matches) return;

      if (key === "j" || key === "J" || key === "ArrowDown") {
        event.preventDefault();
        onStepActive(1);
      } else if (key === "k" || key === "K" || key === "ArrowUp") {
        event.preventDefault();
        onStepActive(-1);
      } else if (key === " ") {
        event.preventDefault();
        onOpenPreview(activePhoto.id);
      } else if (
        (key === "a" || key === "A") &&
        activePhoto.status !== "approved" &&
        !busyIds.has(activePhoto.id)
      ) {
        event.preventDefault();
        onApprove(activePhoto.id);
      } else if (
        (key === "r" || key === "R") &&
        activePhoto.status !== "rejected" &&
        !busyIds.has(activePhoto.id)
      ) {
        event.preventDefault();
        onOpenInlineReject(activePhoto);
      } else if (key === "Escape" && inlineRejectOpen) {
        event.preventDefault();
        onCloseInlineReject();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    activePhoto,
    viewMode,
    hasOpenRejectSheet,
    undoToast,
    isUndoing,
    busyIds,
    inlineRejectOpen,
    onStepActive,
    onOpenPreview,
    onApprove,
    onOpenInlineReject,
    onCloseInlineReject,
    onUndo,
  ]);
}
