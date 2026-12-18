import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { requireApiWorkspaceModule } from "@/lib/auth/session";
import {
  deleteOwnDailyLog,
  upsertOwnDailyLog,
} from "@/lib/daily-log/daily-log-service";
import {
  deleteDailyLogSchema,
  upsertDailyLogSchema,
} from "@/lib/validators/daily-log";

export async function PUT(request: Request) {
  const auth = await requireApiWorkspaceModule("timeline");
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonWithSchema(request, upsertDailyLogSchema, "Invalid daily log.");
  if (!parsed.ok) return parsed.response;

  const result = await upsertOwnDailyLog(auth.user.id, parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }
  return NextResponse.json({ dailyLog: result.dailyLog });
}

export async function DELETE(request: Request) {
  const auth = await requireApiWorkspaceModule("timeline");
  if (!auth.ok) return auth.response;

  const parsed = deleteDailyLogSchema.safeParse({
    logDate: new URL(request.url).searchParams.get("date") ?? "",
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid YYYY-MM-DD log date." }, { status: 400 });
  }

  const result = await deleteOwnDailyLog(auth.user.id, parsed.data.logDate);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }
  return NextResponse.json({ deletedDate: result.deletedDate });
}
