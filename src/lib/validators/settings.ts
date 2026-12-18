import { z } from "zod";

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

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

const optionalDateSchema = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((val) => (!val ? null : val))
  .refine(
    (val) => val === null || isValidCalendarDate(val),
    "Enter a valid YYYY-MM-DD date.",
  );

export const updateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(100, "Full name must be 100 characters or fewer."),
  headline: z
    .string()
    .trim()
    .max(80, "Role or headline must be 80 characters or fewer.")
    .optional(),
  bio: z
    .string()
    .trim()
    .max(300, "Bio must be 300 characters or fewer.")
    .optional(),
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
  adviserName: z
    .string()
    .trim()
    .max(100, "OJT adviser name must be 100 characters or fewer.")
    .optional(),
  ojtStartDate: optionalDateSchema,
  requiredHours: z.preprocess(
    parseStrictNumber,
    z
      .number()
      .positive("Required hours must be greater than 0.")
      .max(5000, "Required hours must be 5,000 or fewer.")
      .transform((val) => Math.round(val * 100) / 100),
  ),
});

export const presignAvatarSchema = z.object({
  sizeBytes: z
    .number()
    .int()
    .min(1, "Avatar image cannot be empty.")
    .max(1024 * 1024, "Avatar image must be 1 MB or smaller."),
  mimeType: z.literal("image/webp"),
});

export const commitAvatarSchema = z.object({
  avatarKey: z.string().trim().min(1).max(200),
});

export const rotateInviteCodeSchema = z
  .object({
    workspaceName: z
      .string()
      .trim()
      .min(2, "Workspace name must be at least 2 characters.")
      .max(80, "Workspace name must be 80 characters or fewer.")
      .optional(),
    newInviteCode: z
      .string()
      .trim()
      .optional()
      .transform((val) => (!val ? undefined : val))
      .refine(
        (val) => val === undefined || (val.length >= 6 && val.length <= 128),
        "Invite code must be between 6 and 128 characters.",
      ),
  })
  .refine(
    (data) => Boolean(data.workspaceName || data.newInviteCode),
    "Provide a workspace name or a new invite code to update.",
  );

export const createShareLinkSchema = z
  .object({
    label: z
      .string()
      .trim()
      .min(2, "Add a descriptive label for this share link.")
      .max(80, "Label must be 80 characters or fewer."),
    scopeType: z.enum(["intern", "team"]),
    targetUserId: z
      .string()
      .trim()
      .nullable()
      .optional()
      .transform((val) => (!val ? null : val))
      .refine(
        (val) =>
          val === null ||
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            val,
          ),
        "Invalid teammate ID.",
      ),
    dateFrom: optionalDateSchema,
    dateTo: optionalDateSchema,
    expiresInDays: z.preprocess(
      (val) => {
        if (val === undefined || val === null || val === "") {
          return null;
        }
        return parseStrictNumber(val);
      },
      z.number().int().min(1).max(365).nullable(),
    ),
  })
  .superRefine((data, ctx) => {
    if (data.scopeType === "intern" && !data.targetUserId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targetUserId"],
        message: "Select an intern when creating an intern-scoped share link.",
      });
    }
    if (data.scopeType === "team" && data.targetUserId !== null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targetUserId"],
        message: "Team share links cannot target a single intern.",
      });
    }
    if (data.dateFrom && data.dateTo && data.dateFrom > data.dateTo) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dateTo"],
        message: "End date must be on or after start date.",
      });
    }
  });

export const shareLinkIdParamSchema = z.string().uuid("Invalid share link ID.");

export const memberIdParamSchema = z.string().uuid("Invalid teammate ID.");

export const ACCENT_PRESET_OPTIONS = [
  "cobalt",
  "slate",
  "emerald",
  "amber",
  "violet",
] as const;

const presetTagsSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1, "Tags cannot be empty.")
      .max(32, "Each tag must be 32 characters or fewer."),
  )
  .max(20, "Up to 20 preset tags are supported.")
  .transform((tags) => {
    const seen = new Set<string>();
    const deduped: string[] = [];
    for (const tag of tags) {
      const key = tag.toLowerCase();
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      deduped.push(tag);
    }
    return deduped;
  });

