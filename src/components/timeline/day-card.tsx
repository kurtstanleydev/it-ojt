import { ChevronRight, Plus } from "lucide-react";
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

const WEEKDAYS_SHORT = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;
const WEEKDAYS_LONG = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;
const MONTHS_SHORT = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
] as const;

function parseDayStamp(dateStr: string) {
  const [y = 2026, m = 1, d = 1] = dateStr.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay();
  return {
    dayNum: String(d),
    dowShort: WEEKDAYS_SHORT[dow] ?? "DAY",
    dowLong: WEEKDAYS_LONG[dow] ?? "Day",
    monthShort: MONTHS_SHORT[m - 1] ?? "MON",
  };
}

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

  const stamp = parseDayStamp(day.date);
  const firstSummary = day.logs.find((log) => log.summary.trim().length > 0);
  const firstShift = day.logs.find((log) => log.time_in && log.time_out);
  const activeClockIn = day.logs.find((log) => log.time_in && !log.time_out);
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
        ? `${firstShift.time_in.slice(0, 5)}–${firstShift.time_out.slice(0, 5)}${firstShift.break_minutes > 0 ? ` · ${firstShift.break_minutes}m` : ""}`
        : activeClockIn?.time_in
          ? `${activeClockIn.time_in.slice(0, 5)}–active`
          : null;

  // Slim 1-line quick-log row for empty days in Week view
  if (isEmpty && !compact) {
    return (
      <Link
        id={`day-card-${day.date}`}
        href={href}
        className={cn(
          "group scroll-mt-20 flex items-center justify-between gap-3 rounded-xl border border-dashed border-border/85 bg-surface/40 px-3.5 py-2.5 text-xs transition-colors duration-120 active:bg-subtle/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:rounded-none sm:border-0 sm:bg-transparent sm:px-2 sm:py-3 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/40",
          isToday && "border-primary/40 bg-accent-soft/40",
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex w-10 shrink-0 items-baseline justify-center gap-1 font-mono text-[11px] text-muted-foreground tabular-nums sm:w-[52px]">
            <span className="font-semibold">{stamp.dowShort}</span>
            <span
              className={cn(
                "text-xs font-bold",
                isToday ? "text-primary" : "text-foreground/75",
              )}
            >
              {stamp.dayNum}
            </span>
          </span>
          <span className="truncate text-muted-foreground">
            {formatDayHeading(day.date)}
            <span className="hidden sm:inline"> · No shift logged</span>
          </span>
          {isToday ? (
            <span className="rounded-full bg-accent-soft px-1.5 py-0.5 text-[10px] font-semibold leading-none text-primary">
              Today
            </span>
          ) : null}
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-medium text-primary">
          <Plus className="h-3 w-3" aria-hidden="true" />
          Log shift
        </span>
      </Link>
    );
  }

  const desktopLimit = compact ? 4 : 5;
  const mobileLimit = 3;
  const desktopPhotos = day.photos.slice(0, desktopLimit);
  const mobilePhotos = day.photos.slice(0, mobileLimit);
  const desktopOverflow = Math.max(0, day.photoCount - desktopLimit);
  const mobileOverflow = Math.max(0, day.photoCount - mobileLimit);

  return (
    <Link
      id={`day-card-${day.date}`}
      href={href}
      className="group scroll-mt-20 block rounded-xl border border-border bg-surface p-3 transition-[transform,border-color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.992] active:bg-subtle/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:rounded-none sm:border-0 sm:bg-transparent sm:px-2 sm:py-3.5 sm:active:scale-100 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/40"
    >
      {/* Mobile Date-Stamp Card Layout (< sm) */}
      <div className="space-y-2 sm:hidden">
        <div className="flex items-center gap-2.5">
          <div
            aria-hidden="true"
            className={cn(
              "flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-lg font-mono tabular-nums",
              isToday
                ? "bg-primary text-primary-foreground"
                : "bg-subtle text-foreground",
            )}
          >
            <span
              className={cn(
                "text-[8.5px] font-semibold leading-none tracking-[0.05em]",
                isToday ? "opacity-85" : "text-muted-foreground",
              )}
            >
              {stamp.monthShort}
            </span>
            <span className="mt-0.5 text-[14px] font-bold leading-none">
              {stamp.dayNum}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5">
                <h3 className="truncate text-[13.5px] font-semibold tracking-[-0.015em] text-foreground">
                  {stamp.dowLong}
                </h3>
                {isToday ? (
                  <span className="rounded-full bg-accent-soft px-1.5 py-0.5 text-[9.5px] font-semibold leading-none text-primary">
                    Today
                  </span>
                ) : null}
                {nonRegularStatus ? (
                  <span className="rounded-full bg-subtle px-1.5 py-0.5 text-[9.5px] font-medium leading-none text-muted-foreground">
                    {nonRegularStatus}
                  </span>
                ) : null}
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <span className="rounded-md bg-subtle px-1.5 py-0.5 font-mono text-xs font-semibold text-foreground tabular-nums">
                  {day.renderedHours.toFixed(1)}h
                </span>
                <ChevronRight
                  className="h-3.5 w-3.5 text-muted-foreground/55"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10.5px] text-muted-foreground tabular-nums">
              {shiftLabel ? <span>{shiftLabel}</span> : null}
              {day.photoCount > 0 ? (
                <span>
                  {day.photoCount} pic{day.photoCount === 1 ? "" : "s"}
                </span>
              ) : null}
              {pendingCount > 0 ? (
                <span className="font-medium text-amber-700 dark:text-amber-300">
                  {pendingCount} pending
                </span>
              ) : null}
              {rejectedCount > 0 ? (
                <span className="font-medium text-destructive">
                  {rejectedCount} needs edit
                </span>
              ) : null}
            </div>
          </div>
        </div>

        {firstSummary ? (
          <p className="line-clamp-2 [overflow-wrap:anywhere] text-xs leading-relaxed text-muted-foreground">
            {scope === "team" && firstSummary.authorName ? (
              <span className="font-medium text-foreground">
                {firstSummary.authorName}:{" "}
              </span>
            ) : null}
            {firstSummary.summary}
          </p>
        ) : null}

        {mobilePhotos.length > 0 ? (
          <div
            className={cn(
              "grid gap-1.5 pt-0.5",
              mobilePhotos.length === 1
                ? "grid-cols-1"
                : mobilePhotos.length === 2
                  ? "grid-cols-2"
                  : "grid-cols-3",
            )}
          >
            {mobilePhotos.map((photo, index) => {
              const showMore =
                mobileOverflow > 0 && index === mobilePhotos.length - 1;
              return (
                <div
                  key={photo.id}
                  className={cn(
                    "relative overflow-hidden rounded-lg bg-subtle ring-1 ring-inset ring-black/8 dark:ring-white/10",
                    mobilePhotos.length === 1 ? "aspect-[16/9]" : "aspect-[4/3]",
                  )}
                >
                  <PhotoImage
                    src={photo.thumbUrl}
                    photoId={photo.id}
                    alt={photo.caption || `Photo taken ${photo.log_date}`}
                    loading={priority ? "eager" : "lazy"}
                    fetchPriority={priority && index === 0 ? "high" : undefined}
                    decoding="async"
                    fallbackLabel=""
                  />
                  {showMore ? (
                    <span className="absolute inset-0 flex items-center justify-center bg-zinc-950/68 font-mono text-xs font-semibold text-white tabular-nums">
                      +{mobileOverflow}
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* Desktop Editorial Ledger Row (>= sm) */}
      <div className="hidden sm:grid sm:grid-cols-[52px_minmax(0,1fr)_auto] sm:items-start sm:gap-4">
        {/* Left Date Gutter */}
        <div className="flex flex-col items-center pt-0.5 font-mono tabular-nums">
          <span
            className={cn(
              "text-[10px] font-semibold tracking-[0.06em]",
              isToday ? "text-primary" : "text-muted-foreground",
            )}
          >
            {stamp.dowShort}
          </span>
          <span
            className={cn(
              "mt-0.5 flex items-center justify-center font-bold leading-none",
              isToday
                ? "h-7 w-8 rounded-md bg-primary text-[14px] text-primary-foreground"
                : "text-[18px] text-foreground",
            )}
          >
            {stamp.dayNum}
          </span>
        </div>

        {/* Center Narrative + 4:3 Filmstrip */}
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="sr-only">{formatDayHeading(day.date)}</h3>
            {shiftLabel ? (
              <span className="font-mono text-[11.5px] text-muted-foreground tabular-nums">
                {shiftLabel}
              </span>
            ) : (
              <span className="text-xs font-medium text-muted-foreground">
                {formatDayHeading(day.date)}
              </span>
            )}
            {isToday ? (
              <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold leading-none text-primary">
                Today
              </span>
            ) : null}
            {nonRegularStatus ? (
              <span className="rounded-full bg-subtle px-2 py-0.5 text-[10px] font-medium leading-none text-muted-foreground">
                {nonRegularStatus}
              </span>
            ) : null}
            {pendingCount > 0 ? (
              <span className="rounded-full bg-amber-500/12 px-2 py-0.5 font-mono text-[10px] font-medium leading-none text-amber-700 tabular-nums dark:bg-amber-400/15 dark:text-amber-300">
                {pendingCount} pending
              </span>
            ) : null}
            {rejectedCount > 0 ? (
              <span className="rounded-full bg-destructive/10 px-2 py-0.5 font-mono text-[10px] font-medium leading-none text-destructive tabular-nums">
                {rejectedCount} needs edit
              </span>
            ) : null}
          </div>

          {firstSummary ? (
            <p className="line-clamp-2 max-w-2xl [overflow-wrap:anywhere] text-[13px] leading-relaxed text-foreground/90">
              {scope === "team" && firstSummary.authorName ? (
                <span className="font-semibold text-foreground">
                  {firstSummary.authorName}:{" "}
                </span>
              ) : null}
              {firstSummary.summary}
            </p>
          ) : isEmpty ? (
            <p className="text-xs text-muted-foreground/75">No entries logged</p>
          ) : null}

          {desktopPhotos.length > 0 ? (
            <div
              className={cn(
                "grid gap-2 pt-1",
                compact
                  ? "max-w-[336px] grid-cols-4"
                  : "max-w-[540px] grid-cols-4 md:grid-cols-5",
              )}
            >
              {desktopPhotos.map((photo, index) => {
                const showMore =
                  desktopOverflow > 0 && index === desktopPhotos.length - 1;
                return (
                  <div
                    key={photo.id}
                    className={cn(
                      "relative aspect-[4/3] overflow-hidden rounded-lg bg-subtle ring-1 ring-inset ring-black/8 dark:ring-white/10",
                      !compact && index === 4 && "hidden md:block",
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
                    {showMore ? (
                      <span className="absolute inset-0 flex items-center justify-center bg-zinc-950/68 font-mono text-[11px] font-semibold text-white tabular-nums">
                        +{desktopOverflow}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>

        {/* Right Hours + Count */}
        <div className="flex shrink-0 flex-col items-end gap-1 pt-0.5 font-mono tabular-nums">
          <div className="flex items-center gap-1.5">
            <span className="rounded-md bg-subtle px-2 py-0.5 text-xs font-semibold text-foreground">
              {day.renderedHours.toFixed(1)}h
            </span>
            <ChevronRight
              className="h-3.5 w-3.5 text-muted-foreground/50 transition-transform duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-foreground"
              aria-hidden="true"
            />
          </div>
          {day.photoCount > 0 ? (
            <span className="pr-5 text-[11px] text-muted-foreground">
              {day.photoCount} pic{day.photoCount === 1 ? "" : "s"}
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
