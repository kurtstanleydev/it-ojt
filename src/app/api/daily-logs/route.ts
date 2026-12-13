import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { upsertDailyLogSchema } from "@/lib/validators/daily-log";

const DAILY_LOG_COLUMNS =
  "id, user_id, log_date, time_in, time_out, break_minutes, rendered_hours, summary, created_at, updated_at";

export async function PUT(request: Request) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonWithSchema(
    request,
    upsertDailyLogSchema,
    "Invalid daily log.",
  );
  if (!parsed.ok) return parsed.response;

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
    .select(DAILY_LOG_COLUMNS)
    .single();

  if (error || !dailyLog) {
    console.error("Failed to save daily log:", error?.message);
    return NextResponse.json(
      { error: "Unable to save daily log right now." },
      { status: 500 },
    );
  }

  return NextResponse.json({ dailyLog });
}
