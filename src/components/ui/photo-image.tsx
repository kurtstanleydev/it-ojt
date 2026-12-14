"use client";

import { ImageOff } from "lucide-react";
import { useState, type ImgHTMLAttributes } from "react";
import { fetchSignedMediaUrls } from "@/lib/media/download-photo";
import { cn } from "@/lib/utils";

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
  const [retriedSrc, setRetriedSrc] = useState<string | null>(null);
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
    if (photoId && retriedSrc !== srcString) {
      setRetriedSrc(srcString);
      void fetchSignedMediaUrls([photoId], {
        variant: mediaVariant,
        source: mediaSource,
        shareToken,
      })
        .then((urls) => {
          const fresh = urls[photoId];
          if (fresh && fresh !== activeSrc) {
            setRecovered({ forSrc: srcString, url: fresh });
          } else {
            setFailedSrc(activeSrc);
          }
        })
        .catch(() => {
          setFailedSrc(activeSrc);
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
