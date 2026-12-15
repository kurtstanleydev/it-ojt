import "server-only";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const YEAR_MONTH_REGEX = /^(\d{4})-(\d{2})$/;
const KEY_PARTS_REGEX =
  /^interns\/([0-9a-f-]{36})\/(\d{4}-\d{2})\/(\d{4}-\d{2}-\d{2})\/([0-9a-f-]{36})(_thumb)?\.webp$/i;
const FEED_KEY_PARTS_REGEX =
  /^feed\/([0-9a-f-]{36})\/(\d{4}-\d{2})\/([0-9a-f-]{36})(_thumb)?\.webp$/i;
const DOC_KEY_PARTS_REGEX =
  /^docs\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.pdf$/i;

export interface PhotoObjectKeys {
  r2Key: string;
  thumbR2Key: string;
}

export function buildPhotoObjectKeys(
  userId: string,
  logDate: string,
  photoId: string,
): PhotoObjectKeys {
  if (!UUID_REGEX.test(userId)) {
    throw new RangeError("Invalid userId UUID for R2 object key.");
  }
  if (!UUID_REGEX.test(photoId)) {
    throw new RangeError("Invalid photoId UUID for R2 object key.");
  }
  const dateMatch = DATE_REGEX.exec(logDate);
  if (!dateMatch) {
    throw new RangeError("Invalid YYYY-MM-DD logDate for R2 object key.");
  }

  const yearMonth = `${dateMatch[1]}-${dateMatch[2]}`;
  const stem = `interns/${userId}/${yearMonth}/${logDate}/${photoId}`;

  return {
    r2Key: `${stem}.webp`,
    thumbR2Key: `${stem}_thumb.webp`,
  };
}

export function isOwnedPhotoKey(
  userId: string,
  key: string,
  kind: "full" | "thumb",
): boolean {
  if (!UUID_REGEX.test(userId) || key.includes("..")) {
    return false;
  }

  const match = KEY_PARTS_REGEX.exec(key);
  if (!match) {
    return false;
  }

  const [, keyUserId, yearMonth, logDate, photoId, thumbSuffix] = match;
  if (!keyUserId || !yearMonth || !logDate || !photoId) {
    return false;
  }

  if (keyUserId.toLowerCase() !== userId.toLowerCase()) {
    return false;
  }
  if (!UUID_REGEX.test(photoId) || !logDate.startsWith(`${yearMonth}-`)) {
    return false;
  }

  return kind === "thumb" ? thumbSuffix === "_thumb" : thumbSuffix === undefined;
}

export function arePairedPhotoKeys(
  userId: string,
  r2Key: string,
  thumbR2Key: string,
): boolean {
  if (
    !isOwnedPhotoKey(userId, r2Key, "full") ||
    !isOwnedPhotoKey(userId, thumbR2Key, "thumb")
  ) {
    return false;
  }

  return r2Key.replace(/\.webp$/i, "_thumb.webp") === thumbR2Key;
}

export function buildFeedObjectKeys(
  userId: string,
  yearMonth: string,
  mediaId: string,
): PhotoObjectKeys {
  if (!UUID_REGEX.test(userId)) {
    throw new RangeError("Invalid userId UUID for feed object key.");
  }
  if (!UUID_REGEX.test(mediaId)) {
    throw new RangeError("Invalid mediaId UUID for feed object key.");
  }
  if (!YEAR_MONTH_REGEX.test(yearMonth)) {
    throw new RangeError("Invalid YYYY-MM yearMonth for feed object key.");
  }

  const stem = `feed/${userId}/${yearMonth}/${mediaId}`;
  return {
    r2Key: `${stem}.webp`,
    thumbR2Key: `${stem}_thumb.webp`,
  };
}

export function isOwnedFeedKey(
  userId: string,
  key: string,
  kind: "full" | "thumb",
): boolean {
  if (!UUID_REGEX.test(userId) || key.includes("..")) {
    return false;
  }

  const match = FEED_KEY_PARTS_REGEX.exec(key);
  if (!match) {
    return false;
  }

  const [, keyUserId, yearMonth, mediaId, thumbSuffix] = match;
  if (!keyUserId || !yearMonth || !mediaId) {
    return false;
  }
  if (keyUserId.toLowerCase() !== userId.toLowerCase()) {
    return false;
  }
  if (!UUID_REGEX.test(mediaId)) {
    return false;
  }

  return kind === "thumb" ? thumbSuffix === "_thumb" : thumbSuffix === undefined;
}

export function arePairedFeedKeys(
  userId: string,
  r2Key: string,
  thumbR2Key: string,
): boolean {
  if (
    !isOwnedFeedKey(userId, r2Key, "full") ||
    !isOwnedFeedKey(userId, thumbR2Key, "thumb")
  ) {
    return false;
  }

  return r2Key.replace(/\.webp$/i, "_thumb.webp") === thumbR2Key;
}

export function isOwnedDocumentKey(userId: string, key: string): boolean {
  if (!UUID_REGEX.test(userId) || key.includes("..")) {
    return false;
  }
  const match = DOC_KEY_PARTS_REGEX.exec(key);
  if (!match) {
    return false;
  }
  const [, keyUserId, docId] = match;
  return Boolean(
    keyUserId &&
      docId &&
      keyUserId.toLowerCase() === userId.toLowerCase() &&
      UUID_REGEX.test(docId),
  );
}
