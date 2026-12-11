import { Camera, Clock3, ShieldAlert, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "@/components/layout/brand-mark";
import { ReadOnlyBanner } from "@/components/share/read-only-banner";
import { SharedGallery } from "@/components/share/shared-gallery";
import { Button } from "@/components/ui/button";
import { loadPublicShareView } from "@/lib/share/share-service";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";

export const dynamic = "force-dynamic";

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
          : result.status === "error"
            ? "Temporarily unavailable"
            : "Share link not found";
    const description =
      result.status === "revoked"
        ? "Access to this link has been turned off by the workspace team."
        : result.status === "expired"
          ? "Request a newly generated link from the intern or supervisor."
          : result.status === "error"
            ? "Could not load this shared documentation right now. Refresh in a moment to try again."
            : "Check the URL or request a fresh read-only link.";

    return (
      <div
        data-accent={settings.accent_preset}
        className="flex min-h-dvh flex-col items-center justify-center bg-sidebar px-4 py-8"
      >
        <div className="mb-6 flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
            <BrandMark className="h-[18px] w-[18px]" />
          </span>
          <span className="text-sm font-semibold tracking-[-0.015em] text-foreground">
            {settings.workspace_name}
          </span>
        </div>
        <div className="surface-card w-full max-w-sm p-6 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-base font-semibold text-foreground">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
          <div className="mt-5 border-t border-border/80 pt-4">
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href="/login">Workspace member? Sign in</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-accent={settings.accent_preset}
      className="min-h-dvh bg-background print:min-h-0 print:bg-white"
    >
      <ReadOnlyBanner
        workspaceName={result.workspaceName}
        shareLabel={result.shareLabel}
        scopeTitle={result.scopeTitle}
        dateFrom={result.dateFrom}
        dateTo={result.dateTo}
        expiresAt={result.expiresAt}
      />

      <main className="page-enter mx-auto max-w-5xl space-y-5 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:space-y-6 sm:px-6 sm:py-8">
        <h1 className="sr-only">{result.shareLabel}</h1>
        <section
          aria-label="Shared documentation summary"
          className="surface-card grid grid-cols-2 divide-border/80 sm:grid-cols-3 sm:divide-x"
        >
          <div className="col-span-2 flex items-center justify-between gap-2 border-b border-border/80 px-4 py-2.5 sm:col-span-1 sm:block sm:border-b-0 sm:p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Users className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Scope
            </p>
            <p className="truncate text-sm font-semibold text-foreground sm:mt-1 sm:text-base">
              {result.scopeTitle}
            </p>
          </div>

          <div className="border-r border-border/80 px-4 py-3 sm:border-r-0 sm:p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Clock3 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Hours
            </p>
            <p className="mt-0.5 font-mono text-base font-semibold text-foreground tabular-nums sm:mt-1">
              {result.totalRenderedHours.toFixed(1)} hrs
            </p>
          </div>

          <div className="px-4 py-3 sm:p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Camera className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Photos
            </p>
            <p className="mt-0.5 font-mono text-base font-semibold text-foreground tabular-nums sm:mt-1">
              {result.totalPhotos}
              <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                · {result.days.length}d
              </span>
            </p>
          </div>
        </section>

        <SharedGallery
          days={result.days}
          allPhotos={result.allPhotos}
          scopeType={result.scopeType}
          shareToken={token}
        />
      </main>
    </div>
  );
}
