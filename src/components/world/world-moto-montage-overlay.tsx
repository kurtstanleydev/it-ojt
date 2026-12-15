"use client";

import {
  Circle,
  Film,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { getWorldUiFxProfile } from "@/lib/world/graphics-profile";
import type {
  WorldGraphicsQuality,
  WorldMotoMontageState,
} from "@/lib/world/types";
import { cn } from "@/lib/utils";

interface WorldMotoMontageOverlayProps {
  montage: WorldMotoMontageState;
  graphicsQuality: WorldGraphicsQuality;
  isCompactLandscape?: boolean;
  getCanvasElement: () => HTMLCanvasElement | null;
  onNextCut: () => void;
  onToggleMute: () => void;
  onExit: () => void;
}

export function WorldMotoMontageOverlay({
  montage,
  graphicsQuality,
  isCompactLandscape = false,
  getCanvasElement,
  onNextCut,
  onToggleMute,
  onExit,
}: WorldMotoMontageOverlayProps) {
  const uiFx = getWorldUiFxProfile(graphicsQuality);
  const [isRecording, setIsRecording] = useState(false);
  const [recElapsedSec, setRecElapsedSec] = useState(0);
  const [canRecord] = useState(() => {
    if (typeof window === "undefined") return false;
    return typeof window.MediaRecorder !== "undefined";
  });
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const stopRecording = useCallback(() => {
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") {
      try {
        rec.stop();
      } catch {
        // Ignore recorder stop race.
      }
    }
    recorderRef.current = null;
    setIsRecording(false);
    setRecElapsedSec(0);
  }, []);

  const toggleRecording = useCallback(() => {
    if (isRecording) {
      stopRecording();
      return;
    }
    const canvas = getCanvasElement();
    if (!canvas || typeof canvas.captureStream !== "function") return;
    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : MediaRecorder.isTypeSupported("video/webm")
          ? "video/webm"
          : "";
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        for (const track of stream.getTracks()) track.stop();
        if (chunksRef.current.length === 0) return;
        const blob = new Blob(chunksRef.current, { type: mimeType || "video/webm" });
        chunksRef.current = [];
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `ojt-moto-montage-${Date.now()}.webm`;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      };
      recorder.start(250);
      recorderRef.current = recorder;
      setIsRecording(true);
      setRecElapsedSec(0);
    } catch {
      setIsRecording(false);
    }
  }, [getCanvasElement, isRecording, stopRecording]);

  useEffect(() => {
    if (!isRecording) return;
    const id = window.setInterval(() => setRecElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [isRecording]);

  useEffect(() => () => stopRecording(), [stopRecording]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        stopRecording();
        onExit();
      } else if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        onNextCut();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onExit, onNextCut, stopRecording]);

  const speedRampTag =
    montage.timeScale < 0.65
      ? `${montage.timeScale.toFixed(2)}× SLOW`
      : montage.timeScale > 1.3
        ? `${montage.timeScale.toFixed(2)}× RAMP`
        : `${montage.timeScale.toFixed(2)}×`;

  const barH = isCompactLandscape ? "h-8" : "h-12 sm:h-14";
  const flashOpacity = uiFx.microMotion ? Math.min(0.42, montage.cutFlash * 0.45) : 0;

  return (
    <div className="pointer-events-none absolute inset-0 z-40 flex flex-col justify-between overflow-hidden select-none">
      {/* Beat-synced exposure flash right on velocity cuts (gated off on potato) */}
      {flashOpacity > 0.01 ? (
        <div
          aria-hidden="true"
          style={{ opacity: flashOpacity }}
          className="pointer-events-none absolute inset-0 bg-white transition-opacity duration-75"
        />
      ) : null}

      {/* Top 2.39:1 Anamorphic Cinema Letterbox Bar */}
      <div
        className={cn(
          "pointer-events-auto relative z-10 flex items-center justify-between gap-2 bg-black/95 px-3 text-white sm:px-5",
          barH,
        )}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold tracking-wider text-zinc-100 uppercase">
            <Film className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
            <span className="truncate">{montage.bikeLabel}</span>
          </span>
          <span className="hidden h-3 w-px bg-zinc-700 sm:inline-block" aria-hidden="true" />
          <span className="inline-flex items-center gap-1 rounded bg-zinc-900 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-zinc-200 tabular-nums">
            <span className="text-amber-400">{montage.shotCode}</span>
            <span className="truncate">{montage.shotLabel}</span>
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2 font-mono text-[10px] tabular-nums">
          <span
            className={cn(
              "rounded px-1.5 py-0.5 font-bold tracking-wider",
              montage.timeScale < 0.65
                ? "bg-sky-500/20 text-sky-300"
                : montage.timeScale > 1.3
                  ? "bg-amber-500/25 text-amber-300"
                  : "bg-zinc-800 text-zinc-300",
            )}
          >
            {speedRampTag}
          </span>
          <span className="hidden text-zinc-400 sm:inline">
            {montage.speedKph} KPH
          </span>
          <span className="hidden rounded border border-zinc-700 px-1.5 py-0.5 text-[9px] text-zinc-300 uppercase md:inline">
            {montage.autoCruise ? "Auto Cruise" : "Live Ride"}
          </span>
        </div>
      </div>

      {/* Subtle corner viewfinder framing marks */}
      <div className="pointer-events-none relative flex-1">
        <div className="absolute top-3 left-3 h-3 w-3 border-t border-l border-white/35" />
        <div className="absolute top-3 right-3 h-3 w-3 border-t border-r border-white/35" />
        <div className="absolute bottom-3 left-3 h-3 w-3 border-b border-l border-white/35" />
        <div className="absolute right-3 bottom-3 h-3 w-3 border-r border-b border-white/35" />
        {isRecording ? (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full bg-black/75 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-red-400 tabular-nums">
            <Circle className="h-2.5 w-2.5 fill-red-500 text-red-500 animate-pulse" aria-hidden="true" />
            <span>REC {String(Math.floor(recElapsedSec / 60)).padStart(2, "0")}:{String(recElapsedSec % 60).padStart(2, "0")}</span>
          </div>
        ) : null}
      </div>

      {/* Bottom 2.39:1 Anamorphic Cinema Bar + Live Controls */}
      <div
        className={cn(
          "pointer-events-auto relative z-10 flex items-center justify-between gap-2 bg-black/95 px-3 text-white sm:px-5",
          barH,
        )}
      >
        {/* 6-Shot Progress Pips */}
        <div className="hidden items-center gap-1 sm:flex" aria-label={`Shot ${montage.shotIndex + 1} of ${montage.shotCount}`}>
          {Array.from({ length: montage.shotCount }).map((_, idx) => (
            <span
              key={idx}
              className={cn(
                "h-1.5 rounded-full transition-all",
                idx === montage.shotIndex ? "w-5 bg-amber-400" : "w-1.5 bg-zinc-700",
              )}
            />
          ))}
        </div>

        <div className="flex flex-1 items-center justify-end gap-1.5 sm:flex-none">
          <button
            type="button"
            onClick={onNextCut}
            title="Cut to next camera angle (N)"
            className="inline-flex h-7 items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 font-mono text-[10px] font-bold text-zinc-100 hover:bg-zinc-800 active:scale-95"
          >
            <SkipForward className="h-3 w-3 text-amber-400" aria-hidden="true" />
            <span>Next Cut</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={montage.muted ? "Unmute montage beat" : "Mute montage beat"}
            title={montage.muted ? "Unmute beat" : "Mute beat"}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2 font-mono text-[10px] font-bold text-zinc-200 hover:bg-zinc-800 active:scale-95"
          >
            {montage.muted ? (
              <VolumeX className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{montage.muted ? "Muted" : "Beat"}</span>
          </button>

          {canRecord ? (
            <button
              type="button"
              onClick={toggleRecording}
              title={isRecording ? "Stop and download WebM clip" : "Record WebM montage clip"}
              className={cn(
                "inline-flex h-7 items-center gap-1 rounded-md border px-2.5 font-mono text-[10px] font-bold active:scale-95",
                isRecording
                  ? "border-red-500/80 bg-red-600 text-white hover:bg-red-700"
                  : "border-zinc-700 bg-zinc-900 text-zinc-100 hover:bg-zinc-800",
              )}
            >
              {isRecording ? (
                <Square className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
              ) : (
                <Circle className="h-2.5 w-2.5 fill-red-500 text-red-500" aria-hidden="true" />
              )}
              <span>{isRecording ? "Save Clip" : "Rec"}</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => {
              stopRecording();
              onExit();
            }}
            title="Exit Montage (Esc)"
            className="inline-flex h-7 items-center gap-1 rounded-md bg-white px-2.5 font-mono text-[10px] font-bold text-black hover:bg-zinc-200 active:scale-95"
          >
            <X className="h-3 w-3" aria-hidden="true" />
            <span>Exit</span>
          </button>
        </div>
      </div>
    </div>
  );
}
