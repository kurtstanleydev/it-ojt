import { Plane } from "lucide-react";

export default function WorldLoading() {
  return (
    <div
      className="relative flex h-[calc(100dvh-9.2rem)] min-h-[460px] w-full flex-col items-center justify-center gap-4 overflow-hidden rounded-xl border border-border bg-canvas md:h-[calc(100dvh-2.25rem)]"
      aria-busy="true"
      aria-label="Flying to OJT Island"
    >
      <div className="relative flex h-40 w-40 items-center justify-center">
        <div className="world-plane-orbit absolute inset-0 rounded-full border border-dashed border-primary/35">
          <span className="absolute -top-2.5 left-1/2 flex h-5 w-5 -translate-x-1/2 items-center justify-center rounded-full bg-surface text-primary shadow-sm">
            <Plane className="h-3 w-3 rotate-45" aria-hidden="true" />
          </span>
        </div>
        <div className="world-island-float h-32 w-32 overflow-hidden rounded-full border-2 border-border/80 bg-sky-100 shadow-[var(--shadow-popover)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/world-arrival-island.webp"
            alt="OJT Island"
            width={128}
            height={128}
            decoding="async"
            fetchPriority="high"
            className="h-full w-full object-cover"
          />
        </div>
      </div>
      <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 font-mono text-[11px] font-medium text-foreground shadow-sm">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
        <span>Flying to OJT Island...</span>
      </div>
    </div>
  );
}
