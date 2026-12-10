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

  return (
    <div className="space-y-8 rounded-lg border border-border bg-card p-6 print:border-0 print:p-0 sm:p-8">
      <header className="border-b border-border pb-5">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {report.workspaceName}
        </p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
          {report.periodTitle}
        </h2>
        <p className="mt-1 font-mono text-sm text-muted-foreground tabular-nums">
          {report.periodSubtitle} ({report.dateFrom} to {report.dateTo})
        </p>

        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-border bg-background p-3 print:bg-white">
            <dt className="text-xs text-muted-foreground">Intern / Scope</dt>
            <dd className="mt-1 text-sm font-semibold text-foreground">
              {report.subjectName}
            </dd>
          </div>
          <div className="rounded-lg border border-border bg-background p-3 print:bg-white">
            <dt className="text-xs text-muted-foreground">Period Hours</dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-foreground tabular-nums">
              {report.periodRenderedHours.toFixed(2)} hrs
            </dd>
          </div>
          <div className="rounded-lg border border-border bg-background p-3 print:bg-white">
            <dt className="text-xs text-muted-foreground">Cumulative OJT</dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-foreground tabular-nums">
              {report.progress.totalRendered.toFixed(2)} /{" "}
              {report.progress.requiredHours.toFixed(0)} hrs
            </dd>
          </div>
          <div className="rounded-lg border border-border bg-background p-3 print:bg-white">
            <dt className="text-xs text-muted-foreground">Generated</dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-foreground tabular-nums">
              {report.generatedDate}
            </dd>
          </div>
        </dl>
      </header>

      <section className="space-y-3">
        <h3 className="text-base font-semibold text-foreground">
          Daily Time Record &amp; Accomplishment Summary
        </h3>

        {flatLogs.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
            No daily logs recorded for this period.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary text-xs font-semibold text-foreground print:bg-zinc-100">
                  <th className="px-3 py-2.5">Date</th>
                  {showAuthorColumn ? <th className="px-3 py-2.5">Intern</th> : null}
                  <th className="px-3 py-2.5">Shift</th>
                  <th className="px-3 py-2.5 text-right">Hours</th>
                  <th className="px-3 py-2.5">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {flatLogs.map((log) => (
                  <tr key={log.id} className="align-top">
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-foreground tabular-nums">
                      {log.log_date}
                    </td>
                    {showAuthorColumn ? (
                      <td className="whitespace-nowrap px-3 py-2.5 text-xs font-medium text-foreground">
                        {log.authorName}
                      </td>
                    ) : null}
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-muted-foreground tabular-nums">
                      {log.time_in && log.time_out
                        ? `${log.time_in.slice(0, 5)}–${log.time_out.slice(0, 5)}`
                        : "—"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-xs font-semibold text-foreground tabular-nums">
                      {log.rendered_hours.toFixed(2)}
                    </td>
                    <td className="px-3 py-2.5 text-xs leading-relaxed text-foreground">
                      {log.summary || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-border bg-secondary font-semibold print:bg-zinc-100">
                  <td
                    colSpan={showAuthorColumn ? 3 : 2}
                    className="px-3 py-2.5 text-xs text-foreground"
                  >
                    Total Rendered Hours ({flatLogs.length} log
                    {flatLogs.length === 1 ? "" : "s"})
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-xs text-foreground tabular-nums">
                    {report.periodRenderedHours.toFixed(2)} hrs
                  </td>
                  <td className="px-3 py-2.5 text-xs text-muted-foreground tabular-nums">
                    {report.totalPhotos} photo
                    {report.totalPhotos === 1 ? "" : "s"} attached
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-5">
        <h3 className="text-base font-semibold text-foreground">
          Photo Documentation Appendix
        </h3>

        {report.days.filter((d) => d.photos.length > 0).length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
            No documentation photos uploaded in this period.
          </p>
        ) : (
          report.days
            .filter((day) => day.photos.length > 0)
            .map((day) => (
              <div
                key={day.date}
                className="print-break-avoid space-y-3 rounded-lg border border-border p-4"
              >
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <p className="text-sm font-semibold text-foreground">
                    {formatDayHeading(day.date)}{" "}
                    <span className="font-mono text-xs font-normal text-muted-foreground tabular-nums">
                      ({day.date})
                    </span>
                  </p>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {day.renderedHours.toFixed(2)} hrs · {day.photos.length} photo
                    {day.photos.length === 1 ? "" : "s"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {day.photos.map((photo) => {
                    const { timeHHmm } = toManilaDateParts(photo.captured_at);
                    const timeLabel = `${timeHHmm.slice(0, 2)}:${timeHHmm.slice(2, 4)}`;
                    return (
                      <figure
                        key={photo.id}
                        className="print-break-avoid overflow-hidden rounded-lg border border-border bg-background print:bg-white"
                      >
                        <div className="aspect-4/3 bg-secondary">
                          {photo.thumbUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={photo.thumbUrl}
                              alt={
                                photo.caption ||
                                `Documentation photo at ${timeLabel}`
                              }
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>
                        <figcaption className="space-y-0.5 p-2 text-xs">
                          <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                            {timeLabel} PHT
                            {showAuthorColumn && photo.authorName
                              ? ` · ${photo.authorName}`
                              : ""}
                          </p>
                          {photo.caption ? (
                            <p className="text-foreground">{photo.caption}</p>
                          ) : null}
                        </figcaption>
                      </figure>
                    );
                  })}
                </div>
              </div>
            ))
        )}
      </section>
    </div>
  );
}
