"use client";

import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  FolderArchive,
  Loader2,
  Printer,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  prepareReportImagesForPrint,
  useZipPhotoDownload,
} from "@/components/export/use-zip-download";
import { Button } from "@/components/ui/button";
import { MobileSheet } from "@/components/ui/mobile-sheet";
import {
  buildDtrCsv,
  downloadCsvFile,
  type CsvDtrRow,
} from "@/lib/media/csv-export";
import type { ZipPhotoDescriptor } from "@/lib/media/zip-builder";
import type { OjtProgressSummary } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";

export interface ReportMobileDashboardProps {
  periodTitle: string;
  periodLabel: string;
  subjectName: string;
  showAuthorColumn: boolean;
  periodRenderedHours: number;
  loggedDaysCount: number;
  loggedEntriesCount: number;
  totalPhotos: number;
  progress: OjtProgressSummary;
  zipPhotos: ZipPhotoDescriptor[];
  zipFilename: string;
  ojtStartDate: string | null;
  csvRows: CsvDtrRow[];
  csvFilename: string;
  canEditReflection: boolean;
  hasReflection: boolean;
  documentsCount: number;
  onOpenReflection: () => void;
  onOpenDocuments: () => void;
}

export function ReportMobileDashboard({
  periodTitle,
  periodLabel,
  subjectName,
  showAuthorColumn,
  periodRenderedHours,
  loggedDaysCount,
  loggedEntriesCount,
  totalPhotos,
  progress,
  zipPhotos,
  zipFilename,
  ojtStartDate,
  csvRows,
  csvFilename,
  canEditReflection,
  hasReflection,
  documentsCount,
  onOpenReflection,
  onOpenDocuments,
}: ReportMobileDashboardProps) {
  const [exportSheetOpen, setExportSheetOpen] = useState(false);
  const [csvDone, setCsvDone] = useState(false);
  const csvTimerRef = useRef<number | null>(null);
  const {
    isDownloading: isDownloadingZip,
    progress: zipProgress,
    errorMessage: zipError,
    startDownload: handleDownloadZip,
  } = useZipPhotoDownload({
    photos: zipPhotos,
    zipFilename,
    ojtStartDate,
  });

  useEffect(() => {
    return () => {
      if (csvTimerRef.current !== null) {
        window.clearTimeout(csvTimerRef.current);
      }
    };
  }, []);

  async function handlePrintPdf() {
    flushSync(() => {
      setExportSheetOpen(false);
    });
    await prepareReportImagesForPrint();
    window.print();
  }

  function handleDownloadCsv() {
    if (csvRows.length === 0) return;
    const csv = buildDtrCsv({
      rows: csvRows,
      includeAuthor: showAuthorColumn,
      totalHours: periodRenderedHours,
      totalPhotos,
    });
    downloadCsvFile(csvFilename, csv);
    setCsvDone(true);
    if (csvTimerRef.current !== null) {
      window.clearTimeout(csvTimerRef.current);
    }
    csvTimerRef.current = window.setTimeout(() => setCsvDone(false), 1800);
  }

  let zipBadge = `${zipPhotos.length} ${zipPhotos.length === 1 ? "photo" : "photos"}`;
  if (isDownloadingZip && zipProgress) {
    if (zipProgress.phase === "signing") zipBadge = "Preparing…";
    else if (zipProgress.phase === "fetching") {
      zipBadge = `${zipProgress.completed}/${zipProgress.total}`;
    } else if (zipProgress.phase === "archiving") zipBadge = "Zipping…";
  }

  const daysLabel = showAuthorColumn
    ? `${loggedEntriesCount} log${loggedEntriesCount === 1 ? "" : "s"}`
    : `${loggedDaysCount} day${loggedDaysCount === 1 ? "" : "s"}`;

  return (
    <div className="no-print space-y-2.5 sm:hidden">
      {/* Compact Swiss KPI Hero Card */}
      <section
        aria-label="Report summary"
        className="space-y-3 rounded-2xl border border-border bg-surface p-3.5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.07em] text-muted-foreground">
              {periodTitle}
            </p>
            <p className="mt-0.5 truncate text-[15px] font-semibold tracking-[-0.015em] text-foreground">
              {periodLabel}
            </p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {subjectName}
            </p>
          </div>

          <div className="shrink-0 text-right">
            <p className="font-mono text-[24px] font-bold leading-none tracking-tight text-foreground tabular-nums">
              {periodRenderedHours.toFixed(1)}
              <span className="ml-0.5 text-xs font-medium text-muted-foreground">
                h
              </span>
            </p>
            <p className="mt-1 font-mono text-[10.5px] text-muted-foreground tabular-nums">
              {daysLabel} · {totalPhotos} photo{totalPhotos === 1 ? "" : "s"}
            </p>
          </div>
        </div>

        {!showAuthorColumn ? (
          <div className="space-y-1.5">
            <div
              role="progressbar"
              aria-label="Cumulative OJT completion"
              aria-valuenow={Math.round(progress.percentComplete)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-1.5 w-full overflow-hidden rounded-full bg-subtle"
            >
              <div
                className={cn(
                  "h-full w-full origin-left transition-transform duration-300 ease-[var(--ease-out)]",
                  progress.isComplete ? "bg-status-success" : "bg-primary",
                )}
                style={{
                  transform: `scaleX(${Math.min(1, Math.max(0, progress.percentComplete / 100))})`,
                }}
              />
            </div>
            <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground tabular-nums">
              <span>
                {progress.totalRendered.toFixed(1)} /{" "}
                {progress.requiredHours.toFixed(0)}h (
                {progress.percentComplete.toFixed(0)}%)
              </span>
              <span>
                {progress.isComplete
                  ? "Completed"
                  : `${progress.remainingHours.toFixed(1)}h left`}
              </span>
            </div>
          </div>
        ) : null}

        <Button
          type="button"
          size="default"
          data-tour="reports-export"
          onClick={() => setExportSheetOpen(true)}
          className="h-10 w-full rounded-xl text-[13.5px] font-semibold"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Export (PDF · CSV · ZIP)
        </Button>
      </section>

      {/* Utility Drawer Triggers (Reflection + PDF Vault) */}
      <div
        className={cn(
          "grid gap-2",
          canEditReflection ? "grid-cols-2" : "grid-cols-1",
        )}
      >
        {canEditReflection ? (
          <button
            type="button"
            onClick={onOpenReflection}
            className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2.5 text-left transition-colors active:bg-subtle/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <BookOpen className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span className="truncate">Reflection</span>
              </p>
              <p
                className={cn(
                  "mt-0.5 truncate text-[11px]",
                  hasReflection ? "font-medium text-primary" : "text-muted-foreground",
                )}
              >
                {hasReflection ? "Included in PDF" : "Add weekly note"}
              </p>
            </div>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/70" aria-hidden="true" />
          </button>
        ) : null}

        <button
          type="button"
          onClick={onOpenDocuments}
          className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2.5 text-left transition-colors active:bg-subtle/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <FileText className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate">PDF Vault</span>
            </p>
            <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground tabular-nums">
              {documentsCount} {documentsCount === 1 ? "file" : "files"}
            </p>
          </div>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/70" aria-hidden="true" />
        </button>
      </div>

      {/* Export Bottom Sheet */}
      <MobileSheet
        open={exportSheetOpen}
        onClose={() => setExportSheetOpen(false)}
        title="Export report"
        subtitle={`${periodLabel} · ${subjectName}`}
      >
        <div className="space-y-3">
          <div className="divide-y divide-border/80 overflow-hidden rounded-xl border border-border bg-surface">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="flex min-h-[54px] w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors duration-120 active:bg-subtle/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-primary"
              >
                <Printer className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-foreground">
                Print / Save PDF
              </span>
              <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                PDF
              </span>
              <ChevronRight
                className="h-4 w-4 shrink-0 text-muted-foreground/60"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              disabled={csvRows.length === 0}
              onClick={handleDownloadCsv}
              className="flex min-h-[54px] w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors duration-120 active:bg-subtle/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:opacity-45"
            >
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-subtle text-foreground/85"
              >
                {csvDone ? (
                  <Check className="h-4 w-4 text-status-success" />
                ) : (
                  <FileSpreadsheet className="h-4 w-4" />
                )}
              </span>
              <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-foreground">
                {csvDone ? "DTR CSV downloaded" : "Download DTR CSV"}
              </span>
              <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                {csvRows.length} {csvRows.length === 1 ? "row" : "rows"}
              </span>
              <ChevronRight
                className="h-4 w-4 shrink-0 text-muted-foreground/60"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              disabled={zipPhotos.length === 0 || isDownloadingZip}
              onClick={() => void handleDownloadZip()}
              className="flex min-h-[54px] w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors duration-120 active:bg-subtle/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:opacity-45"
            >
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-subtle text-foreground/85"
              >
                {isDownloadingZip ? (
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                ) : (
                  <FolderArchive className="h-4 w-4" />
                )}
              </span>
              <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-foreground">
                Download Photos ZIP
              </span>
              <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                {zipBadge}
              </span>
              <ChevronRight
                className="h-4 w-4 shrink-0 text-muted-foreground/60"
                aria-hidden="true"
              />
            </button>
          </div>

          {zipError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-xs text-destructive"
            >
              <AlertCircle
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>{zipError}</span>
            </div>
          ) : null}
        </div>
      </MobileSheet>
    </div>
  );
}