export const updateWorkspaceSettingsSchema = z.object({
  workspaceName: z
    .string()
    .trim()
    .min(2, "Workspace name must be at least 2 characters.")
    .max(80, "Workspace name must be 80 characters or fewer."),
  organizationName: z
    .string()
    .trim()
    .max(120, "Organization name must be 120 characters or fewer.")
    .default(""),
  supervisorName: z
    .string()
    .trim()
    .max(100, "Supervisor name must be 100 characters or fewer.")
    .default(""),
  defaultRequiredHours: z.preprocess(
    parseStrictNumber,
    z
      .number()
      .positive("Default required hours must be greater than 0.")
      .max(5000, "Default required hours must be 5,000 or fewer.")
      .transform((val) => Math.round(val * 100) / 100),
  ),
  defaultBreakMinutes: z.preprocess(
    parseStrictNumber,
    z
      .number()
      .int("Default break minutes must be a whole number.")
      .min(0, "Default break minutes cannot be negative.")
      .max(480, "Default break minutes must be 480 or fewer."),
  ),
  accentPreset: z.enum(ACCENT_PRESET_OPTIONS),
  presetTags: presetTagsSchema,
});

const patchOptionalDateSchema = z
  .union([z.string().trim(), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) {
      return undefined;
    }
    return !val ? null : val;
  })
  .refine(
    (val) => val === undefined || val === null || isValidCalendarDate(val),
    "Enter a valid YYYY-MM-DD date.",
  );

export const updateWorkspaceMemberSchema = z
  .object({
    role: z.enum(["admin", "mentor", "member"]).optional(),
    enabledModules: z
      .array(z.enum(["timeline", "feed", "world", "upload", "review", "reports"]))
      .min(1, "Select at least one workspace module.")
      .nullable()
      .optional(),
    requiredHours: z.preprocess(
      parseStrictNumber,
      z
        .number()
        .positive("Required hours must be greater than 0.")
        .max(5000, "Required hours must be 5,000 or fewer.")
        .transform((val) => Math.round(val * 100) / 100)
        .optional(),
    ),
    ojtStartDate: patchOptionalDateSchema,
  })
  .refine(
    (data) =>
      data.role !== undefined ||
      data.enabledModules !== undefined ||
      data.requiredHours !== undefined ||
      data.ojtStartDate !== undefined,
    "Provide at least one field to update.",
  );

export const rotateGuestInviteCodeSchema = z.object({
  newInviteCode: z
    .string()
    .trim()
    .min(6, "Guest invite code must be at least 6 characters.")
    .max(64, "Guest invite code must be 64 characters or fewer."),
});

export const updateWorkspaceAnnouncementSchema = z.object({
  title: z
    .string()
    .trim()
    .max(120, "Announcement title must be 120 characters or fewer.")
    .optional()
    .default(""),
  message: z
    .string()
    .trim()
    .min(1, "Enter an announcement message.")
    .max(400, "Announcement message must be 400 characters or fewer."),
  tone: z.enum(["info", "warning", "urgent"]).default("info"),
  expiresAt: z
    .union([z.string().trim(), z.null()])
    .optional()
    .transform((val) => (!val ? null : val))
    .refine(
      (val) => val === null || Number.isFinite(Date.parse(val)),
      "Enter a valid expiration date and time.",
    ),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type RotateInviteCodeInput = z.infer<typeof rotateInviteCodeSchema>;
export type CreateShareLinkInput = z.infer<typeof createShareLinkSchema>;
export type UpdateWorkspaceSettingsInput = z.infer<
  typeof updateWorkspaceSettingsSchema
>;
export type UpdateWorkspaceMemberInput = z.infer<
  typeof updateWorkspaceMemberSchema
>;
export type UpdateWorkspaceAnnouncementInput = z.infer<
  typeof updateWorkspaceAnnouncementSchema
>;
