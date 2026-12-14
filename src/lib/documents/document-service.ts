import "server-only";
import { randomUUID } from "node:crypto";
import {
  buildDocumentStorageKey,
  type OjtDocumentItem,
} from "@/lib/documents/constants";
import { deleteBucketObjects } from "@/lib/r2/delete";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getWorkspaceMembers } from "@/lib/timeline/queries";
import type { CommitDocumentInput } from "@/lib/validators/documents";
import {
  DOCS_STORAGE_BUCKET,
  invalidateStorageUsageCache,
} from "@/lib/workspace/storage-usage";

const DOC_COLUMNS =
  "id, user_id, storage_key, title, category, file_name, size_bytes, mime_type, created_at" as const;

export async function listOjtDocuments(params: {
  userId?: string;
}): Promise<OjtDocumentItem[]> {
  const supabase = await createServerSupabaseClient();
  let query = supabase
    .from("ojt_documents")
    .select(DOC_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(100);

  if (params.userId) {
    query = query.eq("user_id", params.userId);
  }

  const [docsRes, members] = await Promise.all([query, getWorkspaceMembers()]);
  if (docsRes.error) {
    if (docsRes.error.code !== "42P01") {
      console.error("Failed listing OJT documents:", docsRes.error.message);
    }
    return [];
  }

  const nameById = new Map(members.map((m) => [m.id, m.full_name]));
  return (docsRes.data ?? []).map((row) => ({
    id: row.id,
    user_id: row.user_id,
    authorName: nameById.get(row.user_id) ?? "Intern",
    title: row.title,
    category: row.category,
    file_name: row.file_name,
    size_bytes: Number(row.size_bytes),
    created_at: row.created_at,
  }));
}

export async function presignDocumentUpload(userId: string): Promise<
  | {
      ok: true;
      bucket: string;
      storageKey: string;
      uploadToken: string;
    }
  | { ok: false; status: 500; error: string }
> {
  const docId = randomUUID();
  const storageKey = buildDocumentStorageKey(userId, docId);
  const admin = createAdminSupabaseClient();

  const { data, error } = await admin.storage
    .from(DOCS_STORAGE_BUCKET)
    .createSignedUploadUrl(storageKey);

  if (error || !data) {
    console.error("Failed presigning PDF upload:", error?.message);
    return {
      ok: false,
      status: 500,
      error: "Unable to prepare document upload right now.",
    };
  }

  return {
    ok: true,
    bucket: DOCS_STORAGE_BUCKET,
    storageKey,
    uploadToken: data.token,
  };
}

export async function commitOjtDocumentRecord(
  userId: string,
  authorName: string,
  input: CommitDocumentInput,
): Promise<
  | { ok: true; document: OjtDocumentItem }
  | { ok: false; status: 400 | 500 | 503; error: string }
> {
  const expectedPrefix = `docs/${userId}/`;
  if (!input.storageKey.startsWith(expectedPrefix) || !input.storageKey.endsWith(".pdf")) {
    return { ok: false, status: 400, error: "Invalid document storage key." };
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("ojt_documents")
    .insert({
      user_id: userId,
      storage_key: input.storageKey,
      title: input.title,
      category: input.category,
      file_name: input.fileName,
      size_bytes: input.sizeBytes,
      mime_type: "application/pdf",
    })
    .select(DOC_COLUMNS)
    .single();

  if (error || !data) {
    await deleteBucketObjects(DOCS_STORAGE_BUCKET, [input.storageKey]).catch(
      () => undefined,
    );
    if (error?.code === "42P01") {
      return {
        ok: false,
        status: 503,
        error: "Document vault is initializing. Please try again shortly.",
      };
    }
    console.error("Failed committing OJT document:", error?.message);
    return { ok: false, status: 500, error: "Unable to save document record." };
  }

  invalidateStorageUsageCache();
  return {
    ok: true,
    document: {
      id: data.id,
      user_id: data.user_id,
      authorName,
      title: data.title,
      category: data.category,
      file_name: data.file_name,
      size_bytes: Number(data.size_bytes),
      created_at: data.created_at,
    },
  };
}

export async function getSignedDocumentDownloadUrl(
  documentId: string,
): Promise<
  | { ok: true; url: string; fileName: string }
  | { ok: false; status: 404 | 500; error: string }
> {
  // Use RLS-scoped user client so only owner or admin can resolve storage_key.
  const supabase = await createServerSupabaseClient();
  const { data: doc, error } = await supabase
    .from("ojt_documents")
    .select("storage_key, file_name")
    .eq("id", documentId)
    .maybeSingle();

  if (error) {
    console.error("Failed loading document for signing:", error.message);
    return { ok: false, status: 500, error: "Unable to access document." };
  }
  if (!doc) {
    return { ok: false, status: 404, error: "Document not found." };
  }

  const admin = createAdminSupabaseClient();
  const { data: signed, error: signErr } = await admin.storage
    .from(DOCS_STORAGE_BUCKET)
    .createSignedUrl(doc.storage_key, 3600);

  if (signErr || !signed?.signedUrl) {
    console.error("Failed signing PDF read URL:", signErr?.message);
    return { ok: false, status: 500, error: "Unable to generate download link." };
  }

  return { ok: true, url: signed.signedUrl, fileName: doc.file_name };
}

export async function deleteOjtDocumentRecord(
  documentId: string,
): Promise<
  | { ok: true; deletedId: string }
  | { ok: false; status: 404 | 500; error: string }
> {
  const supabase = await createServerSupabaseClient();
  const { data: deleted, error } = await supabase
    .from("ojt_documents")
    .delete()
    .eq("id", documentId)
    .select("id, storage_key")
    .maybeSingle();

  if (error) {
    console.error("Failed deleting document row:", error.message);
    return { ok: false, status: 500, error: "Unable to delete document." };
  }
  if (!deleted) {
    return { ok: false, status: 404, error: "Document not found." };
  }

  await deleteBucketObjects(DOCS_STORAGE_BUCKET, [deleted.storage_key]).catch(
    (err) => console.error("Failed deleting PDF storage object:", err),
  );
  invalidateStorageUsageCache();
  return { ok: true, deletedId: deleted.id };
}
