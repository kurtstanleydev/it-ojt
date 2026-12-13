import {
  decodeImageFile,
  encodeCanvasToWebp,
  type CompressedPhotoVariants,
} from "@/lib/media/compress-webp";
import {
  buildCanvasFilterString,
  clampCropRect,
  clampNumber,
  computeExportDimensions,
  EDIT_EXPORT_MAX_EDGE,
  getOrientedDimensions,
  type PhotoEditState,
} from "@/lib/media/image-editor-geometry";
import {
  MAX_FULL_IMAGE_BYTES,
  MAX_THUMB_IMAGE_BYTES,
} from "@/lib/media/media-constants";

export {
  buildCanvasFilterString,
  clampCropRect,
  clampNumber,
  computeExportDimensions,
  DEFAULT_PHOTO_EDIT_STATE,
  fitCropToAspect,
  FULL_CROP_RECT,
  getOrientedDimensions,
  getTargetAspectRatio,
  hasCropChanged,
  hasPhotoEdits,
  MIN_CROP_SIZE,
  PHOTO_FILTER_PRESETS,
  resizeCropFromHandle,
  rotateStep,
  type CropAspectPreset,
  type CropHandle,
  type NormalizedCropRect,
  type PhotoEditState,
  type PhotoFilterPreset,
  type PhotoRotation,
} from "@/lib/media/image-editor-geometry";

const EDIT_EXPORT_QUALITY = 0.85;
const EDIT_EXPORT_RETRY_QUALITY = 0.72;
const EDIT_THUMB_MAX_EDGE = 480;
const EDIT_THUMB_QUALITY = 0.75;
const PREVIEW_BITMAP_MAX_EDGE = 1280;

function applyPixelAdjustmentsFallback(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: Pick<PhotoEditState, "brightness" | "contrast" | "saturation">,
): void {
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const bFactor = 1 + state.brightness / 100;
  const cFactor = 1 + state.contrast / 100;
  const sFactor = Math.max(0, 1 + state.saturation / 100);

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i]! * bFactor;
    let g = data[i + 1]! * bFactor;
    let b = data[i + 2]! * bFactor;

    r = (r - 128) * cFactor + 128;
    g = (g - 128) * cFactor + 128;
    b = (b - 128) * cFactor + 128;

    if (sFactor !== 1) {
      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = luma + (r - luma) * sFactor;
      g = luma + (g - luma) * sFactor;
      b = luma + (b - luma) * sFactor;
    }

    data[i] = clampNumber(Math.round(r), 0, 255);
    data[i + 1] = clampNumber(Math.round(g), 0, 255);
    data[i + 2] = clampNumber(Math.round(b), 0, 255);
  }
  ctx.putImageData(imgData, 0, 0);
}

export interface DecodedPreviewBitmap {
  canvas: HTMLCanvasElement;
  naturalWidth: number;
  naturalHeight: number;
  release: () => void;
}

/**
 * Decodes a raw photo once and downscales it to <= 1280px for smooth,
 * low-RAM live editing while preserving true natural dimensions for export math.
 */
