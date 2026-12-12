"use client";

import {
  AlertCircle,
  CalendarCheck2,
  Camera,
  Check,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FolderArchive,
  Loader2,
  Printer,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { MobileSheet } from "@/components/ui/mobile-sheet";
import {
  buildDtrCsv,
  downloadCsvFile,
  type CsvDtrRow,
} from "@/lib/media/csv-export";
import type {
  ZipPhotoDescriptor,
  ZipProgressState,
} from "@/lib/media/zip-builder";
import type { OjtProgressSummary } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";

interface ReportMobileDashboardProps {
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
}

function promoteReportImagesToEager() {
  const imgs = document.querySelectorAll<HTMLImageElement>(
    "img[data-report-photo]",
  );
  imgs.forEach((img) => {
    if (img.loading === "lazy") {
      img.loading = "eager";
    }
  });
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
}: ReportMobileDashboardProps) {
  const [exportSheetOpen, setExportSheetOpen] = useState(false);
  const [csvDone, setCsvDone] = useState(false);
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);
  const [zipProgress, setZipProgress] = useState<ZipProgressState | null>(null);
  const [zipError, setZipError] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  function handlePrintPdf() {
    promoteReportImagesToEager();
    setExportSheetOpen(false);
    // Allow native <dialog> close transition to settle before triggering OS print dialog
    window.setTimeout(() => {
      window.print();
    }, 180);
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
    window.setTimeout(() => setCsvDone(false), 1800);
  }

  async function handleDownloadZip() {
    if (zipPhotos.length === 0 || isDownloadingZip) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsDownloadingZip(true);
    setZipError("");
    setZipProgress(null);

    try {
      const { downloadPhotosAsZip } = await import("@/lib/media/zip-builder");
      const result = await downloadPhotosAsZip({
        photos: zipPhotos,
        zipFilename,
        ojtStartDate,
        onProgress: (state) => {
          if (!controller.signal.aborted) {
            setZipProgress(state);
          }
        },
        signal: controller.signal,
      });

      if (!controller.signal.aborted && result.failed > 0) {
        setZipError(
          `Downloaded ${result.downloaded} photos; ${result.failed} failed.`,
        );
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setZipError(
          error instanceof Error
            ? error.message
            : "Unable to create ZIP archive.",
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsDownloadingZip(false);
      }
    }
  }

  let zipDescription =
    zipPhotos.length > 0
      ? "Original WebP photos grouped by OJT week & date"
      : "No approved photos in this period";
  if (isDownloadingZip && zipProgress) {
    if (zipProgress.phase === "signing") {
      zipDescription = "Preparing secure download links…";
    } else if (zipProgress.phase === "fetching") {
      zipDescription = `Fetching photo ${zipProgress.completed} of ${zipProgress.total}…`;
    } else if (zipProgress.phase === "archiving") {
      zipDescription = "Building ZIP archive…";
    }
  }

  return (
    <div className="no-print sm:hidden">
      {/* Apple Health / Toggl Track Glanceable KPI Hero Card */}
      <section
        aria-label="Report summary"
        className="space-y-4 rounded-2xl border border-border bg-surface p-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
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
            <p className="font-mono text-[26px] font-bold leading-none tracking-tight text-foreground tabular-nums">
              {periodRenderedHours.toFixed(1)}
              <span className="ml-0.5 text-sm font-medium text-muted-foreground">
                h
              </span>
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Period hours
            </p>
          </div>
        </div>

        {/* Cumulative OJT Progress Bar (individual intern scope) */}
        {!showAuthorColumn ? (
          <div className="space-y-1.5 rounded-xl bg-subtle/55 px-3 py-2.5">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-medium text-foreground">
                Cumulative OJT
              </span>
              <span className="font-mono text-[11.5px] font-semibold text-foreground tabular-nums">
                {progress.totalRendered.toFixed(1)}/{progress.requiredHours.toFixed(0)}h{" "}
                <span
                  className={cn(
                    "font-medium",
                    progress.isComplete
                      ? "text-status-success"
                      : "text-primary",
                  )}
                >
                  ({progress.percentComplete.toFixed(0)}%)
                </span>
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Cumulative OJT completion"
              aria-valuenow={Math.round(progress.percentComplete)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2 w-full overflow-hidden rounded-full bg-border/80"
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
            <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {progress.isComplete
                ? "Target hours completed"
                : `${progress.remainingHours.toFixed(1)} hrs remaining`}
            </p>
          </div>
        ) : null}

        {/* Logged Days + Approved Photos Metric Tiles */}
        <div className="grid grid-cols-2 gap-2">
          <div className="flex items-center gap-2.5 rounded-xl border border-border/80 bg-subtle/30 px-3 py-2.5">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface text-primary ring-1 ring-inset ring-border"
            >
              <CalendarCheck2 className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="font-mono text-[15px] font-semibold leading-tight text-foreground tabular-nums">
                {loggedDaysCount}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {showAuthorColumn
                  ? `${loggedEntriesCount} log${loggedEntriesCount === 1 ? "" : "s"}`
                  : `Logged day${loggedDaysCount === 1 ? "" : "s"}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl border border-border/80 bg-subtle/30 px-3 py-2.5">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface text-primary ring-1 ring-inset ring-border"
            >
              <Camera className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="font-mono text-[15px] font-semibold leading-tight text-foreground tabular-nums">
                {totalPhotos}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                Approved photo{totalPhotos === 1 ? "" : "s"}
              </p>
            </div>
          </div>
        </div>

        {/* Single Primary Export CTA */}
        <Button
          type="button"
          size="lg"
          onClick={() => setExportSheetOpen(true)}
          className="h-11 w-full rounded-xl text-[14px] font-semibold"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Export
        </Button>
      </section>

      {/* iOS-Style Export Bottom Sheet */}
      <MobileSheet
        open={exportSheetOpen}
        onClose={() => setExportSheetOpen(false)}
        title="Export report"
        subtitle={`${periodLabel} · ${subjectName}`}
      >
        <div className="space-y-3">
          <div className="overflow-hidden rounded-xl border border-border bg-surface divide-y divide-border/80">
            {/* 1. Print / Save PDF */}
            <button
              type="button"
              onClick={handlePrintPdf}
              className="flex min-h-[60px] w-full items-center gap-3 px-3.5 py-3 text-left transition-colors duration-120 active:bg-subtle/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-primary"
              >
                <Printer className="h-4.5 w-4.5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-semibold leading-tight text-foreground">
                  Print / Save PDF
                </span>
                <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">
                  Formatted DTR sheet, photo appendix &amp; sign-off lines
                </span>
              </span>
              <ChevronRight
                className="h-4 w-4 shrink-0 text-muted-foreground/60"
                aria-hidden="true"
              />
            </button>

            {/* 2. Download DTR CSV */}
            <button
              type="button"
              disabled={csvRows.length === 0}
              onClick={handleDownloadCsv}
              className="flex min-h-[60px] w-full items-center gap-3 px-3.5 py-3 text-left transition-colors duration-120 active:bg-subtle/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:opacity-45"
            >
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-subtle text-foreground/85"
              >
                {csvDone ? (
                  <Check className="h-4.5 w-4.5 text-status-success" />
                ) : (
                  <FileSpreadsheet className="h-4.5 w-4.5" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-semibold leading-tight text-foreground">
                  {csvDone ? "DTR CSV downloaded" : "Download DTR CSV"}
                </span>
                <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">
                  {csvRows.length > 0
                    ? `Excel-ready spreadsheet of daily shifts (${csvRows.length} row${csvRows.length === 1 ? "" : "s"})`
                    : "No daily time records in this period"}
                </span>
              </span>
              <ChevronRight
                className="h-4 w-4 shrink-0 text-muted-foreground/60"
                aria-hidden="true"
              />
            </button>

            {/* 3. Download Photos ZIP */}
            <button
              type="button"
              disabled={zipPhotos.length === 0 || isDownloadingZip}
              onClick={() => void handleDownloadZip()}
              className="flex min-h-[60px] w-full items-center gap-3 px-3.5 py-3 text-left transition-colors duration-120 active:bg-subtle/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:opacity-45"
            >
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-subtle text-foreground/85"
              >
                {isDownloadingZip ? (
                  <Loader2 className="h-4.5 w-4.5 animate-spin text-primary" />
                ) : (
                  <FolderArchive className="h-4.5 w-4.5" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-semibold leading-tight text-foreground tabular-nums">
                  Download Photos ZIP ({zipPhotos.length} photo
                  {zipPhotos.length === 1 ? "" : "s"})
                </span>
                <span className="mt-0.5 block text-xs leading-snug text-muted-foreground tabular-nums">
                  {zipDescription}
                </span>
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
