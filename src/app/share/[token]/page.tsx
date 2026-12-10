import { Camera, Clock3, ShieldAlert, Users } from "lucide-react";
import type { Metadata } from "next";
import { ReadOnlyBanner } from "@/components/share/read-only-banner";
import { SharedGallery } from "@/components/share/shared-gallery";
import { loadPublicShareView } from "@/lib/share/share-service";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";

export const metadata: Metadata = {
  title: "Shared Documentation · IT OJT Documentation",
  robots: { index: false, follow: false },
};

interface SharePageProps {
  params: Promise<{ token: string }>;
}

export default async function PublicSharePage({ params }: SharePageProps) {
  const { token } = await params;
  const [result, settings] = await Promise.all([
    loadPublicShareView(token),
    getPublicWorkspaceSettings(),
  ]);

  if (result.status !== "ok") {
    const title =
      result.status === "revoked"
        ? "Share link revoked"
        : result.status === "expired"
          ? "Share link expired"
          : "Share link not found";
    const description =
      result.status === "revoked"
        ? "Access to this link has been turned off by the workspace team."
        : result.status === "expired"
          ? "Request a newly generated link from the intern or supervisor."
          : "Check the URL or request a fresh read-only link.";

    return (
      <div
        data-accent={settings.accent_preset}
        className="flex min-h-screen items-center justify-center bg-background px-4"
      >
        <div className="w-full max-w-sm rounded-lg border border-border bg-card p-6 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-secondary text-destructive">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-base font-semibold text-foreground">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      data-accent={settings.accent_preset}
      className="min-h-screen bg-background"
    >
      <ReadOnlyBanner
        workspaceName={result.workspaceName}
        shareLabel={result.shareLabel}
        scopeTitle={result.scopeTitle}
        dateFrom={result.dateFrom}
        dateTo={result.dateTo}
        expiresAt={result.expiresAt}
      />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <section
          aria-label="Shared documentation summary"
          className="grid grid-cols-1 divide-y divide-border rounded-lg border border-border bg-card sm:grid-cols-3 sm:divide-x sm:divide-y-0"
        >
          <div className="p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Users className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Scope
            </p>
            <p className="mt-1 text-base font-semibold text-foreground">
              {result.scopeTitle}
            </p>
          </div>

          <div className="p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Clock3 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Rendered Hours
            </p>
            <p className="mt-1 font-mono text-base font-semibold text-foreground tabular-nums">
              {result.totalRenderedHours.toFixed(2)} hrs
            </p>
          </div>

          <div className="p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Camera className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Documentation
            </p>
            <p className="mt-1 font-mono text-base font-semibold text-foreground tabular-nums">
              {result.totalPhotos} photo{result.totalPhotos === 1 ? "" : "s"}
              <span className="ml-2 text-xs font-normal text-muted-foreground">
                · {result.days.length} day{result.days.length === 1 ? "" : "s"}
              </span>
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
