import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { PhotoImage } from "@/components/ui/photo-image";
import {
  DAY_STATUS_META,
  normalizeDayStatus,
} from "@/lib/daily-log/constants";
import {
  formatDayHeading,
  type DayBucketModel,
} from "@/lib/timeline/grouping";
import type { TimelineScope } from "@/lib/timeline/queries";
import { cn } from "@/lib/utils";

interface DayCardProps {
  day: DayBucketModel;
  scope: TimelineScope;
  memberId: string | null;
  todayManila?: string;
  priority?: boolean;
  compact?: boolean;
}

const PREVIEW_LIMIT = 5;
const COMPACT_PREVIEW_LIMIT = 3;

export function DayCard({
  day,
  scope,
  memberId,
  todayManila,
  priority = false,
  compact = false,
}: DayCardProps) {
  const params = new URLSearchParams();
  if (scope === "team") {
    params.set("scope", "team");
    if (memberId) params.set("member", memberId);
  }
  const query = params.toString();
  const href = query ? `/day/${day.date}?${query}` : `/day/${day.date}`;

  const previewPhotos = day.photos.slice(0, PREVIEW_LIMIT);
  const mobileOverflow = Math.max(0, day.photoCount - 3);
  const tabletOverflow = Math.max(0, day.photoCount - 4);
  const desktopOverflow = Math.max(0, day.photoCount - PREVIEW_LIMIT);
  const firstSummary = day.logs.find((log) => log.summary.trim().length > 0);
  const firstShift = day.logs.find((log) => log.time_in && log.time_out);
  const nonRegularStatus =
    day.logs.length === 1
      ? (() => {
          const st = normalizeDayStatus(day.logs[0]?.day_status);
          return st !== "regular" ? DAY_STATUS_META[st].shortLabel : null;
        })()
      : null;
  const isEmpty = day.logs.length === 0 && day.photoCount === 0;
  const isToday = todayManila === day.date;
  const pendingCount =
    scope === "mine"
      ? day.photos.filter((p) => p.status === "pending").length
      : 0;
  const rejectedCount =
    scope === "mine"
      ? day.photos.filter((p) => p.status === "rejected").length
      : 0;

  const shiftLabel =
    scope === "team" && day.logs.length > 1
      ? `${day.logs.length} logs`
      : firstShift?.time_in && firstShift?.time_out
        ? `${firstShift.time_in.slice(0, 5)}–${firstShift.time_out.slice(0, 5)}`
        : null;

  const mobileMetaParts = [
    shiftLabel,
    day.photoCount > 0
      ? `${day.photoCount} photo${day.photoCount === 1 ? "" : "s"}`
      : null,
  ].filter(Boolean);

  if (compact) {
    const compactPhotos = day.photos.slice(0, COMPACT_PREVIEW_LIMIT);
    const compactOverflow = Math.max(0, day.photoCount - COMPACT_PREVIEW_LIMIT);
    return (
      <Link
        href={href}
        className="group flex items-center justify-between gap-3 px-4 py-2.5 transition-colors duration-120 active:bg-subtle/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5 sm:py-3 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/40"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <h3 className="text-[13.5px] font-semibold tracking-[-0.015em] text-foreground">
              {formatDayHeading(day.date)}
            </h3>
            {isToday ? (
              <span className="rounded-full bg-accent-soft px-1.5 py-0.5 text-[10px] font-semibold leading-none text-primary">
                Today
              </span>
            ) : null}
            {nonRegularStatus ? (
              <span className="rounded-full bg-subtle px-1.5 py-0.5 text-[10px] font-medium leading-none text-muted-foreground">
                {nonRegularStatus}
              </span>
            ) : null}
            {pendingCount > 0 ? (
              <span className="rounded-full bg-amber-500/12 px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none text-amber-700 dark:bg-amber-400/15 dark:text-amber-300 tabular-nums">
                {pendingCount} pending
              </span>
            ) : null}
            {rejectedCount > 0 ? (
              <span className="rounded-full bg-destructive/10 px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none text-destructive tabular-nums">
                {rejectedCount} needs edit
              </span>
            ) : null}
            {shiftLabel ? (
              <span className="hidden font-mono text-[11px] text-muted-foreground tabular-nums sm:inline">
                {shiftLabel}
              </span>
            ) : null}
          </div>

          {firstSummary ? (
            <p className="mt-0.5 line-clamp-1 [overflow-wrap:anywhere] text-xs text-muted-foreground">
              {scope === "team" && firstSummary.authorName ? (
                <span className="font-medium text-foreground/85">
                  {firstSummary.authorName}:{" "}
                </span>
              ) : null}
              {firstSummary.summary}
            </p>
          ) : isEmpty ? (
            <p className="mt-0.5 text-[11.5px] text-muted-foreground/75">
              No entries
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {compactPhotos.length > 0 ? (
            <div className="flex items-center gap-1">
              {compactPhotos.map((photo, index) => {
                const showMore =
                  compactOverflow > 0 && index === compactPhotos.length - 1;
                return (
                  <span
                    key={photo.id}
                    className={cn(
                      "relative h-8 w-8 overflow-hidden rounded-md bg-subtle ring-1 ring-inset ring-black/8 dark:ring-white/10 sm:h-9 sm:w-9",
                      index === 2 && "hidden sm:block",
                    )}
                  >
                    <PhotoImage
                      src={photo.thumbUrl}
                      photoId={photo.id}
                      alt=""
                      loading={priority ? "eager" : "lazy"}
                      decoding="async"
                      fallbackLabel=""
                    />
                    {showMore ? (
                      <span className="absolute inset-0 flex items-center justify-center bg-zinc-950/70 font-mono text-[10px] font-semibold text-white tabular-nums">
                        +{compactOverflow}
                      </span>
                    ) : null}
                  </span>
                );
              })}
              {day.photoCount > 2 ? (
                <span className="font-mono text-[10.5px] font-medium text-muted-foreground tabular-nums sm:hidden">
                  +{day.photoCount - 2}
                </span>
              ) : null}
            </div>
          ) : null}

          <span className="rounded-md bg-subtle/80 px-2 py-0.5 font-mono text-xs font-semibold text-foreground tabular-nums">
            {day.renderedHours.toFixed(1)}h
          </span>
          <ChevronRight
            className="h-3.5 w-3.5 text-muted-foreground/55 transition-transform duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-foreground"
            aria-hidden="true"
          />
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={href}
      className="group block px-4 py-3.5 transition-colors duration-120 active:bg-subtle/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5 sm:py-4 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/40"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="text-[14.5px] font-semibold tracking-[-0.015em] text-foreground sm:text-[14px]">
            {formatDayHeading(day.date)}
          </h3>
          {isToday ? (
            <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10.5px] font-semibold text-primary">
              Today
            </span>
          ) : null}
          {nonRegularStatus ? (
            <span className="rounded-full bg-subtle px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground">
              {nonRegularStatus}
            </span>
          ) : null}
          {pendingCount > 0 ? (
            <span className="rounded-full bg-amber-500/12 px-2 py-0.5 font-mono text-[10.5px] font-medium text-amber-700 dark:bg-amber-400/15 dark:text-amber-300 tabular-nums">
              {pendingCount} pending
            </span>
          ) : null}
          {rejectedCount > 0 ? (
            <span className="rounded-full bg-destructive/10 px-2 py-0.5 font-mono text-[10.5px] font-medium text-destructive tabular-nums">
              {rejectedCount} needs edit
            </span>
          ) : null}
          {shiftLabel ? (
            <span className="hidden font-mono text-xs text-muted-foreground tabular-nums sm:inline">
              {shiftLabel}
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2 font-mono text-xs text-muted-foreground tabular-nums">
          <span className="rounded-md bg-subtle/80 px-2 py-0.5 font-semibold text-foreground">
            {day.renderedHours.toFixed(1)}h
          </span>
          {day.photoCount > 0 ? (
            <span className="hidden sm:inline">
              {day.photoCount} photo{day.photoCount === 1 ? "" : "s"}
            </span>
          ) : null}
          <ChevronRight
            className="h-3.5 w-3.5 text-muted-foreground/55 transition-transform duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-foreground"
            aria-hidden="true"
          />
        </div>
      </div>

      {mobileMetaParts.length > 0 ? (
        <p className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums sm:hidden">
          {mobileMetaParts.join(" · ")}
        </p>
      ) : null}

      {firstSummary ? (
        <p className="mt-1.5 line-clamp-2 max-w-3xl [overflow-wrap:anywhere] text-[13px] leading-relaxed text-muted-foreground">
          {scope === "team" && firstSummary.authorName ? (
            <span className="font-medium text-foreground">
              {firstSummary.authorName}:{" "}
            </span>
          ) : null}
          {firstSummary.summary}
        </p>
      ) : isEmpty ? (
        <p className="mt-1 text-xs text-muted-foreground/80">
          No entries logged
        </p>
      ) : null}

      {previewPhotos.length > 0 ? (
        <div
          className={cn(
            "mt-3 grid gap-1.5 sm:grid-cols-4 sm:gap-2 md:grid-cols-5",
            previewPhotos.length === 1
              ? "grid-cols-1"
              : previewPhotos.length === 2
                ? "grid-cols-2"
                : "grid-cols-3",
          )}
        >
          {previewPhotos.map((photo, index) => {
            const showMobileOverflow = mobileOverflow > 0 && index === 2;
            const showTabletOverflow = tabletOverflow > 0 && index === 3;
            const showDesktopOverflow =
              desktopOverflow > 0 && index === previewPhotos.length - 1;

            return (
              <div
                key={photo.id}
                className={cn(
                  "relative overflow-hidden rounded-lg bg-subtle ring-1 ring-inset ring-black/6 dark:ring-white/10",
                  previewPhotos.length === 1
                    ? "aspect-[16/9] sm:aspect-[4/3]"
                    : previewPhotos.length === 2
                      ? "aspect-[4/3]"
                      : "aspect-square sm:aspect-[4/3]",
                  index === 3 && "hidden sm:block",
                  index === 4 && "hidden md:block",
                )}
              >
                <PhotoImage
                  src={photo.thumbUrl}
                  photoId={photo.id}
                  alt={photo.caption || `Photo taken ${photo.log_date}`}
                  loading={priority ? "eager" : "lazy"}
                  fetchPriority={priority && index < 2 ? "high" : undefined}
                  decoding="async"
                  fallbackLabel="Photo"
                />
                {showMobileOverflow ? (
                  <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/68 font-mono text-xs font-semibold text-white tabular-nums sm:hidden">
                    +{mobileOverflow}
                  </div>
                ) : null}
                {showTabletOverflow ? (
                  <div className="absolute inset-0 hidden items-center justify-center bg-zinc-950/68 font-mono text-xs font-semibold text-white tabular-nums sm:flex md:hidden">
                    +{tabletOverflow}
                  </div>
                ) : null}
                {showDesktopOverflow ? (
                  <div className="absolute inset-0 hidden items-center justify-center bg-zinc-950/68 font-mono text-xs font-semibold text-white tabular-nums md:flex">
                    +{desktopOverflow}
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
