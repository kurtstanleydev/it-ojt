import { z } from "zod";
import {
  MAX_FULL_IMAGE_BYTES,
  MAX_THUMB_IMAGE_BYTES,
} from "@/lib/media/media-constants";
import {
  validateCapturedAtBounds,
  validateLogDateBounds,
} from "@/lib/time/date-gates";

export { MAX_FULL_IMAGE_BYTES, MAX_THUMB_IMAGE_BYTES };

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TZ_OFFSET_SUFFIX_REGEX = /(Z|z|[+-]\d{2}:?\d{2})$/;

function isValidCalendarDate(value: string): boolean {
  if (!ISO_DATE_REGEX.test(value)) {
    return false;
  }
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) {
    return false;
  }
  const probe = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return (
    probe.getUTCFullYear() === y &&
    probe.getUTCMonth() === m - 1 &&
    probe.getUTCDate() === d
  );
}

export const presignUploadSchema = z.object({
  logDate: z
    .string()
    .trim()
    .refine(isValidCalendarDate, "Invalid YYYY-MM-DD logDate.")
    .superRefine((val, ctx) => {
      const check = validateLogDateBounds(val);
      if (!check.ok) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: check.message });
      }
    }),
  fullSizeBytes: z
    .number()
    .int()
    .min(1, "Image file cannot be empty.")
    .max(MAX_FULL_IMAGE_BYTES, "Compressed image exceeds 5 MB limit."),
  thumbSizeBytes: z
    .number()
    .int()
    .min(1, "Thumbnail file cannot be empty.")
    .max(MAX_THUMB_IMAGE_BYTES, "Thumbnail exceeds 1 MB limit."),
  mimeType: z.literal("image/webp"),
});

export const commitPhotoSchema = z.object({
  r2Key: z.string().trim().min(1).max(256),
  thumbR2Key: z.string().trim().min(1).max(256),
  capturedAt: z
    .string()
    .trim()
    .refine(
      (val) => TZ_OFFSET_SUFFIX_REGEX.test(val) && !Number.isNaN(Date.parse(val)),
      "Invalid capturedAt timestamp (timezone offset required).",
    )
    .superRefine((val, ctx) => {
      const check = validateCapturedAtBounds(val);
      if (!check.ok) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: check.message });
      }
    }),
  caption: z.string().trim().max(1000, "Note must be 1,000 characters or fewer.").default(""),
  tags: z
    .array(z.string().trim().min(1).max(32))
    .max(10, "Maximum of 10 tags per photo.")
    .default([])
    .transform((items) => {
      const seen = new Set<string>();
      const unique: string[] = [];
      for (const item of items) {
        const key = item.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          unique.push(item);
        }
      }
      return unique;
    }),
  width: z.number().int().positive().max(20000).nullable().optional(),
  height: z.number().int().positive().max(20000).nullable().optional(),
  sizeBytes: z
    .number()
    .int()
    .min(1)
    .max(MAX_FULL_IMAGE_BYTES, "Image size exceeds 5 MB limit."),
  mimeType: z.literal("image/webp").default("image/webp"),
});

export const signMediaSchema = z.object({
  photoIds: z
    .array(z.string().uuid("Invalid photo ID."))
    .min(1, "Provide at least one photo ID.")
    .max(100, "Maximum of 100 photos per signing batch."),
  variant: z.enum(["thumb", "full", "both"]).default("both"),
  source: z.enum(["photos", "feed"]).default("photos"),
  shareToken: z.string().trim().min(24).max(128).optional(),
});

export const photoIdParamSchema = z.string().uuid("Invalid photo ID.");

export const reviewPhotosSchema = z
  .object({
    photoIds: z
      .array(z.string().uuid("Invalid photo ID."))
      .min(1, "Select at least one photo.")
      .max(100, "Maximum of 100 photos per review action."),
    decision: z.enum(["approved", "rejected", "pending"]),
    reviewNote: z
      .string()
      .trim()
      .max(400, "Review note must be 400 characters or fewer.")
      .default(""),
  })
  .superRefine((val, ctx) => {
    if (val.decision === "rejected" && val.reviewNote.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["reviewNote"],
        message: "Add a quick reason or note before rejecting.",
      });
    }
  });

export type PresignUploadInput = z.infer<typeof presignUploadSchema>;
export type CommitPhotoInput = z.infer<typeof commitPhotoSchema>;
export type SignMediaInput = z.infer<typeof signMediaSchema>;
export type ReviewPhotosInput = z.infer<typeof reviewPhotosSchema>;
