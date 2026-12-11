import { Camera, ChevronRight, Clock3 } from "lucide-react";
import Link from "next/link";
import { PhotoImage } from "@/components/ui/photo-image";
import {
  formatDayHeading,
  type DayBucketModel,
} from "@/lib/timeline/grouping";
import type { TimelineScope } from "@/lib/timeline/queries";

interface DayCardProps {
  day: DayBucketModel;
  scope: TimelineScope;
  memberId: string | null;
  todayManila?: string;
  priority?: boolean;
}

const PREVIEW_LIMIT = 4;

export function DayCard({
  day,
  scope,
  memberId,
  todayManila,
  priority = false,
}: DayCardProps) {
  const params = new URLSearchParams();
  if (scope === "team") {
    params.set("scope", "team");
    if (memberId) {
      params.set("member", memberId);
    }
  }
  const query = params.toString();
  const href = query ? `/day/${day.date}?${query}` : `/day/${day.date}`;

  const previewPhotos = day.photos.slice(0, PREVIEW_LIMIT);
  const overflowCount = Math.max(0, day.photoCount - PREVIEW_LIMIT);
  const firstSummary = day.logs.find((log) => log.summary.trim().length > 0);
  const firstShift = day.logs.find((log) => log.time_in && log.time_out);
  const isEmpty = day.logs.length === 0 && day.photoCount === 0;
  const isToday = todayManila === day.date;

  return (
    <Link
      href={href}
      className="surface-card hover-card group block p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-foreground transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-primary">
            {formatDayHeading(day.date)}
          </h3>
          {isToday ? (
            <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold tracking-wide text-primary-foreground">
              Today
            </span>
          ) : null}
          {scope === "team" && day.logs.length > 1 ? (
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {day.logs.length} logs
            </span>
          ) : firstShift?.time_in && firstShift?.time_out ? (
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {firstShift.time_in.slice(0, 5)}–{firstShift.time_out.slice(0, 5)}
            </span>
          ) : null}
        </div>

        <div className="flex w-full items-center justify-between gap-2.5 font-mono text-xs tabular-nums sm:w-auto sm:justify-end">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-subtle px-2.5 py-0.5 font-semibold text-foreground">
              <Clock3 className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
              {day.renderedHours.toFixed(1)} hrs
            </span>
            {day.photoCount > 0 ? (
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                {day.photoCount}
              </span>
            ) : null}
          </div>
          <ChevronRight
            className="h-4 w-4 shrink-0 text-muted-foreground/50 transition-transform duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-primary"
            aria-hidden="true"
          />
        </div>
      </div>

      {firstSummary ? (
        <p className="mt-2 line-clamp-2 max-w-3xl [overflow-wrap:anywhere] text-[13.5px] leading-relaxed text-muted-foreground">
          {scope === "team" && firstSummary.authorName ? (
            <span className="font-medium text-foreground">
              {firstSummary.authorName}:{" "}
            </span>
          ) : null}
          {firstSummary.summary}
        </p>
      ) : isEmpty ? (
        <p className="mt-2 text-xs text-muted-foreground">No entries logged</p>
      ) : null}

      {previewPhotos.length > 0 ? (
        <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {previewPhotos.map((photo, index) => {
            const showOverflow =
              overflowCount > 0 && index === previewPhotos.length - 1;
            return (
              <div
                key={photo.id}
                className="relative aspect-[4/3] overflow-hidden rounded-xl border border-border/70 bg-subtle"
              >
                <PhotoImage
                  src={photo.thumbUrl}
                  alt={photo.caption || `Photo taken ${photo.log_date}`}
                  loading={priority ? "eager" : "lazy"}
                  fetchPriority={priority && index < 2 ? "high" : undefined}
                  decoding="async"
                  fallbackLabel="Photo"
                  className="hover-scale-photo"
                />
                {showOverflow ? (
                  <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/65 font-mono text-sm font-semibold text-white backdrop-blur-[2px] tabular-nums">
                    +{overflowCount}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}
    </Link>
  );
}
