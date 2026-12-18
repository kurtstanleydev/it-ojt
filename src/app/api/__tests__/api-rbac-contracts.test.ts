import { NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const requireMemberMock = vi.fn();
const requireAdminMock = vi.fn();
const requireReviewerMock = vi.fn();
vi.mock("@/lib/auth/session", () => ({
  requireApiWorkspaceMember: () => requireMemberMock(),
  requireApiWorkspaceModule: () => requireMemberMock(),
  requireApiWorkspaceAnyModule: () => requireMemberMock(),
  requireApiWorkspaceAdmin: () => requireAdminMock(),
  requireApiWorkspaceReviewer: () => requireReviewerMock(),
}));

const upsertLogMock = vi.fn();
const deleteLogMock = vi.fn();
vi.mock("@/lib/daily-log/daily-log-service", () => ({
  upsertOwnDailyLog: (...args: unknown[]) => upsertLogMock(...args),
  deleteOwnDailyLog: (...args: unknown[]) => deleteLogMock(...args),
}));

const upsertReflectionMock = vi.fn();
const deleteReflectionMock = vi.fn();
vi.mock("@/lib/reports/weekly-reflection-service", () => ({
  upsertOwnWeeklyReflection: (...args: unknown[]) => upsertReflectionMock(...args),
  deleteOwnWeeklyReflection: (...args: unknown[]) => deleteReflectionMock(...args),
}));

const previewPruneMock = vi.fn();
const pruneFeedMock = vi.fn();
vi.mock("@/lib/workspace/storage-usage", () => ({
  previewPrunableFeedMedia: (...args: unknown[]) => previewPruneMock(...args),
  pruneOldFeedMedia: (...args: unknown[]) => pruneFeedMock(...args),
}));

const recordAuditMock = vi.fn();
vi.mock("@/lib/workspace/audit-log", () => ({
  recordAuditLog: (...args: unknown[]) => recordAuditMock(...args),
}));

const listDocsMock = vi.fn();
const commitDocMock = vi.fn();
vi.mock("@/lib/documents/document-service", () => ({
  listOjtDocuments: (...args: unknown[]) => listDocsMock(...args),
  commitOjtDocumentRecord: (...args: unknown[]) => commitDocMock(...args),
}));

const updateMemberMock = vi.fn();
const removeMemberMock = vi.fn();
vi.mock("@/lib/workspace/settings", () => ({
  updateWorkspaceMemberByAdmin: (...args: unknown[]) => updateMemberMock(...args),
  removeWorkspaceMemberByAdmin: (...args: unknown[]) => removeMemberMock(...args),
}));

const getNotificationsMock = vi.fn();
vi.mock("@/lib/notifications/notification-service", () => ({
  getUserNotifications: (...args: unknown[]) => getNotificationsMock(...args),
}));

const signMediaMemberMock = vi.fn();
const signMediaShareMock = vi.fn();
vi.mock("@/lib/photos/media-sign-service", () => ({
  signMediaForMember: (...args: unknown[]) => signMediaMemberMock(...args),
  signMediaForShareToken: (...args: unknown[]) => signMediaShareMock(...args),
}));

import { DELETE as deleteDailyLog, PUT as putDailyLog } from "@/app/api/daily-logs/route";
import { GET as getDocuments, POST as postDocument } from "@/app/api/documents/route";
import { POST as postMediaSign } from "@/app/api/media/sign/route";
import { GET as getNotifications } from "@/app/api/notifications/route";
import { PUT as putReflection } from "@/app/api/weekly-reflections/route";
import { DELETE as deleteMember } from "@/app/api/workspace/members/[id]/route";
import {
  GET as getPrunePreview,
  POST as postPruneFeed,
} from "@/app/api/workspace/storage/prune-feed/route";

const MEMBER_AUTH = {
  ok: true as const,
  user: { id: "11111111-1111-4111-8111-111111111111", email: "intern@ojt.test", user_metadata: {} },
  profile: { id: "11111111-1111-4111-8111-111111111111", full_name: "Ana Santos", role: "member" as const },
};

const ADMIN_AUTH = {
  ok: true as const,
  user: { id: "22222222-2222-4222-8222-222222222222", email: "admin@ojt.test", user_metadata: {} },
  profile: { id: "22222222-2222-4222-8222-222222222222", full_name: "Kurt Admin", role: "admin" as const },
};

const MENTOR_AUTH = {
  ok: true as const,
  user: { id: "44444444-4444-4444-8444-444444444444", email: "mentor@ojt.test", user_metadata: {} },
  profile: { id: "44444444-4444-4444-8444-444444444444", full_name: "Engr. Marco", role: "mentor" as const },
};

const UNAUTH = {
  ok: false as const,
  response: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
};

const FORBIDDEN = {
  ok: false as const,
  response: NextResponse.json({ error: "Admin permissions are required." }, { status: 403 }),
};

describe("API Route RBAC & validation contracts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks unauthenticated daily-log PUT and validates DELETE date parameter", async () => {
    requireMemberMock.mockResolvedValueOnce(UNAUTH);
    const unauthRes = await putDailyLog(
      new Request("https://app.test/api/daily-logs", { method: "PUT", body: "{}" }),
    );
    expect(unauthRes.status).toBe(401);

    requireMemberMock.mockResolvedValueOnce(MEMBER_AUTH);
    const badDateRes = await deleteDailyLog(
      new Request("https://app.test/api/daily-logs?date=2026-02-31", { method: "DELETE" }),
    );
    expect(badDateRes.status).toBe(400);

    requireMemberMock.mockResolvedValueOnce(MEMBER_AUTH);
    deleteLogMock.mockResolvedValueOnce({ ok: true, deletedDate: "2026-12-12" });
    const okRes = await deleteDailyLog(
      new Request("https://app.test/api/daily-logs?date=2026-12-12", { method: "DELETE" }),
    );
    expect(okRes.status).toBe(200);
    expect(deleteLogMock).toHaveBeenCalledWith(MEMBER_AUTH.user.id, "2026-12-12");
  });

  it("enforces admin-only RBAC on feed media pruning and records audit logs on success", async () => {
    requireAdminMock.mockResolvedValueOnce(FORBIDDEN);
    const denied = await getPrunePreview(
      new Request("https://app.test/api/workspace/storage/prune-feed?days=60"),
    );
    expect(denied.status).toBe(403);

    requireAdminMock.mockResolvedValueOnce(ADMIN_AUTH);
    const badWindow = await postPruneFeed(
      new Request("https://app.test/api/workspace/storage/prune-feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ olderThanDays: 7 }),
      }),
    );
    expect(badWindow.status).toBe(400);

    requireAdminMock.mockResolvedValueOnce(ADMIN_AUTH);
    pruneFeedMock.mockResolvedValueOnce({ ok: true, deletedCount: 4, freedBytes: 800_000 });
    const okPrune = await postPruneFeed(
      new Request("https://app.test/api/workspace/storage/prune-feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ olderThanDays: 60 }),
      }),
    );
    expect(okPrune.status).toBe(200);
    expect(recordAuditMock).toHaveBeenCalledWith(
      expect.objectContaining({ action: "storage.feed_pruned" }),
    );
  });

  it("scopes GET /api/documents to own user for members and workspace-wide for admins", async () => {
    requireMemberMock.mockResolvedValueOnce(MEMBER_AUTH);
    listDocsMock.mockResolvedValueOnce([]);
    const memberRes = await getDocuments();
    expect(memberRes.status).toBe(200);
    expect(listDocsMock).toHaveBeenCalledWith({ userId: MEMBER_AUTH.user.id });

    requireMemberMock.mockResolvedValueOnce(ADMIN_AUTH);
    listDocsMock.mockResolvedValueOnce([]);
    const adminRes = await getDocuments();
    expect(adminRes.status).toBe(200);
    expect(listDocsMock).toHaveBeenCalledWith({ userId: undefined });

    requireMemberMock.mockResolvedValueOnce(MENTOR_AUTH);
    listDocsMock.mockResolvedValueOnce([]);
    const mentorRes = await getDocuments();
    expect(mentorRes.status).toBe(200);
    expect(listDocsMock).toHaveBeenCalledWith({ userId: undefined });

    requireMemberMock.mockResolvedValueOnce(MEMBER_AUTH);
    const badMime = await postDocument(
      new Request("https://app.test/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storageKey: "docs/u/a.pdf",
          title: "Test",
          category: "dtr",
          fileName: "a.png",
          sizeBytes: 100,
          mimeType: "image/png",
        }),
      }),
    );
    expect(badMime.status).toBe(400);
  });

  it("validates weekly reflections and audits admin member removal", async () => {
    requireMemberMock.mockResolvedValueOnce(MEMBER_AUTH);
    upsertReflectionMock.mockResolvedValueOnce({
      ok: true,
      reflection: { id: "r1", iso_week_start: "2026-12-07" },
    });
    const refRes = await putReflection(
      new Request("https://app.test/api/weekly-reflections", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isoWeekStart: "2026-12-07",
          keyLearnings: "Shipped upgrades",
          challenges: "",
          nextSteps: "",
        }),
      }),
    );
    expect(refRes.status).toBe(200);

    requireAdminMock.mockResolvedValueOnce(ADMIN_AUTH);
    removeMemberMock.mockResolvedValueOnce({
      ok: true,
      removedId: MEMBER_AUTH.user.id,
      removedName: "Ana Santos",
    });
    const delRes = await deleteMember(
      new Request(`https://app.test/api/workspace/members/${MEMBER_AUTH.user.id}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: MEMBER_AUTH.user.id }) },
    );
    expect(delRes.status).toBe(200);
    expect(recordAuditMock).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "member.removed",
        targetLabel: "Ana Santos",
      }),
    );
  });

  it("returns weak ETag and 304 Not Modified on unchanged GET /api/notifications", async () => {
    const authWithPrefs = {
      ...MEMBER_AUTH,
      profile: { ...MEMBER_AUTH.profile, ui_preferences: {} },
    };
    const payload = { items: [], unreadCount: 0 };

    requireMemberMock.mockResolvedValueOnce(authWithPrefs);
    getNotificationsMock.mockResolvedValueOnce(payload);
    const first = await getNotifications(
      new Request("https://app.test/api/notifications"),
    );
    expect(first.status).toBe(200);
    const etag = first.headers.get("etag");
    expect(etag).toMatch(/^W\/"[a-f0-9]{16}"$/);
    expect(first.headers.get("cache-control")).toBe("private, no-cache");

    requireMemberMock.mockResolvedValueOnce(authWithPrefs);
    getNotificationsMock.mockResolvedValueOnce(payload);
    const second = await getNotifications(
      new Request("https://app.test/api/notifications", {
        headers: { "If-None-Match": etag ?? "" },
      }),
    );
    expect(second.status).toBe(304);
    expect(await second.text()).toBe("");
  });

  it("validates source parameter on POST /api/media/sign for feed vs photos", async () => {
    const id = "33333333-3333-4333-8333-333333333333";

    requireMemberMock.mockResolvedValueOnce(MEMBER_AUTH);
    signMediaMemberMock.mockResolvedValueOnce({
      ok: true,
      urls: { [id]: { fullUrl: "https://cdn.test/feed.webp" } },
      expiresInSeconds: 3600,
    });
    const feedRes = await postMediaSign(
      new Request("https://app.test/api/media/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoIds: [id], variant: "full", source: "feed" }),
      }),
    );
    expect(feedRes.status).toBe(200);
    expect(signMediaMemberMock).toHaveBeenCalledWith([id], "full", "feed");

    const badSourceRes = await postMediaSign(
      new Request("https://app.test/api/media/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoIds: [id], variant: "full", source: "docs" }),
      }),
    );
    expect(badSourceRes.status).toBe(400);
  });
});
