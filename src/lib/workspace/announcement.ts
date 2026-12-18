export const ANNOUNCEMENT_TONES = ["info", "warning", "urgent"] as const;

export type AnnouncementTone = (typeof ANNOUNCEMENT_TONES)[number];

export const ANNOUNCEMENT_TITLE_MAX = 120;
export const ANNOUNCEMENT_MESSAGE_MAX = 400;

export interface WorkspaceAnnouncement {
  id: string;
  title: string;
  message: string;
  tone: AnnouncementTone;
  expiresAt: string | null;
  updatedAt: string | null;
}

export function isAnnouncementTone(value: unknown): value is AnnouncementTone {
  return (
    typeof value === "string" &&
    (ANNOUNCEMENT_TONES as readonly string[]).includes(value)
  );
}

export function isAnnouncementActive(
  announcement: WorkspaceAnnouncement | null | undefined,
  nowMs: number = Date.now(),
): announcement is WorkspaceAnnouncement {
  if (!announcement) {
    return false;
  }
  if (!announcement.id.trim() || !announcement.message.trim()) {
    return false;
  }
  if (announcement.expiresAt) {
    const expiresMs = Date.parse(announcement.expiresAt);
    if (Number.isFinite(expiresMs) && expiresMs <= nowMs) {
      return false;
    }
  }
  return true;
}

export function normalizeAnnouncementFromRow(row: {
  announcement_id?: unknown;
  announcement_title?: unknown;
  announcement_message?: unknown;
  announcement_tone?: unknown;
  announcement_expires_at?: unknown;
  announcement_updated_at?: unknown;
}): WorkspaceAnnouncement | null {
  const id =
    typeof row.announcement_id === "string" ? row.announcement_id.trim() : "";
  const message =
    typeof row.announcement_message === "string"
      ? row.announcement_message.trim()
      : "";
  if (!id || !message) {
    return null;
  }

  const title =
    typeof row.announcement_title === "string"
      ? row.announcement_title.trim().slice(0, ANNOUNCEMENT_TITLE_MAX)
      : "";
  const tone: AnnouncementTone = isAnnouncementTone(row.announcement_tone)
    ? row.announcement_tone
    : "info";
  const expiresAt =
    typeof row.announcement_expires_at === "string" &&
    row.announcement_expires_at.trim()
      ? row.announcement_expires_at.trim()
      : null;
  const updatedAt =
    typeof row.announcement_updated_at === "string" &&
    row.announcement_updated_at.trim()
      ? row.announcement_updated_at.trim()
      : null;

  return {
    id,
    title,
    message: message.slice(0, ANNOUNCEMENT_MESSAGE_MAX),
    tone,
    expiresAt,
    updatedAt,
  };
}
