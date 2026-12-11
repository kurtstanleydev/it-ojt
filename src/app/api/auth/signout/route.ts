import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST() {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });

  if (error) {
    console.error("Failed to sign out:", error.message);
    return NextResponse.json(
      { error: "Unable to sign out cleanly. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
