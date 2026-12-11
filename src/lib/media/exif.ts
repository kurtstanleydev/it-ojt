import exifr from "exifr";
import {
  parseExifCaptureInstantWithSource,
  toManilaDateParts,
  type ExifCaptureSource,
} from "@/lib/time";

export type CaptureTimeSource = ExifCaptureSource;

export interface ExtractedPhotoTime {
  capturedAt: Date;
  logDate: string;
  capturedHour: number;
  timeValue: string;
  source: CaptureTimeSource;
}

interface RawExifTimeFields {
  DateTimeOriginal?: string | Date;
  CreateDate?: string | Date;
  OffsetTimeOriginal?: string;
  OffsetTimeDigitized?: string;
}

export async function extractPhotoCaptureTime(
  file: File,
): Promise<ExtractedPhotoTime> {
  let rawDateTime: string | Date | undefined;
  let rawOffset: string | undefined;

  try {
    const parsed = (await exifr.parse(file, {
      pick: [
        "DateTimeOriginal",
        "CreateDate",
        "OffsetTimeOriginal",
        "OffsetTimeDigitized",
      ],
      // Keep raw EXIF wall-clock strings so parseExifCaptureInstant applies Asia/Manila explicitly.
      reviveValues: false,
    })) as RawExifTimeFields | null | undefined;

    rawDateTime = parsed?.DateTimeOriginal ?? parsed?.CreateDate;
    rawOffset = parsed?.OffsetTimeOriginal ?? parsed?.OffsetTimeDigitized;
  } catch {
    // Non-EXIF formats (PNG, WebP, screenshots) fall through cleanly to file timestamp.
  }

  const hasValidFallbackMs =
    typeof file.lastModified === "number" &&
    Number.isFinite(file.lastModified) &&
    file.lastModified > 0;

  const { date: capturedAt, source } = parseExifCaptureInstantWithSource({
    dateTimeOriginal: rawDateTime,
    offsetTimeOriginal: rawOffset,
    fallbackTimestampMs: hasValidFallbackMs ? file.lastModified : null,
  });

  const { logDate, capturedHour, timeHHmm } = toManilaDateParts(capturedAt);
  const timeValue = `${timeHHmm.slice(0, 2)}:${timeHHmm.slice(2, 4)}`;

  return {
    capturedAt,
    logDate,
    capturedHour,
    timeValue,
    source,
  };
}
