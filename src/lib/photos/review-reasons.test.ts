import { describe, expect, it } from "vitest";
import {
  QUICK_REJECTION_REASONS,
  splitRejectionNoteSegments,
  toggleQuickRejectionReason,
} from "@/lib/photos/review-reasons";

describe("quick rejection reason helpers", () => {
  it("adds, combines, and toggles quick reasons cleanly without duplicates", () => {
    expect(QUICK_REJECTION_REASONS).toContain("Blurry");
    expect(QUICK_REJECTION_REASONS).toContain("Wrong date");

    const step1 = toggleQuickRejectionReason("", "Blurry");
    expect(step1).toBe("Blurry");

    const step2 = toggleQuickRejectionReason(step1, "Needs note");
    expect(step2).toBe("Blurry · Needs note");

    // Case-insensitive toggle removes existing chip while preserving other reasons
    const step3 = toggleQuickRejectionReason(step2, "blurry");
    expect(step3).toBe("Needs note");

    // Removing the last chip returns empty string
    expect(toggleQuickRejectionReason(step3, "Needs note")).toBe("");
  });

  it("preserves custom admin text alongside quick reason chips", () => {
    const combined = toggleQuickRejectionReason(
      "Please retake near rack B",
      "Blurry",
    );
    expect(combined).toBe("Please retake near rack B · Blurry");
    expect(splitRejectionNoteSegments(combined)).toEqual([
      "Please retake near rack B",
      "Blurry",
    ]);

    const removed = toggleQuickRejectionReason(combined, "Blurry");
    expect(removed).toBe("Please retake near rack B");
  });
});
