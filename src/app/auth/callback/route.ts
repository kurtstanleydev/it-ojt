import { NextResponse, type NextRequest } from "next/server";
import { resolveAuthCallbackRedirect } from "@/lib/auth/callback-service";

export async function GET(request: NextRequest) {
  const destination = await resolveAuthCallbackRedirect(request);
  return NextResponse.redirect(destination);
}
