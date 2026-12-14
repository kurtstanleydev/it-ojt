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

function isStaleChunkError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const msg =
    "message" in error && typeof (error as { message?: unknown }).message === "string"
      ? (error as { message: string }).message
      : "";
  const name =
    "name" in error && typeof (error as { name?: unknown }).name === "string"
      ? (error as { name: string }).name
      : "";
  return (
    name === "ChunkLoadError" ||
    msg.includes("ChunkLoadError") ||
    msg.includes("module factory is not available") ||
    msg.includes("Loading chunk")
  );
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
  const staleChunk = isStaleChunkError(error);

  function handleRetry() {
    if (staleChunk && typeof window !== "undefined") {
      window.location.reload();
      return;
    }
    retry();
  }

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
          <Button type="button" size="sm" onClick={handleRetry}>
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
