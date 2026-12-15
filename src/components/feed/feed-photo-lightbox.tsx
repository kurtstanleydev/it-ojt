"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatExactManilaTime } from "@/components/feed/feed-utils";
import { Button } from "@/components/ui/button";
import {
  useBoundedImagePreloader,
  useLightboxDialog,
} from "@/components/ui/use-lightbox-dialog";
import type { FeedMediaItem } from "@/lib/feed/feed-types";
import {
  fetchSignedFullUrls,
  shouldConserveBandwidth,
} from "@/lib/media/download-photo";

export interface FeedLightboxState {
  media: FeedMediaItem[];
  index: number;
  authorName: string;
  createdAt: string;
}

interface FeedPhotoLightboxProps {
  state: FeedLightboxState | null;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

export function FeedPhotoLightbox({
  state,
  onClose,
  onNavigate,
}: FeedPhotoLightboxProps) {
  const preloadUrl = useBoundedImagePreloader();
  const [signedFullById, setSignedFullById] = useState<Record<string, string>>(
    {},
  );
  const signedFullRef = useRef<Record<string, string>>({});
  const retriedErrorIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!state) return;
    const active = state.media[state.index];
    const nextNeighbor = shouldConserveBandwidth()
      ? undefined
      : state.media[state.index + 1];
    const targets = [active, nextNeighbor].filter(
      (item): item is FeedMediaItem => Boolean(item),
    );
    const idsNeedingSign = targets
      .filter((item) => !item.fullUrl && !signedFullRef.current[item.id])
      .map((item) => item.id);

    const controller = new AbortController();
    if (idsNeedingSign.length > 0) {
      fetchSignedFullUrls(idsNeedingSign, {
        source: "feed",
        signal: controller.signal,
      })
        .then((resolved) => {
          if (!controller.signal.aborted && Object.keys(resolved).length > 0) {
            signedFullRef.current = { ...signedFullRef.current, ...resolved };
            setSignedFullById((prev) => ({ ...prev, ...resolved }));
            if (nextNeighbor && resolved[nextNeighbor.id]) {
              preloadUrl(resolved[nextNeighbor.id]!);
            }
          }
        })
        .catch(() => {
          // Soft fallback to thumbnail already rendered.
        });
    } else if (nextNeighbor) {
      const nextUrl =
        signedFullRef.current[nextNeighbor.id] ?? nextNeighbor.fullUrl;
      if (nextUrl) preloadUrl(nextUrl);
    }

    return () => controller.abort();
  }, [state, preloadUrl]);

  const stepPhoto = useCallback(
    (delta: -1 | 1) => {
      if (!state) return;
      const next = state.index + delta;
      if (next >= 0 && next < state.media.length) {
        onNavigate(next);
      }
    },
    [state, onNavigate],
  );

  const { dialogRef, closeDialog, handleTouchStart, handleTouchEnd } =
    useLightboxDialog({
      open: Boolean(state),
      activeIndex: state ? state.index : null,
      totalCount: state ? state.media.length : 0,
      onStep: stepPhoto,
    });

  const activeMedia = state ? (state.media[state.index] ?? null) : null;
  const activeSrc = activeMedia
    ? (signedFullById[activeMedia.id] ??
      activeMedia.fullUrl ??
      activeMedia.thumbUrl)
    : undefined;

  if (!state || !activeMedia) {
    return null;
  }

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      onClose={onClose}
      aria-label="Feed photo viewer"
      className="fixed inset-0 m-0 h-dvh w-full max-h-none max-w-none overflow-y-auto rounded-none border-0 bg-zinc-950 p-0 text-zinc-50 sm:inset-auto sm:m-auto sm:h-auto sm:max-h-[90dvh] sm:w-[min(94vw,54rem)] sm:rounded-xl sm:border sm:border-border sm:bg-surface sm:text-foreground sm:shadow-[var(--shadow-popover)]"
    >
      <div className="flex min-h-full flex-col sm:min-h-0">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:border-border sm:py-2.5">
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-white sm:text-foreground">
                {state.authorName}
              </p>
              <p className="truncate text-[11px] text-zinc-400 sm:text-muted-foreground">
                {formatExactManilaTime(state.createdAt)}
                {state.media.length > 1
                  ? ` · ${state.index + 1} / ${state.media.length}`
                  : ""}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {state.media.length > 1 ? (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={state.index <= 0}
                    onClick={() => stepPhoto(-1)}
                    aria-label="Previous photo"
                    className="text-white hover:bg-white/10 hover:text-white sm:text-muted-foreground sm:hover:bg-subtle sm:hover:text-foreground"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={state.index >= state.media.length - 1}
                    onClick={() => stepPhoto(1)}
                    aria-label="Next photo"
                    className="text-white hover:bg-white/10 hover:text-white sm:text-muted-foreground sm:hover:bg-subtle sm:hover:text-foreground"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </>
              ) : null}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={closeDialog}
                aria-label="Close photo"
                className="text-white hover:bg-white/10 hover:text-white sm:text-muted-foreground sm:hover:bg-subtle sm:hover:text-foreground"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="flex flex-1 items-center justify-center bg-zinc-950 p-0 pb-[env(safe-area-inset-bottom)] [touch-action:pan-y_pinch-zoom] sm:max-h-[72dvh] sm:min-h-[300px] sm:p-4"
          >
            {activeSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={activeMedia.id}
                src={activeSrc}
                alt={`Photo ${state.index + 1} by ${state.authorName}`}
                decoding="async"
                onError={() => {
                  const mediaId = activeMedia.id;
                  if (retriedErrorIdsRef.current.has(mediaId)) return;
                  retriedErrorIdsRef.current.add(mediaId);
                  void fetchSignedFullUrls([mediaId], { source: "feed" })
                    .then((resolved) => {
                      const fresh = resolved[mediaId];
                      if (fresh && fresh !== activeSrc) {
                        signedFullRef.current = {
                          ...signedFullRef.current,
                          [mediaId]: fresh,
                        };
                        setSignedFullById((prev) => ({
                          ...prev,
                          [mediaId]: fresh,
                        }));
                      }
                    })
                    .catch(() => undefined);
                }}
                className="max-h-[82dvh] w-auto max-w-full object-contain sm:max-h-[66dvh] sm:rounded-lg"
              />
            ) : (
              <p className="py-12 text-sm text-zinc-400">Image unavailable</p>
            )}
          </div>
        </div>
    </dialog>
  );
}
