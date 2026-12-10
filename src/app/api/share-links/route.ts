import { NextResponse } from "next/server";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import {
  createShareLinkRecord,
  listManageableShareLinks,
} from "@/lib/share/share-service";
import { createShareLinkSchema } from "@/lib/validators/settings";

export async function GET() {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) {
    return auth.response;
  }

  const links = await listManageableShareLinks();
  return NextResponse.json({ shareLinks: links }, { status: 200 });
}

export async function POST(request: Request) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) {
    return auth.response;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const parsed = createShareLinkSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue =
      parsed.error.issues[0]?.message ?? "Invalid share link settings.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const result = await createShareLinkRecord(
    auth.user.id,
    auth.profile.role === "admin",
    parsed.data,
  );
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json(
    {
      shareLink: result.shareLink,
      sharePath: `/share/${result.plaintextToken}`,
    },
    { status: 201 },
  );
}
