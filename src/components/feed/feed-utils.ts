import type {
  FeedPostItem,
  FeedRecentPhotoItem,
  FeedSidebarData,
} from "@/lib/feed/feed-types";
import { toManilaDateParts } from "@/lib/time";
import type { FeedPostVisibility } from "@/types/database.types";

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const AVATAR_TONES = [
  "bg-zinc-200/80 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200",
  "bg-blue-500/12 text-blue-700 dark:bg-blue-400/15 dark:text-blue-300",
  "bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
  "bg-amber-500/14 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300",
  "bg-violet-500/12 text-violet-700 dark:bg-violet-400/15 dark:text-violet-300",
  "bg-rose-500/12 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300",
] as const;

export const VISIBILITY_OPTIONS: ReadonlyArray<{
  value: FeedPostVisibility;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    value: "team",
    label: "All team",
    shortLabel: "Team",
    description: "Visible to every workspace teammate",
  },
  {
    value: "admins",
    label: "Mentors & Admins",
    shortLabel: "Staff",
    description: "Visible only to you, mentors, and workspace admins",
  },
  {
    value: "only_me",
    label: "Only me",
    shortLabel: "Only me",
    description: "Private to you — hidden from everyone else",
  },
];

export function getVisibilityMeta(visibility: FeedPostVisibility) {
  return (
    VISIBILITY_OPTIONS.find((item) => item.value === visibility) ??
    VISIBILITY_OPTIONS[0]!
  );
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) return "U";
  const last = parts[parts.length - 1];
  if (parts.length === 1 || !last) return first.slice(0, 2).toUpperCase();
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

export function getAvatarTone(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length] ?? AVATAR_TONES[0];
}

function format12HourTime(timeHHmm: string): string {
  const rawHour = Number(timeHHmm.slice(0, 2));
  const minute = timeHHmm.slice(2, 4);
  if (Number.isNaN(rawHour)) return "";
  const suffix = rawHour >= 12 ? "PM" : "AM";
  const hour12 = rawHour % 12 === 0 ? 12 : rawHour % 12;
  return `${hour12}:${minute} ${suffix}`;
}

export function formatExactManilaTime(iso: string): string {
  const { logDate, timeHHmm } = toManilaDateParts(iso);
  const [year, monthStr, dayStr] = logDate.split("-");
  const monthLabel = MONTH_SHORT[Number(monthStr) - 1] ?? monthStr;
  const dayNum = Number(dayStr);
  return `${monthLabel} ${dayNum}, ${year} · ${format12HourTime(timeHHmm)}`;
}

export function formatRelativeManilaTime(iso: string, nowMs: number): string {
  const targetMs = Date.parse(iso);
  if (Number.isNaN(targetMs)) {
    return formatExactManilaTime(iso);
  }

  const diffSec = Math.floor((nowMs - targetMs) / 1000);
  if (diffSec < -60) {
    return formatExactManilaTime(iso);
  }
  if (diffSec < 45) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h`;

  const diffDays = Math.floor(diffSec / 86400);
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d`;

  const { logDate } = toManilaDateParts(iso);
  const nowDate = toManilaDateParts(new Date(nowMs).toISOString()).logDate;
  const [year, monthStr, dayStr] = logDate.split("-");
  const monthLabel = MONTH_SHORT[Number(monthStr) - 1] ?? monthStr;
  const dayNum = Number(dayStr);
  if (year && nowDate.startsWith(year)) {
    return `${monthLabel} ${dayNum}`;
  }
  return `${monthLabel} ${dayNum}, ${year}`;
}

/**
 * Shows both quick relative recency and concrete Manila date/time so posts
 * always carry clear time & date context without hovering.
 */
