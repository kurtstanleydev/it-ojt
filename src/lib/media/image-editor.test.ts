import { describe, expect, it } from "vitest";
import {
  buildCanvasFilterString,
  clampCropRect,
  computeExportDimensions,
  DEFAULT_PHOTO_EDIT_STATE,
  fitCropToAspect,
  getOrientedDimensions,
  hasPhotoEdits,
  PHOTO_FILTER_PRESETS,
  resizeCropFromHandle,
  rotateStep,
} from "@/lib/media/image-editor";

describe("image-editor pure geometry and adjustments", () => {
  it("steps rotation cleanly in both directions", () => {
    expect(rotateStep(0, 1)).toBe(90);
    expect(rotateStep(270, 1)).toBe(0);
    expect(rotateStep(0, -1)).toBe(270);
    expect(rotateStep(90, -1)).toBe(0);
  });

  it("swaps oriented dimensions for 90 and 270 degree rotations", () => {
    expect(getOrientedDimensions(1600, 900, 0)).toEqual({ width: 1600, height: 900 });
    expect(getOrientedDimensions(1600, 900, 90)).toEqual({ width: 900, height: 1600 });
    expect(getOrientedDimensions(1600, 900, 180)).toEqual({ width: 1600, height: 900 });
    expect(getOrientedDimensions(1600, 900, 270)).toEqual({ width: 900, height: 1600 });
  });

  it("clamps crop rectangles within [0, 1] with minimum size", () => {
    expect(clampCropRect({ x: -0.2, y: 0.95, width: 0.02, height: 0.2 })).toEqual({
      x: 0,
      y: 0.8,
      width: 0.1,
      height: 0.2,
    });
  });

  it("fits centered crop rectangles to target aspect ratios", () => {
    const squareOnWide = fitCropToAspect(1600, 800, "1:1");
    expect(squareOnWide.width).toBeCloseTo(0.5, 4);
    expect(squareOnWide.height).toBeCloseTo(1, 4);
    expect(squareOnWide.x).toBeCloseTo(0.25, 4);
    expect(squareOnWide.y).toBeCloseTo(0, 4);

    const wideOnSquare = fitCropToAspect(1000, 1000, "16:9");
    expect(wideOnSquare.width).toBeCloseTo(1, 4);
    expect(wideOnSquare.height).toBeCloseTo(9 / 16, 4);
  });

  it("resizes and moves crop boxes cleanly while honoring locked aspect ratios", () => {
    const moved = resizeCropFromHandle(
      { x: 0.1, y: 0.1, width: 0.5, height: 0.5 },
      "move",
      0.8,
      -0.3,
      1000,
      1000,
      "free",
    );
    expect(moved).toEqual({ x: 0.5, y: 0, width: 0.5, height: 0.5 });

    const resizedSquare = resizeCropFromHandle(
      { x: 0.2, y: 0.2, width: 0.6, height: 0.6 },
      "se",
      -0.2,
      -0.1,
      1000,
      1000,
      "1:1",
    );
    expect(resizedSquare.x).toBeCloseTo(0.2, 4);
    expect(resizedSquare.y).toBeCloseTo(0.2, 4);
    expect(resizedSquare.width).toBeCloseTo(0.4, 4);
    expect(resizedSquare.height).toBeCloseTo(0.4, 4);
  });

  it("builds CSS/Canvas filter strings and detects untouched vs edited state", () => {
    expect(hasPhotoEdits(DEFAULT_PHOTO_EDIT_STATE)).toBe(false);
    expect(buildCanvasFilterString(DEFAULT_PHOTO_EDIT_STATE)).toBe("none");

    const bwState = {
      ...DEFAULT_PHOTO_EDIT_STATE,
      ...PHOTO_FILTER_PRESETS.bw,
      filterPreset: "bw" as const,
    };
    expect(hasPhotoEdits(bwState)).toBe(true);
    expect(buildCanvasFilterString(bwState)).toBe(
      "brightness(1.04) contrast(1.18) saturate(0.00)",
    );
  });

  it("computes scaled export dimensions respecting rotation, crop, and max edge", () => {
    const dims = computeExportDimensions(
      4000,
      3000,
      {
        rotation: 90,
        crop: { x: 0, y: 0.25, width: 1, height: 0.5 },
      },
      1920,
    );
    // Oriented: 3000x4000 -> cropped: 3000x2000 -> scaled to max 1920 => 1920x1280
    expect(dims).toEqual({ width: 1920, height: 1280 });
  });
});
