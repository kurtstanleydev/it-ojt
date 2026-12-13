import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import { presignDocumentUpload } from "@/lib/documents/document-service";
import { presignDocumentSchema } from "@/lib/validators/documents";

export async function POST(request: Request) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonWithSchema(
    request,
    presignDocumentSchema,
    "Invalid document upload.",
  );
  if (!parsed.ok) return parsed.response;

  const result = await presignDocumentUpload(auth.user.id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json(result);
}
