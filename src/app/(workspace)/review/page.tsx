import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ReviewQueueClient } from "@/components/review/review-queue-client";
import {
  getAuthenticatedUser,
  getAuthUserAndProfile,
} from "@/lib/auth/session";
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
  const [user, params] = await Promise.all([
    getAuthenticatedUser(),
    searchParams,
  ]);

  if (!user) {
    redirect("/login");
  }

  const activeTab = parseStatusTab(params.status);
  const [{ profile, profileError }, data] = await Promise.all([
    getAuthUserAndProfile(),
    getReviewQueuePageData(activeTab),
  ]);

  if (profileError) {
    throw new Error(
      "Unable to load your workspace profile right now. Please refresh.",
    );
  }

  if (!profile) {
    redirect("/onboarding");
  }

  if (profile.role !== "admin") {
    redirect("/");
  }

  return <ReviewQueueClient key={activeTab} initialData={data} />;
}
