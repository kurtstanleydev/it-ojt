"use client";

import { ImageOff } from "lucide-react";
import { useEffect, useRef, useState, type ImgHTMLAttributes } from "react";
import { requestSignedMediaUrl } from "@/lib/media/download-photo";
import { cn } from "@/lib/utils";

const RESIGN_COOLDOWN_MS = 60_000;

interface PhotoImageProps
  extends Omit<ImgHTMLAttributes<HTMLImageElement>, "onError"> {
  fallbackLabel?: string;
  photoId?: string;
  mediaSource?: "photos" | "feed";
  mediaVariant?: "thumb" | "full";
  shareToken?: string;
}

export function PhotoImage({
  src,
  alt,
  className,
  decoding = "async",
  fallbackLabel = "Preview unavailable",
  photoId,
  mediaSource = "photos",
  mediaVariant = "thumb",
  shareToken,
  ...props
}: PhotoImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [recovered, setRecovered] = useState<{
    forSrc: string;
    url: string;
  } | null>(null);
  const lastRetryAtRef = useRef<{ url: string; atMs: number } | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const srcString = typeof src === "string" ? src : null;
  const activeSrc =
    srcString && recovered?.forSrc === srcString ? recovered.url : srcString;

  if (!activeSrc || failedSrc === activeSrc) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-subtle px-2 text-center text-muted-foreground">
        <ImageOff className="h-4 w-4 opacity-60" aria-hidden="true" />
        <span className="text-[11px] leading-tight">{fallbackLabel}</span>
      </div>
    );
  }

  function handleImgError() {
    if (!srcString || !activeSrc) return;
    const now = Date.now();
    const last = lastRetryAtRef.current;
    const withinCooldown =
      last !== null &&
      last.url === activeSrc &&
      now - last.atMs < RESIGN_COOLDOWN_MS;

    if (photoId && !withinCooldown) {
      lastRetryAtRef.current = { url: activeSrc, atMs: now };
      void requestSignedMediaUrl(photoId, {
        variant: mediaVariant,
        source: mediaSource,
        shareToken,
      })
        .then((fresh) => {
          if (!mountedRef.current) return;
          if (fresh && fresh !== activeSrc) {
            setRecovered({ forSrc: srcString, url: fresh });
          } else {
            setFailedSrc(activeSrc);
          }
        })
        .catch(() => {
          if (mountedRef.current) {
            setFailedSrc(activeSrc);
          }
        });
      return;
    }
    setFailedSrc(activeSrc);
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={activeSrc}
      alt={alt}
      decoding={decoding}
      onError={handleImgError}
      className={cn("h-full w-full object-cover", className)}
      {...props}
    />
  );
}
