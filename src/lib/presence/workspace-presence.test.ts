import { describe, expect, it } from "vitest";
import {
  derivePresenceAreaFromPathname,
  detectNewlyEnteredWorldPeers,
  formatPresenceStatusLabel,
  formatWorldPresenceDetail,
  getLocalWorldPresenceDetail,
  getWorkspacePresenceSnapshot,
  reconcileWorkspacePresence,
  reportLocalWorldPresence,
  resetWorkspacePresenceState,
  setWorkspacePresenceState,
  type WorkspacePresencePeer,
} from "@/lib/presence/workspace-presence";

function makePeer(
  overrides: Partial<WorkspacePresencePeer> & { userId: string },
): WorkspacePresencePeer {
  return {
    fullName: "Ana Cruz",
    firstName: "Ana",
    avatarUrl: null,
    role: "member",
    area: "timeline",
    detail: null,
    joinedAt: 1000,
    ...overrides,
  };
}

describe("workspace-presence helpers", () => {
  it("maps workspace paths to presence areas", () => {
    expect(derivePresenceAreaFromPathname("/")).toBe("timeline");
    expect(derivePresenceAreaFromPathname("/day/2026-12-18")).toBe("timeline");
    expect(derivePresenceAreaFromPathname("/world")).toBe("world");
    expect(derivePresenceAreaFromPathname("/feed")).toBe("feed");
    expect(derivePresenceAreaFromPathname("/upload")).toBe("upload");
    expect(derivePresenceAreaFromPathname("/review")).toBe("review");
    expect(derivePresenceAreaFromPathname("/reports")).toBe("reports");
    expect(derivePresenceAreaFromPathname("/settings")).toBe("settings");
    expect(derivePresenceAreaFromPathname("/profile/abc")).toBe("profile");
  });

  it("formats world details with activity priority over shop and vehicle", () => {
    expect(
      formatWorldPresenceDetail({
        shopId: "gym",
        activity: "boxing",
        vehicleKind: "motorcycle-scooter",
      }),
    ).toBe("Boxing");
    expect(formatWorldPresenceDetail({ shopId: "starsbak" })).toBe("Starsbak");
    expect(
      formatWorldPresenceDetail({ vehicleKind: "jeepney-passenger" }),
    ).toBe("Riding jeepney");
    expect(formatWorldPresenceDetail({})).toBeNull();
  });

  it("formats concise status labels", () => {
    expect(
      formatPresenceStatusLabel({ area: "world", detail: "Kart Racing" }),
    ).toBe("In World · Kart Racing");
    expect(formatPresenceStatusLabel({ area: "world", detail: null })).toBe(
      "In OJT World",
    );
    expect(formatPresenceStatusLabel({ area: "upload", detail: null })).toBe(
      "Uploading photos",
    );
  });

  it("reconciles multi-tab presence prioritizing World and sorting World peers first", () => {
    const peers = reconcileWorkspacePresence(
      {
        "self-id": [{ fullName: "Me", area: "timeline" }],
        "user-b": [
          { fullName: "Ben Reyes", area: "feed", role: "member" },
          {
            fullName: "Ben Reyes",
            area: "world",
            detail: "Playing Badminton",
            role: "member",
          },
        ],
        "user-a": [
          {
            fullName: "Ana Cruz",
            area: "timeline",
            avatarUrl: "javascript:alert(1)",
            role: "mentor",
          },
        ],
      },
      "self-id",
    );

    expect(peers).toHaveLength(2);
    expect(peers[0]?.userId).toBe("user-b");
    expect(peers[0]?.area).toBe("world");
    expect(peers[0]?.detail).toBe("Playing Badminton");
    expect(peers[1]?.userId).toBe("user-a");
    expect(peers[1]?.avatarUrl).toBeNull();
    expect(peers[1]?.role).toBe("mentor");
  });

  it("detects newly entered World peers with cooldown throttling", () => {
    const notified = new Map<string, number>();
    const prev = [makePeer({ userId: "u1", area: "timeline" })];
    const next = [makePeer({ userId: "u1", area: "world", detail: "Starsbak" })];

    const first = detectNewlyEnteredWorldPeers({
      prevPeers: prev,
      nextPeers: next,
      notifiedAtByUser: notified,
      nowMs: 10_000,
    });
    expect(first.map((p) => p.userId)).toEqual(["u1"]);

    // Leaving and re-entering within cooldown does not re-notify
    const second = detectNewlyEnteredWorldPeers({
      prevPeers: prev,
      nextPeers: next,
      notifiedAtByUser: notified,
      nowMs: 60_000,
    });
    expect(second).toEqual([]);

    // After cooldown expires, notifies again
    const third = detectNewlyEnteredWorldPeers({
      prevPeers: prev,
      nextPeers: next,
      notifiedAtByUser: notified,
      nowMs: 10_000 + 5 * 60_000 + 1,
    });
    expect(third.map((p) => p.userId)).toEqual(["u1"]);
  });

  it("updates external store snapshots and local world details cleanly", () => {
    resetWorkspacePresenceState();
    const peer = makePeer({ userId: "u2", area: "world", detail: "Gym" });
    setWorkspacePresenceState([peer], true);

    const snap = getWorkspacePresenceSnapshot();
    expect(snap.connected).toBe(true);
    expect(snap.peers).toHaveLength(1);
    expect(snap.worldPeers).toHaveLength(1);
    expect(snap.onlineById.get("u2")?.detail).toBe("Gym");

    reportLocalWorldPresence({ shopId: "jabili" });
    expect(getLocalWorldPresenceDetail()).toBe("Jabili");
    reportLocalWorldPresence(null);
    expect(getLocalWorldPresenceDetail()).toBeNull();
    resetWorkspacePresenceState();
  });
});
