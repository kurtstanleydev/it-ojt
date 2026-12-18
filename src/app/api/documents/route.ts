import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { canReviewSubmissions } from "@/lib/auth/roles";
import { requireApiWorkspaceModule } from "@/lib/auth/session";
import {
  commitOjtDocumentRecord,
  listOjtDocuments,
} from "@/lib/documents/document-service";
import { commitDocumentSchema } from "@/lib/validators/documents";

export async function GET() {
  const auth = await requireApiWorkspaceModule("reports");
  if (!auth.ok) return auth.response;

  const documents = await listOjtDocuments({
    userId: canReviewSubmissions(auth.profile.role) ? undefined : auth.user.id,
  });
  return NextResponse.json({ documents });
}

export async function POST(request: Request) {
  const auth = await requireApiWorkspaceModule("reports");
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonWithSchema(
    request,
    commitDocumentSchema,
    "Invalid document metadata.",
  );
  if (!parsed.ok) return parsed.response;

  const result = await commitOjtDocumentRecord(
    auth.user.id,
    auth.profile.full_name,
    parsed.data,
  );
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ document: result.document }, { status: 201 });
}
