import { Camera, Clock3, ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import { ReadOnlyBanner } from "@/components/share/read-only-banner";
import { SharedGallery } from "@/components/share/shared-gallery";
import { loadPublicShareView } from "@/lib/share/share-service";

export const metadata: Metadata = {
  title: "Shared Documentation · IT OJT Documentation",
  robots: { index: false, follow: false },
};

interface SharePageProps {
  params: Promise<{ token: string }>;
}

export default async function PublicSharePage({ params }: SharePageProps) {
  const { token } = await params;
  const result = await loadPublicShareView(token);

  if (result.status !== "ok") {
    const title =
      result.status === "revoked"
        ? "This share link was revoked"
        : result.status === "expired"
          ? "This share link has expired"
          : "Share link not found";
    const description =
      result.status === "revoked"
        ? "Access to this OJT documentation link has been turned off by the team."
        : result.status === "expired"
          ? "Ask the intern or team admin for a newly generated share link."
          : "Double-check the URL or request a fresh read-only link from the OJT team.";

    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="max-w-md rounded-lg border border-border bg-card p-6 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-secondary text-destructive">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-lg font-semibold text-foreground">{title}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <ReadOnlyBanner
        workspaceName={result.workspaceName}
        shareLabel={result.shareLabel}
        scopeTitle={result.scopeTitle}
        dateFrom={result.dateFrom}
        dateTo={result.dateTo}
      />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <section className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">Scope</p>
            <p className="mt-1 text-base font-semibold text-foreground">
              {result.scopeTitle}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Clock3 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Rendered Hours in View
            </p>
            <p className="mt-1 font-mono text-base font-semibold text-foreground tabular-nums">
              {result.totalRenderedHours.toFixed(2)} hrs
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Camera className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Documentation Photos
            </p>
            <p className="mt-1 font-mono text-base font-semibold text-foreground tabular-nums">
              {result.totalPhotos}
            </p>
          </div>
        </section>

        <SharedGallery
          days={result.days}
          allPhotos={result.allPhotos}
          scopeType={result.scopeType}
        />
      </main>
    </div>
  );
}
