import { NextResponse } from "next/server";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import { getStorageBucketName } from "@/lib/env";
import { buildAvatarStorageKey } from "@/lib/photos/avatar-resolver";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { presignAvatarSchema } from "@/lib/validators/settings";

export async function POST(request: Request) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const parsed = presignAvatarSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid avatar metadata." },
      { status: 400 },
    );
  }

  const bucket = getStorageBucketName();
  const key = buildAvatarStorageKey(auth.user.id);
  const admin = createAdminSupabaseClient();
  const { data, error } = await admin.storage
    .from(bucket)
    .createSignedUploadUrl(key);

  if (error || !data?.token) {
    console.error("Failed presigning avatar upload:", error?.message);
    return NextResponse.json(
      { error: "Unable to prepare avatar upload right now." },
      { status: 500 },
    );
  }

  return NextResponse.json(
    {
      bucket,
      key,
      token: data.token,
    },
    { status: 200 },
  );
}
