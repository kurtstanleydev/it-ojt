import { PhotoImage } from "@/components/ui/photo-image";
import {
  DAY_STATUS_META,
  normalizeDayStatus,
} from "@/lib/daily-log/constants";
import type { ReportPageData } from "@/lib/reports/queries";
import { toManilaDateParts } from "@/lib/time";
import { formatDayHeading } from "@/lib/timeline/grouping";

interface PrintableReportProps {
  report: ReportPageData;
  showAuthorColumn: boolean;
}

export function PrintableReport({
  report,
  showAuthorColumn,
}: PrintableReportProps) {
  const flatLogs = report.days.flatMap((day) =>
    day.logs.map((log) => ({ ...log, date: day.date })),
  );
  const daysWithPhotos = report.days.filter((day) => day.photos.length > 0);
  const organizationName = report.organizationName.trim();
  const supervisorName = report.supervisorName.trim();
  const schoolName = report.subjectSchoolName.trim();
  const programSection = report.subjectProgramSection.trim();
  const studentId = report.subjectStudentId.trim();
  const adviserName = report.subjectAdviserName.trim();
  const internMetaLine = [schoolName, programSection, studentId ? `ID: ${studentId}` : ""]
    .filter(Boolean)
    .join(" · ");
  const hasReflection = Boolean(
    report.weeklyReflection &&
      (report.weeklyReflection.key_learnings.trim() ||
        report.weeklyReflection.challenges.trim() ||
        report.weeklyReflection.next_steps.trim()),
  );
  const photoSectionNumber = hasReflection ? 3 : 2;

  return (
    <div className="rounded-xl border border-border bg-subtle/45 p-2.5 print:rounded-none print:border-0 print:bg-white print:p-0 sm:p-5 lg:p-6">
      <article className="space-y-7 rounded-lg border border-border bg-surface p-4 print:rounded-none print:border-0 print:bg-white print:p-0 sm:space-y-8 sm:p-8 lg:p-10">
        {/* Letterhead & Period Summary */}
        <header className="space-y-5 border-b border-border pb-5 print:border-b-2 print:border-zinc-900">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              {organizationName ? (
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-primary print:text-zinc-900">
                  {organizationName}
                </p>
              ) : null}
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground print:text-zinc-600">
                {report.workspaceName}
              </p>
              <h2 className="pt-0.5 text-lg font-semibold tracking-[-0.02em] text-foreground print:text-zinc-950 sm:text-2xl">
                {report.periodTitle}
              </h2>
              <p className="font-mono text-xs text-muted-foreground tabular-nums print:text-zinc-600">
                {report.mode === "month" || (report.mode === "range" && !report.isFullRange)
                  ? `${report.periodSubtitle} · ${report.dateFrom} to ${report.dateTo}`
                  : report.periodSubtitle}
              </p>
              {internMetaLine ? (
                <p className="pt-0.5 text-xs text-muted-foreground print:text-zinc-700">
                  {internMetaLine}
                </p>
              ) : null}
            </div>

            <div className="shrink-0 sm:text-right">
              <p className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted-foreground print:text-zinc-600">
                Generated
              </p>
              <p className="mt-0.5 font-mono text-xs font-medium text-foreground tabular-nums print:text-zinc-900">
                {report.generatedDate}
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-2.5 print:grid-cols-4 print:gap-2 lg:grid-cols-4">
            <div className="min-w-0 rounded-lg border border-border/80 bg-subtle/35 p-3 print:rounded-md print:border-zinc-300 print:bg-white">
              <dt className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-muted-foreground print:text-zinc-600">
                {showAuthorColumn ? "Scope" : "Intern"}
              </dt>
              <dd className="mt-1 truncate text-[13.5px] font-semibold text-foreground print:text-zinc-950">
                {report.subjectName}
              </dd>
            </div>

            <div className="min-w-0 rounded-lg border border-border/80 bg-subtle/35 p-3 print:rounded-md print:border-zinc-300 print:bg-white">
              <dt className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-muted-foreground print:text-zinc-600">
                Period Hours
              </dt>
              <dd className="mt-1 whitespace-nowrap font-mono text-[13.5px] font-semibold text-foreground tabular-nums print:text-zinc-950">
                {report.periodRenderedHours.toFixed(2)}{" "}
                <span className="text-[11px] font-normal text-muted-foreground print:text-zinc-600">
                  hrs
                </span>
              </dd>
            </div>

            <div className="min-w-0 rounded-lg border border-border/80 bg-subtle/35 p-3 print:rounded-md print:border-zinc-300 print:bg-white">
              <dt className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-muted-foreground print:text-zinc-600">
                {showAuthorColumn ? "Logged Entries" : "Cumulative OJT"}
              </dt>
              <dd className="mt-1 truncate whitespace-nowrap font-mono text-[12.5px] font-semibold text-foreground tabular-nums print:text-zinc-950 sm:text-[13.5px]">
                {showAuthorColumn ? (
                  <>
                    {flatLogs.length} log{flatLogs.length === 1 ? "" : "s"}
                  </>
                ) : (
                  <>
                    {report.progress.totalRendered.toFixed(2)}/
                    {report.progress.requiredHours.toFixed(0)}{" "}
                    <span className="text-[11px] font-normal text-muted-foreground print:text-zinc-600">
                      hrs
                    </span>
                  </>
                )}
              </dd>
            </div>

            <div className="min-w-0 rounded-lg border border-border/80 bg-subtle/35 p-3 print:rounded-md print:border-zinc-300 print:bg-white">
              <dt className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-muted-foreground print:text-zinc-600">
                Documentation
              </dt>
              <dd className="mt-1 whitespace-nowrap font-mono text-[13.5px] font-semibold text-foreground tabular-nums print:text-zinc-950">
                {report.totalPhotos}{" "}
                <span className="text-[11px] font-normal text-muted-foreground print:text-zinc-600">
                  photo{report.totalPhotos === 1 ? "" : "s"}
                </span>
              </dd>
            </div>
          </dl>
        </header>

        {/* Section 1: Daily Time Record */}
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-foreground print:text-zinc-900">
              1. Daily Time Record &amp; Accomplishments
            </h3>
            <span className="shrink-0 whitespace-nowrap font-mono text-xs text-muted-foreground tabular-nums print:text-zinc-600">
              {flatLogs.length} entr{flatLogs.length === 1 ? "y" : "ies"}
            </span>
          </div>

          {flatLogs.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-subtle/25 px-4 py-6 text-center text-xs text-muted-foreground print:rounded-none print:border-0 print:border-t print:border-zinc-300 print:bg-white print:px-0 print:py-4 print:text-left">
              No daily logs recorded for this period.
            </div>
          ) : (
            <>
              {/* Mobile DTR list */}
              <div className="overflow-hidden rounded-lg border border-border divide-y divide-border lg:hidden print:hidden">
                {flatLogs.map((log) => (
                  <div key={log.id} className="p-3 text-xs">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-foreground">
                        {formatDayHeading(log.log_date)}
                      </span>
                      <span className="shrink-0 font-mono font-semibold text-foreground tabular-nums">
                        {log.rendered_hours.toFixed(2)}h
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                      {showAuthorColumn && log.authorName
                        ? `${log.authorName} · `
                        : ""}
                      {(() => {
                        const st = normalizeDayStatus(log.day_status);
                        const prefix = st !== "regular" ? `${DAY_STATUS_META[st].shortLabel} · ` : "";
                        const shift =
                          log.time_in && log.time_out
                            ? `${log.time_in.slice(0, 5)}–${log.time_out.slice(0, 5)}`
                            : st !== "regular"
                              ? DAY_STATUS_META[st].label
                              : "Shift not recorded";
                        return st !== "regular" && (!log.time_in || !log.time_out)
                          ? shift
                          : `${prefix}${shift}`;
                      })()}
                    </p>
                    {log.summary ? (
                      <p className="mt-1.5 [overflow-wrap:anywhere] leading-relaxed text-foreground/90">
                        {log.summary}
                      </p>
                    ) : null}
                  </div>
                ))}
                <div className="flex items-center justify-between bg-subtle/60 px-3 py-2.5 text-xs font-semibold">
                  <span>Total Rendered Hours</span>
                  <span className="font-mono tabular-nums">
                    {report.periodRenderedHours.toFixed(2)} hrs
                  </span>
                </div>
              </div>

              {/* Desktop & Print DTR Table */}
              <div className="hidden overflow-x-auto rounded-lg border border-border print:block print:rounded-none print:border-zinc-300 lg:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border bg-subtle/60 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground print:border-zinc-300 print:bg-zinc-100 print:text-zinc-900">
                      <th className="px-3.5 py-2.5">Date</th>
                      {showAuthorColumn ? (
                        <th className="px-3.5 py-2.5">Intern</th>
                      ) : null}
                      <th className="px-3.5 py-2.5">Shift</th>
                      <th className="px-3.5 py-2.5 text-right">Hours</th>
                      <th className="px-3.5 py-2.5">Accomplishments</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border print:divide-zinc-200">
                    {flatLogs.map((log) => (
                      <tr key={log.id} className="align-top">
                        <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-xs text-foreground tabular-nums print:text-zinc-900">
                          {log.log_date}
                        </td>
                        {showAuthorColumn ? (
                          <td className="whitespace-nowrap px-3.5 py-2.5 text-xs font-medium text-foreground print:text-zinc-900">
                            {log.authorName}
                          </td>
                        ) : null}
                        <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-xs text-muted-foreground tabular-nums print:text-zinc-700">
                          {(() => {
                            const st = normalizeDayStatus(log.day_status);
                            if (log.time_in && log.time_out) {
                              const shift = `${log.time_in.slice(0, 5)}–${log.time_out.slice(0, 5)}`;
                              return st !== "regular"
                                ? `${shift} (${DAY_STATUS_META[st].shortLabel})`
                                : shift;
                            }
                            return st !== "regular" ? DAY_STATUS_META[st].label : "—";
                          })()}
                        </td>
                        <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-mono text-xs font-semibold text-foreground tabular-nums print:text-zinc-900">
                          {log.rendered_hours.toFixed(2)}
                        </td>
                        <td className="px-3.5 py-2.5 [overflow-wrap:anywhere] text-xs leading-relaxed text-foreground print:text-zinc-900">
                          {log.summary || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-border bg-subtle/60 font-semibold print:border-zinc-400 print:bg-zinc-100">
                      <td
                        colSpan={showAuthorColumn ? 3 : 2}
                        className="px-3.5 py-2.5 text-xs text-foreground print:text-zinc-900"
                      >
                        Total Rendered Hours
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-mono text-xs text-foreground tabular-nums print:text-zinc-950">
                        {report.periodRenderedHours.toFixed(2)} hrs
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-xs font-normal text-muted-foreground tabular-nums print:text-zinc-700">
                        {flatLogs.length} log{flatLogs.length === 1 ? "" : "s"}{" "}
                        · {report.totalPhotos} photo
                        {report.totalPhotos === 1 ? "" : "s"}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </>
          )}
        </section>

        {/* Optional Section 2: Weekly Reflection */}
        {hasReflection && report.weeklyReflection ? (
          <section className="print-break-avoid space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-foreground print:text-zinc-900">
              2. Weekly Reflection &amp; Learning Summary
            </h3>
            <div className="space-y-3 rounded-lg border border-border bg-subtle/20 p-4 text-xs print:rounded-none print:border-zinc-300 print:bg-white">
              {report.weeklyReflection.key_learnings.trim() ? (
                <div className="space-y-1">
                  <p className="font-semibold uppercase tracking-[0.05em] text-muted-foreground print:text-zinc-700">
                    Key Learnings &amp; Accomplishments
                  </p>
                  <p className="whitespace-pre-line [overflow-wrap:anywhere] leading-relaxed text-foreground print:text-zinc-900">
                    {report.weeklyReflection.key_learnings}
                  </p>
                </div>
              ) : null}
              {report.weeklyReflection.challenges.trim() ? (
                <div className="space-y-1">
                  <p className="font-semibold uppercase tracking-[0.05em] text-muted-foreground print:text-zinc-700">
                    Challenges Encountered
                  </p>
                  <p className="whitespace-pre-line [overflow-wrap:anywhere] leading-relaxed text-foreground print:text-zinc-900">
                    {report.weeklyReflection.challenges}
                  </p>
                </div>
              ) : null}
              {report.weeklyReflection.next_steps.trim() ? (
                <div className="space-y-1">
                  <p className="font-semibold uppercase tracking-[0.05em] text-muted-foreground print:text-zinc-700">
                    Plan for Next Week
                  </p>
                  <p className="whitespace-pre-line [overflow-wrap:anywhere] leading-relaxed text-foreground print:text-zinc-900">
                    {report.weeklyReflection.next_steps}
                  </p>
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        {/* Photo Appendix */}
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-foreground print:text-zinc-900">
              {photoSectionNumber}. Photo Documentation Appendix
            </h3>
            <span className="shrink-0 whitespace-nowrap font-mono text-xs text-muted-foreground tabular-nums print:text-zinc-600">
              {report.totalPhotos} photo{report.totalPhotos === 1 ? "" : "s"}
            </span>
          </div>

          {daysWithPhotos.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-subtle/25 px-4 py-6 text-center text-xs text-muted-foreground print:rounded-none print:border-0 print:border-t print:border-zinc-300 print:bg-white print:px-0 print:py-4 print:text-left">
              No approved documentation photos in this period.
            </div>
          ) : (
            <div className="space-y-6">
              {daysWithPhotos.map((day) => (
                <div key={day.date} className="print-break-avoid space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-2 print:border-zinc-300">
                    <p className="text-sm font-semibold text-foreground print:text-zinc-950">
                      {formatDayHeading(day.date)}
                    </p>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums print:text-zinc-600">
                      {day.renderedHours.toFixed(2)} hrs · {day.photos.length}{" "}
                      photo{day.photos.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  <div
                    className={
                      day.photos.length === 1
                        ? "grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3 print:grid-cols-3"
                        : "grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 print:grid-cols-3"
                    }
                  >
                    {day.photos.map((photo) => {
                      const { timeHHmm } = toManilaDateParts(photo.captured_at);
                      const timeLabel = `${timeHHmm.slice(0, 2)}:${timeHHmm.slice(2, 4)}`;
                      const isSingle = day.photos.length === 1;
                      return (
                        <figure
                          key={photo.id}
                          className="print-break-avoid space-y-1.5"
                        >
                          <div
                            className={`overflow-hidden rounded-lg border border-border bg-subtle print:rounded-md print:border-zinc-300 print:bg-zinc-100 ${
                              isSingle
                                ? "aspect-[16/10] sm:aspect-4/3 print:aspect-4/3"
                                : "aspect-4/3"
                            }`}
                          >
                            <PhotoImage
                              data-report-photo="true"
                              src={photo.thumbUrl}
                              alt={
                                photo.caption ||
                                `Documentation photo at ${timeLabel}`
                              }
                              loading="lazy"
                              decoding="async"
                            />
                          </div>
                          <figcaption className="space-y-0.5 text-xs">
                            <p className="font-mono text-[11px] text-muted-foreground tabular-nums print:text-zinc-600">
                              {timeLabel} PHT
                              {showAuthorColumn && photo.authorName
                                ? ` · ${photo.authorName}`
                                : ""}
                            </p>
                            {photo.caption ? (
                              <p className="[overflow-wrap:anywhere] text-foreground print:text-zinc-900">
                                {photo.caption}
                              </p>
                            ) : null}
                          </figcaption>
                        </figure>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Sign-off Footer */}
        <footer className="print-break-avoid border-t border-border pt-6 print:border-zinc-300">
          <p className="text-xs text-muted-foreground print:text-zinc-600">
            I hereby certify that the daily time entries and documentation above
            are accurate records of rendered internship hours.
          </p>

          <div
            className={`mt-8 grid grid-cols-1 gap-8 ${
              adviserName ? "sm:grid-cols-3 print:grid-cols-3" : "sm:grid-cols-2 print:grid-cols-2"
            }`}
          >
            <div>
              <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-muted-foreground print:text-zinc-600">
                Prepared by
              </p>
              <div className="mt-10 border-b border-foreground/35 print:border-zinc-700" />
              <p className="mt-2 text-sm font-semibold text-foreground print:text-zinc-950">
                {showAuthorColumn
                  ? "Intern / Representative"
                  : report.subjectName}
              </p>
              <p className="text-xs text-muted-foreground print:text-zinc-600">
                {showAuthorColumn
                  ? "OJT Team"
                  : programSection
                    ? `OJT Intern · ${programSection}`
                    : "OJT Intern"}
              </p>
              <div className="mt-2 flex items-end gap-2 font-mono text-xs text-muted-foreground print:text-zinc-600">
                <span>Date:</span>
                <span
                  className="mb-0.5 inline-block w-32 border-b border-foreground/35 print:border-zinc-700"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div>
              <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-muted-foreground print:text-zinc-600">
                Verified &amp; Approved by
              </p>
              <div className="mt-10 border-b border-foreground/35 print:border-zinc-700" />
              <p className="mt-2 text-sm font-semibold text-foreground print:text-zinc-950">
                {supervisorName || "Supervisor / OJT Adviser"}
              </p>
              <p className="text-xs text-muted-foreground print:text-zinc-600">
                {organizationName
                  ? `Supervisor · ${organizationName}`
                  : "On-Site Supervisor / Adviser"}
              </p>
              <div className="mt-2 flex items-end gap-2 font-mono text-xs text-muted-foreground print:text-zinc-600">
                <span>Date:</span>
                <span
                  className="mb-0.5 inline-block w-32 border-b border-foreground/35 print:border-zinc-700"
                  aria-hidden="true"
                />
              </div>
            </div>

            {adviserName ? (
              <div>
                <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-muted-foreground print:text-zinc-600">
                  Noted by
                </p>
                <div className="mt-10 border-b border-foreground/35 print:border-zinc-700" />
                <p className="mt-2 text-sm font-semibold text-foreground print:text-zinc-950">
                  {adviserName}
                </p>
                <p className="text-xs text-muted-foreground print:text-zinc-600">
                  {schoolName ? `OJT Adviser · ${schoolName}` : "School OJT Adviser"}
                </p>
                <div className="mt-2 flex items-end gap-2 font-mono text-xs text-muted-foreground print:text-zinc-600">
                  <span>Date:</span>
                  <span
                    className="mb-0.5 inline-block w-32 border-b border-foreground/35 print:border-zinc-700"
                    aria-hidden="true"
                  />
                </div>
              </div>
            ) : null}
          </div>
        </footer>
      </article>
    </div>
  );
}
