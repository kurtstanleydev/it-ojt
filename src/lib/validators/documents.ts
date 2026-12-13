import { z } from "zod";
import {
  MAX_DOCUMENT_BYTES,
  OJT_DOCUMENT_CATEGORIES,
} from "@/lib/documents/constants";

export const presignDocumentSchema = z.object({
  fileName: z
    .string()
    .trim()
    .min(1, "Select a PDF file.")
    .max(180, "File name must be 180 characters or fewer."),
  sizeBytes: z
    .number()
    .int()
    .min(1, "Document file cannot be empty.")
    .max(MAX_DOCUMENT_BYTES, "PDF must be 10 MB or smaller."),
  mimeType: z.literal("application/pdf", {
    errorMap: () => ({ message: "Only PDF documents are supported." }),
  }),
});

export const commitDocumentSchema = z.object({
  storageKey: z.string().trim().min(1).max(256),
  title: z
    .string()
    .trim()
    .min(1, "Enter a document title.")
    .max(120, "Title must be 120 characters or fewer."),
  category: z.enum(OJT_DOCUMENT_CATEGORIES).default("other"),
  fileName: z.string().trim().min(1).max(180),
  sizeBytes: z.number().int().min(1).max(MAX_DOCUMENT_BYTES),
  mimeType: z.literal("application/pdf").default("application/pdf"),
});

export const documentIdParamSchema = z.string().uuid("Invalid document ID.");

export type PresignDocumentInput = z.infer<typeof presignDocumentSchema>;
export type CommitDocumentInput = z.infer<typeof commitDocumentSchema>;
