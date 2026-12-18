import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { requireApiWorkspaceModule } from "@/lib/auth/session";
import {
  deleteOwnWeeklyReflection,
  upsertOwnWeeklyReflection,
} from "@/lib/reports/weekly-reflection-service";
import {
  deleteWeeklyReflectionSchema,
  upsertWeeklyReflectionSchema,
} from "@/lib/validators/daily-log";

export async function PUT(request: Request) {
  const auth = await requireApiWorkspaceModule("reports");
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonWithSchema(
    request,
    upsertWeeklyReflectionSchema,
    "Invalid weekly reflection.",
  );
  if (!parsed.ok) return parsed.response;

  const result = await upsertOwnWeeklyReflection(auth.user.id, parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ reflection: result.reflection });
}

export async function DELETE(request: Request) {
  const auth = await requireApiWorkspaceModule("reports");
  if (!auth.ok) return auth.response;

  const parsed = deleteWeeklyReflectionSchema.safeParse({
    isoWeekStart: new URL(request.url).searchParams.get("week") ?? "",
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid week date." }, { status: 400 });
  }

  const result = await deleteOwnWeeklyReflection(auth.user.id, parsed.data.isoWeekStart);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }
  return NextResponse.json({ deletedWeek: parsed.data.isoWeekStart });
}
