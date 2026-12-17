import "server-only";
import { cache } from "react";
import { presignPhotoReadBatch } from "@/lib/r2/presign";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getWorkspaceMembers } from "@/lib/timeline/queries";
import type { ReviewPhotosInput } from "@/lib/validators/media";
import type { PhotoApprovalStatus } from "@/types/database.types";

const MAX_REVIEW_LIST_ITEMS = 120;

export interface ReviewQueuePhotoItem {
  id: string;
  user_id: string;
  authorName: string;
  authorAvatarUrl?: string | null;
  captured_at: string;
  log_date: string;
  captured_hour: number;
  caption: string;
  tags: string[];
  size_bytes: number;
  status: PhotoApprovalStatus;
  review_note: string;
  reviewed_by: string | null;
  reviewerName: string | null;
  reviewed_at: string | null;
  created_at: string;
  thumbUrl?: string;
  fullUrl?: string;
}

export type ReviewStatusTab = PhotoApprovalStatus | "all";

export interface ReviewQueuePageData {
  activeTab: ReviewStatusTab;
  counts: {
    all: number;
    pending: number;
    rejected: number;
    approved: number;
  };
  items: ReviewQueuePhotoItem[];
}

export const getPendingReviewCount = cache(async (): Promise<number> => {
  const supabase = await createServerSupabaseClient();
  const { count, error } = await supabase
    .from("photos")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");

  if (error) {
    console.error("Failed to count pending review photos:", error.message);
    return 0;
  }

  return count ?? 0;
});

export interface OwnRejectedPhotosSummary {
  count: number;
  dayCount: number;
  latestDate: string | null;
}

export const getOwnRejectedPhotosSummary = cache(
  async (userId: string): Promise<OwnRejectedPhotosSummary> => {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("photos")
      .select("log_date")
      .eq("user_id", userId)
      .eq("status", "rejected")
      .order("log_date", { ascending: false })
      .limit(200);

    if (error) {
      console.error("Failed to load rejected photo summary:", error.message);
      return { count: 0, dayCount: 0, latestDate: null };
    }

    const rows = data ?? [];
    if (rows.length === 0) {
      return { count: 0, dayCount: 0, latestDate: null };
    }

    const uniqueDays = new Set(rows.map((row) => row.log_date));
    return {
      count: rows.length,
      dayCount: uniqueDays.size,
      latestDate: rows[0]?.log_date ?? null,
    };
  },
);

export async function getReviewQueuePageData(
  activeTab: ReviewStatusTab,
): Promise<ReviewQueuePageData> {
  const supabase = await createServerSupabaseClient();

  let itemsQuery = supabase
    .from("photos")
    .select(
      "id, user_id, r2_key, thumb_r2_key, captured_at, log_date, captured_hour, caption, tags, size_bytes, status, review_note, reviewed_by, reviewed_at, created_at",
    )
    .order("created_at", { ascending: activeTab === "pending" })
    .limit(MAX_REVIEW_LIST_ITEMS);

  if (activeTab !== "all") {
    itemsQuery = itemsQuery.eq("status", activeTab);
  }

  const [members, itemsRes, pendingCount, rejectedCountRes, approvedCountRes] =
    await Promise.all([
      getWorkspaceMembers(),
      itemsQuery,
      getPendingReviewCount(),
      supabase
        .from("photos")
        .select("id", { count: "exact", head: true })
        .eq("status", "rejected"),
      supabase
        .from("photos")
        .select("id", { count: "exact", head: true })
        .eq("status", "approved"),
    ]);

  if (itemsRes.error) {
    console.error("Failed to load review queue:", itemsRes.error.message);
  }

  const memberById = new Map(members.map((m) => [m.id, m]));
  const rawRows = itemsRes.data ?? [];

  // Sign thumbnails only on SSR; ReviewQueueClient lazily signs full-res URLs
  // via POST /api/media/sign when opening a photo preview dialog.
  const keysToSign = rawRows.map((row) => row.thumb_r2_key);

  let signedMap: Record<string, string> = {};
  if (keysToSign.length > 0) {
    try {
      signedMap = await presignPhotoReadBatch(keysToSign);
    } catch (error) {
      console.error("Failed to sign review queue thumbnails:", error);
    }
  }

  const items: ReviewQueuePhotoItem[] = rawRows.map((row) => ({
    id: row.id,
    user_id: row.user_id,
    authorName: memberById.get(row.user_id)?.full_name ?? "Intern",
    authorAvatarUrl: memberById.get(row.user_id)?.avatar_url ?? null,
    captured_at: row.captured_at,
    log_date: row.log_date,
    captured_hour: row.captured_hour,
    caption: row.caption,
    tags: row.tags,
    size_bytes: row.size_bytes,
    status: row.status,
    review_note: row.review_note,
    reviewed_by: row.reviewed_by,
    reviewerName: row.reviewed_by
      ? (memberById.get(row.reviewed_by)?.full_name ?? "Reviewer")
      : null,
    reviewed_at: row.reviewed_at,
    created_at: row.created_at,
    thumbUrl: signedMap[row.thumb_r2_key],
  }));

  const rejectedCount = rejectedCountRes.count ?? 0;
  const approvedCount = approvedCountRes.count ?? 0;

  return {
    activeTab,
    counts: {
      all: pendingCount + rejectedCount + approvedCount,
      pending: pendingCount,
      rejected: rejectedCount,
      approved: approvedCount,
    },
    items,
  };
}

export type ReviewPhotosResult =
  | { ok: true; updatedIds: string[]; decision: PhotoApprovalStatus }
  | { ok: false; status: 400 | 404 | 500; error: string };

export async function reviewPhotoRecords(
  adminUserId: string,
  input: ReviewPhotosInput,
): Promise<ReviewPhotosResult> {
  const uniqueIds = [...new Set(input.photoIds)];
  const supabase = await createServerSupabaseClient();
  const isRevertingPending = input.decision === "pending";

  const { data, error } = await supabase
    .from("photos")
    .update({
      status: input.decision,
      reviewed_by: isRevertingPending ? null : adminUserId,
      reviewed_at: isRevertingPending ? null : new Date().toISOString(),
      review_note: input.decision === "rejected" ? input.reviewNote : "",
    })
    .in("id", uniqueIds)
    .select("id");

  if (error) {
    console.error("Failed to update photo review status:", error.message);
    return {
      ok: false,
      status: 500,
      error: "Unable to save review decision right now.",
    };
  }

  const updatedIds = (data ?? []).map((row) => row.id);
  if (updatedIds.length === 0) {
    return {
      ok: false,
      status: 404,
      error: "No matching photos found to review.",
    };
  }

  return { ok: true, updatedIds, decision: input.decision };
}
