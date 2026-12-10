import { Camera, Clock3 } from "lucide-react";
import Link from "next/link";
import {
  formatDayHeading,
  type DayBucketModel,
} from "@/lib/timeline/grouping";
import type { TimelineScope } from "@/lib/timeline/queries";

interface DayCardProps {
  day: DayBucketModel;
  scope: TimelineScope;
  memberId: string | null;
}

const PREVIEW_LIMIT = 6;

export function DayCard({ day, scope, memberId }: DayCardProps) {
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
  const isEmpty = day.logs.length === 0 && day.photoCount === 0;

  return (
    <Link
      href={href}
      className="group block rounded-lg border border-border bg-card p-3.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:p-4 [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary/40"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h3 className="text-sm font-semibold text-foreground transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-primary">
            {formatDayHeading(day.date)}
          </h3>
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {day.date}
          </span>
        </div>

        <div className="flex items-center gap-2.5 font-mono text-xs tabular-nums">
          <span className="inline-flex items-center gap-1 font-medium text-foreground">
            <Clock3 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            {day.renderedHours.toFixed(1)} hrs
          </span>
          {day.photoCount > 0 ? (
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              {day.photoCount}
            </span>
          ) : null}
        </div>
      </div>

      {firstSummary ? (
        <p className="mt-1.5 line-clamp-1 text-sm text-muted-foreground">
          {scope === "team" && firstSummary.authorName ? (
            <span className="font-medium text-foreground">
              {firstSummary.authorName}:{" "}
            </span>
          ) : null}
          {firstSummary.summary}
        </p>
      ) : isEmpty ? (
        <p className="mt-1.5 text-xs text-muted-foreground">No entries</p>
      ) : null}

      {previewPhotos.length > 0 ? (
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {previewPhotos.map((photo, index) => {
            const showOverflow =
              overflowCount > 0 && index === previewPhotos.length - 1;
            return (
              <div
                key={photo.id}
                className="relative aspect-square overflow-hidden rounded-lg border border-border bg-secondary"
              >
                {photo.thumbUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photo.thumbUrl}
                    alt={photo.caption || `Photo taken ${photo.log_date}`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                    Photo
                  </div>
                )}
                {showOverflow ? (
                  <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/65 font-mono text-sm font-semibold text-white tabular-nums">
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
