import { z } from "zod";
import { DAILY_LOG_STATUSES } from "@/lib/daily-log/constants";
import {
  validateCapturedAtBounds,
  validateLogDateBounds,
  validateShiftTimesAndHours,
} from "@/lib/time/date-gates";
import { MAX_FULL_IMAGE_BYTES } from "@/lib/validators/media";

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_VALUE_REGEX = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/;
const TZ_OFFSET_SUFFIX_REGEX = /(Z|z|[+-]\d{2}:?\d{2})$/;

function parseStrictNumber(val: unknown): unknown {
  if (typeof val === "number") {
    return val;
  }
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (trimmed === "") {
      return undefined;
    }
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : val;
  }
  return val;
}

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

const optionalTimeSchema = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((val) => (!val ? null : val))
  .refine(
    (val) => val === null || TIME_VALUE_REGEX.test(val),
    "Enter a valid HH:mm time value.",
  );

export const upsertDailyLogSchema = z
  .object({
    logDate: z
      .string()
      .trim()
      .refine(isValidCalendarDate, "Invalid YYYY-MM-DD log date.")
      .superRefine((val, ctx) => {
        const check = validateLogDateBounds(val);
        if (!check.ok) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, message: check.message });
        }
      }),
    timeIn: optionalTimeSchema,
    timeOut: optionalTimeSchema,
    breakMinutes: z.preprocess(
      parseStrictNumber,
      z
        .number()
        .int("Break minutes must be a whole number.")
        .min(0, "Break minutes cannot be negative.")
        .max(480, "Break minutes cannot exceed 480.")
        .default(60),
    ),
    renderedHours: z.preprocess(
      parseStrictNumber,
      z
        .number()
        .min(0, "Rendered hours cannot be negative.")
        .max(24, "Rendered hours cannot exceed 24 in a day.")
        .transform((val) => Math.round(val * 100) / 100),
    ),
    dayStatus: z.enum(DAILY_LOG_STATUSES).default("regular"),
    summary: z
      .string()
      .trim()
      .max(2000, "Daily summary must be 2,000 characters or fewer.")
      .default(""),
  })
  .superRefine((val, ctx) => {
    const check = validateShiftTimesAndHours({
      dayStatus: val.dayStatus,
      timeIn: val.timeIn,
      timeOut: val.timeOut,
      breakMinutes: val.breakMinutes,
      renderedHours: val.renderedHours,
    });
    if (!check.ok) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [check.field],
        message: check.message,
      });
    }
  });

export const deleteDailyLogSchema = z.object({
  logDate: z
    .string()
    .trim()
    .refine(isValidCalendarDate, "Invalid YYYY-MM-DD log date."),
});

export const upsertWeeklyReflectionSchema = z.object({
  isoWeekStart: z
    .string()
    .trim()
    .refine(isValidCalendarDate, "Invalid YYYY-MM-DD week start date."),
  keyLearnings: z
    .string()
    .trim()
    .max(3000, "Key learnings must be 3,000 characters or fewer.")
    .default(""),
  challenges: z
    .string()
    .trim()
    .max(2000, "Challenges must be 2,000 characters or fewer.")
    .default(""),
  nextSteps: z
    .string()
    .trim()
    .max(2000, "Next steps must be 2,000 characters or fewer.")
    .default(""),
});

export const deleteWeeklyReflectionSchema = z.object({
  isoWeekStart: z
    .string()
    .trim()
    .refine(isValidCalendarDate, "Invalid YYYY-MM-DD week start date."),
});

export const photoReplacementSchema = z.object({
  r2Key: z.string().trim().min(1).max(256),
  thumbR2Key: z.string().trim().min(1).max(256),
  width: z.number().int().positive().max(20000).nullable().optional(),
  height: z.number().int().positive().max(20000).nullable().optional(),
  sizeBytes: z
    .number()
    .int()
    .min(1)
    .max(MAX_FULL_IMAGE_BYTES, "Image size exceeds 5 MB limit."),
  mimeType: z.literal("image/webp").default("image/webp"),
});

export const updatePhotoSchema = z.object({
  caption: z
    .string()
    .trim()
    .max(1000, "Photo note must be 1,000 characters or fewer.")
    .optional(),
  tags: z
    .array(z.string().trim().min(1).max(32))
    .max(10, "Maximum of 10 tags per photo.")
    .optional()
    .transform((items) => {
      if (!items) {
        return undefined;
      }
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
  capturedAt: z
    .string()
    .trim()
    .refine(
      (val) => TZ_OFFSET_SUFFIX_REGEX.test(val) && !Number.isNaN(Date.parse(val)),
      "Invalid capture timestamp (timezone offset required).",
    )
    .superRefine((val, ctx) => {
      const check = validateCapturedAtBounds(val);
      if (!check.ok) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: check.message });
      }
    })
    .optional(),
  resubmit: z.boolean().optional(),
  replacement: photoReplacementSchema.optional(),
});

export const bulkUpdatePhotosSchema = z
  .object({
    photoIds: z
      .array(z.string().uuid("Invalid photo ID."))
      .min(1, "Select at least one photo.")
      .max(100, "Maximum of 100 photos per bulk action."),
    tagMode: z.enum(["add", "replace"]).optional(),
    tags: z
      .array(z.string().trim().min(1).max(32))
      .max(10, "Maximum of 10 tags per photo.")
      .optional()
      .transform((items) => {
        if (!items) return undefined;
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
    targetDate: z
      .string()
      .trim()
      .refine(isValidCalendarDate, "Invalid YYYY-MM-DD target date.")
      .superRefine((val, ctx) => {
        const check = validateLogDateBounds(val);
        if (!check.ok) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, message: check.message });
        }
      })
      .optional(),
  })
  .refine(
    (val) =>
      Boolean(
        val.targetDate ||
          (val.tagMode === "replace" && val.tags !== undefined) ||
          (val.tagMode === "add" && val.tags && val.tags.length > 0),
      ),
    "Choose tags or a target date to update.",
  );

export const bulkDeletePhotosSchema = z.object({
  photoIds: z
    .array(z.string().uuid("Invalid photo ID."))
    .min(1, "Select at least one photo.")
    .max(100, "Maximum of 100 photos per bulk action."),
});

export type UpsertDailyLogInput = z.infer<typeof upsertDailyLogSchema>;
export type DeleteDailyLogInput = z.infer<typeof deleteDailyLogSchema>;
export type UpsertWeeklyReflectionInput = z.infer<typeof upsertWeeklyReflectionSchema>;
export type PhotoReplacementInput = z.infer<typeof photoReplacementSchema>;
export type UpdatePhotoInput = z.infer<typeof updatePhotoSchema>;
export type BulkUpdatePhotosInput = z.infer<typeof bulkUpdatePhotosSchema>;
export type BulkDeletePhotosInput = z.infer<typeof bulkDeletePhotosSchema>;
