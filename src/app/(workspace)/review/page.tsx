import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ReviewQueueClient } from "@/components/review/review-queue-client";
import { canReviewSubmissions } from "@/lib/auth/roles";
import {
  getAuthenticatedUser,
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
  const [user, params] = await Promise.all([
    getAuthenticatedUser(),
    searchParams,
  ]);

  if (!user) {
    redirect("/login");
  }

  const activeTab = parseStatusTab(params.status);
  const { profile, profileError } = await getAuthUserAndProfile();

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

  const data = await getReviewQueuePageData(activeTab);

  return <ReviewQueueClient key={activeTab} initialData={data} />;
}
