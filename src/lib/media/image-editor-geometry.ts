export type PhotoRotation = 0 | 90 | 180 | 270;
export type CropAspectPreset = "free" | "original" | "4:3" | "16:9" | "1:1";
export type PhotoFilterPreset = "original" | "enhance" | "document" | "bw";
export type CropHandle = "nw" | "ne" | "sw" | "se" | "move";

export interface NormalizedCropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PhotoEditState {
  rotation: PhotoRotation;
  flipX: boolean;
  flipY: boolean;
  crop: NormalizedCropRect;
  aspectPreset: CropAspectPreset;
  brightness: number;
  contrast: number;
  saturation: number;
  filterPreset: PhotoFilterPreset;
}

export const MIN_CROP_SIZE = 0.1;
export const FULL_CROP_RECT: NormalizedCropRect = {
  x: 0,
  y: 0,
  width: 1,
  height: 1,
};

export const PHOTO_FILTER_PRESETS: Record<
  PhotoFilterPreset,
  { label: string; brightness: number; contrast: number; saturation: number }
> = {
  original: { label: "Original", brightness: 0, contrast: 0, saturation: 0 },
  enhance: { label: "Auto", brightness: 6, contrast: 12, saturation: 10 },
  document: { label: "Document", brightness: 10, contrast: 28, saturation: -75 },
  bw: { label: "B&W", brightness: 4, contrast: 18, saturation: -100 },
};

export const DEFAULT_PHOTO_EDIT_STATE: PhotoEditState = {
  rotation: 0,
  flipX: false,
  flipY: false,
  crop: { ...FULL_CROP_RECT },
  aspectPreset: "free",
  brightness: 0,
  contrast: 0,
  saturation: 0,
  filterPreset: "original",
};

export const EDIT_EXPORT_MAX_EDGE = 1920;

export function rotateStep(
  rotation: PhotoRotation,
  delta: -1 | 1,
): PhotoRotation {
  const next = (rotation + delta * 90 + 360) % 360;
  return (next === 90 || next === 180 || next === 270 ? next : 0) as PhotoRotation;
}

export function getOrientedDimensions(
  naturalWidth: number,
  naturalHeight: number,
  rotation: PhotoRotation,
): { width: number; height: number } {
  const w = Math.max(1, Math.round(naturalWidth));
  const h = Math.max(1, Math.round(naturalHeight));
  return rotation === 90 || rotation === 270
    ? { width: h, height: w }
    : { width: w, height: h };
}

export function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function clampCropRect(rect: NormalizedCropRect): NormalizedCropRect {
  const width = clampNumber(rect.width, MIN_CROP_SIZE, 1);
  const height = clampNumber(rect.height, MIN_CROP_SIZE, 1);
  const x = clampNumber(rect.x, 0, 1 - width);
  const y = clampNumber(rect.y, 0, 1 - height);
  return { x, y, width, height };
}

export function getTargetAspectRatio(
  preset: CropAspectPreset,
  orientedWidth: number,
  orientedHeight: number,
): number | null {
  switch (preset) {
    case "free":
      return null;
    case "original":
      return Math.max(1, orientedWidth) / Math.max(1, orientedHeight);
    case "4:3":
      return 4 / 3;
    case "16:9":
      return 16 / 9;
    case "1:1":
      return 1;
  }
}

export function fitCropToAspect(
  orientedWidth: number,
  orientedHeight: number,
  preset: CropAspectPreset,
): NormalizedCropRect {
  const targetAspect = getTargetAspectRatio(
    preset,
    orientedWidth,
    orientedHeight,
  );
  if (targetAspect === null) {
    return { ...FULL_CROP_RECT };
  }

  const imageAspect = Math.max(1, orientedWidth) / Math.max(1, orientedHeight);
  let width = 1;
  let height = 1;
  if (targetAspect > imageAspect) {
    height = imageAspect / targetAspect;
  } else {
    width = targetAspect / imageAspect;
  }
  return clampCropRect({
    x: (1 - width) / 2,
    y: (1 - height) / 2,
    width,
    height,
  });
}

