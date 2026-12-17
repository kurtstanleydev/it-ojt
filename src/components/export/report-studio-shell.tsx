"use client";

import { AlertCircle, BookOpen, FileText } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { OjtDocumentsCard } from "@/components/export/ojt-documents-card";
import {
  ReportControls,
  type ReportControlsProps,
} from "@/components/export/report-controls";
import {
  ReportExportActions,
  type ReportExportActionsProps,
} from "@/components/export/report-export-actions";
import { ReportMobileDashboard } from "@/components/export/report-mobile-dashboard";
import { ReportPreviewShell } from "@/components/export/report-preview-shell";
import { WeeklyReflectionEditor } from "@/components/export/weekly-reflection-editor";
import { MobileSheet } from "@/components/ui/mobile-sheet";
import type { OjtDocumentItem } from "@/lib/documents/constants";
import type { OjtProgressSummary } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";

interface ReportStudioShellProps {
  controls: ReportControlsProps;
  exports: ReportExportActionsProps;
  periodTitle: string;
  subjectName: string;
  showAuthorColumn: boolean;
  periodRenderedHours: number;
  loggedDaysCount: number;
  loggedEntriesCount: number;
  totalPhotos: number;
  pendingPhotosCount?: number;
  rangeClamped?: boolean;
  canReview?: boolean;
  progress: OjtProgressSummary;
  reflectionConfig: {
    key: string;
    isoWeekStart: string;
    weekLabel: string;
    initialKeyLearnings: string;
    initialChallenges: string;
    initialNextSteps: string;
  } | null;
  documentsConfig: {
    key: string;
    initialDocuments: OjtDocumentItem[];
    currentUserId: string;
    isAdmin: boolean;
    canViewAll?: boolean;
  };
  children: ReactNode;
}

