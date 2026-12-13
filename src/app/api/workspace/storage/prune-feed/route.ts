import { NextResponse } from "next/server";
import { z } from "zod";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { requireApiWorkspaceAdmin } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/workspace/audit-log";
import {
  previewPrunableFeedMedia,
  pruneOldFeedMedia,
} from "@/lib/workspace/storage-usage";

const pruneRequestSchema = z.object({
  olderThanDays: z.union([z.literal(30), z.literal(60), z.literal(90)]),
});

export async function GET(request: Request) {
  const auth = await requireApiWorkspaceAdmin();
  if (!auth.ok) return auth.response;

  const raw = Number(new URL(request.url).searchParams.get("days"));
  const days = raw === 30 || raw === 90 ? raw : 60;
  return NextResponse.json(await previewPrunableFeedMedia(days));
}

export async function POST(request: Request) {
  const auth = await requireApiWorkspaceAdmin();
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonWithSchema(request, pruneRequestSchema, "Choose 30, 60, or 90 days.");
  if (!parsed.ok) return parsed.response;

  const result = await pruneOldFeedMedia(parsed.data.olderThanDays);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  await recordAuditLog({
    actorId: auth.user.id,
    actorName: auth.profile.full_name,
    action: "storage.feed_pruned",
    targetType: "storage",
    targetLabel: `Feed photos older than ${parsed.data.olderThanDays}d`,
    metadata: {
      olderThanDays: parsed.data.olderThanDays,
      deletedCount: result.deletedCount,
      freedBytes: result.freedBytes,
    },
  });
  return NextResponse.json(result);
}
