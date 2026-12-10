"use client";

import { Camera, Eye, Printer } from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";

interface ReadOnlyBannerProps {
  workspaceName: string;
  shareLabel: string;
  scopeTitle: string;
  dateFrom: string | null;
  dateTo: string | null;
}

export function ReadOnlyBanner({
  workspaceName,
  shareLabel,
  scopeTitle,
  dateFrom,
  dateTo,
}: ReadOnlyBannerProps) {
  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-secondary text-foreground">
            <Camera className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold tracking-tight text-foreground">
                {workspaceName}
              </p>
              <span className="inline-flex items-center gap-1 rounded border border-border bg-secondary px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                <Eye className="h-3 w-3" aria-hidden="true" />
                Read-Only Share
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {shareLabel} · {scopeTitle}
              {dateFrom || dateTo
                ? ` · ${dateFrom ?? "Start"} to ${dateTo ?? "Latest"}`
                : ""}
            </p>
          </div>
        </div>

        <div className="no-print flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="min-h-11"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print / PDF
          </Button>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
