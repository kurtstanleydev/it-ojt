"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PhotoEditorApplyResult } from "@/components/ui/photo-editor-dialog";
import {
  isHeicFile,
  type CompressedPhotoVariants,
} from "@/lib/media/compress-webp";
import { fetchSignedFullUrls } from "@/lib/media/download-photo";
import { fetchRemotePhotoAsFile } from "@/lib/media/image-editor";
import { uploadPhotoReplacement } from "@/lib/media/upload-item";
import type { TimelinePhotoItem } from "@/lib/timeline/grouping";

const MAX_PRELOADED_URLS = 24;

export function useLightboxMediaUrls(
  photos: TimelinePhotoItem[],
  activeIndex: number | null,
) {
  const [signedFullById, setSignedFullById] = useState<Record<string, string>>({});
  const [failedSrcById, setFailedSrcById] = useState<Record<string, "full" | "all">>({});
  const signedFullRef = useRef<Record<string, string>>({});
  const inFlightSignRef = useRef<Set<string>>(new Set());
  const preloadedUrlsRef = useRef<Set<string>>(new Set());

  const preloadUrl = useCallback((url: string) => {
    const cache = preloadedUrlsRef.current;
    if (cache.has(url)) return;
    if (cache.size >= MAX_PRELOADED_URLS) {
      const oldest = cache.values().next().value;
      if (oldest) cache.delete(oldest);
    }
    cache.add(url);
    const img = new window.Image();
    img.decoding = "async";
    img.src = url;
  }, []);

  const setFreshFullUrl = useCallback((photoId: string, fullUrl: string) => {
    signedFullRef.current = { ...signedFullRef.current, [photoId]: fullUrl };
    setSignedFullById((prev) => ({ ...prev, [photoId]: fullUrl }));
    setFailedSrcById((prev) => {
      if (!prev[photoId]) return prev;
      const next = { ...prev };
      delete next[photoId];
      return next;
    });
  }, []);

  const clearFailedState = useCallback((photoId: string) => {
    setFailedSrcById((prev) => {
      if (!prev[photoId]) return prev;
      const next = { ...prev };
      delete next[photoId];
      return next;
    });
  }, []);

  const markFailed = useCallback((photoId: string, level: "full" | "all") => {
    setFailedSrcById((prev) => ({ ...prev, [photoId]: level }));
  }, []);

  const requestFreshFullUrl = useCallback(
    async (photoId: string): Promise<string | null> => {
      if (inFlightSignRef.current.has(photoId)) return null;
      inFlightSignRef.current.add(photoId);
      try {
        const resolved = await fetchSignedFullUrls([photoId]);
        const url = resolved[photoId] ?? null;
        if (url) setFreshFullUrl(photoId, url);
        return url;
      } catch {
        return null;
      } finally {
        inFlightSignRef.current.delete(photoId);
      }
    },
    [setFreshFullUrl],
  );

  useEffect(() => {
    if (activeIndex === null) return;
    const candidates = [
      photos[activeIndex],
      photos[activeIndex - 1],
      photos[activeIndex + 1],
    ].filter((item): item is TimelinePhotoItem => Boolean(item));

    const idsNeedingSign = candidates
      .filter((item) => !item.fullUrl && !signedFullRef.current[item.id])
      .map((item) => item.id);

    const controller = new AbortController();
    if (idsNeedingSign.length > 0) {
      fetchSignedFullUrls(idsNeedingSign, { signal: controller.signal })
        .then((resolved) => {
          if (!controller.signal.aborted && Object.keys(resolved).length > 0) {
            signedFullRef.current = { ...signedFullRef.current, ...resolved };
            setSignedFullById((prev) => ({ ...prev, ...resolved }));
            for (const neighbor of [photos[activeIndex - 1], photos[activeIndex + 1]]) {
              const url = neighbor ? resolved[neighbor.id] : undefined;
              if (url) preloadUrl(url);
            }
          }
        })
        .catch(() => {
          // Soft fallback to thumbnail already rendered.
        });
    }

    for (const neighbor of [photos[activeIndex - 1], photos[activeIndex + 1]]) {
      const url = neighbor
        ? (signedFullRef.current[neighbor.id] ?? neighbor.fullUrl)
        : undefined;
      if (url) preloadUrl(url);
    }

    return () => controller.abort();
  }, [activeIndex, photos, preloadUrl]);

  return {
    signedFullById,
    failedSrcById,
    requestFreshFullUrl,
    setFreshFullUrl,
    clearFailedState,
    markFailed,
  };
}

export interface StagedPhotoReplacement {
  file: File;
  previewUrl: string;
  mode: "edited" | "replaced";
  variants?: CompressedPhotoVariants;
}

export async function commitPhotoUpdate(params: {
  photo: TimelinePhotoItem;
  caption: string;
  tags: string[];
  logDate: string;
  capturedAt: string;
  staged: StagedPhotoReplacement | null;
}): Promise<
  | { ok: true; photo: TimelinePhotoItem; fullUrl?: string; replaced: boolean }
  | { ok: false; error: string }
