import type { Metadata } from "next";
import Link from "next/link";
import { BrandIcon } from "@/components/layout/brand-mark";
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
        className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-4 py-8"
      >
        <div className="w-full max-w-sm space-y-5 text-center">
          <div className="inline-flex items-center gap-2">
            <BrandIcon />
            <span className="text-[13px] font-semibold tracking-[-0.015em] text-foreground">
              {settings.workspace_name}
            </span>
          </div>

          <div className="space-y-1.5 border-y border-border py-6">
            <h1 className="text-base font-semibold text-foreground">{title}</h1>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {description}
            </p>
          </div>

          <Button asChild variant="outline" size="sm">
            <Link href="/login">Workspace member? Sign in</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div
      data-accent={settings.accent_preset}
      className="min-h-dvh bg-canvas print:min-h-0 print:bg-white"
    >
      <ReadOnlyBanner
        workspaceName={result.workspaceName}
        shareLabel={result.shareLabel}
        scopeTitle={result.scopeTitle}
        dateFrom={result.dateFrom}
        dateTo={result.dateTo}
        expiresAt={result.expiresAt}
      />

      <main className="mx-auto max-w-[1080px] space-y-6 px-4 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-8 sm:py-8">
        <header className="space-y-3 border-b border-border pb-4">
          <div className="space-y-1">
            {result.organizationName ? (
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-primary">
                {result.organizationName}
              </p>
            ) : null}
            <h1 className="text-lg font-semibold tracking-[-0.02em] text-foreground sm:text-xl">
              {result.shareLabel}
            </h1>
            {result.subjectSchoolName ||
            result.subjectProgramSection ||
            result.subjectStudentId ? (
              <p className="text-xs text-muted-foreground">
                {[
                  result.subjectSchoolName,
                  result.subjectProgramSection,
                  result.subjectStudentId ? `ID: ${result.subjectStudentId}` : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            ) : null}
          </div>

          <dl className="flex flex-wrap items-baseline gap-x-6 gap-y-2 text-xs">
            <div className="flex items-baseline gap-1.5">
              <dt className="text-muted-foreground">Scope</dt>
              <dd className="font-medium text-foreground">
                {result.scopeTitle}
              </dd>
            </div>
            <div className="flex items-baseline gap-1.5">
              <dt className="text-muted-foreground">Hours</dt>
              <dd className="font-mono font-medium text-foreground tabular-nums">
                {result.totalRenderedHours.toFixed(1)}h
              </dd>
            </div>
            <div className="flex items-baseline gap-1.5">
              <dt className="text-muted-foreground">Documentation</dt>
              <dd className="font-mono font-medium text-foreground tabular-nums">
                {result.totalPhotos} photo{result.totalPhotos === 1 ? "" : "s"}{" "}
                · {result.days.length}d
              </dd>
            </div>
          </dl>
        </header>

        <SharedGallery
          days={result.days}
          allPhotos={result.allPhotos}
          scopeType={result.scopeType}
          scopeTitle={result.scopeTitle}
          shareLabel={result.shareLabel}
          shareToken={token}
          organizationName={result.organizationName}
          supervisorName={result.supervisorName}
          subjectOjtStartDate={result.subjectOjtStartDate}
          subjectSchoolName={result.subjectSchoolName}
          subjectProgramSection={result.subjectProgramSection}
          subjectAdviserName={result.subjectAdviserName}
        />
      </main>
    </div>
  );
}
