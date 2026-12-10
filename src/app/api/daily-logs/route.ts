import { NextResponse } from "next/server";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { upsertDailyLogSchema } from "@/lib/validators/daily-log";

export async function PUT(request: Request) {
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

  const parsed = upsertDailyLogSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Invalid daily log.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const { logDate, timeIn, timeOut, breakMinutes, renderedHours, summary } =
    parsed.data;
  const supabase = await createServerSupabaseClient();

  const { data: dailyLog, error } = await supabase
    .from("daily_logs")
    .upsert(
      {
        user_id: auth.user.id,
        log_date: logDate,
        time_in: timeIn,
        time_out: timeOut,
        break_minutes: breakMinutes,
        rendered_hours: renderedHours,
        summary,
      },
      { onConflict: "user_id,log_date" },
    )
    .select("*")
    .single();

  if (error || !dailyLog) {
    console.error("Failed to save daily log:", error?.message);
    return NextResponse.json(
      { error: "Unable to save daily log right now." },
      { status: 500 },
    );
  }

  return NextResponse.json({ dailyLog }, { status: 200 });
}
