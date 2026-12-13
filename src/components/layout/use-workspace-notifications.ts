"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  dispatchUrgentBrowserNotification,
  readBrowserAlertsEnabled,
} from "@/lib/notifications/browser-alerts";
import type {
  NotificationsPayload,
  WorkspaceNotificationItem,
} from "@/lib/notifications/notification-helpers";
import { persistUserUiPreferences } from "@/lib/preferences/client";

const INITIAL_SETTLE_DELAY_MS = 1_500;
const MANUAL_STALE_AFTER_MS = 20_000;
const VISIBILITY_STALE_AFTER_MS = 60_000;
const POLL_WITH_ALERTS_MS = 180_000;
const POLL_IDLE_MS = 300_000;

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
  const etagRef = useRef<string | null>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);

  const fetchNotifications = useCallback(
    (force = false, staleWindowMs = MANUAL_STALE_AFTER_MS) => {
      const now = Date.now();
      if (inFlightRef.current) return;
      if (
        !force &&
        lastFetchedRef.current > 0 &&
        now - lastFetchedRef.current < staleWindowMs
      ) {
        return;
      }

      inFlightRef.current = true;
      setIsLoading(true);
      const headers: HeadersInit = etagRef.current
        ? { "If-None-Match": etagRef.current }
        : {};

      fetch("/api/notifications", { cache: "no-store", headers })
        .then(async (res) => {
          const nextEtag = res.headers.get("etag");
          if (nextEtag) etagRef.current = nextEtag;
          if (res.status === 304) {
            lastFetchedRef.current = Date.now();
            return null;
          }
          return res.ok ? ((await res.json()) as NotificationsPayload) : null;
        })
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
    },
    [],
  );

  const refresh = useCallback(
    (force = false) => {
      fetchNotifications(force, MANUAL_STALE_AFTER_MS);
    },
    [fetchNotifications],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (document.visibilityState === "visible") {
        fetchNotifications(true);
      }
    }, INITIAL_SETTLE_DELAY_MS);

    // Check every 60s whether the active cadence (3m with browser alerts, 5m idle) has elapsed.
    const interval = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const cadence = readBrowserAlertsEnabled()
        ? POLL_WITH_ALERTS_MS
        : POLL_IDLE_MS;
      fetchNotifications(false, cadence);
    }, 60_000);

    function handleVisibility() {
      if (document.visibilityState === "visible") {
        fetchNotifications(false, VISIBILITY_STALE_AFTER_MS);
      }
    }
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [fetchNotifications]);

  const markAllRead = useCallback(() => {
    const nowIso = new Date().toISOString();
    etagRef.current = null;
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
