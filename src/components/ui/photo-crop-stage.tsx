"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  buildCanvasFilterString,
  getOrientedDimensions,
  hasCropChanged,
  resizeCropFromHandle,
  type CropHandle,
  type NormalizedCropRect,
  type PhotoEditState,
} from "@/lib/media/image-editor";
import { cn } from "@/lib/utils";

interface PhotoCropStageProps {
  previewSource: HTMLCanvasElement | null;
  naturalWidth: number;
  naturalHeight: number;
  state: PhotoEditState;
  showCropOverlay: boolean;
  onCropChange: (nextCrop: NormalizedCropRect) => void;
}

const PREVIEW_MAX_EDGE = 1280;

export function PhotoCropStage({
  previewSource,
  naturalWidth,
  naturalHeight,
  state,
  showCropOverlay,
  onCropChange,
}: PhotoCropStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stageBox, setStageBox] = useState<{ width: number; height: number }>({
    width: 320,
    height: 320,
  });
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef<{
    handle: CropHandle;
    startX: number;
    startY: number;
    startCrop: NormalizedCropRect;
    boxW: number;
    boxH: number;
  } | null>(null);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    function applyBox(width: number, height: number) {
      const nextW = Math.max(120, Math.floor(width));
      const nextH = Math.max(120, Math.floor(height));
      setStageBox((prev) =>
        prev.width === nextW && prev.height === nextH
          ? prev
          : { width: nextW, height: nextH },
      );
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      applyBox(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const oriented = getOrientedDimensions(
    naturalWidth,
    naturalHeight,
    state.rotation,
  );

  // Release GPU canvas backing store immediately when the stage unmounts.
  useEffect(() => {
    const canvas = canvasRef.current;
    return () => {
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
    };
  }, []);

  // Redraw oriented preview canvas whenever source, rotation, or flip changes.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !previewSource || naturalWidth <= 0 || naturalHeight <= 0) {
      return;
    }

    const longest = Math.max(oriented.width, oriented.height, 1);
    const scale = Math.min(1, PREVIEW_MAX_EDGE / longest);
    const cw = Math.max(1, Math.round(oriented.width * scale));
    const ch = Math.max(1, Math.round(oriented.height * scale));
    const dw = Math.max(1, Math.round(naturalWidth * scale));
    const dh = Math.max(1, Math.round(naturalHeight * scale));

    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, cw, ch);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.save();
    ctx.translate(cw / 2, ch / 2);
    if (state.flipX || state.flipY) {
      ctx.scale(state.flipX ? -1 : 1, state.flipY ? -1 : 1);
    }
    if (state.rotation !== 0) {
      ctx.rotate((state.rotation * Math.PI) / 180);
    }
    ctx.drawImage(previewSource, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  }, [
    previewSource,
    naturalWidth,
    naturalHeight,
    oriented.width,
    oriented.height,
    state.rotation,
    state.flipX,
    state.flipY,
  ]);

  const fitScale = Math.min(
    stageBox.width / Math.max(1, oriented.width),
    stageBox.height / Math.max(1, oriented.height),
  );
  const displayWidth = Math.max(80, Math.round(oriented.width * fitScale));
  const displayHeight = Math.max(80, Math.round(oriented.height * fitScale));
  const filterCss = buildCanvasFilterString(state);

  function startPointerDrag(
    handle: CropHandle,
    event: ReactPointerEvent<HTMLElement>,
  ) {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      handle,
      startX: event.clientX,
      startY: event.clientY,
      startCrop: state.crop,
      boxW: displayWidth,
      boxH: displayHeight,
    };
    setIsDragging(true);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    event.preventDefault();
    const dxNorm = (event.clientX - drag.startX) / Math.max(1, drag.boxW);
    const dyNorm = (event.clientY - drag.startY) / Math.max(1, drag.boxH);
    const nextCrop = resizeCropFromHandle(
      drag.startCrop,
      drag.handle,
      dxNorm,
      dyNorm,
      oriented.width,
      oriented.height,
      state.aspectPreset,
    );
    onCropChange(nextCrop);
  }

  function endPointerDrag(event: ReactPointerEvent<HTMLElement>) {
    if (!dragRef.current) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragRef.current = null;
    setIsDragging(false);
  }

  const { crop } = state;
  const leftPct = `${(crop.x * 100).toFixed(3)}%`;
  const topPct = `${(crop.y * 100).toFixed(3)}%`;
  const widthPct = `${(crop.width * 100).toFixed(3)}%`;
  const heightPct = `${(crop.height * 100).toFixed(3)}%`;
  const rightPct = `${((1 - crop.x - crop.width) * 100).toFixed(3)}%`;
  const bottomPct = `${((1 - crop.y - crop.height) * 100).toFixed(3)}%`;
  const showGrid = isDragging || hasCropChanged(crop);

  return (
    <div
      ref={stageRef}
      className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-zinc-950 p-3.5 select-none"
    >
      <div
        style={{ width: displayWidth, height: displayHeight }}
        className="relative shrink-0 overflow-visible"
      >
        <canvas
          ref={canvasRef}
          style={{ filter: filterCss === "none" ? undefined : filterCss }}
          className="block h-full w-full rounded-[2px] bg-zinc-900"
        />

        {/* Outside-crop mask (shown in both modes when cropped so preview stays faithful) */}
        {showCropOverlay || hasCropChanged(crop) ? (
          <div className="pointer-events-none absolute inset-0">
            <div
              style={{ top: 0, left: 0, right: 0, height: topPct }}
              className="absolute bg-black/62"
            />
            <div
              style={{ bottom: 0, left: 0, right: 0, height: bottomPct }}
              className="absolute bg-black/62"
            />
            <div
              style={{ top: topPct, bottom: bottomPct, left: 0, width: leftPct }}
              className="absolute bg-black/62"
            />
            <div
              style={{ top: topPct, bottom: bottomPct, right: 0, width: rightPct }}
              className="absolute bg-black/62"
            />
          </div>
        ) : null}

        {/* Interactive Crop Frame & Corner Handles */}
        {showCropOverlay ? (
          <div
            role="presentation"
            style={{
              left: leftPct,
              top: topPct,
              width: widthPct,
              height: heightPct,
            }}
            onPointerDown={(e) => startPointerDrag("move", e)}
            onPointerMove={handlePointerMove}
            onPointerUp={endPointerDrag}
            onPointerCancel={endPointerDrag}
            className="absolute cursor-move border border-white/90 [touch-action:none]"
          >
            {/* Rule-of-thirds guides */}
            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-0 transition-opacity duration-120",
                showGrid ? "opacity-100" : "opacity-0",
              )}
            >
              <div className="absolute inset-y-0 left-1/3 w-px bg-white/35" />
              <div className="absolute inset-y-0 left-2/3 w-px bg-white/35" />
              <div className="absolute inset-x-0 top-1/3 h-px bg-white/35" />
              <div className="absolute inset-x-0 top-2/3 h-px bg-white/35" />
            </div>

            {(
              [
                {
                  id: "nw",
                  pos: "-top-3 -left-3 cursor-nwse-resize",
                  bar: "top-2.5 left-2.5 border-t-[3px] border-l-[3px]",
                  label: "Resize top-left crop corner",
                },
                {
                  id: "ne",
                  pos: "-top-3 -right-3 cursor-nesw-resize",
                  bar: "top-2.5 right-2.5 border-t-[3px] border-r-[3px]",
                  label: "Resize top-right crop corner",
                },
                {
                  id: "sw",
                  pos: "-bottom-3 -left-3 cursor-nesw-resize",
                  bar: "bottom-2.5 left-2.5 border-b-[3px] border-l-[3px]",
                  label: "Resize bottom-left crop corner",
                },
                {
                  id: "se",
                  pos: "-bottom-3 -right-3 cursor-nwse-resize",
                  bar: "bottom-2.5 right-2.5 border-b-[3px] border-r-[3px]",
                  label: "Resize bottom-right crop corner",
                },
              ] as const
            ).map((corner) => (
              <button
                key={corner.id}
                type="button"
                aria-label={corner.label}
                onPointerDown={(e) => startPointerDrag(corner.id, e)}
                onPointerMove={handlePointerMove}
                onPointerUp={endPointerDrag}
                onPointerCancel={endPointerDrag}
                className={cn(
                  "absolute h-9 w-9 [touch-action:none] focus-visible:outline-none",
                  corner.pos,
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute h-4 w-4 border-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]",
                    corner.bar,
                  )}
                />
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
