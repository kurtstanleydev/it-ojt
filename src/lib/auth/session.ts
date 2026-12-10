import "server-only";
import type { User } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { cache } from "react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database.types";

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

export interface AuthState {
  user: User | null;
  profile: ProfileRow | null;
}

export const getAuthUserAndProfile = cache(async (): Promise<AuthState> => {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { user: null, profile: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  return { user, profile: profile ?? null };
});

export async function requireWorkspaceMember(): Promise<{
  user: User;
  profile: ProfileRow;
}> {
  const { user, profile } = await getAuthUserAndProfile();

  if (!user) {
    redirect("/login");
  }

  if (!profile) {
    redirect("/onboarding");
  }

  return { user, profile };
}

export type ApiAuthResult =
  | { ok: true; user: User; profile: ProfileRow }
  | { ok: false; response: NextResponse };

export async function requireApiWorkspaceMember(): Promise<ApiAuthResult> {
  const { user, profile } = await getAuthUserAndProfile();

  if (!user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      ),
    };
  }

  if (!profile) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Workspace invite verification is required." },
        { status: 403 },
      ),
    };
  }

  return { ok: true, user, profile };
}
