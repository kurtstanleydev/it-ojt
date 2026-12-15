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
import { cn } from "@/lib/utils";

const ACTIVITY_META: Record<
  WorldActivityEntry["kind"],
  { icon: typeof MessageCircle; tint: string }
> = {
  chat: { icon: MessageCircle, tint: "bg-primary/12 text-primary" },
  join: {
    icon: UserPlus,
    tint: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  },
  coffee: {
    icon: Coffee,
    tint: "bg-amber-500/14 text-amber-700 dark:text-amber-400",
  },
  emote: {
    icon: Smile,
    tint: "bg-violet-500/12 text-violet-700 dark:text-violet-400",
  },
  note: {
    icon: ClipboardList,
    tint: "bg-sky-500/12 text-sky-700 dark:text-sky-400",
  },
  wish: {
    icon: Sparkles,
    tint: "bg-cyan-500/12 text-cyan-700 dark:text-cyan-400",
  },
  shop: {
    icon: Store,
    tint: "bg-orange-500/12 text-orange-700 dark:text-orange-400",
  },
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
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-canvas px-4 py-10 text-center">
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
    <div className="max-w-2xl space-y-2">
      {activity.map((item) => {
        const meta = ACTIVITY_META[item.kind] ?? ACTIVITY_META.chat;
        const Icon = meta.icon;
        const timeLabel = formatManilaShortTime(item.timestampMs);
        return (
          <div
            key={item.id}
            className="flex items-start gap-3 rounded-xl border border-border/80 bg-canvas px-3.5 py-2.5"
          >
            <span
              className={cn(
                "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                meta.tint,
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] leading-snug text-foreground">
                <span className="font-semibold">{item.authorName}</span>{" "}
                <span className="text-muted-foreground">{item.text}</span>
              </p>
              {timeLabel ? (
                <p className="mt-0.5 font-mono text-[10.5px] text-muted-foreground/80 tabular-nums">
                  {timeLabel}
                </p>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
