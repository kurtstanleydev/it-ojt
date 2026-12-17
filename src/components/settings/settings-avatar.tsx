"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

const AVATAR_TONES = [
  "bg-zinc-200/80 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200",
  "bg-blue-500/12 text-blue-700 dark:bg-blue-400/15 dark:text-blue-300",
  "bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
  "bg-amber-500/14 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300",
  "bg-violet-500/12 text-violet-700 dark:bg-violet-400/15 dark:text-violet-300",
  "bg-rose-500/12 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300",
] as const;

const SIZE_CLASSES = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-[11px]",
  md: "h-9 w-9 text-xs",
  lg: "h-12 w-12 text-sm",
  xl: "h-16 w-16 text-lg",
} as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) return "?";
  const last = parts[parts.length - 1];
  if (parts.length === 1 || !last) return first.slice(0, 2).toUpperCase();
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

function getTone(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length] ?? AVATAR_TONES[0];
}

function getSafeAvatarUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed.startsWith("https://") || trimmed.startsWith("blob:")) {
    return trimmed;
  }
  return null;
}

const DOT_SIZE_CLASSES = {
  xs: "h-2 w-2 -bottom-0.5 -right-0.5 ring-[1.5px]",
  sm: "h-2.5 w-2.5 -bottom-0.5 -right-0.5 ring-2",
  md: "h-2.5 w-2.5 bottom-0 right-0 ring-2",
  lg: "h-3 w-3 bottom-0 right-0 ring-2",
  xl: "h-3.5 w-3.5 bottom-0.5 right-0.5 ring-2",
} as const;

interface SettingsAvatarProps {
  name: string;
  seed: string;
  avatarUrl?: string | null;
  size?: keyof typeof SIZE_CLASSES;
  online?: boolean;
  onlineRingClassName?: string;
  className?: string;
}

export function SettingsAvatar({
  name,
  seed,
  avatarUrl,
  size = "md",
  online = false,
  onlineRingClassName = "ring-surface",
  className,
}: SettingsAvatarProps) {
  const safeUrl = getSafeAvatarUrl(avatarUrl);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(safeUrl && failedUrl !== safeUrl);

  const circle = (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold tracking-tight ring-1 ring-inset ring-black/6 dark:ring-white/10",
        !showImage && getTone(seed),
        SIZE_CLASSES[size],
        !online && className,
      )}
    >
      {showImage && safeUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={safeUrl}
          alt=""
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() => setFailedUrl(safeUrl)}
          className="h-full w-full object-cover"
        />
      ) : (
        getInitials(name)
      )}
    </span>
  );

  if (!online) return circle;

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center",
        className,
      )}
    >
      {circle}
      <span
        aria-hidden="true"
        className={cn(
          "absolute rounded-full bg-emerald-500",
          DOT_SIZE_CLASSES[size],
          onlineRingClassName,
        )}
      />
    </span>
  );
}
