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
      className="group block rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h3 className="text-sm font-semibold text-foreground group-hover:text-primary">
            {formatDayHeading(day.date)}
          </h3>
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {day.date}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary px-2 py-0.5 font-mono font-medium text-foreground tabular-nums">
            <Clock3 className="h-3 w-3 text-primary" aria-hidden="true" />
            {day.renderedHours.toFixed(2)} hrs
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-muted-foreground tabular-nums">
            <Camera className="h-3 w-3" aria-hidden="true" />
            {day.photoCount}
          </span>
        </div>
      </div>

      {firstSummary ? (
        <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
          {scope === "team" && firstSummary.authorName ? (
            <span className="font-medium text-foreground">
              {firstSummary.authorName}:{" "}
            </span>
          ) : null}
          {firstSummary.summary}
        </p>
      ) : isEmpty ? (
        <p className="mt-2 text-xs text-muted-foreground">
          No daily log or photos yet. Open to log shift hours.
        </p>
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
                    className="h-full w-full object-cover"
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
