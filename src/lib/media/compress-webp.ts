import {
  MAX_FULL_IMAGE_BYTES,
  MAX_THUMB_IMAGE_BYTES,
} from "@/lib/media/media-constants";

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

export interface DecodedImageSource {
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

async function decodeWithImageElement(file: Blob): Promise<DecodedImageSource> {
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

export async function decodeImageFile(file: Blob): Promise<DecodedImageSource> {
  const fileName = file instanceof File ? file.name : "";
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
    if (file instanceof File ? isHeicFile(file) : /\.(heic|heif)$/i.test(fileName)) {
      throw new UnsupportedImageFormatError(
        "HEIC photos cannot be processed in this browser. Upload directly from iOS Photos, or shoot/export as JPEG.",
      );
    }
    throw new UnsupportedImageFormatError(
      "This image file could not be read. Try exporting it as JPEG or PNG.",
    );
  }
}

function computeScaledDimensions(
  width: number,
  height: number,
  maxEdge: number,
): { targetWidth: number; targetHeight: number } {
  const longestEdge = Math.max(width, height, 1);
  const scale = Math.min(1, maxEdge / longestEdge);
  return {
    targetWidth: Math.max(1, Math.round(width * scale)),
    targetHeight: Math.max(1, Math.round(height * scale)),
  };
}

function drawToCanvas(
  source: CanvasImageSource,
  width: number,
  height: number,
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.width = 0;
    canvas.height = 0;
    throw new Error("Browser canvas is unavailable for image compression.");
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, width, height);
  return { canvas, ctx };
}

export async function encodeCanvasToWebp(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  quality: number,
): Promise<Blob> {
  if (nativeWebpSupport !== false) {
    const nativeBlob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), "image/webp", quality);
    });

    if (nativeBlob && nativeBlob.type === "image/webp") {
      nativeWebpSupport = true;
      return nativeBlob;
    }

    // WebKit (all iOS browsers & macOS Safari) falls back to image/png;
    // remember that and switch cleanly to lazy-loaded WASM WebP encoding.
    nativeWebpSupport = false;
  }

  return encodeCanvasWithWasmWebp(ctx, canvas.width, canvas.height, quality);
}

export async function compressPhotoToWebp(
  file: File,
): Promise<CompressedPhotoVariants> {
  return withCompressionLock(async () => {
    const decoded = await decodeImageFile(file);
    let fullCanvas: HTMLCanvasElement | null = null;
    let thumbCanvas: HTMLCanvasElement | null = null;

    try {
      const { targetWidth: fullWidth, targetHeight: fullHeight } =
        computeScaledDimensions(decoded.width, decoded.height, FULL_MAX_EDGE);
      const { targetWidth: thumbWidth, targetHeight: thumbHeight } =
        computeScaledDimensions(fullWidth, fullHeight, THUMB_MAX_EDGE);

      // Draw full-size canvas from original bitmap, then immediately derive
      // the 480px thumbnail from the already-downscaled full canvas (faster
      // and cleaner anti-aliasing than resampling a 12-48MP raw photo twice)
      // and release the heavy original decoded bitmap right away.
      const fullSurface = drawToCanvas(decoded.source, fullWidth, fullHeight);
      fullCanvas = fullSurface.canvas;
      decoded.release();

      const thumbSurface = drawToCanvas(fullSurface.canvas, thumbWidth, thumbHeight);
      thumbCanvas = thumbSurface.canvas;

      let fullBlob: Blob;
      let thumbBlob: Blob;

      // Native canvas.toBlob runs off-main-thread; encode full + thumb concurrently
      // once native WebP support is confirmed.
      if (nativeWebpSupport === true) {
        [fullBlob, thumbBlob] = await Promise.all([
          encodeCanvasToWebp(fullSurface.canvas, fullSurface.ctx, FULL_QUALITY),
          encodeCanvasToWebp(thumbSurface.canvas, thumbSurface.ctx, THUMB_QUALITY),
        ]);
      } else {
        fullBlob = await encodeCanvasToWebp(
          fullSurface.canvas,
          fullSurface.ctx,
          FULL_QUALITY,
        );
        thumbBlob = await encodeCanvasToWebp(
          thumbSurface.canvas,
          thumbSurface.ctx,
          THUMB_QUALITY,
        );
      }

      if (fullBlob.size > MAX_FULL_IMAGE_BYTES) {
        fullBlob = await encodeCanvasToWebp(
          fullSurface.canvas,
          fullSurface.ctx,
          FULL_RETRY_QUALITY,
        );
      }
      if (fullBlob.size > MAX_FULL_IMAGE_BYTES) {
        throw new Error(
          "Optimized photo still exceeds the 5 MB limit. Try cropping or using a smaller image.",
        );
      }
      if (thumbBlob.size > MAX_THUMB_IMAGE_BYTES) {
        throw new Error("Thumbnail preview exceeded size limit.");
      }

      return {
        fullBlob,
        thumbBlob,
        width: fullWidth,
        height: fullHeight,
        fullSizeBytes: fullBlob.size,
        thumbSizeBytes: thumbBlob.size,
      };
    } finally {
      decoded.release();
      if (fullCanvas) {
        fullCanvas.width = 0;
        fullCanvas.height = 0;
      }
      if (thumbCanvas) {
        thumbCanvas.width = 0;
        thumbCanvas.height = 0;
      }
    }
  });
}
