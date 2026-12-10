import type { Metadata } from "next";
import { BatchUploader } from "@/components/upload/batch-uploader";
import { requireWorkspaceMember } from "@/lib/auth/session";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";

export const metadata: Metadata = {
  title: "Upload Photos · IT OJT Documentation",
};

export default async function UploadPage() {
  const [, settings] = await Promise.all([
    requireWorkspaceMember(),
    getPublicWorkspaceSettings(),
  ]);

  return <BatchUploader presetTags={settings.preset_tags} />;
}