export function formatPostMetaTime(iso: string, nowMs: number): string {
  const { logDate, timeHHmm } = toManilaDateParts(iso);
  const clock = format12HourTime(timeHHmm);
  const targetMs = Date.parse(iso);
  if (Number.isNaN(targetMs)) {
    return formatExactManilaTime(iso);
  }

  const diffSec = Math.floor((nowMs - targetMs) / 1000);
  if (diffSec >= -60 && diffSec < 86400) {
    const rel =
      diffSec < 45
        ? "Just now"
        : diffSec < 3600
          ? `${Math.floor(diffSec / 60)}m ago`
          : `${Math.floor(diffSec / 3600)}h ago`;
    return `${rel} · ${clock}`;
  }

  const nowDate = toManilaDateParts(new Date(nowMs).toISOString()).logDate;
  const [year, monthStr, dayStr] = logDate.split("-");
  const monthLabel = MONTH_SHORT[Number(monthStr) - 1] ?? monthStr;
  const dayNum = Number(dayStr);
  if (year && nowDate.startsWith(year)) {
    return `${monthLabel} ${dayNum} · ${clock}`;
  }
  return `${monthLabel} ${dayNum}, ${year} · ${clock}`;
}

export function toManilaInputParts(iso: string): {
  date: string;
  time: string;
} {
  const { logDate, timeHHmm } = toManilaDateParts(iso);
  return {
    date: logDate,
    time: `${timeHHmm.slice(0, 2)}:${timeHHmm.slice(2, 4)}`,
  };
}

export function manilaInputToIso(date: string, time: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return null;
  }
  const safeTime = /^\d{2}:\d{2}$/.test(time) ? time : "00:00";
  const parsed = new Date(`${date}T${safeTime}:00+08:00`);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  const check = toManilaDateParts(parsed.toISOString());
  if (check.logDate !== date) {
    return null;
  }
  return parsed.toISOString();
}

export function sortFeedPosts(items: FeedPostItem[]): FeedPostItem[] {
  return [...items].sort((a, b) => {
    if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
    const diff = Date.parse(b.posted_at) - Date.parse(a.posted_at);
    if (!Number.isNaN(diff) && diff !== 0) return diff;
    return b.id.localeCompare(a.id);
  });
}

export interface FeedSidebarMutationDeltas {
  postDelta: number;
  privateDelta: number;
  photoDelta: number;
  userDeltas: ReadonlyMap<string, number>;
  removedMediaIds: ReadonlySet<string>;
}

export function createEmptySidebarDeltas(): FeedSidebarMutationDeltas {
  return {
    postDelta: 0,
    privateDelta: 0,
    photoDelta: 0,
    userDeltas: new Map(),
    removedMediaIds: new Set(),
  };
}

export function applyPostCreatedDelta(
  prev: FeedSidebarMutationDeltas,
  post: FeedPostItem,
): FeedSidebarMutationDeltas {
  const nextUsers = new Map(prev.userDeltas);
  nextUsers.set(post.user_id, (nextUsers.get(post.user_id) ?? 0) + 1);
  return {
    ...prev,
    postDelta: prev.postDelta + 1,
    privateDelta: prev.privateDelta + (post.visibility !== "team" ? 1 : 0),
    photoDelta: prev.photoDelta + post.media.length,
    userDeltas: nextUsers,
  };
}

export function applyPostUpdatedDelta(
  prev: FeedSidebarMutationDeltas,
  previous: FeedPostItem,
  updated: FeedPostItem,
): FeedSidebarMutationDeltas {
  const prevPrivate = previous.visibility !== "team" ? 1 : 0;
  const nextPrivate = updated.visibility !== "team" ? 1 : 0;
  const nextMediaIds = new Set(updated.media.map((m) => m.id));
  const nextRemoved = new Set(prev.removedMediaIds);
  for (const m of previous.media) {
    if (!nextMediaIds.has(m.id)) nextRemoved.add(m.id);
  }
  return {
    ...prev,
    privateDelta: prev.privateDelta + (nextPrivate - prevPrivate),
    photoDelta: prev.photoDelta + (updated.media.length - previous.media.length),
    removedMediaIds: nextRemoved,
  };
}

