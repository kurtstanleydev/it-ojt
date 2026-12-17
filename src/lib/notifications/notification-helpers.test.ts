import { describe, expect, it } from "vitest";
import { buildWorkspaceNotifications } from "./notification-helpers";

describe("buildWorkspaceNotifications", () => {
  it("pins actionable review/rejected items first, groups approvals & reactions, and tracks unread state", () => {
    const payload = buildWorkspaceNotifications({
      isAdmin: true,
      todayManila: "2026-12-12",
      readAt: "2026-12-12T08:00:00.000Z",
      pendingReviewCount: 3,
      latestPendingAt: "2026-12-12T09:30:00.000Z",
      rejectedPhotos: [
        {
          log_date: "2026-12-10",
          review_note: "Too blurry, retake",
          reviewed_at: "2026-12-12T07:00:00.000Z",
          created_at: "2026-12-10T03:00:00.000Z",
        },
        {
          log_date: "2026-12-10",
          review_note: "",
          reviewed_at: "2026-12-12T07:05:00.000Z",
          created_at: "2026-12-10T04:00:00.000Z",
        },
      ],
      approvedPhotos: [
        {
          log_date: "2026-12-11",
          reviewerName: "Kurt",
          reviewed_at: "2026-12-12T08:30:00.000Z",
        },
        {
          log_date: "2026-12-11",
          reviewerName: "Kurt",
          reviewed_at: "2026-12-12T08:31:00.000Z",
        },
      ],
      feedComments: [
        {
          id: "c1",
          authorName: "Ana",
          body: "Nice cable management!",
          created_at: "2026-12-12T09:00:00.000Z",
        },
      ],
      feedReactions: [
        {
          post_id: "post-1",
          authorName: "Ana",
          reaction: "care",
          created_at: "2026-12-12T08:45:00.000Z",
        },
        {
          post_id: "post-1",
          authorName: "Ben",
          reaction: "like",
          created_at: "2026-12-12T08:40:00.000Z",
        },
      ],
      hasTodayLog: false,
    });

    // Actionable items come first: pending_review (09:30) then photo_rejected (07:05)
    expect(payload.items[0]?.kind).toBe("pending_review");
    expect(payload.items[0]?.unread).toBe(true);
    expect(payload.items[1]?.kind).toBe("photo_rejected");
    expect(payload.items[1]?.title).toContain("2 photos need edits");
    expect(payload.items[1]?.detail).toContain("Too blurry, retake");
    expect(payload.items[1]?.unread).toBe(false); // reviewed before readAt

    // Feed comment (09:00), grouped reactions (08:45), grouped approvals (08:31), log reminder (read after today start)
    const comment = payload.items.find((i) => i.kind === "feed_comment");
    expect(comment?.unread).toBe(true);

    const reaction = payload.items.find((i) => i.kind === "feed_reaction");
    expect(reaction?.title).toBe("Ana and 1 other reacted to your post");
    expect(reaction?.unread).toBe(true);

    const approved = payload.items.find((i) => i.kind === "photo_approved");
    expect(approved?.title).toContain("2 photos approved");
    expect(approved?.unread).toBe(true);

    const reminder = payload.items.find((i) => i.kind === "log_reminder");
    expect(reminder?.unread).toBe(false); // readAt 08:00Z > today start 00:00+08

    expect(payload.unreadCount).toBe(4);
  });

  it("omits admin pending reviews for non-admins and log reminder once today is logged", () => {
    const payload = buildWorkspaceNotifications({
      isAdmin: false,
      todayManila: "2026-12-12",
      readAt: null,
      pendingReviewCount: 5,
      latestPendingAt: "2026-12-12T09:30:00.000Z",
      rejectedPhotos: [],
      approvedPhotos: [],
      feedComments: [],
      feedReactions: [],
      hasTodayLog: true,
    });

    expect(payload.items).toHaveLength(0);
    expect(payload.unreadCount).toBe(0);
  });

  it("formats comment replies and deduplicates when a reply also lands on the user's own post", () => {
    const payload = buildWorkspaceNotifications({
      isAdmin: false,
      todayManila: "2026-12-12",
      readAt: "2026-12-12T08:00:00.000Z",
      pendingReviewCount: 0,
      latestPendingAt: null,
      rejectedPhotos: [],
      approvedPhotos: [],
      feedComments: [
        {
          id: "reply-1",
          authorName: "Andreng",
          body: "Clean cables!",
          created_at: "2026-12-12T09:10:00.000Z",
        },
        {
          id: "root-2",
          authorName: "Marco",
          body: "Nice rack setup!",
          created_at: "2026-12-12T09:05:00.000Z",
        },
      ],
      feedReplies: [
        {
          id: "reply-1",
          authorName: "Andreng",
          body: "Clean cables!",
          created_at: "2026-12-12T09:10:00.000Z",
        },
      ],
      feedReactions: [],
      hasTodayLog: true,
    });

    expect(payload.items).toHaveLength(2);
    expect(payload.items[0]?.title).toBe("Andreng replied to your comment");
    expect(payload.items[1]?.title).toBe("Marco commented on your post");
  });

  it("surfaces storage capacity warning for admins at >=80% and hides it from non-admins", () => {
    const adminPayload = buildWorkspaceNotifications({
      isAdmin: true,
      todayManila: "2026-12-12",
      readAt: null,
      pendingReviewCount: 0,
      latestPendingAt: null,
      rejectedPhotos: [],
      approvedPhotos: [],
      feedComments: [],
      feedReactions: [],
      hasTodayLog: true,
      storagePercentUsed: 91.4,
    });
    expect(adminPayload.items).toHaveLength(1);
    expect(adminPayload.items[0]?.kind).toBe("storage_warning");
    expect(adminPayload.items[0]?.title).toContain("almost full");

    const memberPayload = buildWorkspaceNotifications({
      isAdmin: false,
      todayManila: "2026-12-12",
      readAt: null,
      pendingReviewCount: 0,
      latestPendingAt: null,
      rejectedPhotos: [],
      approvedPhotos: [],
      feedComments: [],
      feedReactions: [],
      hasTodayLog: true,
      storagePercentUsed: 95,
    });
    expect(memberPayload.items).toHaveLength(0);
  });

  it("shows pending review alerts to mentors while hiding admin storage warnings and intern shift reminders", () => {
    const mentorPayload = buildWorkspaceNotifications({
      isAdmin: false,
      canReview: true,
      tracksOjtHours: false,
      todayManila: "2026-12-12",
      readAt: null,
      pendingReviewCount: 2,
      latestPendingAt: "2026-12-12T09:30:00.000Z",
      rejectedPhotos: [],
      approvedPhotos: [],
      feedComments: [],
      feedReactions: [],
      hasTodayLog: false,
      storagePercentUsed: 95,
    });

    expect(mentorPayload.items).toHaveLength(1);
    expect(mentorPayload.items[0]?.kind).toBe("pending_review");
  });
});
