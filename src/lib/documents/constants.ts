import type { OjtDocumentCategory } from "@/types/database.types";

export const OJT_DOCUMENT_CATEGORIES = [
  "dtr",
  "certificate",
  "endorsement",
  "moa",
  "evaluation",
  "other",
] as const;

export const OJT_DOCUMENT_CATEGORY_LABELS: Record<OjtDocumentCategory, string> = {
  dtr: "Signed DTR",
  certificate: "Certificate",
  endorsement: "Endorsement",
  moa: "MOA",
  evaluation: "Evaluation",
  other: "Other",
};

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024; // 10 MB

export interface OjtDocumentItem {
  id: string;
  user_id: string;
  authorName: string;
  title: string;
  category: OjtDocumentCategory;
  file_name: string;
  size_bytes: number;
  created_at: string;
}

export function buildDocumentStorageKey(userId: string, docId: string): string {
  return `docs/${userId}/${docId}.pdf`;
}
