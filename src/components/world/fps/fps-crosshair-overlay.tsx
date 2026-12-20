"use client";

import type { FpsControlSettings, FpsLiveFrame } from "@/lib/world/fps/fps-types";

interface FpsCrosshairOverlayProps {
  frame: FpsLiveFrame;
  controls: FpsControlSettings;
  dynamicGap: number;
  reloadPct: number;
  isAwpScoped: boolean;
}

export function FpsCrosshairOverlay({
  frame,
  controls,
  dynamicGap,
  reloadPct,
  isAwpScoped,
}: FpsCrosshairOverlayProps) {
  const { self } = frame;

  return (
    <>
      {/* AWP Sniper Scope Overlay (crystal-clear center lens, black outer mask!) */}
      {isAwpScoped && (
        <div className="absolute inset-0 z-10 flex items-center justify-center overflow-hidden">
          <div className="relative h-[min(76vw,76vh)] w-[min(76vw,76vh)] rounded-full border-2 border-zinc-700 shadow-[0_0_0_9999px_rgba(0,0,0,0.96)]">
            <div className="absolute inset-x-0 top-1/2 h-px bg-black/85" />
            <div className="absolute inset-y-0 left-1/2 w-px bg-black/85" />
            <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500" />
          </div>
        </div>
      )}

      {/* Flashbang White-Out Overlay */}
      {self.blindTimer > 0 && self.alive && (
        <div
          className="pointer-events-none absolute inset-0 z-40 bg-white transition-opacity"
          style={{ opacity: Math.min(0.96, self.blindTimer * 0.72) }}
        />
      )}

      {/* Damage Vignette + Directional Damage Arc */}
      {self.hurtIndicatorTimer > 0 && (
        <>
          <div
            className="absolute inset-0 z-10 border-[10px] border-rose-500/45 transition-opacity"
            style={{ opacity: Math.min(1, self.hurtIndicatorTimer * 1.5) }}
          />
          <div
            className="absolute left-1/2 top-1/2 z-20 h-32 w-32 -translate-x-1/2 -translate-y-1/2"
            style={{
              opacity: Math.min(1, self.hurtIndicatorTimer * 1.6),
              transform: `translate(-50%, -50%) rotate(${-self.hurtAngleRad}rad)`,
            }}
          >
            <div className="mx-auto h-2 w-12 rounded-full bg-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.9)]" />
          </div>
        </>
      )}

      {/* Dynamic Crosshair + 3-State Hitmarker + Reload Progress Ring */}
      {self.alive && !isAwpScoped && (
        <div className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
          <div style={{ backgroundColor: controls.crosshairColor, transform: `translate(-50%, calc(-100% - ${dynamicGap}px))` }} className="absolute left-1/2 top-0 h-2.5 w-[2px]" />
          <div style={{ backgroundColor: controls.crosshairColor, transform: `translate(-50%, ${dynamicGap}px)` }} className="absolute left-1/2 top-0 h-2.5 w-[2px]" />
          <div style={{ backgroundColor: controls.crosshairColor, transform: `translate(calc(-100% - ${dynamicGap}px), -50%)` }} className="absolute left-0 top-1/2 h-[2px] w-2.5" />
          <div style={{ backgroundColor: controls.crosshairColor, transform: `translate(${dynamicGap}px, -50%)` }} className="absolute left-0 top-1/2 h-[2px] w-2.5" />

          {self.reloadTimer > 0 && (
            <svg className="absolute left-1/2 top-1/2 h-11 w-11 -translate-x-1/2 -translate-y-1/2 -rotate-90" viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2.5" />
              <circle
                cx="18" cy="18" r="15" fill="none" stroke="#F59E0B" strokeWidth="2.5"
                strokeDasharray="94.25" strokeDashoffset={94.25 * (1 - reloadPct)}
              />
            </svg>
          )}

          {frame.hitMarkerTimer > 0 && (
            <div
              className="relative h-7 w-7"
              style={{ transform: `scale(${frame.hitMarkerKill ? 1.25 : frame.hitMarkerHeadshot ? 1.12 : 1})` }}
            >
              <span
                className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rotate-45 ${
                  frame.hitMarkerKill ? "h-5 w-[2.5px] bg-rose-500" : frame.hitMarkerHeadshot ? "h-5 w-[2.5px] bg-amber-400" : "h-4 w-[2px] bg-white"
                }`}
              />
              <span
                className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-45 ${
                  frame.hitMarkerKill ? "h-5 w-[2.5px] bg-rose-500" : frame.hitMarkerHeadshot ? "h-5 w-[2.5px] bg-amber-400" : "h-4 w-[2px] bg-white"
                }`}
              />
              {frame.lastHitDamage > 0 && (
                <span
                  className={`absolute left-7 top-1/2 -translate-y-1/2 whitespace-nowrap font-mono text-[11px] font-black drop-shadow ${
                    frame.hitMarkerKill ? "text-rose-400" : frame.hitMarkerHeadshot ? "text-amber-300" : "text-white"
                  }`}
                >
                  -{frame.lastHitDamage}{frame.hitMarkerHeadshot ? " HS" : ""}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
}
