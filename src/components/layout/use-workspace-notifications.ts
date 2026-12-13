"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { dispatchUrgentBrowserNotification } from "@/lib/notifications/browser-alerts";
import type {
  NotificationsPayload,
  WorkspaceNotificationItem,
} from "@/lib/notifications/notification-helpers";
import { persistUserUiPreferences } from "@/lib/preferences/client";

const STALE_AFTER_MS = 20_000;
const VISIBLE_POLL_INTERVAL_MS = 60_000;

export interface WorkspaceNotificationsState {
  items: WorkspaceNotificationItem[];
  unreadCount: number;
  isLoading: boolean;
  hasLoaded: boolean;
  refresh: (force?: boolean) => void;
  markAllRead: () => void;
}

export function useWorkspaceNotifications(
  initialPendingHint = 0,
): WorkspaceNotificationsState {
  const [items, setItems] = useState<WorkspaceNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(
    initialPendingHint > 0 ? 1 : 0,
  );
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const lastFetchedRef = useRef<number>(0);
  const inFlightRef = useRef(false);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);

  const refresh = useCallback((force = false) => {
    const now = Date.now();
    if (inFlightRef.current) return;
    if (
      !force &&
      lastFetchedRef.current > 0 &&
      now - lastFetchedRef.current < STALE_AFTER_MS
    ) {
      return;
    }

    inFlightRef.current = true;
    setIsLoading(true);
    fetch("/api/notifications", { cache: "no-store" })
      .then((res) =>
        res.ok ? (res.json() as Promise<NotificationsPayload>) : null,
      )
      .then((payload) => {
        if (!payload) return;
        if (initializedRef.current) {
          for (const item of payload.items) {
            if (item.unread && !seenIdsRef.current.has(item.id)) {
              dispatchUrgentBrowserNotification(item);
            }
          }
        } else {
          initializedRef.current = true;
        }
        for (const item of payload.items) seenIdsRef.current.add(item.id);
        setItems(payload.items);
        setUnreadCount(payload.unreadCount);
        setHasLoaded(true);
        lastFetchedRef.current = Date.now();
      })
      .catch(() => {
        // Non-blocking notification fetch.
      })
      .finally(() => {
        inFlightRef.current = false;
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      refresh(true);
    }, 350);

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        refresh(false);
      }
    }, VISIBLE_POLL_INTERVAL_MS);

    function handleVisibility() {
      if (document.visibilityState === "visible") {
        refresh(false);
      }
    }
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [refresh]);

  const markAllRead = useCallback(() => {
    const nowIso = new Date().toISOString();
    setUnreadCount(0);
    setItems((prev) => prev.map((item) => ({ ...item, unread: false })));
    persistUserUiPreferences({ notificationsReadAt: nowIso });
  }, []);

  return {
    items,
    unreadCount,
    isLoading,
    hasLoaded,
    refresh,
    markAllRead,
  };
}
