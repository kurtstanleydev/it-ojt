import { PhotoImage } from "@/components/ui/photo-image";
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

  return (
    <article className="surface-card space-y-8 p-4 print:rounded-none print:border-0 print:bg-white print:p-0 print:shadow-none sm:p-8">
      <header className="space-y-5 border-b-2 border-foreground/80 pb-5 print:border-zinc-900">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            {organizationName ? (
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground print:text-zinc-900">
                {organizationName}
              </p>
            ) : null}
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground print:text-zinc-600">
              {report.workspaceName}
            </p>
            <h2 className="pt-1 text-xl font-semibold tracking-tight text-foreground print:text-zinc-950 sm:text-2xl">
              {report.periodTitle}
            </h2>
            <p className="font-mono text-xs text-muted-foreground tabular-nums print:text-zinc-600">
              {report.mode === "month"
                ? `${report.periodSubtitle} · ${report.dateFrom} to ${report.dateTo}`
                : report.periodSubtitle}
            </p>
          </div>

          <div className="shrink-0 sm:text-right">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground print:text-zinc-600">
              Date Generated
            </p>
            <p className="mt-0.5 font-mono text-xs font-medium text-foreground tabular-nums print:text-zinc-900">
              {report.generatedDate}
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border print:grid-cols-4 print:border-zinc-300 print:bg-zinc-300 lg:grid-cols-4">
          <div className="min-w-0 bg-canvas p-3 print:bg-white">
            <dt className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground print:text-zinc-600">
              {showAuthorColumn ? "Scope" : "Intern"}
            </dt>
            <dd className="mt-1 truncate text-sm font-semibold text-foreground print:text-zinc-950">
              {report.subjectName}
            </dd>
          </div>

          <div className="min-w-0 bg-canvas p-3 print:bg-white">
            <dt className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground print:text-zinc-600">
              Period Hours
            </dt>
            <dd className="mt-1 whitespace-nowrap font-mono text-[13px] font-semibold text-foreground tabular-nums print:text-zinc-950 sm:text-sm">
              {report.periodRenderedHours.toFixed(2)}{" "}
              <span className="text-[11px] font-normal text-muted-foreground print:text-zinc-600">
                hrs
              </span>
            </dd>
          </div>

          <div className="min-w-0 bg-canvas p-3 print:bg-white">
            <dt className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground print:text-zinc-600">
              {showAuthorColumn ? "Logged Entries" : "Cumulative OJT"}
            </dt>
            <dd className="mt-1 truncate whitespace-nowrap font-mono text-[11.5px] font-semibold text-foreground tabular-nums print:text-zinc-950 min-[390px]:text-[12.5px] sm:text-sm">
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

          <div className="min-w-0 bg-canvas p-3 print:bg-white">
            <dt className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground print:text-zinc-600">
              Documentation
            </dt>
            <dd className="mt-1 whitespace-nowrap font-mono text-[13px] font-semibold text-foreground tabular-nums print:text-zinc-950 sm:text-sm">
              {report.totalPhotos}{" "}
              <span className="text-[11px] font-normal text-muted-foreground print:text-zinc-600">
                photo{report.totalPhotos === 1 ? "" : "s"}
              </span>
            </dd>
          </div>
        </dl>
      </header>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground print:text-zinc-900">
            1. Daily Time Record &amp; Accomplishments
          </h3>
          <span className="shrink-0 whitespace-nowrap font-mono text-xs text-muted-foreground tabular-nums print:text-zinc-600">
            {flatLogs.length} entr{flatLogs.length === 1 ? "y" : "ies"}
          </span>
        </div>

        {flatLogs.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground print:border-zinc-300">
            No daily logs recorded for this period.
          </p>
        ) : (
          <>
            <div className="space-y-2.5 lg:hidden print:hidden">
              {flatLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-border/80 bg-canvas p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      {formatDayHeading(log.log_date)}
                    </span>
                    <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 font-mono font-semibold text-primary tabular-nums">
                      {log.rendered_hours.toFixed(2)} hrs
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-muted-foreground tabular-nums">
                    {showAuthorColumn && log.authorName
                      ? `${log.authorName} · `
                      : ""}
                    {log.time_in && log.time_out
                      ? `${log.time_in.slice(0, 5)}–${log.time_out.slice(0, 5)}`
                      : "Shift not recorded"}
                  </p>
                  {log.summary ? (
                    <p className="mt-2 [overflow-wrap:anywhere] leading-relaxed text-foreground">
                      {log.summary}
                    </p>
                  ) : null}
                </div>
              ))}
              <div className="flex items-center justify-between rounded-xl bg-subtle px-3.5 py-2.5 text-xs font-semibold">
                <span>Total Rendered Hours</span>
                <span className="font-mono tabular-nums">
                  {report.periodRenderedHours.toFixed(2)} hrs
                </span>
              </div>
            </div>

            <div className="hidden overflow-x-auto rounded-lg border border-border print:block print:border-zinc-300 lg:block">
              <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary text-[11px] font-semibold uppercase tracking-wider text-foreground print:border-zinc-300 print:bg-zinc-100 print:text-zinc-900">
                  <th className="px-3 py-2.5">Date</th>
                  {showAuthorColumn ? (
                    <th className="px-3 py-2.5">Intern</th>
                  ) : null}
                  <th className="px-3 py-2.5">Shift</th>
                  <th className="px-3 py-2.5 text-right">Hours</th>
                  <th className="px-3 py-2.5">Accomplishments</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border print:divide-zinc-200">
                {flatLogs.map((log) => (
                  <tr key={log.id} className="align-top">
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-foreground tabular-nums print:text-zinc-900">
                      {log.log_date}
                    </td>
                    {showAuthorColumn ? (
                      <td className="whitespace-nowrap px-3 py-2.5 text-xs font-medium text-foreground print:text-zinc-900">
                        {log.authorName}
                      </td>
                    ) : null}
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-muted-foreground tabular-nums print:text-zinc-700">
                      {log.time_in && log.time_out
                        ? `${log.time_in.slice(0, 5)}–${log.time_out.slice(0, 5)}`
                        : "—"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-xs font-semibold text-foreground tabular-nums print:text-zinc-900">
                      {log.rendered_hours.toFixed(2)}
                    </td>
                    <td className="px-3 py-2.5 [overflow-wrap:anywhere] text-xs leading-relaxed text-foreground print:text-zinc-900">
                      {log.summary || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-border bg-secondary font-semibold print:border-zinc-400 print:bg-zinc-100">
                  <td
                    colSpan={showAuthorColumn ? 3 : 2}
                    className="px-3 py-2.5 text-xs text-foreground print:text-zinc-900"
                  >
                    Total Rendered Hours
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-xs text-foreground tabular-nums print:text-zinc-950">
                    {report.periodRenderedHours.toFixed(2)} hrs
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs font-normal text-muted-foreground tabular-nums print:text-zinc-700">
                    {flatLogs.length} log{flatLogs.length === 1 ? "" : "s"} ·{" "}
                    {report.totalPhotos} photo
                    {report.totalPhotos === 1 ? "" : "s"}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
          </>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground print:text-zinc-900">
            2. Photo Documentation Appendix
          </h3>
          <span className="shrink-0 whitespace-nowrap font-mono text-xs text-muted-foreground tabular-nums print:text-zinc-600">
            {report.totalPhotos} photo{report.totalPhotos === 1 ? "" : "s"}
          </span>
        </div>

        {daysWithPhotos.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground print:border-zinc-300">
            No documentation photos uploaded in this period.
          </p>
        ) : (
          <div className="space-y-6">
            {daysWithPhotos.map((day) => (
              <div key={day.date} className="print-break-avoid space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border/85 pb-2 print:border-zinc-300">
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
                      ? "grid grid-cols-1 gap-3 sm:grid-cols-3 print:grid-cols-3"
                      : "grid grid-cols-2 gap-3 sm:grid-cols-3 print:grid-cols-3"
                  }
                >
                  {day.photos.map((photo) => {
                    const { timeHHmm } = toManilaDateParts(photo.captured_at);
                    const timeLabel = `${timeHHmm.slice(0, 2)}:${timeHHmm.slice(2, 4)}`;
                    const isSingle = day.photos.length === 1;
                    return (
                      <figure
                        key={photo.id}
                        className="print-break-avoid overflow-hidden rounded-lg border border-border/75 bg-canvas print:border-zinc-300 print:bg-white"
                      >
                        <div
                          className={`bg-secondary print:bg-zinc-100 ${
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
                        <figcaption className="space-y-0.5 p-2 text-xs">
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

      <footer className="print-break-avoid border-t border-border pt-6 print:border-zinc-300">
        <p className="text-xs text-muted-foreground print:text-zinc-600">
          I hereby certify that the daily time entries and documentation above
          are accurate records of rendered internship hours.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 print:grid-cols-2">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground print:text-zinc-600">
              Prepared by
            </p>
            <div className="mt-10 border-b border-foreground/40 print:border-zinc-700" />
            <p className="mt-2 text-sm font-semibold text-foreground print:text-zinc-950">
              {showAuthorColumn ? "Intern / Representative" : report.subjectName}
            </p>
            <p className="text-xs text-muted-foreground print:text-zinc-600">
              {showAuthorColumn ? "OJT Team" : "OJT Intern"}
            </p>
            <div className="mt-2 flex items-end gap-2 font-mono text-xs text-muted-foreground print:text-zinc-600">
              <span>Date:</span>
              <span
                className="mb-0.5 inline-block w-36 border-b border-foreground/40 print:border-zinc-700"
                aria-hidden="true"
              />
            </div>
          </div>

          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground print:text-zinc-600">
              Verified &amp; Approved by
            </p>
            <div className="mt-10 border-b border-foreground/40 print:border-zinc-700" />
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
                className="mb-0.5 inline-block w-36 border-b border-foreground/40 print:border-zinc-700"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
      </footer>
    </article>
  );
}
