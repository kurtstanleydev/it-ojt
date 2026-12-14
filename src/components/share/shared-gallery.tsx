"use client";

import { FileSpreadsheet, Images, Table2 } from "lucide-react";
import { useMemo, useState } from "react";
import { SharedDtrTable } from "@/components/share/shared-dtr-table";
import { SharedPhotoLightbox } from "@/components/share/shared-photo-lightbox";
import { Button } from "@/components/ui/button";
import { PhotoImage } from "@/components/ui/photo-image";
import {
  DAY_STATUS_META,
  normalizeDayStatus,
} from "@/lib/daily-log/constants";
import {
  buildDtrCsv,
  downloadCsvFile,
  type CsvDtrRow,
} from "@/lib/media/csv-export";
import type { SharedDayGroup } from "@/lib/share/share-service";
import { getOjtWeekNumber, toManilaDateParts } from "@/lib/time";
import {
  formatDayHeading,
  groupPhotosByHour,
  type TimelinePhotoItem,
} from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";

interface SharedGalleryProps {
  days: SharedDayGroup[];
  allPhotos: TimelinePhotoItem[];
  scopeType: "intern" | "team";
  scopeTitle: string;
  shareLabel: string;
  shareToken: string;
  organizationName: string;
  supervisorName: string;
  subjectOjtStartDate: string | null;
  subjectSchoolName: string;
  subjectProgramSection: string;
  subjectAdviserName: string;
}

