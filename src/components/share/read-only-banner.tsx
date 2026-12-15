"use client";

import { Printer } from "lucide-react";
import { prepareReportImagesForPrint } from "@/components/export/use-zip-download";
import { BrandIcon } from "@/components/layout/brand-mark";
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
  dateFrom,
  dateTo,
  expiresAt,
}: ReadOnlyBannerProps) {
  const expiryDate = expiresAt ? toManilaDateParts(expiresAt).logDate : null;
  const dateRangeLabel =
    dateFrom || dateTo ? `${dateFrom ?? "Start"} – ${dateTo ?? "Latest"}` : null;

  const metaParts = [
    "Read-only",
    dateRangeLabel,
    expiryDate ? `Expires ${expiryDate}` : null,
  ].filter(Boolean);

  return (
    <header className="apple-glass-header sticky top-0 z-20 pt-[env(safe-area-inset-top)] print:static print:border-b print:border-zinc-300 print:bg-white print:pt-0 print:backdrop-blur-none">
      <div className="mx-auto flex h-12 max-w-[1080px] items-center justify-between gap-3 px-4 sm:px-8">
        <div className="flex min-w-0 items-center gap-2.5">
          <BrandIcon />
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
            <p className="truncate text-[14px] font-semibold tracking-[-0.02em] text-foreground sm:text-[13px]">
              {workspaceName}
            </p>
            <p className="font-mono text-[11px] text-muted-foreground tabular-nums sm:hidden">
              Read-only
            </p>
            <p className="hidden truncate font-mono text-[11px] text-muted-foreground tabular-nums sm:block">
              {metaParts.join(" · ")}
            </p>
          </div>
        </div>

        <div className="no-print flex shrink-0 items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              void prepareReportImagesForPrint().then(() => window.print());
            }}
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Print / PDF</span>
          </Button>
          <ThemeToggle persistToAccount={false} />
        </div>
      </div>
    </header>
  );
}
