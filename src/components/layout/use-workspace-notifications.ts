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
  const abortRef = useRef<AbortController | null>(null);
  const epochRef = useRef(0);
  const mountedRef = useRef(true);
  const etagRef = useRef<string | null>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);

  const fetchNotifications = useCallback(
    (force = false, staleWindowMs = MANUAL_STALE_AFTER_MS) => {
      const now = Date.now();
      if (inFlightRef.current && !force) return;
      if (
        !force &&
        lastFetchedRef.current > 0 &&
        now - lastFetchedRef.current < staleWindowMs
      ) {
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const reqEpoch = epochRef.current;

      inFlightRef.current = true;
      setIsLoading(true);
      const headers: HeadersInit = etagRef.current
        ? { "If-None-Match": etagRef.current }
        : {};

      fetch("/api/notifications", {
        cache: "no-store",
        headers,
        signal: controller.signal,
      })
        .then(async (res) => {
          if (reqEpoch !== epochRef.current || !mountedRef.current) return null;
          const nextEtag = res.headers.get("etag");
          if (nextEtag) etagRef.current = nextEtag;
          if (res.status === 304) {
            lastFetchedRef.current = Date.now();
            return null;
          }
          return res.ok ? ((await res.json()) as NotificationsPayload) : null;
        })
        .then((payload) => {
          if (!payload || reqEpoch !== epochRef.current || !mountedRef.current) {
            return;
          }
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
          // Non-blocking notification fetch or intentional abort.
        })
        .finally(() => {
          if (abortRef.current === controller) {
            inFlightRef.current = false;
            abortRef.current = null;
            if (mountedRef.current) {
              setIsLoading(false);
            }
          }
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
    mountedRef.current = true;
    const timer = window.setTimeout(() => {
      if (document.visibilityState === "visible") {
        fetchNotifications(true);
      }
    }, INITIAL_SETTLE_DELAY_MS);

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
      mountedRef.current = false;
      abortRef.current?.abort();
      abortRef.current = null;
      inFlightRef.current = false;
      window.clearTimeout(timer);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [fetchNotifications]);

  const markAllRead = useCallback(() => {
    const nowIso = new Date().toISOString();
    epochRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    inFlightRef.current = false;
    etagRef.current = null;
    setIsLoading(false);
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
