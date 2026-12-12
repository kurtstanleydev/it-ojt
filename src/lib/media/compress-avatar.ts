"use client";

import {
  decodeImageFile,
  encodeCanvasToWebp,
} from "@/lib/media/compress-webp";

const AVATAR_SIZE = 256;
const MAX_AVATAR_BYTES = 1024 * 1024;

export async function compressAvatarToWebp(file: File): Promise<Blob> {
  const decoded = await decodeImageFile(file);
  let canvas: HTMLCanvasElement | null = null;

  try {
    const side = Math.min(decoded.width, decoded.height);
    const sx = Math.floor((decoded.width - side) / 2);
    const sy = Math.floor((decoded.height - side) / 2);

    canvas = document.createElement("canvas");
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
    decoded.release();

    const blob = await encodeCanvasToWebp(canvas, ctx, 0.85);
    if (blob.size > MAX_AVATAR_BYTES) {
      return await encodeCanvasToWebp(canvas, ctx, 0.7);
    }
    return blob;
  } finally {
    decoded.release();
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
  }
}