export async function createEditorPreviewSource(
  source: Blob,
): Promise<DecodedPreviewBitmap> {
  const decoded = await decodeImageFile(source);
  try {
    const naturalWidth = decoded.width;
    const naturalHeight = decoded.height;
    const longest = Math.max(naturalWidth, naturalHeight, 1);
    const scale = Math.min(1, PREVIEW_BITMAP_MAX_EDGE / longest);
    const previewW = Math.max(1, Math.round(naturalWidth * scale));
    const previewH = Math.max(1, Math.round(naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = previewW;
    canvas.height = previewH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      canvas.width = 0;
      canvas.height = 0;
      throw new Error("Browser canvas is unavailable for image preview.");
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(decoded.source, 0, 0, previewW, previewH);

    return {
      canvas,
      naturalWidth,
      naturalHeight,
      release: () => {
        canvas.width = 0;
        canvas.height = 0;
      },
    };
  } finally {
    decoded.release();
  }
}

export async function exportEditedPhotoFile(
  source: Blob,
  state: PhotoEditState,
  baseName = "edited-photo",
): Promise<{
  file: File;
  width: number;
  height: number;
  variants: CompressedPhotoVariants;
}> {
  const decoded = await decodeImageFile(source);
  let outputCanvas: HTMLCanvasElement | null = null;
  let thumbCanvas: HTMLCanvasElement | null = null;

  try {
    const oriented = getOrientedDimensions(
      decoded.width,
      decoded.height,
      state.rotation,
    );
    const crop = clampCropRect(state.crop);
    const sx = crop.x * oriented.width;
    const sy = crop.y * oriented.height;
    const sw = Math.max(1, crop.width * oriented.width);
    const sh = Math.max(1, crop.height * oriented.height);
    const { width: outWidth, height: outHeight } = computeExportDimensions(
      decoded.width,
      decoded.height,
      { rotation: state.rotation, crop },
      EDIT_EXPORT_MAX_EDGE,
    );

    // Single-pass draw directly onto the scaled output canvas (avoids allocating
    // a full 12-48MP intermediate canvas in mobile browser RAM).
    outputCanvas = document.createElement("canvas");
    outputCanvas.width = outWidth;
    outputCanvas.height = outHeight;
    const outCtx = outputCanvas.getContext("2d");
    if (!outCtx) {
      throw new Error("Browser canvas is unavailable for image export.");
    }

    const scaleX = outWidth / sw;
    const scaleY = outHeight / sh;
    const filterCss = buildCanvasFilterString(state);
    const supportsNativeFilter = "filter" in outCtx;

    outCtx.imageSmoothingEnabled = true;
    outCtx.imageSmoothingQuality = "high";
    outCtx.save();
    if (supportsNativeFilter && filterCss !== "none") {
      outCtx.filter = filterCss;
    }
    outCtx.translate(-sx * scaleX, -sy * scaleY);
    outCtx.scale(scaleX, scaleY);
    outCtx.translate(oriented.width / 2, oriented.height / 2);
    if (state.flipX || state.flipY) {
      outCtx.scale(state.flipX ? -1 : 1, state.flipY ? -1 : 1);
    }
    if (state.rotation !== 0) {
      outCtx.rotate((state.rotation * Math.PI) / 180);
    }
    outCtx.drawImage(
      decoded.source,
      -decoded.width / 2,
      -decoded.height / 2,
      decoded.width,
      decoded.height,
    );
    outCtx.restore();
    decoded.release();

    if (!supportsNativeFilter && filterCss !== "none") {
      applyPixelAdjustmentsFallback(outCtx, outWidth, outHeight, state);
    }

    // Derive thumbnail directly from the already-edited output canvas so
    // uploading a replacement skips a second decode/re-encode cycle.
    const thumbScale = Math.min(
      1,
      EDIT_THUMB_MAX_EDGE / Math.max(outWidth, outHeight, 1),
    );
    const thumbW = Math.max(1, Math.round(outWidth * thumbScale));
    const thumbH = Math.max(1, Math.round(outHeight * thumbScale));
    thumbCanvas = document.createElement("canvas");
    thumbCanvas.width = thumbW;
    thumbCanvas.height = thumbH;
    const thumbCtx = thumbCanvas.getContext("2d");
    if (!thumbCtx) {
      throw new Error("Browser canvas is unavailable for thumbnail export.");
    }
    thumbCtx.imageSmoothingEnabled = true;
    thumbCtx.imageSmoothingQuality = "high";
    thumbCtx.drawImage(outputCanvas, 0, 0, thumbW, thumbH);

    let fullBlob = await encodeCanvasToWebp(
      outputCanvas,
      outCtx,
      EDIT_EXPORT_QUALITY,
    );
    if (fullBlob.size > MAX_FULL_IMAGE_BYTES) {
      fullBlob = await encodeCanvasToWebp(
        outputCanvas,
        outCtx,
        EDIT_EXPORT_RETRY_QUALITY,
      );
    }
    if (fullBlob.size > MAX_FULL_IMAGE_BYTES) {
      throw new Error("Edited photo exceeds the 5 MB limit.");
    }

    const thumbBlob = await encodeCanvasToWebp(
      thumbCanvas,
      thumbCtx,
      EDIT_THUMB_QUALITY,
    );
    if (thumbBlob.size > MAX_THUMB_IMAGE_BYTES) {
      throw new Error("Thumbnail preview exceeded size limit.");
    }

    const safeStem = baseName.replace(/\.[^/.]+$/, "") || "edited-photo";
    const file = new File([fullBlob], `${safeStem}.webp`, {
      type: "image/webp",
      lastModified: Date.now(),
    });

    return {
      file,
      width: outWidth,
      height: outHeight,
      variants: {
        fullBlob,
        thumbBlob,
        width: outWidth,
        height: outHeight,
        fullSizeBytes: fullBlob.size,
        thumbSizeBytes: thumbBlob.size,
      },
    };
  } finally {
    decoded.release();
    if (outputCanvas) {
      outputCanvas.width = 0;
      outputCanvas.height = 0;
    }
    if (thumbCanvas) {
      thumbCanvas.width = 0;
      thumbCanvas.height = 0;
    }
  }
}

export async function fetchRemotePhotoAsFile(
  initialUrl: string,
  refreshUrl?: () => Promise<string | null>,
): Promise<File> {
  let response = await fetch(initialUrl, { mode: "cors" });
  if (
    !response.ok &&
    (response.status === 400 || response.status === 403) &&
    refreshUrl
  ) {
    const fresh = await refreshUrl();
    if (fresh) {
      response = await fetch(fresh, { mode: "cors" });
    }
  }
  if (!response.ok) {
    throw new Error("Unable to load original photo for editing.");
  }
  const blob = await response.blob();
  return new File([blob], "photo.webp", {
    type: blob.type || "image/webp",
    lastModified: Date.now(),
  });
}
