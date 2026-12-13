import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchSignedFullUrls,
  shouldConserveBandwidth,
} from "./download-photo";

describe("shouldConserveBandwidth", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns true when saveData is enabled or connection is 2g/slow-2g", () => {
    vi.stubGlobal("navigator", { connection: { saveData: true, effectiveType: "4g" } });
    expect(shouldConserveBandwidth()).toBe(true);

    vi.stubGlobal("navigator", { connection: { saveData: false, effectiveType: "2g" } });
    expect(shouldConserveBandwidth()).toBe(true);

    vi.stubGlobal("navigator", { connection: { saveData: false, effectiveType: "slow-2g" } });
    expect(shouldConserveBandwidth()).toBe(true);
  });

  it("returns false on normal connections or when navigator.connection is absent", () => {
    vi.stubGlobal("navigator", { connection: { saveData: false, effectiveType: "4g" } });
    expect(shouldConserveBandwidth()).toBe(false);

    vi.stubGlobal("navigator", {});
    expect(shouldConserveBandwidth()).toBe(false);
  });
});

describe("fetchSignedFullUrls", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("forwards source='feed' when requested and omits source for default photos", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        urls: { "id-1": { fullUrl: "https://cdn.test/full.webp" } },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const feedMap = await fetchSignedFullUrls(["id-1"], { source: "feed" });
    expect(feedMap).toEqual({ "id-1": "https://cdn.test/full.webp" });
    expect(JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string)).toEqual({
      photoIds: ["id-1"],
      variant: "full",
      source: "feed",
    });

    await fetchSignedFullUrls(["id-1"]);
    expect(JSON.parse(fetchMock.mock.calls[1]?.[1]?.body as string)).toEqual({
      photoIds: ["id-1"],
      variant: "full",
    });
  });
});
