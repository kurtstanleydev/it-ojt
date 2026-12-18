import "server-only";
import { randomUUID } from "node:crypto";
import { cache } from "react";
import { presignPhotoReadBatch } from "@/lib/r2/presign";

const STORED_AVATAR_KEY_REGEX =
  /^avatars\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/i;

export function isStoredAvatarKey(value: string | null | undefined): boolean {
  return typeof value === "string" && STORED_AVATAR_KEY_REGEX.test(value.trim());
}

export function isOwnedAvatarKey(userId: string, key: string): boolean {
  const match = STORED_AVATAR_KEY_REGEX.exec(key.trim());
  if (!match) return false;
  return match[1]?.toLowerCase() === userId.toLowerCase();
}

export function buildAvatarStorageKey(
  userId: string,
  avatarId: string = randomUUID(),
): string {
  return `avatars/${userId}/${avatarId}.webp`;
}

export async function resolveAvatarUrlMap(
  rawValues: Array<string | null | undefined>,
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const storedKeys: string[] = [];

  for (const raw of rawValues) {
    if (!raw) continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    if (isStoredAvatarKey(trimmed)) {
      storedKeys.push(trimmed);
    } else if (trimmed.startsWith("https://")) {
      map.set(trimmed, trimmed);
    }
  }

  if (storedKeys.length > 0) {
    try {
      const signed = await presignPhotoReadBatch([...new Set(storedKeys)]);
      for (const [key, url] of Object.entries(signed)) {
        if (url) map.set(key, url);
      }
    } catch (error) {
      console.error("Failed to sign stored avatar URLs:", error);
    }
  }

  return map;
}

export const resolveAvatarUrl = cache(
  async (raw: string | null | undefined): Promise<string | null> => {
    if (!raw) return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith("https://")) return trimmed;
    if (!isStoredAvatarKey(trimmed)) return null;
    const resolved = await resolveAvatarUrlMap([trimmed]);
    return resolved.get(trimmed) ?? null;
  },
);
