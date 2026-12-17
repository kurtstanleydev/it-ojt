import { describe, expect, it } from "vitest";
import {
  formatReviewFileSize,
  getNextActiveReviewId,
  groupReviewItemsByDate,
} from "@/lib/photos/review-display";
import type { ReviewQueuePhotoItem } from "@/lib/photos/review-service";

function makeItem(
  id: string,
  logDate: string,
  overrides: Partial<ReviewQueuePhotoItem> = {},
): ReviewQueuePhotoItem {
  return {
    id,
    user_id: "u1",
    authorName: "Alex Cruz",
    authorAvatarUrl: null,
    captured_at: `${logDate}T02:30:00.000Z`,
    log_date: logDate,
    captured_hour: 10,
    caption: "",
    tags: [],
    size_bytes: 256_000,
    status: "pending",
    review_note: "",
    reviewed_by: null,
    reviewerName: null,
    reviewed_at: null,
    created_at: `${logDate}T02:35:00.000Z`,
    ...overrides,
  };
}

describe("review-display helpers", () => {
  it("formats file sizes cleanly across B, KB, and MB", () => {
    expect(formatReviewFileSize(0)).toBe("0 KB");
    expect(formatReviewFileSize(850)).toBe("850 B");
    expect(formatReviewFileSize(412 * 1024)).toBe("412 KB");
    expect(formatReviewFileSize(1.5 * 1024 * 1024)).toBe("1.5 MB");
  });

  it("groups review items by date while preserving first-seen order", () => {
    const items = [
      makeItem("a", "2026-12-16"),
      makeItem("b", "2026-12-16"),
      makeItem("c", "2026-12-17"),
    ];
    const groups = groupReviewItemsByDate(items);
    expect(groups.map((g) => g.logDate)).toEqual(["2026-12-16", "2026-12-17"]);
    expect(groups[0]?.items.map((i) => i.id)).toEqual(["a", "b"]);
    expect(groups[1]?.items.map((i) => i.id)).toEqual(["c"]);
  });

  it("advances active selection to next surviving item, or previous when at end", () => {
    const items = [
      makeItem("p1", "2026-12-16"),
      makeItem("p2", "2026-12-16"),
      makeItem("p3", "2026-12-17"),
    ];

    expect(getNextActiveReviewId(items, new Set(["p1"]), "p1")).toBe("p2");
    expect(getNextActiveReviewId(items, new Set(["p3"]), "p3")).toBe("p2");
    expect(getNextActiveReviewId(items, new Set(["p1", "p2"]), "p1")).toBe("p3");
    expect(
      getNextActiveReviewId(items, new Set(["p1", "p2", "p3"]), "p2"),
    ).toBeNull();
  });
});
