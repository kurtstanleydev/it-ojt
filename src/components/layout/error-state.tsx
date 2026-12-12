"use client";

import { AlertTriangle, ArrowLeft, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { BrandIcon } from "@/components/layout/brand-mark";
import { Button } from "@/components/ui/button";

interface ErrorStateProps {
  error: unknown;
  retry: () => void;
  embedded?: boolean;
}

function getErrorDigest(error: unknown): string | null {
  if (
    error &&
    typeof error === "object" &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string"
  ) {
    return (error as { digest: string }).digest;
  }
  return null;
}

export function ErrorState({
  error,
  retry,
  embedded = false,
}: ErrorStateProps) {
  useEffect(() => {
    console.error("Route boundary error:", error);
  }, [error]);

  const digest = getErrorDigest(error);

  return (
    <div
      className={
        embedded
          ? "flex min-h-[52dvh] w-full items-center justify-center py-10"
          : "flex min-h-dvh w-full items-center justify-center bg-canvas px-4 py-12"
      }
    >
      <div className="w-full max-w-md rounded-xl border border-border bg-surface p-6 text-center shadow-[var(--shadow-card)] sm:p-8">
        <div className="mx-auto flex items-center justify-center gap-2.5">
          {!embedded ? <BrandIcon /> : null}
          <span
            aria-hidden="true"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10 text-destructive"
          >
            <AlertTriangle className="h-4.5 w-4.5" />
          </span>
        </div>

        <h1 className="mt-4 text-base font-semibold tracking-[-0.02em] text-foreground">
          Something went wrong
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          We hit a temporary issue loading this view. Try again in a moment, or
          head back to your timeline.
        </p>

        {digest ? (
          <p className="mt-3 font-mono text-[11px] text-muted-foreground/80">
            Reference: {digest}
          </p>
        ) : null}

        <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
          <Button type="button" size="sm" onClick={() => retry()}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Try again
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to timeline
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
