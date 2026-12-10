import type { Metadata } from "next";
import { BatchUploader } from "@/components/upload/batch-uploader";
import { requireWorkspaceMember } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Upload Photos · IT OJT Documentation",
};

export default async function UploadPage() {
  await requireWorkspaceMember();

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Upload documentation photos
        </h1>
        <p className="text-sm text-muted-foreground">
          Add multiple photos from your shift, review detected dates and hours,
          and attach captions or task tags.
        </p>
      </div>

      <BatchUploader />
    </div>
  );
}
