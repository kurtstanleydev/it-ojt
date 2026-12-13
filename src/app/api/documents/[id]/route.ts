import { NextResponse } from "next/server";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import {
  deleteOjtDocumentRecord,
  getSignedDocumentDownloadUrl,
} from "@/lib/documents/document-service";
import { documentIdParamSchema } from "@/lib/validators/documents";

interface DocumentRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: DocumentRouteContext) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  const parsed = documentIdParamSchema.safeParse((await context.params).id);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid document ID." }, { status: 400 });
  }

  const result = await getSignedDocumentDownloadUrl(parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ url: result.url, fileName: result.fileName });
}

export async function DELETE(_request: Request, context: DocumentRouteContext) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  const parsed = documentIdParamSchema.safeParse((await context.params).id);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid document ID." }, { status: 400 });
  }

  const result = await deleteOjtDocumentRecord(parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ deletedId: result.deletedId });
}
