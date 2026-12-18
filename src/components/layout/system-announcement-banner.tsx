"use client";

import { AlertTriangle, Info, Megaphone, X } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import {
  isAnnouncementActive,
  type AnnouncementTone,
  type WorkspaceAnnouncement,
} from "@/lib/workspace/announcement";
import { cn } from "@/lib/utils";

const DISMISS_STORAGE_KEY = "it-ojt-dismissed-announcement-id";
const dismissListeners = new Set<() => void>();

function subscribeDismiss(listener: () => void) {
  dismissListeners.add(listener);
  return () => dismissListeners.delete(listener);
}

function getDismissedAnnouncementId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(DISMISS_STORAGE_KEY);
  } catch {
    return null;
  }
}

function setDismissedAnnouncementId(id: string) {
  try {
    window.localStorage.setItem(DISMISS_STORAGE_KEY, id);
  } catch {
    // Ignore storage quota / private mode failures.
  }
  for (const listener of dismissListeners) {
    listener();
  }
}

const TONE_STYLES: Record<
  AnnouncementTone,
  {
    container: string;
    iconWrap: string;
    badge: string;
    label: string;
    Icon: typeof Info;
  }
> = {
  info: {
    container: "border-primary/25 bg-primary/[0.06] text-foreground",
    iconWrap: "bg-primary/12 text-primary",
    badge: "bg-primary/12 text-primary",
    label: "Announcement",
    Icon: Megaphone,
  },
  warning: {
    container: "border-amber-500/30 bg-amber-500/[0.08] text-foreground",
    iconWrap: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
    badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
    label: "Notice",
    Icon: Info,
  },
  urgent: {
    container: "border-destructive/30 bg-destructive/[0.08] text-foreground",
    iconWrap: "bg-destructive/15 text-destructive",
    badge: "bg-destructive/15 text-destructive",
    label: "Urgent",
    Icon: AlertTriangle,
  },
};

interface SystemAnnouncementBannerProps {
  announcement: WorkspaceAnnouncement | null;
  hidden?: boolean;
}

export function SystemAnnouncementBanner({
  announcement,
  hidden = false,
}: SystemAnnouncementBannerProps) {
  const [isClosing, setIsClosing] = useState(false);
  const dismissedId = useSyncExternalStore(
    subscribeDismiss,
    getDismissedAnnouncementId,
    () => null,
  );

  if (hidden || !isAnnouncementActive(announcement)) {
    return null;
  }

  if (dismissedId === announcement.id) {
    return null;
  }

  const style = TONE_STYLES[announcement.tone];
  const ToneIcon = style.Icon;

  function handleDismiss() {
    if (!announcement) return;
    setIsClosing(true);
    window.setTimeout(() => {
      setDismissedAnnouncementId(announcement.id);
      setIsClosing(false);
    }, 170);
  }

  return (
    <div
      role={announcement.tone === "urgent" ? "alert" : "status"}
      aria-live={announcement.tone === "urgent" ? "assertive" : "polite"}
      className={cn(
        "announcement-banner no-print mb-4 flex items-start gap-3 rounded-xl border px-3.5 py-2.5 sm:px-4 sm:py-3",
        style.container,
        isClosing && "announcement-banner-closing",
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
          style.iconWrap,
        )}
        aria-hidden="true"
      >
        <ToneIcon className="h-3.5 w-3.5" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider",
              style.badge,
            )}
          >
            {style.label}
          </span>
          {announcement.title ? (
            <p className="text-[13px] font-semibold leading-snug text-foreground">
              {announcement.title}
            </p>
          ) : null}
        </div>
        <p className="mt-1 whitespace-pre-wrap break-words text-[13px] leading-relaxed text-foreground/90">
          {announcement.message}
        </p>
      </div>

      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Dismiss announcement"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-surface-subtle hover:text-foreground active:scale-95"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
