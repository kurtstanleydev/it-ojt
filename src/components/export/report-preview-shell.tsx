"use client";

import { ExternalLink, FileCheck2, Moon, Sun } from "lucide-react";
import Link from "next/link";
import { useState, type CSSProperties, type ReactNode } from "react";
import type { OjtProgressSummary } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";

interface ReportPreviewShellProps {
  showPaceRibbon: boolean;
  progress: OjtProgressSummary;
  periodRenderedHours: number;
  totalPhotos: number;
  children: ReactNode;
}

const PAPER_LIGHT_VARS = {
  colorScheme: "light",
  "--bg-canvas": "#ffffff",
  "--bg-surface": "#ffffff",
  "--bg-subtle": "#f4f4f5",
  "--border-hairline": "#e4e4e7",
  "--ink-primary": "#111113",
  "--ink-muted": "#6e6e77",
  "--background": "#ffffff",
  "--foreground": "#111113",
  "--card": "#ffffff",
  "--card-foreground": "#111113",
  "--secondary": "#f4f4f5",
  "--muted": "#f4f4f5",
  "--muted-foreground": "#6e6e77",
  "--border": "#e4e4e7",
} as CSSProperties;

export function ReportPreviewShell({
  showPaceRibbon,
  progress,
  periodRenderedHours,
  totalPhotos,
  children,
}: ReportPreviewShellProps) {
  const [paperLight, setPaperLight] = useState(false);

  return (
    <section
      aria-label="Printable document studio"
      className="sm:rounded-2xl sm:border sm:border-border sm:bg-subtle/40 sm:px-6 sm:py-6 lg:px-10 lg:py-8 print:rounded-none print:border-0 print:bg-white print:p-0"
    >
      <div className="mx-auto w-full max-w-[840px] space-y-3 print:max-w-none print:space-y-0">
        {/* Subtle Studio Ribbon above A4 Folio */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2.5 px-0.5 text-xs text-muted-foreground">
          {showPaceRibbon ? (
            <div className="hidden min-w-0 flex-1 items-center gap-2.5 sm:flex">
              <span className="shrink-0 font-mono text-[11.5px] font-semibold text-foreground tabular-nums">
                {progress.totalRendered.toFixed(1)} /{" "}
                {progress.requiredHours.toFixed(0)}h
              </span>
              <div
                role="progressbar"
                aria-label="Cumulative OJT completion"
                aria-valuenow={Math.round(progress.percentComplete)}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-1.5 w-36 overflow-hidden rounded-full bg-border/80"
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
              <span className="truncate font-mono text-[11px] tabular-nums">
                {progress.percentComplete.toFixed(0)}% ·{" "}
                {progress.isComplete
                  ? "Target met"
                  : `${progress.remainingHours.toFixed(1)}h left`}
              </span>
            </div>
          ) : (
            <div className="hidden items-center gap-1.5 sm:flex">
              <FileCheck2
                className="h-3.5 w-3.5 text-primary"
                aria-hidden="true"
              />
              <span className="font-medium text-foreground/85">
                A4 Print Folio
              </span>
              <span className="font-mono text-[11px] tabular-nums">
                · {periodRenderedHours.toFixed(2)}h · {totalPhotos} photo
                {totalPhotos === 1 ? "" : "s"}
              </span>
            </div>
          )}

          {/* Mobile sheet heading */}
          <div className="flex items-center gap-1.5 sm:hidden">
            <FileCheck2
              className="h-3.5 w-3.5 text-primary"
              aria-hidden="true"
            />
            <span className="text-xs font-semibold text-foreground">
              Printable sheet
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-pressed={paperLight}
              onClick={() => setPaperLight((prev) => !prev)}
              className={cn(
                "hidden h-7 items-center gap-1.5 rounded-md border px-2 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:inline-flex",
                paperLight
                  ? "border-primary/40 bg-accent-soft text-primary"
                  : "border-border bg-surface text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
              )}
            >
              {paperLight ? (
                <Moon className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Sun className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{paperLight ? "Match theme" : "Paper light"}</span>
            </button>

            <Link
              href="/settings#share-links"
              className="hidden h-7 items-center gap-1 rounded-md border border-border bg-surface px-2 text-[11px] font-medium text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
            >
              <span>Share links</span>
              <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Centered A4 Sheet Container */}
        <div
          style={paperLight ? PAPER_LIGHT_VARS : undefined}
          className={cn(
            "rounded-xl border border-border bg-surface text-foreground transition-colors duration-150 sm:shadow-[0_10px_28px_-14px_rgb(9_9_11_/_0.18)] dark:sm:shadow-[0_14px_34px_-14px_rgb(0_0_0_/_0.55)] print:rounded-none print:border-0 print:bg-white print:shadow-none",
            paperLight && "border-zinc-200 bg-white text-zinc-950",
          )}
        >
          {children}
        </div>
      </div>
    </section>
  );
}
