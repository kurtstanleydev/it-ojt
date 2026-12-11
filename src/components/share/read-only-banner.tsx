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
    <header className="border-b border-border/80 bg-surface/90 backdrop-blur-md print:static print:bg-white md:sticky md:top-0 md:z-20">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-start gap-3 sm:items-center">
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
            <p className="mt-0.5 truncate text-xs font-medium text-foreground">
              {shareLabel}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className="rounded-md bg-subtle px-1.5 py-0.5 font-medium text-foreground/85">
                {scopeTitle}
              </span>
              {dateRangeLabel ? (
                <span className="rounded-md bg-subtle px-1.5 py-0.5 font-mono tabular-nums">
                  {dateRangeLabel}
                </span>
              ) : null}
              {expiryDate ? (
                <span className="rounded-md bg-subtle px-1.5 py-0.5 font-mono tabular-nums">
                  Expires {expiryDate}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="no-print flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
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