export function applyPostDeletedDelta(
  prev: FeedSidebarMutationDeltas,
  target: FeedPostItem,
): FeedSidebarMutationDeltas {
  const nextUsers = new Map(prev.userDeltas);
  nextUsers.set(target.user_id, (nextUsers.get(target.user_id) ?? 0) - 1);
  const nextRemoved = new Set(prev.removedMediaIds);
  for (const m of target.media) nextRemoved.add(m.id);
  return {
    ...prev,
    postDelta: prev.postDelta - 1,
    privateDelta: prev.privateDelta - (target.visibility !== "team" ? 1 : 0),
    photoDelta: prev.photoDelta - target.media.length,
    userDeltas: nextUsers,
    removedMediaIds: nextRemoved,
  };
}

export function computeDerivedFeedSidebar(
  posts: FeedPostItem[],
  initialPosts: FeedPostItem[],
  initialSidebar: FeedSidebarData | undefined,
  deltas?: FeedSidebarMutationDeltas,
): FeedSidebarData {
  const postCountDelta = deltas ? deltas.postDelta : posts.length - initialPosts.length;
  const loadedPrivate = posts.filter((p) => p.visibility !== "team").length;
  const initialLoadedPrivate = initialPosts.filter(
    (p) => p.visibility !== "team",
  ).length;
  const privateDelta = deltas
    ? deltas.privateDelta
    : loadedPrivate - initialLoadedPrivate;
  const loadedPhotos = posts.reduce((sum, p) => sum + p.media.length, 0);
  const initialLoadedPhotos = initialPosts.reduce(
    (sum, p) => sum + p.media.length,
    0,
  );
  const photoDelta = deltas ? deltas.photoDelta : loadedPhotos - initialLoadedPhotos;

  const deltaByUser = new Map<string, number>();
  if (deltas) {
    for (const [uid, d] of deltas.userDeltas.entries()) {
      deltaByUser.set(uid, d);
    }
  } else {
    for (const p of initialPosts) {
      deltaByUser.set(p.user_id, (deltaByUser.get(p.user_id) ?? 0) - 1);
    }
    for (const p of posts) {
      deltaByUser.set(p.user_id, (deltaByUser.get(p.user_id) ?? 0) + 1);
    }
  }

  const contributors = (initialSidebar?.contributors ?? [])
    .map((member) => ({
      ...member,
      postCount: Math.max(
        0,
        member.postCount + (deltaByUser.get(member.id) ?? 0),
      ),
    }))
    .sort(
      (a, b) =>
        b.postCount - a.postCount || a.fullName.localeCompare(b.fullName),
    );

  const livePhotos: FeedRecentPhotoItem[] = [];
  for (const post of posts) {
    for (const m of post.media) {
      livePhotos.push({
        mediaId: m.id,
        postId: post.id,
        authorName: post.authorName,
        postedAt: post.posted_at,
        thumbUrl: m.thumbUrl,
        fullUrl: m.fullUrl,
      });
    }
  }
  const seen = new Set(livePhotos.map((p) => p.mediaId));
  const removedMedia = deltas?.removedMediaIds;
  for (const old of initialSidebar?.recentPhotos ?? []) {
    if (!seen.has(old.mediaId) && !removedMedia?.has(old.mediaId)) {
      livePhotos.push(old);
    }
  }

  return {
    totalPosts: Math.max(
      posts.length,
      (initialSidebar?.totalPosts ?? initialPosts.length) + postCountDelta,
    ),
    privatePosts: Math.max(
      loadedPrivate,
      (initialSidebar?.privatePosts ?? initialLoadedPrivate) + privateDelta,
    ),
    totalPhotos: Math.max(
      loadedPhotos,
      (initialSidebar?.totalPhotos ?? initialLoadedPhotos) + photoDelta,
    ),
    contributors,
    recentPhotos: livePhotos.slice(0, 9),
  };
}
