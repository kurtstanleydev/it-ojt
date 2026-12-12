import { describe, expect, it } from "vitest";
import {
  formatExactManilaTime,
  formatPostMetaTime,
  manilaInputToIso,
  sortFeedPosts,
  toManilaInputParts,
} from "@/components/feed/feed-utils";
import type { FeedPostItem } from "@/lib/feed/feed-types";
import {
  createFeedPostSchema,
  toggleFeedReactionSchema,
  updateFeedCommentSchema,
  updateFeedPostSchema,
} from "@/lib/validators/feed";

describe("enhanced feed validators", () => {
  it("defaults visibility to team and validates custom postedAt timestamps", () => {
    const basic = createFeedPostSchema.safeParse({
      body: "Deployed hotfix before lunch",
    });
    expect(basic.success).toBe(true);
    if (basic.success) {
      expect(basic.data.visibility).toBe("team");
    }

    const privateDated = createFeedPostSchema.safeParse({
      body: "Personal scratchpad note",
      visibility: "only_me",
      postedAt: "2026-12-10T04:30:00.000Z",
    });
    expect(privateDated.success).toBe(true);

    const invalidDate = createFeedPostSchema.safeParse({
      body: "Bad timestamp",
      postedAt: "not-a-timestamp",
    });
    expect(invalidDate.success).toBe(false);
  });

  it("validates updateFeedPostSchema partial edits and rejects empty payloads", () => {
    expect(updateFeedPostSchema.safeParse({}).success).toBe(false);

    expect(
      updateFeedPostSchema.safeParse({
        body: "Edited text",
        visibility: "admins",
        postedAt: "2026-12-11T08:15:00.000Z",
      }).success,
    ).toBe(true);

    expect(
      updateFeedPostSchema.safeParse({
        isPinned: true,
      }).success,
    ).toBe(true);

    expect(
      updateFeedPostSchema.safeParse({
        removeMediaIds: ["not-a-uuid"],
      }).success,
    ).toBe(false);
  });

  it("validates updateFeedCommentSchema trimming and non-empty rule", () => {
    const valid = updateFeedCommentSchema.safeParse({
      body: "  Updated reply  ",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.body).toBe("Updated reply");
    }

    expect(updateFeedCommentSchema.safeParse({ body: "   " }).success).toBe(
      false,
    );
  });

  it("validates all 7 reaction types and rejects removed fire reaction", () => {
    for (const reaction of [
      "like",
      "heart",
      "care",
      "laugh",
      "wow",
      "sad",
      "angry",
    ]) {
      expect(toggleFeedReactionSchema.safeParse({ reaction }).success).toBe(
        true,
      );
    }
    expect(
      toggleFeedReactionSchema.safeParse({ reaction: "fire" }).success,
    ).toBe(false);
  });
});

describe("feed Manila date/time helpers", () => {
  it("round-trips Manila date and time inputs cleanly", () => {
    const iso = manilaInputToIso("2026-12-12", "13:45");
    expect(iso).toBe("2026-12-12T05:45:00.000Z");

    const parts = toManilaInputParts(iso!);
    expect(parts).toEqual({ date: "2026-12-12", time: "13:45" });
  });

  it("rejects non-existent calendar dates like Feb 30", () => {
    expect(manilaInputToIso("2026-02-30", "10:00")).toBeNull();
    expect(manilaInputToIso("invalid", "10:00")).toBeNull();
  });

  it("formats readable Manila metadata and exact timestamps", () => {
    const nowMs = Date.parse("2026-12-12T06:00:00.000Z"); // 2:00 PM PHT
    const tenMinAgo = "2026-12-12T05:50:00.000Z"; // 1:50 PM PHT
    const twoDaysAgo = "2026-12-10T07:15:00.000Z"; // 3:15 PM PHT

    expect(formatPostMetaTime(tenMinAgo, nowMs)).toBe("10m ago · 1:50 PM");
    expect(formatPostMetaTime(twoDaysAgo, nowMs)).toBe("Dec 10 · 3:15 PM");
    expect(formatExactManilaTime(twoDaysAgo)).toBe("Dec 10, 2026 · 3:15 PM");
  });

  it("sorts pinned posts above newer unpinned posts by posted_at descending", () => {
    const base = {
      user_id: "u1",
      authorName: "Alex",
      authorRole: "admin" as const,
      body: "Post",
      visibility: "team" as const,
      edited_at: null,
      created_at: "2026-12-10T00:00:00.000Z",
      media: [],
      reactions: {
        counts: {
          like: 0,
          heart: 0,
          care: 0,
          laugh: 0,
          wow: 0,
          sad: 0,
          angry: 0,
        },
        totalCount: 0,
        viewerReaction: null,
        reactors: [],
      },
      comments: [],
    };
    const items: FeedPostItem[] = [
      { ...base, id: "a", posted_at: "2026-12-12T05:00:00.000Z", is_pinned: false },
      { ...base, id: "b", posted_at: "2026-12-09T05:00:00.000Z", is_pinned: true },
      { ...base, id: "c", posted_at: "2026-12-11T05:00:00.000Z", is_pinned: false },
    ];
    expect(sortFeedPosts(items).map((p) => p.id)).toEqual(["b", "a", "c"]);
  });
});