export function resizeCropFromHandle(
  start: NormalizedCropRect,
  handle: CropHandle,
  dxNorm: number,
  dyNorm: number,
  orientedWidth: number,
  orientedHeight: number,
  aspectPreset: CropAspectPreset,
): NormalizedCropRect {
  if (handle === "move") {
    return clampCropRect({
      x: start.x + dxNorm,
      y: start.y + dyNorm,
      width: start.width,
      height: start.height,
    });
  }

  const targetAspect = getTargetAspectRatio(
    aspectPreset,
    orientedWidth,
    orientedHeight,
  );

  const startRight = start.x + start.width;
  const startBottom = start.y + start.height;

  if (targetAspect === null) {
    let left = start.x;
    let top = start.y;
    let right = startRight;
    let bottom = startBottom;

    if (handle === "nw" || handle === "sw") {
      left = clampNumber(start.x + dxNorm, 0, right - MIN_CROP_SIZE);
    } else {
      right = clampNumber(startRight + dxNorm, left + MIN_CROP_SIZE, 1);
    }

    if (handle === "nw" || handle === "ne") {
      top = clampNumber(start.y + dyNorm, 0, bottom - MIN_CROP_SIZE);
    } else {
      bottom = clampNumber(startBottom + dyNorm, top + MIN_CROP_SIZE, 1);
    }

    return clampCropRect({
      x: left,
      y: top,
      width: right - left,
      height: bottom - top,
    });
  }

  // Locked aspect ratio: anchor the opposite corner and solve width/height in normalized space.
  const imageAspect = Math.max(1, orientedWidth) / Math.max(1, orientedHeight);
  const normRatio = targetAspect / imageAspect;

  const anchorX = handle === "nw" || handle === "sw" ? startRight : start.x;
  const anchorY = handle === "nw" || handle === "ne" ? startBottom : start.y;
  const dirX = handle === "nw" || handle === "sw" ? -1 : 1;
  const dirY = handle === "nw" || handle === "ne" ? -1 : 1;

  const maxW = dirX === -1 ? anchorX : 1 - anchorX;
  const maxH = dirY === -1 ? anchorY : 1 - anchorY;

  const minW = Math.max(MIN_CROP_SIZE, MIN_CROP_SIZE * normRatio);
  const maxAllowedW = Math.min(maxW, maxH * normRatio);

  const rawWidth = start.width + dirX * dxNorm;
  const rawHeight = start.height + dirY * dyNorm;
  const candidateFromW = rawWidth;
  const candidateFromH = rawHeight * normRatio;
  const chosenWidth =
    Math.abs(dxNorm) >= Math.abs(dyNorm) ? candidateFromW : candidateFromH;

  const width = clampNumber(chosenWidth, Math.min(minW, maxAllowedW), maxAllowedW);
  const height = width / normRatio;

  const x = dirX === -1 ? anchorX - width : anchorX;
  const y = dirY === -1 ? anchorY - height : anchorY;

  return clampCropRect({ x, y, width, height });
}

export function hasCropChanged(crop: NormalizedCropRect): boolean {
  return (
    Math.abs(crop.x) > 0.002 ||
    Math.abs(crop.y) > 0.002 ||
    Math.abs(crop.width - 1) > 0.002 ||
    Math.abs(crop.height - 1) > 0.002
  );
}

export function hasPhotoEdits(state: PhotoEditState): boolean {
  return (
    state.rotation !== 0 ||
    state.flipX ||
    state.flipY ||
    hasCropChanged(state.crop) ||
    state.brightness !== 0 ||
    state.contrast !== 0 ||
    state.saturation !== 0
  );
}

export function buildCanvasFilterString(
  state: Pick<PhotoEditState, "brightness" | "contrast" | "saturation">,
): string {
  const parts: string[] = [];
  if (state.brightness !== 0) {
    parts.push(`brightness(${(1 + state.brightness / 100).toFixed(2)})`);
  }
  if (state.contrast !== 0) {
    parts.push(`contrast(${(1 + state.contrast / 100).toFixed(2)})`);
  }
  if (state.saturation !== 0) {
    parts.push(`saturate(${Math.max(0, 1 + state.saturation / 100).toFixed(2)})`);
  }
  return parts.length > 0 ? parts.join(" ") : "none";
}

export function computeExportDimensions(
  naturalWidth: number,
  naturalHeight: number,
  state: Pick<PhotoEditState, "rotation" | "crop">,
  maxEdge = EDIT_EXPORT_MAX_EDGE,
): { width: number; height: number } {
  const oriented = getOrientedDimensions(
    naturalWidth,
    naturalHeight,
    state.rotation,
  );
  const cropW = Math.max(1, Math.round(oriented.width * state.crop.width));
  const cropH = Math.max(1, Math.round(oriented.height * state.crop.height));
  const longest = Math.max(cropW, cropH, 1);
  const scale = Math.min(1, maxEdge / longest);
  return {
    width: Math.max(1, Math.round(cropW * scale)),
    height: Math.max(1, Math.round(cropH * scale)),
  };
}
