"use client";

import { Crosshair, LogOut, Maximize2, RotateCcw, SlidersHorizontal } from "lucide-react";

interface FpsPauseMenuProps {
  open: boolean;
  isTouchDevice: boolean;
  isFullscreen: boolean;
  onResume: () => void;
  onOpenControls: () => void;
  onToggleFullscreen: () => void;
  onRestart: () => void;
  onExit: () => void;
}

export function FpsPauseMenu({
  open,
  isTouchDevice,
  isFullscreen,
  onResume,
  onOpenControls,
  onToggleFullscreen,
  onRestart,
  onExit,
}: FpsPauseMenuProps) {
  if (!open) return null;

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] backdrop-blur-[2px] sm:p-4">
      <div className="max-h-[92dvh] w-full max-w-sm overflow-y-auto overscroll-contain rounded-xl border border-white/12 bg-[#0B0D10]/96 p-5 text-center text-zinc-100 shadow-2xl [@media(max-height:520px)]:p-3.5">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-amber-400/30 bg-amber-400/10 [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:w-8">
          <Crosshair className="h-5 w-5 text-amber-400 [@media(max-height:520px)]:h-4 [@media(max-height:520px)]:w-4" aria-hidden="true" />
        </div>
        <h2 className="mt-3 font-mono text-sm font-bold uppercase tracking-[0.14em] text-white [@media(max-height:520px)]:mt-2">
          Match Paused
        </h2>
        {!isTouchDevice && (
          <p className="mt-1 font-mono text-[10.5px] leading-relaxed text-zinc-400">
            WASD Move · Shift Sprint · Ctrl Crouch · B Buy · Tab Board
          </p>
        )}

        <div className="mt-4 flex flex-col gap-2 [@media(max-height:520px)]:mt-2.5 [@media(max-height:520px)]:gap-1.5">
          <button
            type="button"
            onClick={onResume}
            className="inline-flex h-10 w-full touch-manipulation items-center justify-center gap-2 rounded-lg bg-amber-500 font-mono text-xs font-bold uppercase tracking-wider text-zinc-950 transition-colors hover:bg-amber-400 active:scale-[0.98] [@media(max-height:520px)]:h-8"
          >
            Resume Match
          </button>

          <button
            type="button"
            onClick={onOpenControls}
            className="inline-flex h-9 w-full touch-manipulation items-center justify-center gap-2 rounded-lg border border-white/12 bg-white/[0.04] text-xs font-medium text-zinc-200 transition-colors hover:bg-white/10 active:scale-[0.98] [@media(max-height:520px)]:h-8"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            Controls &amp; Audio
          </button>

          {!isFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="inline-flex h-9 w-full touch-manipulation items-center justify-center gap-2 rounded-lg border border-white/12 bg-white/[0.04] text-xs font-medium text-zinc-200 transition-colors hover:bg-white/10 active:scale-[0.98] [@media(max-height:520px)]:h-8"
            >
              <Maximize2 className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              Fullscreen &amp; Landscape
            </button>
          )}

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex h-9 touch-manipulation items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] text-xs font-medium text-zinc-200 transition-colors hover:bg-white/10 active:scale-[0.98] [@media(max-height:520px)]:h-8"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Restart
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex h-9 touch-manipulation items-center justify-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/12 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/20 active:scale-[0.98] [@media(max-height:520px)]:h-8"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Exit Arena
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
