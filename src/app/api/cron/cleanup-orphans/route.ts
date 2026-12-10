import { NextResponse } from "next/server";
import { verifyPlaintextSecret } from "@/lib/auth/invite";
import { getCronSecret } from "@/lib/env";
import { cleanupOrphanedR2Objects } from "@/lib/photos/orphan-cleanup";

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  const providedSecret = match?.[1] ?? "";

  let expectedSecret: string;
  try {
    expectedSecret = getCronSecret();
  } catch {
    return NextResponse.json(
      { error: "Cron secret is not configured." },
      { status: 500 },
    );
  }

  if (!providedSecret || !verifyPlaintextSecret(providedSecret, expectedSecret)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const summary = await cleanupOrphanedR2Objects(24);
    return NextResponse.json(summary, { status: 200 });
  } catch (error) {
    console.error("Orphan cleanup cron failed:", error);
    return NextResponse.json(
      { error: "Orphan cleanup failed." },
      { status: 500 },
    );
  }
}