export function SharedGallery({
  days,
  allPhotos,
  scopeType,
  scopeTitle,
  shareLabel,
  shareToken,
  organizationName,
  supervisorName,
  subjectOjtStartDate,
  subjectSchoolName,
  subjectProgramSection,
  subjectAdviserName,
}: SharedGalleryProps) {
  const [viewMode, setViewMode] = useState<"timeline" | "dtr">("timeline");
  const [memberFilter, setMemberFilter] = useState<string>("");
  const [tagFilter, setTagFilter] = useState<string>("");
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);

  const memberOptions = useMemo(() => {
    if (scopeType !== "team") return [];
    const byId = new Map<string, string>();
    for (const day of days) {
      for (const log of day.logs) {
        if (log.authorName) byId.set(log.user_id, log.authorName);
      }
      for (const bucket of day.hourBuckets) {
        for (const p of bucket.photos) {
          if (p.authorName) byId.set(p.user_id, p.authorName);
        }
      }
    }
    return [...byId.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [days, scopeType]);

  const tagOptions = useMemo(() => {
    const tags = new Set<string>();
    for (const p of allPhotos) {
      for (const t of p.tags) tags.add(t);
    }
    return [...tags].sort((a, b) => a.localeCompare(b));
  }, [allPhotos]);

  const { filteredDays, filteredPhotos, filteredHours } = useMemo(() => {
    const nextDays: SharedDayGroup[] = [];
    const flatPhotos: TimelinePhotoItem[] = [];
    let hoursSum = 0;

    for (const day of days) {
      const logs = memberFilter
        ? day.logs.filter((l) => l.user_id === memberFilter)
        : day.logs;

      const dayPhotos = day.hourBuckets
        .flatMap((b) => b.photos)
        .filter((p) => {
          if (memberFilter && p.user_id !== memberFilter) return false;
          if (tagFilter && !p.tags.includes(tagFilter)) return false;
          return true;
        });

      const includeDay = tagFilter
        ? dayPhotos.length > 0
        : logs.length > 0 || dayPhotos.length > 0;
      if (!includeDay) continue;

      const dayHours =
        Math.round(
          logs.reduce((sum, l) => sum + Number(l.rendered_hours), 0) * 100,
        ) / 100;
      hoursSum += dayHours;
      flatPhotos.push(...dayPhotos);

      nextDays.push({
        date: day.date,
        logs,
        hourBuckets: groupPhotosByHour(dayPhotos),
        renderedHours: dayHours,
        photoCount: dayPhotos.length,
      });
    }

    return {
      filteredDays: nextDays,
      filteredPhotos: flatPhotos,
      filteredHours: Math.round(hoursSum * 100) / 100,
    };
  }, [days, memberFilter, tagFilter]);

  const activeIndex = useMemo(() => {
    if (!activePhotoId) return null;
    const idx = filteredPhotos.findIndex((p) => p.id === activePhotoId);
    return idx >= 0 ? idx : null;
  }, [activePhotoId, filteredPhotos]);

  const showAuthorColumn = scopeType === "team" && !memberFilter;
  const activeSubjectName = memberFilter
    ? (memberOptions.find((m) => m.id === memberFilter)?.name ?? scopeTitle)
    : scopeTitle;

  function handleExportCsv() {
    const sortedAsc = [...filteredDays].sort((a, b) =>
      a.date.localeCompare(b.date),
    );
    const rows: CsvDtrRow[] = sortedAsc.flatMap<CsvDtrRow>((day) => {
      const ojtWeek = getOjtWeekNumber(subjectOjtStartDate, day.date);
      const ojtWeekLabel = ojtWeek ? `Week ${ojtWeek}` : "Pre-OJT";
      if (day.logs.length === 0) {
        return [
          {
            date: day.date,
            authorName: showAuthorColumn ? "—" : undefined,
            ojtWeekLabel,
            status: "On-site",
            timeIn: "",
            timeOut: "",
            breakMinutes: null,
            renderedHours: 0,
            photoCount: day.photoCount,
            summary: "",
          },
        ];
      }
      return day.logs.map((log, idx) => ({
        date: day.date,
        authorName: log.authorName,
        ojtWeekLabel,
        status: DAY_STATUS_META[normalizeDayStatus(log.day_status)].label,
        timeIn: log.time_in ? log.time_in.slice(0, 5) : "",
        timeOut: log.time_out ? log.time_out.slice(0, 5) : "",
        breakMinutes: log.break_minutes,
        renderedHours: Number(log.rendered_hours),
        photoCount: showAuthorColumn
          ? day.hourBuckets
              .flatMap((b) => b.photos)
              .filter((p) => p.user_id === log.user_id).length
          : idx === 0
            ? day.photoCount
            : 0,
        summary: log.summary,
      }));
    });

    const slug = shareLabel
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const csv = buildDtrCsv({
      rows,
      includeAuthor: showAuthorColumn,
      totalHours: filteredHours,
      totalPhotos: filteredPhotos.length,
    });
    downloadCsvFile(`ojt-shared-dtr_${slug || "export"}.csv`, csv);
  }

  return (
    <div className="space-y-5">
      {/* Supervisor Controls Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-border bg-surface p-2.5 sm:p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Shared view mode"
            className="inline-flex h-8 items-center rounded-lg bg-subtle/80 p-0.5"
          >
            <button
              type="button"
              aria-pressed={viewMode === "timeline"}
              onClick={() => setViewMode("timeline")}
              className={cn(
                "inline-flex h-full items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors",
                viewMode === "timeline"
                  ? "seg-active"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Images className="h-3.5 w-3.5" aria-hidden="true" />
              Timeline
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "dtr"}
              onClick={() => setViewMode("dtr")}
              className={cn(
                "inline-flex h-full items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors",
                viewMode === "dtr"
                  ? "seg-active"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
              DTR Table
            </button>
          </div>

          {memberOptions.length > 1 ? (
            <select
              aria-label="Filter by intern"
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
              className="select-field h-8 rounded-lg border border-border bg-input px-2.5 text-xs font-medium text-foreground"
            >
              <option value="">All interns ({memberOptions.length})</option>
              {memberOptions.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          ) : null}

          {tagOptions.length > 0 && viewMode === "timeline" ? (
            <select
              aria-label="Filter by tag"
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              className="select-field h-8 rounded-lg border border-border bg-input px-2.5 text-xs font-medium text-foreground"
            >
              <option value="">All tags</option>
              {tagOptions.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={filteredDays.length === 0}
          onClick={handleExportCsv}
          className="h-8"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
          DTR CSV
        </Button>
      </div>

      {filteredDays.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-sm font-medium text-foreground">
            No logs or photos match this view.
          </p>
        </div>
      ) : viewMode === "dtr" ? (
        <SharedDtrTable
          days={filteredDays}
          showAuthorColumn={showAuthorColumn}
          totalHours={filteredHours}
          totalPhotos={filteredPhotos.length}
          subjectName={activeSubjectName}
          organizationName={organizationName}
          supervisorName={supervisorName}
          schoolName={subjectSchoolName}
          programSection={subjectProgramSection}
          adviserName={subjectAdviserName}
        />
      ) : (
        <div className="divide-y divide-border">
          {filteredDays.map((day, dayIndex) => (
            <article
              key={day.date}
              className={`print-break-avoid space-y-4 py-6 first:pt-0 ${dayIndex >= 2 ? "cv-auto" : ""}`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold tracking-[-0.01em] text-foreground">
                  {formatDayHeading(day.date)}
                </h2>
                <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground tabular-nums">
                  <span className="font-medium text-foreground">
                    {day.renderedHours.toFixed(1)}h
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {day.photoCount} photo{day.photoCount === 1 ? "" : "s"}
                  </span>
                </div>
              </div>

              {day.logs.length > 0 ? (
                <div className="space-y-2.5 border-l-2 border-border pl-3.5">
                  {day.logs.map((log) => {
                    const st = normalizeDayStatus(log.day_status);
                    return (
                      <div key={log.id} className="space-y-0.5 text-[13px]">
                        <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-foreground">
                              {log.authorName ?? "Intern"}
                            </span>
                            {st !== "regular" ? (
                              <span className="rounded-full bg-subtle px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                {DAY_STATUS_META[st].shortLabel}
                              </span>
                            ) : null}
                          </div>
                          <span className="font-mono text-muted-foreground tabular-nums">
                            {log.time_in && log.time_out
                              ? `${log.time_in.slice(0, 5)}–${log.time_out.slice(0, 5)} · `
                              : ""}
                            {log.rendered_hours.toFixed(1)}h
                          </span>
                        </div>
                        {log.summary ? (
                          <p className="[overflow-wrap:anywhere] leading-relaxed text-muted-foreground">
                            {log.summary}
                          </p>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ) : null}

              {day.hourBuckets.length > 0 ? (
                <div className="space-y-5">
                  {day.hourBuckets.map((bucket, bucketIndex) => (
                    <div key={bucket.hour} className="space-y-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
                          {bucket.label}
                        </span>
                        <div
                          className="h-px flex-1 bg-border/70"
                          aria-hidden="true"
                        />
                      </div>

                      <div
                        className={
                          bucket.photos.length === 1
                            ? "grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3"
                            : "grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4"
                        }
                      >
                        {bucket.photos.map((photo, photoIndex) => {
                          const { timeHHmm } = toManilaDateParts(photo.captured_at);
                          const timeLabel = `${timeHHmm.slice(0, 2)}:${timeHHmm.slice(2, 4)}`;
                          const isAboveFold =
                            dayIndex === 0 && bucketIndex === 0 && photoIndex < 4;
                          return (
                            <button
                              key={photo.id}
                              type="button"
                              onClick={() => setActivePhotoId(photo.id)}
                              className="group min-w-0 text-left transition-[transform,opacity] duration-150 ease-[var(--ease-out)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                            >
                              <div
                                className={`relative overflow-hidden rounded-lg border border-border/75 bg-subtle transition-colors duration-120 [@media(hover:hover)_and_(pointer:fine)]:group-hover:border-foreground/30 ${
                                  bucket.photos.length === 1
                                    ? "aspect-[16/10] sm:aspect-[4/3]"
                                    : "aspect-[4/3]"
                                }`}
                              >
                                <PhotoImage
                                  src={photo.thumbUrl}
                                  photoId={photo.id}
                                  shareToken={shareToken}
                                  alt={
                                    photo.caption ||
                                    `Photo from ${day.date} at ${timeLabel}`
                                  }
                                  loading={isAboveFold ? "eager" : "lazy"}
                                  fetchPriority={
                                    dayIndex === 0 &&
                                    bucketIndex === 0 &&
                                    photoIndex < 2
                                      ? "high"
                                      : undefined
                                  }
                                  decoding="async"
                                />
                                <span className="pointer-events-none absolute bottom-1.5 left-1.5 rounded bg-zinc-950/78 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white tabular-nums">
                                  {timeLabel}
                                </span>
                              </div>
                              {photo.caption ||
                              (showAuthorColumn && photo.authorName) ? (
                                <div className="mt-1.5 space-y-0.5 px-0.5">
                                  {showAuthorColumn && photo.authorName ? (
                                    <p className="truncate text-[11px] font-medium text-muted-foreground">
                                      {photo.authorName}
                                    </p>
                                  ) : null}
                                  {photo.caption ? (
                                    <p className="line-clamp-2 [overflow-wrap:anywhere] text-xs text-foreground">
                                      {photo.caption}
                                    </p>
                                  ) : null}
                                </div>
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}

      <SharedPhotoLightbox
        allPhotos={filteredPhotos}
        activeIndex={activeIndex}
        shareToken={shareToken}
        onSelectPhotoId={setActivePhotoId}
      />
    </div>
  );
}
