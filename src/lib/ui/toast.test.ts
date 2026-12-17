import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearAllToastsImmediate,
  getToastsSnapshot,
  subscribeToasts,
  toast,
  TOAST_EXIT_MS,
  TOAST_MAX_STORED,
} from "@/lib/ui/toast";

describe("toast store", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    clearAllToastsImmediate();
  });

  afterEach(() => {
    clearAllToastsImmediate();
    vi.useRealTimers();
  });

  it("creates typed toasts in newest-first order with sensible durations", () => {
    const id1 = toast.success("Daily log saved", { description: "8.0h logged" });
    const id2 = toast.error("Upload failed");

    const snap = getToastsSnapshot();
    expect(snap).toHaveLength(2);
    expect(snap[0]).toMatchObject({
      id: id2,
      title: "Upload failed",
      tone: "error",
      closing: false,
    });
    expect(snap[1]).toMatchObject({
      id: id1,
      title: "Daily log saved",
      description: "8.0h logged",
      tone: "success",
      closing: false,
    });
    expect(snap[0]?.duration ?? 0).toBeGreaterThan(snap[1]?.duration ?? 0);
  });

  it("deduplicates by id and promotes updated toast to the front", () => {
    toast.info("Saving…", { id: "save-op" });
    toast.info("Other toast", { id: "other" });
    toast.success("Saved", { id: "save-op", description: "All changes synced" });

    const snap = getToastsSnapshot();
    expect(snap).toHaveLength(2);
    expect(snap[0]).toMatchObject({
      id: "save-op",
      title: "Saved",
      description: "All changes synced",
      tone: "success",
      closing: false,
    });
  });

  it("caps stored toasts at TOAST_MAX_STORED", () => {
    for (let i = 0; i < TOAST_MAX_STORED + 3; i += 1) {
      toast(`Notice ${i + 1}`);
    }
    const snap = getToastsSnapshot();
    expect(snap).toHaveLength(TOAST_MAX_STORED);
    expect(snap[0]?.title).toBe(`Notice ${TOAST_MAX_STORED + 3}`);
  });

  it("marks toast closing first and removes it after TOAST_EXIT_MS", () => {
    const id = toast.success("Copied");
    const listener = vi.fn();
    const unsub = subscribeToasts(listener);

    toast.dismiss(id);
    expect(getToastsSnapshot()[0]?.closing).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(TOAST_EXIT_MS - 10);
    expect(getToastsSnapshot()).toHaveLength(1);

    vi.advanceTimersByTime(10);
    expect(getToastsSnapshot()).toHaveLength(0);
    expect(listener).toHaveBeenCalledTimes(2);
    unsub();
  });

  it("cancels pending exit if the same id is re-triggered before unmount", () => {
    toast.success("Copied", { id: "copy" });
    toast.dismiss("copy");
    expect(getToastsSnapshot()[0]?.closing).toBe(true);

    toast.success("Copied again", { id: "copy" });
    vi.advanceTimersByTime(TOAST_EXIT_MS + 50);

    const snap = getToastsSnapshot();
    expect(snap).toHaveLength(1);
    expect(snap[0]).toMatchObject({
      id: "copy",
      title: "Copied again",
      closing: false,
    });
  });

  it("ignores blank titles", () => {
    expect(toast("   ")).toBe("");
    expect(getToastsSnapshot()).toHaveLength(0);
  });
});
