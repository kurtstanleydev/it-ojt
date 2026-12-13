import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearCachedSignedMedia,
  hasArrivedAtAuthDestination,
  normalizePathname,
} from "./auth-transition";

describe("auth transition path matching", () => {
  it("normalizes query strings, hashes, and trailing slashes", () => {
    expect(normalizePathname("/day/2026-12-13/?scope=team#top")).toBe(
      "/day/2026-12-13",
    );
    expect(normalizePathname("/")).toBe("/");
    expect(normalizePathname("invalid")).toBe("/");
  });

  it("detects arrival on sign-in including onboarding redirects", () => {
    expect(
      hasArrivedAtAuthDestination({
        currentPathname: "/login",
        originPathname: "/login",
        targetPath: "/",
        mode: "signin",
      }),
    ).toBe(false);

    expect(
      hasArrivedAtAuthDestination({
        currentPathname: "/",
        originPathname: "/login",
        targetPath: "/",
        mode: "signin",
      }),
    ).toBe(true);

    expect(
      hasArrivedAtAuthDestination({
        currentPathname: "/onboarding",
        originPathname: "/login",
        targetPath: "/",
        mode: "signin",
      }),
    ).toBe(true);

    expect(
      hasArrivedAtAuthDestination({
        currentPathname: "/day/2026-12-13",
        originPathname: "/login",
        targetPath: "/day/2026-12-13?scope=team",
        mode: "signin",
      }),
    ).toBe(true);

    expect(
      hasArrivedAtAuthDestination({
        currentPathname: "/",
        originPathname: "/onboarding",
        targetPath: "/",
        mode: "signin",
      }),
    ).toBe(true);
  });

  it("detects arrival on sign-out once /login mounts", () => {
    expect(
      hasArrivedAtAuthDestination({
        currentPathname: "/settings",
        originPathname: "/settings",
        targetPath: "/login",
        mode: "signout",
      }),
    ).toBe(false);

    expect(
      hasArrivedAtAuthDestination({
        currentPathname: "/login",
        originPathname: "/settings",
        targetPath: "/login",
        mode: "signout",
      }),
    ).toBe(true);

    expect(
      hasArrivedAtAuthDestination({
        currentPathname: "/login",
        originPathname: "/onboarding",
        targetPath: "/login",
        mode: "signout",
      }),
    ).toBe(true);
  });
});

describe("clearCachedSignedMedia", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("deletes the signed media cache on sign-out when Cache Storage exists", async () => {
    const deleteMock = vi.fn().mockResolvedValue(true);
    vi.stubGlobal("window", { caches: { delete: deleteMock } });

    await clearCachedSignedMedia();
    expect(deleteMock).toHaveBeenCalledWith("it-ojt-media-v1");
  });

  it("no-ops safely outside browser contexts", async () => {
    await expect(clearCachedSignedMedia()).resolves.toBeUndefined();
  });
});
