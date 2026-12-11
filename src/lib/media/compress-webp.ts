import {
  MAX_FULL_IMAGE_BYTES,
  MAX_THUMB_IMAGE_BYTES,
} from "@/lib/validators/media";

const FULL_MAX_EDGE = 1920;
const FULL_QUALITY = 0.82;
const FULL_RETRY_QUALITY = 0.7;
const THUMB_MAX_EDGE = 480;
const THUMB_QUALITY = 0.75;

const HEIC_EXTENSION_REGEX = /\.(heic|heif)$/i;

export class UnsupportedImageFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnsupportedImageFormatError";
  }
}

export interface CompressedPhotoVariants {
  fullBlob: Blob;
  thumbBlob: Blob;
  width: number;
  height: number;
  fullSizeBytes: number;
  thumbSizeBytes: number;
}

export function isHeicFile(file: File): boolean {
  const mime = file.type.toLowerCase();
  return (
    mime === "image/heic" ||
    mime === "image/heif" ||
    HEIC_EXTENSION_REGEX.test(file.name)
  );
}

interface DecodedImageSource {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

// Serialize heavy decode + canvas encoding to 1 at a time so mobile devices
// (iOS Safari / mid-range Android) never hold 3 full-res bitmaps + canvases
// in RAM concurrently while network uploads still run with concurrency 3.
let compressionTail: Promise<void> = Promise.resolve();

function withCompressionLock<T>(task: () => Promise<T>): Promise<T> {
  const run = compressionTail.then(task, task);
  compressionTail = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

let nativeWebpSupport: boolean | null = null;

async function encodeCanvasWithWasmWebp(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  quality: number,
): Promise<Blob> {
  const imageData = ctx.getImageData(0, 0, width, height);
  const { encode } = await import("@jsquash/webp");
  const buffer = await encode(imageData, {
    quality: Math.round(quality * 100),
  });
  return new Blob([buffer], { type: "image/webp" });
}

async function decodeWithImageElement(file: File): Promise<DecodedImageSource> {
  const objectUrl = URL.createObjectURL(file);
  return new Promise<DecodedImageSource>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth,
        height: img.naturalHeight,
        release: () => {
          img.src = "";
          URL.revokeObjectURL(objectUrl);
        },
      });
    };
    img.onerror = () => {
      img.src = "";
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Browser failed to decode image."));
    };
    img.src = objectUrl;
  });
}

async function decodeImageFile(file: File): Promise<DecodedImageSource> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, {
        imageOrientation: "from-image",
      });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => bitmap.close(),
      };
    } catch {
      // Fall through to HTMLImageElement before concluding format is unsupported.
    }
  }

  try {
    return await decodeWithImageElement(file);
  } catch {
    if (isHeicFile(file)) {
      throw new UnsupportedImageFormatError(
        "HEIC photos cannot be processed in this browser. Upload directly from iOS Photos, or shoot/export as JPEG.",
      );
    }
    throw new UnsupportedImageFormatError(
      "This image file could not be read. Try exporting it as JPEG or PNG.",
    );
  }
}

async function renderScaledWebp(
  decoded: DecodedImageSource,
  maxEdge: number,
  quality: number,
): Promise<{ blob: Blob; width: number; height: number }> {
  const longestEdge = Math.max(decoded.width, decoded.height, 1);
  const scale = Math.min(1, maxEdge / longestEdge);
  const targetWidth = Math.max(1, Math.round(decoded.width * scale));
  const targetHeight = Math.max(1, Math.round(decoded.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  try {
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Browser canvas is unavailable for image compression.");
    }

    ctx.drawImage(decoded.source, 0, 0, targetWidth, targetHeight);

    if (nativeWebpSupport !== false) {
      const nativeBlob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((blob) => resolve(blob), "image/webp", quality);
      });

      if (nativeBlob && nativeBlob.type === "image/webp") {
        nativeWebpSupport = true;
        return { blob: nativeBlob, width: targetWidth, height: targetHeight };
      }

      // WebKit (all iOS browsers & macOS Safari) falls back to image/png;
      // remember that and switch cleanly to lazy-loaded WASM WebP encoding.
      nativeWebpSupport = false;
    }

    const wasmBlob = await encodeCanvasWithWasmWebp(
      ctx,
      targetWidth,
      targetHeight,
      quality,
    );
    return { blob: wasmBlob, width: targetWidth, height: targetHeight };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function compressPhotoToWebp(
  file: File,
): Promise<CompressedPhotoVariants> {
  return withCompressionLock(async () => {
    const decoded = await decodeImageFile(file);

    try {
      let full = await renderScaledWebp(decoded, FULL_MAX_EDGE, FULL_QUALITY);
      if (full.blob.size > MAX_FULL_IMAGE_BYTES) {
        full = await renderScaledWebp(
          decoded,
          FULL_MAX_EDGE,
          FULL_RETRY_QUALITY,
        );
      }
      if (full.blob.size > MAX_FULL_IMAGE_BYTES) {
        throw new Error(
          "Optimized photo still exceeds the 5 MB limit. Try cropping or using a smaller image.",
        );
      }

      const thumb = await renderScaledWebp(
        decoded,
        THUMB_MAX_EDGE,
        THUMB_QUALITY,
      );
      if (thumb.blob.size > MAX_THUMB_IMAGE_BYTES) {
        throw new Error("Thumbnail preview exceeded size limit.");
      }

      return {
        fullBlob: full.blob,
        thumbBlob: thumb.blob,
        width: full.width,
        height: full.height,
        fullSizeBytes: full.blob.size,
        thumbSizeBytes: thumb.blob.size,
      };
    } finally {
      decoded.release();
    }
  });
}
