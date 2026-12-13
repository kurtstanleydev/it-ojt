import type { WorkspaceNotificationItem } from "@/lib/notifications/notification-helpers";

const BROWSER_ALERTS_STORAGE_KEY = "it-ojt.browser-alerts";

export function isBrowserNotificationSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export function readBrowserAlertsEnabled(): boolean {
  if (!isBrowserNotificationSupported()) return false;
  if (window.Notification.permission !== "granted") return false;
  try {
    return window.localStorage.getItem(BROWSER_ALERTS_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeBrowserAlertsEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BROWSER_ALERTS_STORAGE_KEY, enabled ? "1" : "0");
  } catch {
    // Ignore storage errors.
  }
}

export async function toggleBrowserAlerts(
  currentlyEnabled: boolean,
): Promise<{ enabled: boolean; denied: boolean }> {
  if (!isBrowserNotificationSupported()) {
    return { enabled: false, denied: false };
  }
  if (currentlyEnabled) {
    writeBrowserAlertsEnabled(false);
    return { enabled: false, denied: false };
  }
  if (window.Notification.permission === "denied") {
    writeBrowserAlertsEnabled(false);
    return { enabled: false, denied: true };
  }
  const permission =
    window.Notification.permission === "granted"
      ? "granted"
      : await window.Notification.requestPermission();
  if (permission === "granted") {
    writeBrowserAlertsEnabled(true);
    return { enabled: true, denied: false };
  }
  writeBrowserAlertsEnabled(false);
  return { enabled: false, denied: permission === "denied" };
}

export function dispatchUrgentBrowserNotification(
  item: WorkspaceNotificationItem,
): void {
  if (!readBrowserAlertsEnabled()) return;
  if (
    item.kind !== "photo_rejected" &&
    item.kind !== "pending_review" &&
    item.kind !== "storage_warning"
  ) {
    return;
  }
  try {
    const notice = new window.Notification(item.title, {
      body: item.detail,
      tag: item.id,
      icon: "/pwa-icon/192",
    });
    notice.onclick = () => {
      window.focus();
      window.location.href = item.href;
      notice.close();
    };
  } catch {
    // Ignore environments where Notification constructor is restricted.
  }
}
