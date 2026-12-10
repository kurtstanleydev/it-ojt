import { z } from "zod";

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_VALUE_REGEX = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/;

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

export const upsertDailyLogSchema = z.object({
  logDate: z
    .string()
    .trim()
    .refine(isValidCalendarDate, "Invalid YYYY-MM-DD log date."),
  timeIn: optionalTimeSchema,
  timeOut: optionalTimeSchema,
  breakMinutes: z.coerce
    .number()
    .int("Break minutes must be a whole number.")
    .min(0, "Break minutes cannot be negative.")
    .max(480, "Break minutes cannot exceed 480.")
    .default(60),
  renderedHours: z.coerce
    .number()
    .min(0, "Rendered hours cannot be negative.")
    .max(24, "Rendered hours cannot exceed 24 in a day.")
    .transform((val) => Math.round(val * 100) / 100),
  summary: z
    .string()
    .trim()
    .max(2000, "Daily summary must be 2,000 characters or fewer.")
    .default(""),
});

export const updatePhotoSchema = z.object({
  caption: z
    .string()
    .trim()
    .max(500, "Caption must be 500 characters or fewer.")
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
      (val) => !Number.isNaN(Date.parse(val)),
      "Invalid capture timestamp.",
    )
    .optional(),
});

export type UpsertDailyLogInput = z.infer<typeof upsertDailyLogSchema>;
export type UpdatePhotoInput = z.infer<typeof updatePhotoSchema>;
