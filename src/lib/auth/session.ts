import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { cache } from "react";
import {
  getDefaultLandingPath,
  hasModuleAccess,
  type WorkspaceModule,
} from "@/lib/auth/modules";
import { canReviewSubmissions } from "@/lib/auth/roles";
import { getCachedSupabaseJwks } from "@/lib/supabase/jwks";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database.types";

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

const PROFILE_COLUMNS =
  "id, full_name, avatar_url, headline, bio, school_name, program_section, student_id, adviser_name, role, enabled_modules, ojt_start_date, required_hours, ui_preferences, created_at" as const;
const NO_MODULES_PROFILE_COLUMNS =
  "id, full_name, avatar_url, headline, bio, school_name, program_section, student_id, adviser_name, role, ojt_start_date, required_hours, ui_preferences, created_at" as const;
const PREV_PROFILE_COLUMNS =
  "id, full_name, avatar_url, headline, bio, role, ojt_start_date, required_hours, ui_preferences, created_at" as const;
const LEGACY_PROFILE_COLUMNS =
  "id, full_name, avatar_url, role, ojt_start_date, required_hours, ui_preferences, created_at" as const;
const MINIMAL_PROFILE_COLUMNS =
  "id, full_name, avatar_url, role, ojt_start_date, required_hours, created_at" as const;

const EMPTY_PRACTICUM_FIELDS = {
  school_name: "",
  program_section: "",
  student_id: "",
  adviser_name: "",
  enabled_modules: null as string[] | null,
} as const;

export interface AuthenticatedUser {
  id: string;
  email: string | null;
  user_metadata: Record<string, unknown>;
}

export interface AuthState {
  user: AuthenticatedUser | null;
  profile: ProfileRow | null;
  profileError: boolean;
}

export const getAuthenticatedUser = cache(
  async (): Promise<AuthenticatedUser | null> => {
    const cookieStore = await cookies();
    const hasSessionCookie = cookieStore
      .getAll()
      .some((cookie) => cookie.name.startsWith("sb-"));
    if (!hasSessionCookie) {
      return null;
    }

    const [supabase, jwks] = await Promise.all([
      createServerSupabaseClient(),
      getCachedSupabaseJwks(),
    ]);
    let claimsData: { claims?: Record<string, unknown> } | null = null;
    let authError: unknown = null;
    try {
      const res = await supabase.auth.getClaims(
        undefined,
        jwks ? { jwks } : undefined,
      );
      claimsData = res.data;
      authError = res.error;
    } catch (err) {
      console.error("Failed verifying auth claims:", err);
      return null;
    }

    const claims = claimsData?.claims;
    if (authError || !claims || typeof claims.sub !== "string" || !claims.sub) {
      return null;
    }

    return {
      id: claims.sub,
      email: typeof claims.email === "string" ? claims.email : null,
      user_metadata:
        claims.user_metadata && typeof claims.user_metadata === "object"
          ? (claims.user_metadata as Record<string, unknown>)
          : {},
    };
  },
);

