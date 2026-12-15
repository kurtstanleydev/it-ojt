import { describe, expect, it } from "vitest";
import {
  applyPostCreatedDelta,
  applyPostDeletedDelta,
  applyPostUpdatedDelta,
  computeDerivedFeedSidebar,
  createEmptySidebarDeltas,
  formatExactManilaTime,
  formatPostMetaTime,
  manilaInputToIso,
  sortFeedPosts,
  toManilaInputParts,
} from "@/components/feed/feed-utils";
import {
  getReplyFirstName,
  groupFeedCommentsIntoThreads,
  removeCommentAndReplies,
} from "@/lib/feed/comment-threads";
import type { FeedCommentItem, FeedPostItem } from "@/lib/feed/feed-types";
import {
  createFeedCommentSchema,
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

  it("validates createFeedCommentSchema with optional parentCommentId", () => {
    expect(
      createFeedCommentSchema.safeParse({ body: "Top-level comment" }).success,
    ).toBe(true);
    expect(
      createFeedCommentSchema.safeParse({
        body: "Reply text",
        parentCommentId: "11111111-1111-4111-8111-111111111111",
      }).success,
    ).toBe(true);
    expect(
      createFeedCommentSchema.safeParse({
        body: "Bad parent",
        parentCommentId: "not-a-uuid",
      }).success,
    ).toBe(false);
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

describe("feed comment threading helpers", () => {
  const makeComment = (
    overrides: Partial<FeedCommentItem> & { id: string },
  ): FeedCommentItem => ({
    post_id: "post-1",
    user_id: "user-1",
    parent_comment_id: null,
    reply_to_user_id: null,
    replyToAuthorName: null,
    authorName: "Kurt Stanley",
    authorAvatarUrl: null,
    body: "Hello",
    created_at: "2026-12-12T10:00:00.000Z",
    edited_at: null,
    ...overrides,
  });

  it("groups roots and flat replies in single O(N) pass and preserves orphans safely", () => {
    const c1 = makeComment({ id: "c1", user_id: "u1", authorName: "Marco Cruz" });
    const c2 = makeComment({ id: "c2", user_id: "u2", authorName: "Ana Santos" });
    const r1 = makeComment({
      id: "r1",
      parent_comment_id: "c1",
      reply_to_user_id: "u1",
      replyToAuthorName: "Marco Cruz",
      user_id: "u3",
      authorName: "Kurt Stanley",
    });
    const r2 = makeComment({
      id: "r2",
      parent_comment_id: "c1",
      reply_to_user_id: "u3",
      replyToAuthorName: "Kurt Stanley",
      user_id: "u4",
      authorName: "Andreng Reyes",
    });
    const orphan = makeComment({
      id: "r-orphan",
      parent_comment_id: "missing-parent",
    });

    const threads = groupFeedCommentsIntoThreads([c1, r1, c2, r2, orphan]);
    expect(threads).toHaveLength(3);
    expect(threads[0]?.root.id).toBe("c1");
    expect(threads[0]?.replies.map((r) => r.id)).toEqual(["r1", "r2"]);
    expect(threads[1]?.root.id).toBe("c2");
    expect(threads[1]?.replies).toHaveLength(0);
    expect(threads[2]?.root.id).toBe("r-orphan");
  });

  it("cascades parent removal cleanly to child replies and extracts short first names", () => {
    const items = [
      makeComment({ id: "c1" }),
      makeComment({ id: "r1", parent_comment_id: "c1" }),
      makeComment({ id: "r2", parent_comment_id: "c1" }),
      makeComment({ id: "c2" }),
    ];

    expect(removeCommentAndReplies(items, "r1").map((c) => c.id)).toEqual([
      "c1",
      "r2",
      "c2",
    ]);
    expect(removeCommentAndReplies(items, "c1").map((c) => c.id)).toEqual([
      "c2",
    ]);

    expect(getReplyFirstName("Kurt Stanley Talastas")).toBe("Kurt");
    expect(getReplyFirstName("   ")).toBe("Teammate");
  });

  it("avoids double-counting on pagination and never resurrects deleted photos in sidebar stats", () => {
    const makePost = (id: string, mediaIds: string[]): FeedPostItem => ({
      id,
      user_id: "u1",
      authorName: "Alex",
      authorRole: "admin",
      body: "Post",
      visibility: "team",
      is_pinned: false,
      posted_at: "2026-12-12T05:00:00.000Z",
      edited_at: null,
      created_at: "2026-12-12T05:00:00.000Z",
      media: mediaIds.map((mid, idx) => ({
        id: mid,
        sort_order: idx,
        width: 100,
        height: 100,
        size_bytes: 1000,
        thumbUrl: `https://example.test/${mid}_thumb.webp`,
        fullUrl: `https://example.test/${mid}.webp`,
      })),
      reactions: {
        counts: { like: 0, heart: 0, care: 0, laugh: 0, wow: 0, sad: 0, angry: 0 },
        totalCount: 0,
        viewerReaction: null,
        reactors: [],
      },
      comments: [],
    });

    const p1 = makePost("p1", ["m1"]);
    const pOlder = makePost("p-older", ["m-old"]);
    const initialSidebar = {
      totalPosts: 2,
      privatePosts: 0,
      totalPhotos: 2,
      contributors: [
        { id: "u1", fullName: "Alex", avatarUrl: null, role: "member" as const, postCount: 2 },
      ],
      recentPhotos: [
        { mediaId: "m1", postId: "p1", authorName: "Alex", postedAt: p1.posted_at, thumbUrl: "t1", fullUrl: "f1" },
      ],
    };

    // Loading older page must NOT double-count totalPosts or contributor counts!
    let deltas = createEmptySidebarDeltas();
    const afterLoadMore = computeDerivedFeedSidebar([p1, pOlder], [p1], initialSidebar, deltas);
    expect(afterLoadMore.totalPosts).toBe(2);
    expect(afterLoadMore.totalPhotos).toBe(2);
    expect(afterLoadMore.contributors[0]?.postCount).toBe(2);

    // Deleting p1 removes m1 permanently without resurrecting it from initialSidebar.recentPhotos
    deltas = applyPostDeletedDelta(deltas, p1);
    const afterDelete = computeDerivedFeedSidebar([pOlder], [p1], initialSidebar, deltas);
    expect(afterDelete.totalPosts).toBe(1);
    expect(afterDelete.totalPhotos).toBe(1);
    expect(afterDelete.recentPhotos.some((p) => p.mediaId === "m1")).toBe(false);

    // Creating and editing posts updates counts accurately
    const pNew = makePost("p-new", ["m2", "m3"]);
    deltas = applyPostCreatedDelta(deltas, pNew);
    const pEdited = { ...pNew, visibility: "only_me" as const, media: [pNew.media[0]!] };
    deltas = applyPostUpdatedDelta(deltas, pNew, pEdited);
    const afterEdit = computeDerivedFeedSidebar([pEdited, pOlder], [p1], initialSidebar, deltas);
    expect(afterEdit.totalPosts).toBe(2);
    expect(afterEdit.privatePosts).toBe(1);
    expect(afterEdit.totalPhotos).toBe(2);
  });
});
