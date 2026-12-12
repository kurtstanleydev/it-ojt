import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BrandIcon } from "@/components/layout/brand-mark";

export const metadata: Metadata = {
  title: "Page not found · IT OJT Documentation",
};

export default function NotFound() {
  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-canvas px-4 py-12 text-foreground">
      <main className="w-full max-w-md rounded-xl border border-border bg-surface p-6 text-center shadow-[var(--shadow-card)] sm:p-8">
        <div className="mx-auto flex items-center justify-center">
          <BrandIcon className="h-9 w-9 rounded-[9px]" />
        </div>
        <p className="mt-4 font-mono text-xs font-medium text-muted-foreground tabular-nums">
          404
        </p>
        <h1 className="mt-1 text-lg font-semibold tracking-[-0.02em] text-foreground">
          Page not found
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          That link doesn&apos;t match a day log or workspace view. Check the
          address or return to your timeline.
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-medium text-primary-foreground transition-opacity duration-120 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to timeline
          </Link>
        </div>
      </main>
    </div>
  );
}
