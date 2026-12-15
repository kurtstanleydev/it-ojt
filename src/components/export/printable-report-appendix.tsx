import { PhotoImage } from "@/components/ui/photo-image";
import type { ReportPageData } from "@/lib/reports/queries";
import { toManilaDateParts } from "@/lib/time";
import { formatDayHeading } from "@/lib/timeline/grouping";

export function PrintableReportAppendix({
  report,
  daysWithPhotos,
  photoSectionNumber,
  showAuthorColumn,
  organizationName,
  supervisorName,
  schoolName,
  programSection,
  adviserName,
}: {
  report: ReportPageData;
  daysWithPhotos: ReportPageData["days"];
  photoSectionNumber: number;
  showAuthorColumn: boolean;
  organizationName: string;
  supervisorName: string;
  schoolName: string;
  programSection: string;
  adviserName: string;
}) {
  return (
    <>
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
                            photoId={photo.id}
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

      <footer className="print-break-avoid border-t border-border pt-6 print:border-zinc-300">
        <p className="text-xs text-muted-foreground print:text-zinc-600">
          I hereby certify that the daily time entries and documentation above
          are accurate records of rendered internship hours.
        </p>

        <div
          className={`mt-8 grid grid-cols-1 gap-8 ${
            adviserName
              ? "sm:grid-cols-3 print:grid-cols-3"
              : "sm:grid-cols-2 print:grid-cols-2"
          }`}
        >
          <div>
            <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-muted-foreground print:text-zinc-600">
              Prepared by
            </p>
            <div className="mt-10 border-b border-foreground/35 print:border-zinc-700" />
            <p className="mt-2 text-sm font-semibold text-foreground print:text-zinc-950">
              {showAuthorColumn ? "Intern / Representative" : report.subjectName}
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
    </>
  );
}