export const getAuthUserAndProfile = cache(async (): Promise<AuthState> => {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { user: null, profile: null, profileError: false };
  }

  const supabase = await createServerSupabaseClient();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", user.id)
    .maybeSingle();

  if (error?.code === "42703") {
    // Graceful fallback if enabled_modules, practicum, headline/bio, or ui_preferences migrations are not yet applied.
    const { data: noModProfile, error: noModError } = await supabase
      .from("profiles")
      .select(NO_MODULES_PROFILE_COLUMNS)
      .eq("id", user.id)
      .maybeSingle();

    if (!noModError) {
      return {
        user,
        profile: noModProfile
          ? { ...noModProfile, enabled_modules: null }
          : null,
        profileError: false,
      };
    }

    if (noModError.code !== "42703") {
      console.error("Failed to load user profile:", noModError.message);
      return { user, profile: null, profileError: true };
    }

    const { data: prevProfile, error: prevError } = await supabase
      .from("profiles")
      .select(PREV_PROFILE_COLUMNS)
      .eq("id", user.id)
      .maybeSingle();

    if (!prevError) {
      return {
        user,
        profile: prevProfile
          ? { ...prevProfile, ...EMPTY_PRACTICUM_FIELDS }
          : null,
        profileError: false,
      };
    }

    if (prevError.code !== "42703") {
      console.error("Failed to load user profile:", prevError.message);
      return { user, profile: null, profileError: true };
    }

    const { data: legacyProfile, error: legacyError } = await supabase
      .from("profiles")
      .select(LEGACY_PROFILE_COLUMNS)
      .eq("id", user.id)
      .maybeSingle();

    if (legacyError?.code === "42703") {
      const { data: minimalProfile, error: minimalError } = await supabase
        .from("profiles")
        .select(MINIMAL_PROFILE_COLUMNS)
        .eq("id", user.id)
        .maybeSingle();

      if (minimalError) {
        console.error("Failed to load user profile:", minimalError.message);
        return { user, profile: null, profileError: true };
      }

      return {
        user,
        profile: minimalProfile
          ? {
              ...minimalProfile,
              headline: "",
              bio: "",
              ...EMPTY_PRACTICUM_FIELDS,
              ui_preferences: {},
            }
          : null,
        profileError: false,
      };
    }

    if (legacyError) {
      console.error("Failed to load user profile:", legacyError.message);
      return { user, profile: null, profileError: true };
    }

    return {
      user,
      profile: legacyProfile
        ? { ...legacyProfile, headline: "", bio: "", ...EMPTY_PRACTICUM_FIELDS }
        : null,
      profileError: false,
    };
  }

  if (error) {
    console.error("Failed to load user profile:", error.message);
    return { user, profile: null, profileError: true };
  }

  return { user, profile: profile ?? null, profileError: false };
});

export async function requireWorkspaceMember(): Promise<{
  user: AuthenticatedUser;
  profile: ProfileRow;
}> {
  const { user, profile, profileError } = await getAuthUserAndProfile();

  if (!user) {
    redirect("/login");
  }

  if (profileError) {
    throw new Error("Unable to load your workspace profile right now. Please refresh.");
  }

  if (!profile) {
    redirect("/onboarding");
  }

  return { user, profile };
}

export type ApiAuthResult =
  | { ok: true; user: AuthenticatedUser; profile: ProfileRow }
  | { ok: false; response: NextResponse };

export async function requireApiWorkspaceMember(): Promise<ApiAuthResult> {
  const { user, profile, profileError } = await getAuthUserAndProfile();

  if (!user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      ),
    };
  }

  if (profileError) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Temporary database error while verifying membership." },
        { status: 503 },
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

export async function requireApiWorkspaceAdmin(): Promise<ApiAuthResult> {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) {
    return auth;
  }
  if (auth.profile.role !== "admin") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Admin permissions are required for this action." },
        { status: 403 },
      ),
    };
  }
  return auth;
}

export async function requireApiWorkspaceReviewer(): Promise<ApiAuthResult> {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) {
    return auth;
  }
  if (!canReviewSubmissions(auth.profile.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            "Reviewer permissions (admin or mentor) are required for this action.",
        },
        { status: 403 },
      ),
    };
  }
  return auth;
}

export function enforceProfileModuleAccess(
  profile: Pick<ProfileRow, "role" | "enabled_modules">,
  mod: WorkspaceModule,
): void {
  if (!hasModuleAccess(profile.role, profile.enabled_modules, mod)) {
    redirect(getDefaultLandingPath(profile.role, profile.enabled_modules));
  }
}

export async function requireApiWorkspaceModule(
  mod: WorkspaceModule,
): Promise<ApiAuthResult> {
  return requireApiWorkspaceAnyModule([mod]);
}

export async function requireApiWorkspaceAnyModule(
  modules: readonly WorkspaceModule[],
): Promise<ApiAuthResult> {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) {
    return auth;
  }
  const allowed = modules.some((mod) =>
    hasModuleAccess(auth.profile.role, auth.profile.enabled_modules, mod),
  );
  if (!allowed) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "You do not have access to this workspace module." },
        { status: 403 },
      ),
    };
  }
  return auth;
}
