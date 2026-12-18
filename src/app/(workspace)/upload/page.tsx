import type { Metadata } from "next";
import { BatchUploader } from "@/components/upload/batch-uploader";
import { canReviewSubmissions, isInternTrackedRole } from "@/lib/auth/roles";
import {
  enforceProfileModuleAccess,
  requireWorkspaceMember,
} from "@/lib/auth/session";
import { getTodayInManila } from "@/lib/time";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";

export const metadata: Metadata = {
  title: "Upload Photos · IT OJT Documentation",
};

interface UploadPageProps {
  searchParams: Promise<{ date?: string }>;
}

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function parseOptionalDate(raw: string | undefined): string | null {
  if (!raw || !DATE_REGEX.test(raw)) {
    return null;
  }
  const [y, m, d] = raw.split("-").map(Number);
  if (!y || !m || !d) {
    return null;
  }
  const probe = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return probe.getUTCFullYear() === y &&
    probe.getUTCMonth() === m - 1 &&
    probe.getUTCDate() === d
    ? raw
    : null;
}

export default async function UploadPage({ searchParams }: UploadPageProps) {
  const [{ profile }, settings, query] = await Promise.all([
    requireWorkspaceMember(),
    getPublicWorkspaceSettings(),
    searchParams,
  ]);

  enforceProfileModuleAccess(profile, "upload");

  const fallbackDate = parseOptionalDate(query.date);
  const todayManila = getTodayInManila();
  const ojtStartDate = isInternTrackedRole(profile.role)
    ? profile.ojt_start_date
    : null;

  return (
    <BatchUploader
      presetTags={settings.preset_tags}
      fallbackDate={fallbackDate}
      todayManila={todayManila}
      ojtStartDate={ojtStartDate}
      isAdmin={canReviewSubmissions(profile.role)}
    />
  );
}