export function ReportStudioShell({
  controls,
  exports: exportProps,
  periodTitle,
  subjectName,
  showAuthorColumn,
  periodRenderedHours,
  loggedDaysCount,
  loggedEntriesCount,
  totalPhotos,
  pendingPhotosCount = 0,
  rangeClamped = false,
  canReview = false,
  progress,
  reflectionConfig,
  documentsConfig,
  children,
}: ReportStudioShellProps) {
  const [reflectionOpen, setReflectionOpen] = useState(false);
  const [documentsOpen, setDocumentsOpen] = useState(false);

  const initialHasReflection = Boolean(
    reflectionConfig &&
      (reflectionConfig.initialKeyLearnings.trim() ||
        reflectionConfig.initialChallenges.trim() ||
        reflectionConfig.initialNextSteps.trim()),
  );
  const [reflectionSavedKey, setReflectionSavedKey] = useState<{
    key: string;
    hasContent: boolean;
  } | null>(null);
  const hasReflection =
    reflectionConfig && reflectionSavedKey?.key === reflectionConfig.key
      ? reflectionSavedKey.hasContent
      : initialHasReflection;

  const [docCountState, setDocCountState] = useState<{
    key: string;
    count: number;
  } | null>(null);
  const documentsCount =
    docCountState?.key === documentsConfig.key
      ? docCountState.count
      : documentsConfig.initialDocuments.length;

  return (
    <div className="w-full space-y-3.5 sm:space-y-4">
      <div className="no-print flex flex-col gap-3">
        {/* Desktop Editorial Masthead + Drawer Triggers + Export Actions */}
        <header className="hidden flex-wrap items-center justify-between gap-3 sm:flex">
          <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-foreground">
            Reports
          </h1>

          <div className="flex flex-wrap items-center gap-1.5">
            {reflectionConfig ? (
              <button
                type="button"
                onClick={() => setReflectionOpen(true)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  hasReflection
                    ? "border-primary/35 bg-accent-soft text-primary"
                    : "border-border bg-surface text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle",
                )}
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reflection</span>
                {hasReflection ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
                ) : null}
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => setDocumentsOpen(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle"
            >
              <FileText className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              <span>PDF Vault</span>
              <span className="rounded-full bg-subtle px-1.5 py-0.5 font-mono text-[10.5px] leading-none text-muted-foreground tabular-nums">
                {documentsCount}
              </span>
            </button>

            <span
              aria-hidden="true"
              className="mx-1 hidden h-4 w-px bg-border md:inline-block"
            />

            <ReportExportActions {...exportProps} />
          </div>
        </header>

        {/* Hairline Filter & Period Strip */}
        <ReportControls {...controls} />

        {/* Soft Gate Notices (unapproved photos / clamped range) */}
        {pendingPhotosCount > 0 || rangeClamped ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/8 px-3.5 py-2 text-xs text-amber-800 dark:text-amber-300">
            <span className="inline-flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {pendingPhotosCount > 0
                  ? `${pendingPhotosCount} pending ${pendingPhotosCount === 1 ? "photo" : "photos"} in this period ${pendingPhotosCount === 1 ? "is" : "are"} excluded from official exports until approved.`
                  : null}
                {pendingPhotosCount > 0 && rangeClamped ? " · " : null}
                {rangeClamped ? "Date range capped at 366 days." : null}
              </span>
            </span>
            {pendingPhotosCount > 0 ? (
              <Link
                href={canReview ? "/review?status=pending" : "/"}
                className="shrink-0 font-medium underline underline-offset-4 hover:opacity-80"
              >
                {canReview ? "Review queue" : "View timeline"}
              </Link>
            ) : null}
          </div>
        ) : null}

        {/* Mobile Action-First KPI Card + Utility Drawer Tiles */}
        <ReportMobileDashboard
          periodTitle={periodTitle}
          periodLabel={controls.periodLabel}
          subjectName={subjectName}
          showAuthorColumn={showAuthorColumn}
          periodRenderedHours={periodRenderedHours}
          loggedDaysCount={loggedDaysCount}
          loggedEntriesCount={loggedEntriesCount}
          totalPhotos={totalPhotos}
          progress={progress}
          zipPhotos={exportProps.zipPhotos}
          zipFilename={exportProps.zipFilename}
          ojtStartDate={exportProps.ojtStartDate}
          csvRows={exportProps.csvRows}
          csvFilename={exportProps.csvFilename}
          canEditReflection={Boolean(reflectionConfig)}
          hasReflection={hasReflection}
          documentsCount={documentsCount}
          onOpenReflection={() => setReflectionOpen(true)}
          onOpenDocuments={() => setDocumentsOpen(true)}
        />
      </div>

      {/* Centered A4 Print Desk */}
      <ReportPreviewShell
        showPaceRibbon={!showAuthorColumn}
        progress={progress}
        periodRenderedHours={periodRenderedHours}
        totalPhotos={totalPhotos}
      >
        {children}
      </ReportPreviewShell>

      {/* Slide-Over / Modal Sheet: Weekly Reflection */}
      {reflectionConfig ? (
        <MobileSheet
          open={reflectionOpen}
          onClose={() => setReflectionOpen(false)}
          title="Weekly Reflection"
          subtitle={reflectionConfig.weekLabel}
          maxWidthClass="sm:max-w-[540px]"
          keepMounted
        >
          <WeeklyReflectionEditor
            key={reflectionConfig.key}
            isoWeekStart={reflectionConfig.isoWeekStart}
            weekLabel={reflectionConfig.weekLabel}
            initialKeyLearnings={reflectionConfig.initialKeyLearnings}
            initialChallenges={reflectionConfig.initialChallenges}
            initialNextSteps={reflectionConfig.initialNextSteps}
            embedded
            onSavedChange={(hasContent) =>
              setReflectionSavedKey({ key: reflectionConfig.key, hasContent })
            }
          />
        </MobileSheet>
      ) : null}

      {/* Slide-Over / Modal Sheet: PDF Vault */}
      <MobileSheet
        open={documentsOpen}
        onClose={() => setDocumentsOpen(false)}
        title="OJT Documents (PDF)"
        subtitle={`${documentsCount} ${documentsCount === 1 ? "file" : "files"} stored`}
        maxWidthClass="sm:max-w-[560px]"
        keepMounted
      >
        <OjtDocumentsCard
          key={documentsConfig.key}
          initialDocuments={documentsConfig.initialDocuments}
          currentUserId={documentsConfig.currentUserId}
          isAdmin={documentsConfig.isAdmin}
          canViewAll={documentsConfig.canViewAll}
          embedded
          onCountChange={(count) =>
            setDocCountState({ key: documentsConfig.key, count })
          }
        />
      </MobileSheet>
    </div>
  );
}
