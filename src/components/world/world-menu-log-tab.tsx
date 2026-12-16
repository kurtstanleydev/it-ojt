"use client";

import {
  Activity,
  ClipboardList,
  Coffee,
  MessageCircle,
  Smile,
  Sparkles,
  Store,
  UserPlus,
} from "lucide-react";
import type { WorldActivityEntry } from "@/lib/world/types";

const ACTIVITY_ICON: Record<WorldActivityEntry["kind"], typeof MessageCircle> = {
  chat: MessageCircle,
  join: UserPlus,
  coffee: Coffee,
  emote: Smile,
  note: ClipboardList,
  wish: Sparkles,
  shop: Store,
};

function formatManilaShortTime(timestampMs: number): string {
  try {
    return new Intl.DateTimeFormat("en-PH", {
      timeZone: "Asia/Manila",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(timestampMs));
  } catch {
    return "";
  }
}

export function WorldMenuLogTab({
  activity,
}: {
  activity: readonly WorldActivityEntry[];
}) {
  if (activity.length === 0) {
    return (
      <div className="flex max-w-2xl flex-col items-center justify-center rounded-xl border border-dashed border-border bg-canvas px-4 py-10 text-center">
        <Activity
          className="h-5 w-5 text-muted-foreground/60"
          aria-hidden="true"
        />
        <p className="mt-2 text-xs font-medium text-foreground">
          No room updates yet
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl divide-y divide-border/70 border-y border-border/70">
      {activity.map((item) => {
        const Icon = ACTIVITY_ICON[item.kind] ?? MessageCircle;
        const timeLabel = formatManilaShortTime(item.timestampMs);
        return (
          <div
            key={item.id}
            className="flex items-start justify-between gap-3 py-2.5"
          >
            <div className="flex min-w-0 items-start gap-2.5">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-subtle text-muted-foreground">
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <p className="min-w-0 text-[13px] leading-snug text-foreground">
                <span className="font-medium">{item.authorName}</span>{" "}
                <span className="text-muted-foreground">{item.text}</span>
              </p>
            </div>
            {timeLabel ? (
              <span className="shrink-0 pt-0.5 font-mono text-[11px] text-muted-foreground/80 tabular-nums">
                {timeLabel}
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
