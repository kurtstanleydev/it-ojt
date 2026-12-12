"use client";

import {
  isHeicFile,
  UnsupportedImageFormatError,
} from "@/lib/media/compress-webp";

const AVATAR_SIZE = 256;
const MAX_AVATAR_BYTES = 1024 * 1024;
const HEIC_UNSUPPORTED_MESSAGE =
  "HEIC/HEIF photos aren't supported in this browser. Export as JPG or PNG first.";

function canvasToWebp(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Your browser could not encode this photo."));
          return;
        }
        resolve(blob);
      },
      "image/webp",
      quality,
    );
  });
}

async function decodeImage(file: File): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback to <img> element decoding.
    }
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth,
        height: img.naturalHeight,
        cleanup: () => URL.revokeObjectURL(url),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      if (isHeicFile(file)) {
        reject(new UnsupportedImageFormatError(HEIC_UNSUPPORTED_MESSAGE));
        return;
      }
      reject(new Error("Could not decode that image file. Try a JPG or PNG."));
    };
    img.src = url;
  });
}

export async function compressAvatarToWebp(file: File): Promise<Blob> {
  let decoded: Awaited<ReturnType<typeof decodeImage>>;
  try {
    decoded = await decodeImage(file);
  } catch (error) {
    if (error instanceof UnsupportedImageFormatError) throw error;
    if (isHeicFile(file)) {
      throw new UnsupportedImageFormatError(HEIC_UNSUPPORTED_MESSAGE);
    }
    throw error;
  }

  try {
    const side = Math.min(decoded.width, decoded.height);
    const sx = Math.floor((decoded.width - side) / 2);
    const sy = Math.floor((decoded.height - side) / 2);

    const canvas = document.createElement("canvas");
    canvas.width = AVATAR_SIZE;
    canvas.height = AVATAR_SIZE;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas context unavailable.");
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      decoded.source,
      sx,
      sy,
      side,
      side,
      0,
      0,
      AVATAR_SIZE,
      AVATAR_SIZE,
    );

    const blob = await canvasToWebp(canvas, 0.85);
    if (blob.size > MAX_AVATAR_BYTES) {
      return canvasToWebp(canvas, 0.7);
    }
    return blob;
  } finally {
    decoded.cleanup();
  }
}
