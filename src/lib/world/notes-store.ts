import type { WorldStickyNote } from "@/lib/world/types";

const NOTES_STORAGE_KEY = "it-ojt:world-notes-v1";
const NOTES_SYNC_EVENT = "it-ojt:world-notes-sync";

export const EMPTY_WORLD_NOTES: WorldStickyNote[] = [];

let cachedRaw: string | null = null;
let cachedParsed: WorldStickyNote[] = EMPTY_WORLD_NOTES;

export function readWorldNotesSnapshot(): WorldStickyNote[] {
  if (typeof window === "undefined") return EMPTY_WORLD_NOTES;
  try {
    const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_WORLD_NOTES;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw) as unknown;
    cachedParsed = Array.isArray(parsed)
      ? (parsed as WorldStickyNote[]).slice(0, 24)
      : EMPTY_WORLD_NOTES;
    return cachedParsed;
  } catch {
    return EMPTY_WORLD_NOTES;
  }
}

export function subscribeWorldNotes(callback: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === NOTES_STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(NOTES_SYNC_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(NOTES_SYNC_EVENT, callback);
  };
}

export function writeWorldNotes(next: readonly WorldStickyNote[]): void {
  if (typeof window === "undefined") return;
  try {
    const trimmed = next.slice(0, 24);
    const serialized = JSON.stringify(trimmed);
    cachedRaw = serialized;
    cachedParsed = [...trimmed];
    window.localStorage.setItem(NOTES_STORAGE_KEY, serialized);
    window.dispatchEvent(new Event(NOTES_SYNC_EVENT));
  } catch {
    // Ignore storage errors.
  }
}
