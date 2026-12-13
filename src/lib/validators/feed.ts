import { z } from "zod";
import {
  MAX_FEED_MEDIA_PER_POST,
  MAX_FULL_IMAGE_BYTES,
  MAX_THUMB_IMAGE_BYTES,
} from "@/lib/media/media-constants";

export { MAX_FEED_MEDIA_PER_POST };

export const feedIdParamSchema = z.string().uuid("Invalid ID.");

export const feedVisibilitySchema = z.enum(["team", "admins", "only_me"]);

const isoTimestampSchema = z
  .string()
  .datetime({ offset: true, message: "Enter a valid date and time." });

export const presignFeedMediaSchema = z.object({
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

export const feedMediaAttachmentSchema = z.object({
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

export const createFeedPostSchema = z
  .object({
    body: z
      .string()
      .trim()
      .max(5000, "Post text must be 5,000 characters or fewer.")
      .default(""),
    visibility: feedVisibilitySchema.default("team"),
    postedAt: isoTimestampSchema.optional(),
    media: z
      .array(feedMediaAttachmentSchema)
      .max(
        MAX_FEED_MEDIA_PER_POST,
        `Maximum of ${MAX_FEED_MEDIA_PER_POST} photos per post.`,
      )
      .default([]),
  })
  .refine(
    (data) => data.body.length > 0 || data.media.length > 0,
    "Add text or at least one photo to post.",
  );

export const updateFeedPostSchema = z
  .object({
    body: z
      .string()
      .trim()
      .max(5000, "Post text must be 5,000 characters or fewer.")
      .optional(),
    visibility: feedVisibilitySchema.optional(),
    postedAt: isoTimestampSchema.optional(),
    removeMediaIds: z
      .array(z.string().uuid("Invalid photo ID."))
      .max(MAX_FEED_MEDIA_PER_POST)
      .optional(),
    addMedia: z
      .array(feedMediaAttachmentSchema)
      .max(MAX_FEED_MEDIA_PER_POST)
      .optional(),
    isPinned: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.body !== undefined ||
      data.visibility !== undefined ||
      data.postedAt !== undefined ||
      (data.removeMediaIds !== undefined && data.removeMediaIds.length > 0) ||
      (data.addMedia !== undefined && data.addMedia.length > 0) ||
      data.isPinned !== undefined,
    "Provide at least one change to save.",
  );

export const toggleFeedReactionSchema = z.object({
  reaction: z.enum(["like", "heart", "care", "laugh", "wow", "sad", "angry"]),
});

export const createFeedCommentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Comment cannot be empty.")
    .max(2000, "Comment must be 2,000 characters or fewer."),
  parentCommentId: z
    .string()
    .uuid("Invalid parent comment ID.")
    .nullable()
    .optional(),
});

export const updateFeedCommentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Comment cannot be empty.")
    .max(2000, "Comment must be 2,000 characters or fewer."),
});

export type PresignFeedMediaInput = z.infer<typeof presignFeedMediaSchema>;
export type FeedMediaAttachmentInput = z.infer<typeof feedMediaAttachmentSchema>;
export type CreateFeedPostInput = z.infer<typeof createFeedPostSchema>;
export type UpdateFeedPostInput = z.infer<typeof updateFeedPostSchema>;
export type ToggleFeedReactionInput = z.infer<typeof toggleFeedReactionSchema>;
export type CreateFeedCommentInput = z.infer<typeof createFeedCommentSchema>;
export type UpdateFeedCommentInput = z.infer<typeof updateFeedCommentSchema>;
