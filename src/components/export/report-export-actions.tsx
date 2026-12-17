"use client";

import { AlertCircle, FileSpreadsheet, Printer } from "lucide-react";
import { useEffect, useState } from "react";
import {
  prepareReportImagesForPrint,
  promoteReportImagesToEager,
} from "@/components/export/use-zip-download";
import { ZipDownloadButton } from "@/components/export/zip-download-button";
import { Button } from "@/components/ui/button";
import {
  buildDtrCsv,
  downloadCsvFile,
  type CsvDtrRow,
} from "@/lib/media/csv-export";
import type { ZipPhotoDescriptor } from "@/lib/media/zip-builder";

export interface ReportExportActionsProps {
  zipPhotos: ZipPhotoDescriptor[];
  zipFilename: string;
  ojtStartDate: string | null;
  csvRows: CsvDtrRow[];
  csvFilename: string;
  includeAuthorInCsv: boolean;
  totalHours: number;
  totalPhotos: number;
}

export function ReportExportActions({
  zipPhotos,
  zipFilename,
  ojtStartDate,
  csvRows,
  csvFilename,
  includeAuthorInCsv,
  totalHours,
  totalPhotos,
}: ReportExportActionsProps) {
  const [zipError, setZipError] = useState("");

  useEffect(() => {
    window.addEventListener("beforeprint", promoteReportImagesToEager);
    return () => {
      window.removeEventListener("beforeprint", promoteReportImagesToEager);
    };
  }, []);

  async function handlePrint() {
    await prepareReportImagesForPrint();
    window.print();
  }

  function handleDownloadCsv() {
    const csv = buildDtrCsv({
      rows: csvRows,
      includeAuthor: includeAuthorInCsv,
      totalHours,
      totalPhotos,
    });
    downloadCsvFile(csvFilename, csv);
  }

  return (
    <div
      data-tour="reports-export"
      className="no-print w-full space-y-1.5 sm:w-auto"
    >
      <div className="grid w-full grid-cols-2 items-center gap-1.5 sm:flex sm:w-auto">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={csvRows.length === 0}
          onClick={handleDownloadCsv}
          className="h-9 w-full sm:h-8 sm:w-auto"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
          CSV
        </Button>
        <ZipDownloadButton
          photos={zipPhotos}
          zipFilename={zipFilename}
          ojtStartDate={ojtStartDate}
          onErrorChange={setZipError}
        />
        <Button
          type="button"
          size="sm"
          onClick={handlePrint}
          className="col-span-2 h-9 w-full sm:col-span-1 sm:h-8 sm:w-auto"
        >
          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          Print / PDF
        </Button>
      </div>
      {zipError ? (
        <p
          role="alert"
          className="inline-flex items-center gap-1.5 text-xs text-destructive"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {zipError}
        </p>
      ) : null}
    </div>
  );
}
