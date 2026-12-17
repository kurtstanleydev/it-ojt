export const QUICK_REJECTION_REASONS = [
  "Blurry",
  "Wrong date",
  "Duplicate",
  "Needs note",
  "Off-topic",
] as const;

export const REVISION_TARGETS = [
  "Replace photo",
  "Task note",
  "Date / time",
  "Tags",
  "Blurry / unclear",
  "Duplicate",
  "Off-topic",
] as const;

export function splitRejectionNoteSegments(raw: string): string[] {
  return raw
    .split("·")
    .map((part) => part.trim())
    .filter(Boolean);
}

export function toggleQuickRejectionReason(
  currentNote: string,
  reason: string,
): string {
  const segments = splitRejectionNoteSegments(currentNote);
  const lower = reason.toLowerCase();
  const exists = segments.some((seg) => seg.toLowerCase() === lower);
  const next = exists
    ? segments.filter((seg) => seg.toLowerCase() !== lower)
    : [...segments, reason];
  return next.join(" · ");
}
