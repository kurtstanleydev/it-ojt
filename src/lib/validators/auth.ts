import { z } from "zod";

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDateString(value: string): boolean {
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

export const verifyInviteSchema = z.object({
  inviteCode: z
    .string()
    .trim()
    .min(4, "Enter the invite code.")
    .max(128, "Invite code is too long."),
  fullName: z
    .string()
    .trim()
    .min(2, "Enter your full name.")
    .max(100, "Name must be 100 characters or fewer."),
  schoolName: z
    .string()
    .trim()
    .max(120, "School name must be 120 characters or fewer.")
    .optional(),
  programSection: z
    .string()
    .trim()
    .max(80, "Program / section must be 80 characters or fewer.")
    .optional(),
  studentId: z
    .string()
    .trim()
    .max(40, "Student ID must be 40 characters or fewer.")
    .optional(),
  ojtStartDate: z
    .string()
    .trim()
    .optional()
    .transform((val) => (!val ? null : val))
    .refine(
      (val) => val === null || isValidCalendarDateString(val),
      "Enter a valid OJT start date.",
    ),
  requiredHours: z.preprocess(
    parseStrictNumber,
    z
      .number()
      .positive("Required hours must be greater than 0.")
      .max(5000, "Required hours must be 5,000 or fewer.")
      .transform((val) => Math.round(val * 100) / 100)
      .optional(),
  ),
});

export type VerifyInviteInput = z.infer<typeof verifyInviteSchema>;
