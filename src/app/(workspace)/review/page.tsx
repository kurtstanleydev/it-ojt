import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ReviewQueueClient } from "@/components/review/review-queue-client";
import { canReviewSubmissions } from "@/lib/auth/roles";
import {
  enforceProfileModuleAccess,
  getAuthUserAndProfile,
} from "@/lib/auth/session";
import {
  getReviewQueuePageData,
  type ReviewStatusTab,
} from "@/lib/photos/review-service";

export const metadata: Metadata = {
  title: "Review Queue · IT OJT Documentation",
};

interface ReviewPageProps {
  searchParams: Promise<{ status?: string }>;
}

function parseStatusTab(raw: string | undefined): ReviewStatusTab {
  if (raw === "all" || raw === "rejected" || raw === "approved") {
    return raw;
  }
  return "pending";
}

export default async function ReviewPage({ searchParams }: ReviewPageProps) {
  const [{ user, profile, profileError }, params] = await Promise.all([
    getAuthUserAndProfile(),
    searchParams,
  ]);

  if (!user) {
    redirect("/login");
  }

  if (profileError) {
    throw new Error(
      "Unable to load your workspace profile right now. Please refresh.",
    );
  }

  if (!profile) {
    redirect("/onboarding");
  }

  if (!canReviewSubmissions(profile.role)) {
    redirect("/");
  }

  enforceProfileModuleAccess(profile, "review");

  const activeTab = parseStatusTab(params.status);
  const data = await getReviewQueuePageData(activeTab);

  return <ReviewQueueClient key={activeTab} initialData={data} />;
}
