import "server-only";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { UpsertDailyLogInput } from "@/lib/validators/daily-log";

const DAILY_LOG_COLUMNS =
  "id, user_id, log_date, time_in, time_out, break_minutes, rendered_hours, day_status, summary, created_at, updated_at";
const LEGACY_DAILY_LOG_COLUMNS =
  "id, user_id, log_date, time_in, time_out, break_minutes, rendered_hours, summary, created_at, updated_at";

export async function upsertOwnDailyLog(
  userId: string,
  input: UpsertDailyLogInput,
) {
  const supabase = await createServerSupabaseClient();
  const baseRow = {
    user_id: userId,
    log_date: input.logDate,
    time_in: input.timeIn,
    time_out: input.timeOut,
    break_minutes: input.breakMinutes,
    rendered_hours: input.renderedHours,
    summary: input.summary,
  };

  let { data: dailyLog, error } = await supabase
    .from("daily_logs")
    .upsert({ ...baseRow, day_status: input.dayStatus }, { onConflict: "user_id,log_date" })
    .select(DAILY_LOG_COLUMNS)
    .single();

  if (error?.code === "42703") {
    const legacy = await supabase
      .from("daily_logs")
      .upsert(baseRow, { onConflict: "user_id,log_date" })
      .select(LEGACY_DAILY_LOG_COLUMNS)
      .single();
    dailyLog = legacy.data ? { ...legacy.data, day_status: "regular" as const } : null;
    error = legacy.error;
  }

  if (error || !dailyLog) {
    console.error("Failed to save daily log:", error?.message);
    return { ok: false as const, error: "Unable to save daily log right now." };
  }

  return { ok: true as const, dailyLog };
}

export async function deleteOwnDailyLog(userId: string, logDate: string) {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("daily_logs")
    .delete()
    .eq("user_id", userId)
    .eq("log_date", logDate);

  if (error) {
    console.error("Failed to delete daily log:", error.message);
    return { ok: false as const, error: "Unable to delete daily log right now." };
  }

  return { ok: true as const, deletedDate: logDate };
}
