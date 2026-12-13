import { WifiOff } from "lucide-react";
import type { Metadata } from "next";
import { BrandIcon } from "@/components/layout/brand-mark";
import { OfflineRetryButton } from "@/components/layout/offline-retry-button";

export const metadata: Metadata = {
  title: "Offline · IT OJT Documentation",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-4 py-10 text-center">
      <div className="w-full max-w-sm space-y-5">
        <div className="inline-flex items-center gap-2">
          <BrandIcon />
          <span className="text-[13px] font-semibold tracking-[-0.015em] text-foreground">
            IT OJT Documentation
          </span>
        </div>

        <div className="space-y-2 border-y border-border py-6">
          <span
            aria-hidden="true"
            className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-subtle text-muted-foreground"
          >
            <WifiOff className="h-4.5 w-4.5" />
          </span>
          <h1 className="text-base font-semibold tracking-[-0.015em] text-foreground">
            You&apos;re offline
          </h1>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Check your internet connection to sync shifts, upload photos, or
            view workspace updates. Unsaved daily log drafts stay saved on this
            device.
          </p>
        </div>

        <OfflineRetryButton />
      </div>
    </main>
  );
}
