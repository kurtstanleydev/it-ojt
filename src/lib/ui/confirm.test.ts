import { afterEach, describe, expect, it, vi } from "vitest";
import {
  confirmAction,
  resolveActiveConfirm,
  subscribeConfirmRequests,
  type PendingConfirmRequest,
} from "@/lib/ui/confirm";

describe("confirmAction bus", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns false safely when no host listener is mounted or window is unavailable", async () => {
    expect(await confirmAction({ title: "No window" })).toBe(false);
    vi.stubGlobal("window", {});
    expect(await confirmAction({ title: "No host" })).toBe(false);
  });

  it("emits request to mounted host, resolves true/false cleanly, and cancels stale requests", async () => {
    vi.stubGlobal("window", {});
    const seen: Array<PendingConfirmRequest | null> = [];
    const unsubscribe = subscribeConfirmRequests((req) => seen.push(req));

    const firstPromise = confirmAction({
      title: "Clock in?",
      confirmLabel: "Clock in",
    });
    expect(seen.at(-1)?.options.title).toBe("Clock in?");

    // Opening a second confirm cancels the first safely as false
    const secondPromise = confirmAction({
      title: "Delete log?",
      tone: "destructive",
    });
    expect(await firstPromise).toBe(false);
    expect(seen.at(-1)?.options.title).toBe("Delete log?");

    resolveActiveConfirm(true);
    expect(await secondPromise).toBe(true);
    expect(seen.at(-1)).toBeNull();

    unsubscribe();
  });
});