> {
  const { photo, caption, tags, logDate, capturedAt, staged } = params;
  const shouldResubmit = photo.status === "rejected";
  const uploadedReplacement = staged
    ? await uploadPhotoReplacement({
        file: staged.file,
        logDate,
        precompressed: staged.variants,
      })
    : undefined;

  const response = await fetch(`/api/photos/${photo.id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      caption: caption.trim(),
      tags,
      capturedAt,
      ...(shouldResubmit ? { resubmit: true } : {}),
      ...(uploadedReplacement ? { replacement: uploadedReplacement } : {}),
    }),
  });
  const payload = (await response.json()) as {
    photo?: Partial<TimelinePhotoItem>;
    thumbUrl?: string;
    fullUrl?: string;
    error?: string;
  };
  if (!response.ok || !payload.photo) {
    return { ok: false, error: payload.error ?? "Unable to save changes." };
  }

  return {
    ok: true,
    replaced: Boolean(uploadedReplacement),
    fullUrl: payload.fullUrl,
    photo: {
      ...photo,
      r2_key: payload.photo.r2_key ?? photo.r2_key,
      thumb_r2_key: payload.photo.thumb_r2_key ?? photo.thumb_r2_key,
      width: payload.photo.width !== undefined ? payload.photo.width : photo.width,
      height: payload.photo.height !== undefined ? payload.photo.height : photo.height,
      size_bytes: payload.photo.size_bytes ?? photo.size_bytes,
      thumbUrl: payload.thumbUrl ?? photo.thumbUrl,
      fullUrl: payload.fullUrl ?? photo.fullUrl,
      caption: payload.photo.caption ?? caption.trim(),
      tags: payload.photo.tags ?? tags,
      captured_at: payload.photo.captured_at ?? capturedAt,
      log_date: payload.photo.log_date ?? logDate,
      captured_hour: payload.photo.captured_hour ?? photo.captured_hour,
      status: payload.photo.status ?? (shouldResubmit ? "pending" : photo.status),
      review_note:
        payload.photo.review_note ?? (shouldResubmit ? "" : photo.review_note),
    },
  };
}

export async function deletePhotoRequest(
  photoId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const response = await fetch(`/api/photos/${photoId}`, { method: "DELETE" });
  const payload = (await response.json()) as { error?: string };
  if (!response.ok) {
    return { ok: false, error: payload.error ?? "Unable to delete photo." };
  }
  return { ok: true };
}

export function usePhotoReplacement() {
  const [staged, setStaged] = useState<StagedPhotoReplacement | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorSourceFile, setEditorSourceFile] = useState<File | null>(null);
  const [isLoadingSource, setIsLoadingSource] = useState(false);
  const [sourceLoadError, setSourceLoadError] = useState("");

  const previewUrlRef = useRef<string | null>(null);
  const loadRequestIdRef = useRef(0);

  const clearStaged = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    loadRequestIdRef.current += 1;
    setStaged(null);
    setEditorOpen(false);
    setEditorSourceFile(null);
    setIsLoadingSource(false);
    setSourceLoadError("");
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, []);

  const stageFile = useCallback(
    (
      file: File,
      mode: "edited" | "replaced",
      variants?: CompressedPhotoVariants,
    ) => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
      const nextUrl = isHeicFile(file) ? "" : URL.createObjectURL(file);
      previewUrlRef.current = nextUrl || null;
      setStaged({ file, previewUrl: nextUrl, mode, variants });
    },
    [],
  );

  const openEditor = useCallback(
    async (params: {
      currentUrl?: string;
      refreshUrl: () => Promise<string | null>;
    }) => {
      setSourceLoadError("");
      setEditorOpen(true);

      if (staged) {
        setEditorSourceFile(staged.file);
        setIsLoadingSource(false);
        return;
      }

      const requestId = loadRequestIdRef.current + 1;
      loadRequestIdRef.current = requestId;
      setEditorSourceFile(null);
      setIsLoadingSource(true);

      try {
        const targetUrl = params.currentUrl ?? (await params.refreshUrl());
        if (!targetUrl) {
          throw new Error("Photo preview is unavailable right now.");
        }
        const file = await fetchRemotePhotoAsFile(targetUrl, params.refreshUrl);
        if (loadRequestIdRef.current !== requestId) return;
        setEditorSourceFile(file);
      } catch (error) {
        if (loadRequestIdRef.current !== requestId) return;
        setSourceLoadError(
          error instanceof Error
            ? error.message
            : "Unable to load photo for editing.",
        );
      } finally {
        if (loadRequestIdRef.current === requestId) {
          setIsLoadingSource(false);
        }
      }
    },
    [staged],
  );

  const handleApplyEdit = useCallback(
    (result: PhotoEditorApplyResult) => {
      const mode: "edited" | "replaced" =
        result.replaced || staged?.mode === "replaced" ? "replaced" : "edited";
      stageFile(result.file, mode, result.variants);
      setEditorOpen(false);
      setEditorSourceFile(null);
      setSourceLoadError("");
    },
    [stageFile, staged?.mode],
  );

  const closeEditor = useCallback(() => {
    loadRequestIdRef.current += 1;
    setEditorOpen(false);
    setEditorSourceFile(null);
    setIsLoadingSource(false);
    setSourceLoadError("");
  }, []);

  return {
    staged,
    editorOpen,
    editorSourceFile,
    isLoadingSource,
    sourceLoadError,
    stageFile,
    clearStaged,
    openEditor,
    handleApplyEdit,
    closeEditor,
  };
}
