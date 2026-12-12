import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ReviewQueueClient } from "@/components/review/review-queue-client";
import { requireWorkspaceMember } from "@/lib/auth/session";
import { getReviewQueuePageData } from "@/lib/photos/review-service";
import type { PhotoApprovalStatus } from "@/types/database.types";

export const metadata: Metadata = {
  title: "Review Queue · IT OJT Documentation",
};

interface ReviewPageProps {
  searchParams: Promise<{ status?: string }>;
}

function parseStatusTab(raw: string | undefined): PhotoApprovalStatus {
  if (raw === "rejected" || raw === "approved") {
    return raw;
  }
  return "pending";
}

export default async function ReviewPage({ searchParams }: ReviewPageProps) {
  const [{ profile }, params] = await Promise.all([
    requireWorkspaceMember(),
    searchParams,
  ]);

  if (profile.role !== "admin") {
    redirect("/");
  }

  const activeTab = parseStatusTab(params.status);
  const data = await getReviewQueuePageData(activeTab);

  return <ReviewQueueClient key={activeTab} initialData={data} />;
}
