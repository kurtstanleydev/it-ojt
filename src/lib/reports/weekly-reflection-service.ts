import "server-only";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { UpsertWeeklyReflectionInput } from "@/lib/validators/daily-log";

export interface WeeklyReflectionRecord {
  id: string;
  user_id: string;
  iso_week_start: string;
  key_learnings: string;
  challenges: string;
  next_steps: string;
  updated_at: string;
}

const REFLECTION_COLUMNS =
  "id, user_id, iso_week_start, key_learnings, challenges, next_steps, updated_at" as const;

export async function getWeeklyReflectionForUser(
  userId: string,
  isoWeekStart: string,
): Promise<WeeklyReflectionRecord | null> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("weekly_reflections")
    .select(REFLECTION_COLUMNS)
    .eq("user_id", userId)
    .eq("iso_week_start", isoWeekStart)
    .maybeSingle();

  if (error) {
    if (error.code !== "42P01") {
      console.error("Failed loading weekly reflection:", error.message);
    }
    return null;
  }

  return data ?? null;
}

export async function upsertOwnWeeklyReflection(
  userId: string,
  input: UpsertWeeklyReflectionInput,
): Promise<
  | { ok: true; reflection: WeeklyReflectionRecord }
  | { ok: false; status: 500 | 503; error: string }
> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("weekly_reflections")
    .upsert(
      {
        user_id: userId,
        iso_week_start: input.isoWeekStart,
        key_learnings: input.keyLearnings,
        challenges: input.challenges,
        next_steps: input.nextSteps,
      },
      { onConflict: "user_id,iso_week_start" },
    )
    .select(REFLECTION_COLUMNS)
    .single();

  if (error?.code === "42P01") {
    return {
      ok: false,
      status: 503,
      error: "Weekly reflections are being initialized. Refresh shortly.",
    };
  }

  if (error || !data) {
    console.error("Failed saving weekly reflection:", error?.message);
    return { ok: false, status: 500, error: "Unable to save weekly reflection." };
  }

  return { ok: true, reflection: data };
}

export async function deleteOwnWeeklyReflection(
  userId: string,
  isoWeekStart: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("weekly_reflections")
    .delete()
    .eq("user_id", userId)
    .eq("iso_week_start", isoWeekStart);

  if (error && error.code !== "42P01") {
    console.error("Failed deleting weekly reflection:", error.message);
    return { ok: false, error: "Unable to delete weekly reflection." };
  }

  return { ok: true };
}
