import { ArrowLeft, ChevronRight, FolderOpen } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PhotoImage } from "@/components/ui/photo-image";
import {
  formatDayHeading,
  formatMonthHeading,
  type DayBucketModel,
  type MonthFolderSummary,
} from "@/lib/timeline/grouping";
import type { TimelineScope } from "@/lib/timeline/queries";
import { cn } from "@/lib/utils";

function buildFolderQuery(params: {
  scope: TimelineScope;
  memberId: string | null;
  tag: string | null;
  month?: string;
}): string {
  const sp = new URLSearchParams({ view: "folders", scope: params.scope });
  if (params.month) sp.set("month", params.month);
  if (params.scope === "team" && params.memberId) {
    sp.set("member", params.memberId);
  }
  if (params.tag) sp.set("tag", params.tag);
  return `/?${sp.toString()}`;
}

function ContactSheetMosaic({
  urls,
  altPrefix,
  extraCount = 0,
  heightClass = "h-[140px]",
}: {
  urls: string[];
  altPrefix: string;
  extraCount?: number;
  heightClass?: string;
}) {
  if (urls.length === 0) {
    return (
      <div
        className={cn(
          "flex items-center justify-center gap-2 border-b border-border bg-subtle/45 font-mono text-[11px] text-muted-foreground",
          heightClass,
        )}
      >
        <FolderOpen className="h-4 w-4 opacity-60" aria-hidden="true" />
        <span>Notes only</span>
      </div>
    );
  }

  if (urls.length === 1) {
    return (
      <div
        className={cn(
          "relative overflow-hidden border-b border-border bg-subtle",
          heightClass,
        )}
      >
        <PhotoImage
          src={urls[0]}
          alt={`${altPrefix} preview 1`}
          loading="lazy"
          decoding="async"
          fallbackLabel="Pic"
        />
      </div>
    );
  }

  if (urls.length === 2) {
    return (
      <div
        className={cn(
          "grid grid-cols-2 gap-px overflow-hidden border-b border-border bg-border",
          heightClass,
        )}
      >
        {urls.map((url, idx) => (
          <div key={`${altPrefix}-${idx}`} className="relative overflow-hidden bg-subtle">
            <PhotoImage
              src={url}
              alt={`${altPrefix} preview ${idx + 1}`}
              loading="lazy"
              decoding="async"
              fallbackLabel="Pic"
            />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "grid grid-cols-[1.5fr_1fr] grid-rows-2 gap-px overflow-hidden border-b border-border bg-border",
        heightClass,
      )}
    >
      <div className="relative row-span-2 overflow-hidden bg-subtle">
        <PhotoImage
          src={urls[0]}
          alt={`${altPrefix} preview 1`}
          loading="lazy"
          decoding="async"
          fallbackLabel="Pic"
        />
      </div>
      <div className="relative overflow-hidden bg-subtle">
        <PhotoImage
          src={urls[1]}
          alt={`${altPrefix} preview 2`}
          loading="lazy"
          decoding="async"
          fallbackLabel="Pic"
        />
      </div>
      <div className="relative overflow-hidden bg-subtle">
        <PhotoImage
          src={urls[2]}
          alt={`${altPrefix} preview 3`}
          loading="lazy"
          decoding="async"
          fallbackLabel="Pic"
        />
        {extraCount > 0 ? (
          <span className="absolute inset-0 flex items-center justify-center bg-zinc-950/68 font-mono text-xs font-semibold text-white tabular-nums">
            +{extraCount}
          </span>
        ) : null}
      </div>
    </div>
  );
}

interface MonthFoldersGridProps {
  folders: MonthFolderSummary[];
  scope: TimelineScope;
  memberId: string | null;
  tag: string | null;
  todayManila: string;
}

export function MonthFoldersGrid({
  folders,
  scope,
  memberId,
  tag,
  todayManila,
}: MonthFoldersGridProps) {
  if (folders.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-surface/50 px-6 py-12 text-center">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-subtle text-muted-foreground"
        >
          <FolderOpen className="h-4.5 w-4.5" />
        </span>
        <p className="mt-3 text-sm font-medium text-foreground">
          No folders yet
        </p>
        <div className="mt-4 flex items-center justify-center gap-2.5">
          <Button asChild size="sm">
            <Link href="/upload">Upload photos</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href={`/day/${todayManila}`}>Log today</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {folders.map((folder) => {
        const href = buildFolderQuery({
          scope,
          memberId,
          tag,
          month: folder.yearMonth,
        });
        const extraPhotos = Math.max(
          0,
          folder.photoCount - folder.previewThumbUrls.length,
        );

        return (
          <Link
            key={folder.yearMonth}
            href={href}
            className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface transition-[transform,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/25"
          >
            <ContactSheetMosaic
              urls={folder.previewThumbUrls}
              altPrefix={folder.label}
              extraCount={extraPhotos}
            />

            <div className="flex flex-1 flex-col gap-1.5 p-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="truncate text-[14.5px] font-semibold tracking-[-0.015em] text-foreground">
                  {folder.label}
                </h2>
                <span className="shrink-0 font-mono text-xs font-semibold text-primary tabular-nums">
                  {folder.renderedHours.toFixed(1)}h
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {folder.dayCount} day{folder.dayCount === 1 ? "" : "s"} ·{" "}
                  {folder.photoCount} pic{folder.photoCount === 1 ? "" : "s"}
                  {folder.noteCount > 0
                    ? ` · ${folder.noteCount} note${folder.noteCount === 1 ? "" : "s"}`
                    : ""}
                </p>
                <ChevronRight
                  className="h-3.5 w-3.5 shrink-0 text-muted-foreground/55 transition-transform duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-foreground"
                  aria-hidden="true"
                />
              </div>

              {scope === "mine" &&
              (folder.pendingCount > 0 || folder.rejectedCount > 0) ? (
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10.5px] tabular-nums">
                  {folder.pendingCount > 0 ? (
                    <span className="rounded-full bg-amber-500/12 px-2 py-0.5 font-medium text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
                      {folder.pendingCount} pending
                    </span>
                  ) : null}
                  {folder.rejectedCount > 0 ? (
                    <span className="rounded-full bg-destructive/10 px-2 py-0.5 font-medium text-destructive">
                      {folder.rejectedCount} needs edit
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </Link>
        );
      })}
    </div>
  );
}

interface DayFoldersListProps {
  yearMonth: string;
  days: DayBucketModel[];
  scope: TimelineScope;
  memberId: string | null;
  tag: string | null;
  todayManila: string;
}

export function DayFoldersList({
  yearMonth,
  days,
  scope,
  memberId,
  tag,
  todayManila,
}: DayFoldersListProps) {
  const allMonthsHref = buildFolderQuery({ scope, memberId, tag });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
        <div className="flex min-w-0 items-center gap-2 text-xs">
          <Link
            href={allMonthsHref}
            className="inline-flex h-7 items-center gap-1 rounded-md px-1.5 font-medium text-muted-foreground transition-colors duration-120 hover:bg-subtle hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Months
          </Link>
          <span aria-hidden="true" className="text-muted-foreground/45">
            /
          </span>
          <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold text-foreground">
            <FolderOpen
              className="h-3.5 w-3.5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span className="truncate">{formatMonthHeading(yearMonth)}</span>
          </span>
        </div>

        <span className="rounded-md bg-subtle px-2 py-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
          {days.length} day{days.length === 1 ? "" : "s"}
        </span>
      </div>

      {days.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-surface/50 px-6 py-12 text-center">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-subtle text-muted-foreground"
          >
            <FolderOpen className="h-4.5 w-4.5" />
          </span>
          <p className="mt-3 text-sm font-medium text-foreground">
            No day folders in {formatMonthHeading(yearMonth)}
          </p>
          <div className="mt-4 flex items-center justify-center gap-2.5">
            <Button asChild size="sm">
              <Link href="/upload">Upload photos</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href={`/day/${todayManila}`}>Log today</Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {days.map((day) => {
            const sp = new URLSearchParams({ from: "folders" });
            if (scope === "team") {
              sp.set("scope", "team");
              if (memberId) sp.set("member", memberId);
            }
            const href = `/day/${day.date}?${sp.toString()}`;
            const isToday = day.date === todayManila;
            const firstLogNote = day.logs.find(
              (log) => log.summary.trim().length > 0,
            );
            const firstPhotoNote = day.photos.find(
              (p) => p.caption.trim().length > 0,
            );
            const noteCount =
              day.logs.filter((l) => l.summary.trim().length > 0).length +
              day.photos.filter((p) => p.caption.trim().length > 0).length;
            const pendingCount =
              scope === "mine"
                ? day.photos.filter((p) => p.status === "pending").length
                : 0;
            const rejectedCount =
              scope === "mine"
                ? day.photos.filter((p) => p.status === "rejected").length
                : 0;
            const thumbUrls = day.photos
              .slice(0, 3)
              .map((p) => p.thumbUrl)
              .filter((u): u is string => Boolean(u));
            const extraCount = Math.max(0, day.photoCount - thumbUrls.length);

            return (
              <Link
                key={day.date}
                href={href}
                className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface transition-[transform,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/25"
              >
                {thumbUrls.length > 0 ? (
                  <ContactSheetMosaic
                    urls={thumbUrls}
                    altPrefix={formatDayHeading(day.date)}
                    extraCount={extraCount}
                    heightClass="h-[118px]"
                  />
                ) : null}

                <div className="flex flex-1 flex-col gap-1.5 p-3.5">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <h3 className="truncate text-[14px] font-semibold tracking-[-0.015em] text-foreground">
                          {formatDayHeading(day.date)}
                        </h3>
                        {isToday ? (
                          <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-primary">
                            Today
                          </span>
                        ) : null}
                      </div>
                      <span className="shrink-0 rounded-md bg-subtle px-2 py-0.5 font-mono text-xs font-semibold text-foreground tabular-nums">
                        {day.renderedHours.toFixed(1)}h
                      </span>
                    </div>

                    <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {day.photoCount} pic{day.photoCount === 1 ? "" : "s"}
                      {noteCount > 0
                        ? ` · ${noteCount} note${noteCount === 1 ? "" : "s"}`
                        : ""}
                    </p>

                    {pendingCount > 0 || rejectedCount > 0 ? (
                      <div className="flex flex-wrap gap-1.5 font-mono text-[10.5px] tabular-nums">
                        {pendingCount > 0 ? (
                          <span className="rounded-full bg-amber-500/12 px-2 py-0.5 font-medium text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
                            {pendingCount} pending
                          </span>
                        ) : null}
                        {rejectedCount > 0 ? (
                          <span className="rounded-full bg-destructive/10 px-2 py-0.5 font-medium text-destructive">
                            {rejectedCount} needs edit
                          </span>
                        ) : null}
                      </div>
                    ) : null}

                    {firstLogNote ? (
                      <p className="line-clamp-2 [overflow-wrap:anywhere] text-xs leading-relaxed text-muted-foreground">
                        {firstLogNote.summary}
                      </p>
                    ) : firstPhotoNote ? (
                      <p className="line-clamp-2 [overflow-wrap:anywhere] text-xs leading-relaxed text-muted-foreground">
                        {firstPhotoNote.caption}
                      </p>
                    ) : null}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
