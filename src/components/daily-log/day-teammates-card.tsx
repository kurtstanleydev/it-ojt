"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { ExpandableNote } from "@/components/ui/expandable-note";
import type { DailyLogSummaryItem } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";

interface DayTeammatesCardProps {
  logs: DailyLogSummaryItem[];
  defaultExpanded?: boolean;
}

export function DayTeammatesCard({
  logs,
  defaultExpanded = true,
}: DayTeammatesCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  if (logs.length === 0) return null;

  return (
    <section className="rounded-xl border border-border bg-surface p-4">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-2 text-left transition-opacity duration-120 active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
      >
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-[0.04em] text-muted-foreground">
            Teammates
          </h2>
          <span className="rounded-full bg-subtle px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-muted-foreground tabular-nums">
            {logs.length}
          </span>
        </div>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 ease-[var(--ease-out)]",
            expanded && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>

      <div
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-200 ease-[var(--ease-out)]",
          expanded ? "mt-3 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="overflow-hidden">
          <div className="divide-y divide-border border-t border-border">
            {logs.map((log) => (
              <article key={log.id} className="py-3 first:pt-3 last:pb-0">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="min-w-0 truncate text-[13px] font-medium text-foreground">
                    {log.authorName}
                  </p>
                  <span className="shrink-0 font-mono text-xs font-medium text-foreground tabular-nums">
                    {log.rendered_hours.toFixed(1)}h
                  </span>
                </div>
                {log.time_in && log.time_out ? (
                  <p className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                    {log.time_in.slice(0, 5)}–{log.time_out.slice(0, 5)} ·{" "}
                    {log.break_minutes}m break
                  </p>
                ) : null}
                {log.summary ? (
                  <div className="mt-1.5">
                    <ExpandableNote text={log.summary} maxCharsBeforeClamp={130} />
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
