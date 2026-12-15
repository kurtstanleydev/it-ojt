import "server-only";
import { createHash } from "node:crypto";
import {
  presignPhotoReadBatch,
  READ_PRESIGN_TTL_SECONDS,
} from "@/lib/r2/presign";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type MediaVariant = "thumb" | "full" | "both";
export type MediaSource = "photos" | "feed";

export interface SignedPhotoUrls {
  thumbUrl?: string;
  fullUrl?: string;
}

export type SignMediaResult =
  | {
      ok: true;
      urls: Record<string, SignedPhotoUrls>;
      expiresInSeconds: number;
    }
  | { ok: false; status: 403 | 404 | 500; error: string };

interface PhotoKeyRow {
  id: string;
  r2_key: string;
  thumb_r2_key: string;
}

async function buildSignedUrlMap(
  rows: PhotoKeyRow[],
  variant: MediaVariant,
): Promise<Record<string, SignedPhotoUrls>> {
  const keysToSign: string[] = [];
  for (const row of rows) {
    if (variant === "thumb" || variant === "both") {
      keysToSign.push(row.thumb_r2_key);
    }
    if (variant === "full" || variant === "both") {
      keysToSign.push(row.r2_key);
    }
  }

  const signedByKey = await presignPhotoReadBatch(keysToSign);
  const result: Record<string, SignedPhotoUrls> = {};

  for (const row of rows) {
    const entry: SignedPhotoUrls = {};
    if (variant === "thumb" || variant === "both") {
      const thumbUrl = signedByKey[row.thumb_r2_key];
      if (thumbUrl) {
        entry.thumbUrl = thumbUrl;
      }
    }
    if (variant === "full" || variant === "both") {
      const fullUrl = signedByKey[row.r2_key];
      if (fullUrl) {
        entry.fullUrl = fullUrl;
      }
    }
    result[row.id] = entry;
  }

  return result;
}

export async function signMediaForMember(
  photoIds: string[],
  variant: MediaVariant,
  source: MediaSource = "photos",
): Promise<SignMediaResult> {
  const supabase = await createServerSupabaseClient();
  const table = source === "feed" ? "feed_post_media" : "photos";
  const { data: rows, error } = await supabase
    .from(table)
    .select("id, r2_key, thumb_r2_key")
    .in("id", photoIds);

  if (error) {
    console.error(`Failed to fetch ${table} for signing:`, error.message);
    return { ok: false, status: 500, error: "Unable to load photo links." };
  }

  const urls = await buildSignedUrlMap(rows ?? [], variant);
  return { ok: true, urls, expiresInSeconds: READ_PRESIGN_TTL_SECONDS };
}

export async function signMediaForShareToken(
  shareToken: string,
  photoIds: string[],
  variant: MediaVariant,
): Promise<SignMediaResult> {
  const tokenHash = createHash("sha256")
    .update(shareToken.trim(), "utf8")
    .digest("hex");

  const admin = createAdminSupabaseClient();
  const { data: shareLink, error: linkErr } = await admin
    .from("share_links")
    .select("scope_type, target_user_id, date_from, date_to, expires_at, revoked_at")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (linkErr) {
    console.error("Failed to validate share token:", linkErr.message);
    return { ok: false, status: 500, error: "Unable to verify share link." };
  }

  if (!shareLink || shareLink.revoked_at !== null) {
    return { ok: false, status: 403, error: "Share link is invalid or revoked." };
  }

  if (shareLink.expires_at && Date.parse(shareLink.expires_at) <= Date.now()) {
    return { ok: false, status: 403, error: "Share link has expired." };
  }

  let query = admin
    .from("photos")
    .select("id, r2_key, thumb_r2_key")
    .eq("status", "approved")
    .in("id", photoIds);

  if (shareLink.scope_type === "intern") {
    if (!shareLink.target_user_id) {
      return { ok: false, status: 403, error: "Share link scope is invalid." };
    }
    query = query.eq("user_id", shareLink.target_user_id);
  }
  if (shareLink.date_from) {
    query = query.gte("log_date", shareLink.date_from);
  }
  if (shareLink.date_to) {
    query = query.lte("log_date", shareLink.date_to);
  }

  const { data: scopedRows, error: photoErr } = await query;
  if (photoErr) {
    console.error("Failed to fetch scoped share photos:", photoErr.message);
    return { ok: false, status: 500, error: "Unable to load shared photos." };
  }

  const urls = await buildSignedUrlMap(scopedRows ?? [], variant);
  return { ok: true, urls, expiresInSeconds: READ_PRESIGN_TTL_SECONDS };
}
