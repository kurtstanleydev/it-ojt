import { NextResponse } from "next/server";
import { completeInviteOnboarding } from "@/lib/auth/onboarding-service";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { verifyInviteSchema } from "@/lib/validators/auth";

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Please sign in before entering an invite code." },
      { status: 401 },
    );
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

  const parsed = verifyInviteSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Invalid form input.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const result = await completeInviteOnboarding(user, parsed.data);
  if ("error" in result) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json(
    { alreadyMember: result.alreadyMember, profile: result.profile },
    { status: result.status },
  );
}
