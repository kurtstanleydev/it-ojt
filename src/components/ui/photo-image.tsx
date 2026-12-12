"use client";

import { ImageOff } from "lucide-react";
import { useState, type ImgHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface PhotoImageProps
  extends Omit<ImgHTMLAttributes<HTMLImageElement>, "onError"> {
  fallbackLabel?: string;
}

export function PhotoImage({
  src,
  alt,
  className,
  decoding = "async",
  fallbackLabel = "Preview unavailable",
  ...props
}: PhotoImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const srcString = typeof src === "string" ? src : null;

  if (!srcString || failedSrc === srcString) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-subtle px-2 text-center text-muted-foreground">
        <ImageOff className="h-4 w-4 opacity-60" aria-hidden="true" />
        <span className="text-[11px] leading-tight">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={srcString}
      alt={alt}
      decoding={decoding}
      onError={() => setFailedSrc(srcString)}
      className={cn("h-full w-full object-cover", className)}
      {...props}
    />
  );
}
