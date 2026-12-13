import {
  DAY_STATUS_META,
  normalizeDayStatus,
} from "@/lib/daily-log/constants";
import type { SharedDayGroup } from "@/lib/share/share-service";
import { formatDayHeading } from "@/lib/timeline/grouping";

interface SharedDtrTableProps {
  days: SharedDayGroup[];
  showAuthorColumn: boolean;
  totalHours: number;
  totalPhotos: number;
  subjectName: string;
  organizationName: string;
  supervisorName: string;
  schoolName: string;
  programSection: string;
  adviserName: string;
}

export function SharedDtrTable({
  days,
  showAuthorColumn,
  totalHours,
  totalPhotos,
  subjectName,
  organizationName,
  supervisorName,
  schoolName,
  programSection,
  adviserName,
}: SharedDtrTableProps) {
  const flatLogs = [...days]
    .sort((a, b) => a.date.localeCompare(b.date))
    .flatMap((day) => day.logs.map((log) => ({ ...log, date: day.date })));

  return (
    <div className="space-y-6 rounded-xl border border-border bg-surface p-4 print:rounded-none print:border-0 print:bg-white print:p-0 sm:p-6">
      {flatLogs.length === 0 ? (
        <p className="py-8 text-center text-xs text-muted-foreground">
          No daily time entries in this view.
        </p>
      ) : (
        <>
          {/* Mobile List */}
          <div className="divide-y divide-border overflow-hidden rounded-lg border border-border lg:hidden print:hidden">
            {flatLogs.map((log) => {
              const st = normalizeDayStatus(log.day_status);
              const shift =
                log.time_in && log.time_out
                  ? `${log.time_in.slice(0, 5)}–${log.time_out.slice(0, 5)}`
                  : st !== "regular"
                    ? DAY_STATUS_META[st].label
                    : "Shift not recorded";
              return (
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
                    {showAuthorColumn && log.authorName ? `${log.authorName} · ` : ""}
                    {st !== "regular" && log.time_in && log.time_out
                      ? `${DAY_STATUS_META[st].shortLabel} · ${shift}`
                      : shift}
                  </p>
                  {log.summary ? (
                    <p className="mt-1.5 [overflow-wrap:anywhere] leading-relaxed text-foreground/90">
                      {log.summary}
                    </p>
                  ) : null}
                </div>
              );
            })}
            <div className="flex items-center justify-between bg-subtle/60 px-3 py-2.5 text-xs font-semibold">
              <span>Total Rendered Hours</span>
              <span className="font-mono tabular-nums">{totalHours.toFixed(2)} hrs</span>
            </div>
          </div>

          {/* Desktop & Print Table */}
          <div className="hidden overflow-x-auto rounded-lg border border-border print:block print:rounded-none print:border-zinc-300 lg:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-subtle/60 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground print:border-zinc-300 print:bg-zinc-100 print:text-zinc-900">
                  <th className="px-3.5 py-2.5">Date</th>
                  {showAuthorColumn ? <th className="px-3.5 py-2.5">Intern</th> : null}
                  <th className="px-3.5 py-2.5">Shift</th>
                  <th className="px-3.5 py-2.5 text-right">Hours</th>
                  <th className="px-3.5 py-2.5">Accomplishments</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border print:divide-zinc-200">
                {flatLogs.map((log) => {
                  const st = normalizeDayStatus(log.day_status);
                  const shiftText =
                    log.time_in && log.time_out
                      ? st !== "regular"
                        ? `${log.time_in.slice(0, 5)}–${log.time_out.slice(0, 5)} (${DAY_STATUS_META[st].shortLabel})`
                        : `${log.time_in.slice(0, 5)}–${log.time_out.slice(0, 5)}`
                      : st !== "regular"
                        ? DAY_STATUS_META[st].label
                        : "—";
                  return (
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
                        {shiftText}
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-mono text-xs font-semibold text-foreground tabular-nums print:text-zinc-900">
                        {log.rendered_hours.toFixed(2)}
                      </td>
                      <td className="px-3.5 py-2.5 [overflow-wrap:anywhere] text-xs leading-relaxed text-foreground print:text-zinc-900">
                        {log.summary || "—"}
                      </td>
                    </tr>
                  );
                })}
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
                    {totalHours.toFixed(2)} hrs
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-xs font-normal text-muted-foreground tabular-nums print:text-zinc-700">
                    {flatLogs.length} log{flatLogs.length === 1 ? "" : "s"} ·{" "}
                    {totalPhotos} photo{totalPhotos === 1 ? "" : "s"}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}

      {/* Certification & Sign-Off Block */}
      <footer className="print-break-avoid border-t border-border pt-5 print:border-zinc-300">
        <p className="text-xs text-muted-foreground print:text-zinc-600">
          I hereby certify that the daily time entries and documentation above
          are accurate records of rendered internship hours.
        </p>

        <div
          className={`mt-7 grid grid-cols-1 gap-7 ${
            adviserName.trim()
              ? "sm:grid-cols-3 print:grid-cols-3"
              : "sm:grid-cols-2 print:grid-cols-2"
          }`}
        >
          <div>
            <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-muted-foreground print:text-zinc-600">
              Prepared by
            </p>
            <div className="mt-9 border-b border-foreground/35 print:border-zinc-700" />
            <p className="mt-2 text-sm font-semibold text-foreground print:text-zinc-950">
              {showAuthorColumn ? "Intern / Representative" : subjectName}
            </p>
            <p className="text-xs text-muted-foreground print:text-zinc-600">
              {showAuthorColumn
                ? "OJT Team"
                : programSection.trim()
                  ? `OJT Intern · ${programSection.trim()}`
                  : "OJT Intern"}
            </p>
          </div>

          <div>
            <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-muted-foreground print:text-zinc-600">
              Verified &amp; Approved by
            </p>
            <div className="mt-9 border-b border-foreground/35 print:border-zinc-700" />
            <p className="mt-2 text-sm font-semibold text-foreground print:text-zinc-950">
              {supervisorName.trim() || "Supervisor / OJT Adviser"}
            </p>
            <p className="text-xs text-muted-foreground print:text-zinc-600">
              {organizationName.trim()
                ? `Supervisor · ${organizationName.trim()}`
                : "On-Site Supervisor / Adviser"}
            </p>
          </div>

          {adviserName.trim() ? (
            <div>
              <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-muted-foreground print:text-zinc-600">
                Noted by
              </p>
              <div className="mt-9 border-b border-foreground/35 print:border-zinc-700" />
              <p className="mt-2 text-sm font-semibold text-foreground print:text-zinc-950">
                {adviserName.trim()}
              </p>
              <p className="text-xs text-muted-foreground print:text-zinc-600">
                {schoolName.trim()
                  ? `OJT Adviser · ${schoolName.trim()}`
                  : "School OJT Adviser"}
              </p>
            </div>
          ) : null}
        </div>
      </footer>
    </div>
  );
}
