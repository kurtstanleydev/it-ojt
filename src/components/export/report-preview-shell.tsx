"use client";

import { ChevronDown, FileCheck2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ReportPreviewShellProps {
  periodRenderedHours: number;
  totalPhotos: number;
  children: ReactNode;
}

export function ReportPreviewShell({
  periodRenderedHours,
  totalPhotos,
  children,
}: ReportPreviewShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="space-y-3.5">
      {/* Mobile Collapsible Preview Trigger */}
      <button
        type="button"
        aria-expanded={mobileOpen}
        onClick={() => setMobileOpen((prev) => !prev)}
        className="no-print flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-surface px-3.5 py-3 text-left transition-colors duration-120 active:bg-subtle/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:hidden"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-subtle text-primary"
          >
            <FileCheck2 className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-semibold leading-tight text-foreground">
              Preview printable sheet
            </p>
            <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
              {mobileOpen
                ? "Tap to collapse A4 document"
                : "DTR table, photo appendix & sign-off"}
            </p>
          </div>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground">
          <span>{mobileOpen ? "Hide" : "Show"}</span>
          <ChevronDown
            className={cn(
              "h-4 w-4 transition-transform duration-180 ease-[var(--ease-out)]",
              mobileOpen && "rotate-180",
            )}
            aria-hidden="true"
          />
        </span>
      </button>

      {/* Desktop Preview Header */}
      <div className="no-print hidden flex-wrap items-center justify-between gap-2 px-0.5 text-xs text-muted-foreground sm:flex">
        <span className="inline-flex items-center gap-1.5 font-medium text-foreground/85">
          <FileCheck2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          Document preview
        </span>
        <span className="font-mono text-[11px] tabular-nums">
          {periodRenderedHours.toFixed(2)}h · {totalPhotos} approved photo
          {totalPhotos === 1 ? "" : "s"}
        </span>
      </div>

      {/* Always mounted for @media print (print:block), collapsible on < sm */}
      <div className={cn(mobileOpen ? "block" : "hidden sm:block print:block")}>
        {children}
      </div>
    </div>
  );
}
