"use client";

import { Eye, Printer } from "lucide-react";
import { BrandMark } from "@/components/layout/brand-mark";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { toManilaDateParts } from "@/lib/time";

interface ReadOnlyBannerProps {
  workspaceName: string;
  shareLabel: string;
  scopeTitle: string;
  dateFrom: string | null;
  dateTo: string | null;
  expiresAt: string | null;
}

export function ReadOnlyBanner({
  workspaceName,
  shareLabel,
  scopeTitle,
  dateFrom,
  dateTo,
  expiresAt,
}: ReadOnlyBannerProps) {
  const expiryDate = expiresAt ? toManilaDateParts(expiresAt).logDate : null;
  const dateRangeLabel =
    dateFrom || dateTo ? `${dateFrom ?? "Start"} – ${dateTo ?? "Latest"}` : null;

  return (
    <header className="sticky top-0 z-20 border-b border-border/80 bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <BrandMark className="h-[19px] w-[19px]" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-semibold tracking-[-0.015em] text-foreground">
                {workspaceName}
              </p>
              <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-primary">
                <Eye className="h-3 w-3" aria-hidden="true" />
                Read-only
              </span>
            </div>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{shareLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{scopeTitle}</span>
              {dateRangeLabel ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {dateRangeLabel}
                  </span>
                </>
              ) : null}
              {expiryDate ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    Expires {expiryDate}
                  </span>
                </>
              ) : null}
            </p>
          </div>
        </div>

        <div className="no-print flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="min-h-11 active:scale-[0.97]"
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
