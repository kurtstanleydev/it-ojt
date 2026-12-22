"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useSyncExternalStore } from "react";
import {
  DEFAULT_WORLD_AUDIO_SETTINGS,
  getWorldAudioSettings,
  setWorldAudioSettings,
  subscribeWorldAudioSettings,
  type WorldAudioVolumeSettings,
} from "@/lib/world/audio/audio-mixer";
import { cn } from "@/lib/utils";

function getServerAudioSnapshot(): WorldAudioVolumeSettings {
  return DEFAULT_WORLD_AUDIO_SETTINGS;
}

export function useWorldAudioSettings(): WorldAudioVolumeSettings {
  return useSyncExternalStore(
    subscribeWorldAudioSettings,
    getWorldAudioSettings,
    getServerAudioSnapshot,
  );
}

const SLIDERS: ReadonlyArray<{
  key: "master" | "music" | "ambience" | "sfx";
  label: string;
}> = [
  { key: "master", label: "Master" },
  { key: "music", label: "Music" },
  { key: "ambience", label: "Ambience" },
  { key: "sfx", label: "SFX" },
];

interface WorldAudioVolumeSlidersProps {
  variant?: "compact" | "panel" | "dark";
}

export function WorldAudioVolumeSliders({
  variant = "compact",
}: WorldAudioVolumeSlidersProps) {
  const audio = useWorldAudioSettings();
  const isDark = variant === "dark";
  const isPanel = variant === "panel";

  return (
    <div className={cn("space-y-2", isPanel ? "py-3.5" : "pt-1.5")}>
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            isDark
              ? "font-mono text-[11px] uppercase tracking-wider text-zinc-400"
              : isPanel
                ? "text-[13px] font-medium text-foreground"
                : "font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground",
          )}
        >
          Sound volume
        </span>
        <button
          type="button"
          onClick={() => setWorldAudioSettings({ muted: !audio.muted })}
          aria-pressed={audio.muted}
          aria-label={audio.muted ? "Unmute all audio" : "Mute all audio"}
          className={cn(
            "inline-flex h-7 items-center gap-1 rounded-md px-2 font-mono text-[10.5px] font-medium transition-colors active:scale-95",
            isDark
              ? audio.muted
                ? "border border-rose-500/40 bg-rose-500/15 text-rose-300"
                : "border border-white/15 bg-white/5 text-zinc-200 hover:bg-white/10"
              : audio.muted
                ? "bg-destructive/12 text-destructive"
                : "bg-subtle text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/80",
          )}
        >
          {audio.muted ? (
            <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{audio.muted ? "Muted" : "On"}</span>
        </button>
      </div>

      <div className={cn("space-y-1.5", audio.muted && "opacity-45")}>
        {SLIDERS.map(({ key, label }) => {
          const pct = Math.round(audio[key] * 100);
          return (
            <label
              key={key}
              className="flex items-center justify-between gap-2.5 text-xs"
            >
              <span
                className={cn(
                  "w-16 shrink-0",
                  isDark ? "text-zinc-300" : "text-muted-foreground",
                )}
              >
                {label}
              </span>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={pct}
                aria-label={`${label} volume`}
                onChange={(e) =>
                  setWorldAudioSettings({
                    [key]: Number(e.target.value) / 100,
                    ...(audio.muted && Number(e.target.value) > 0 ? { muted: false } : {}),
                  })
                }
                className={cn(
                  "h-1.5 flex-1 cursor-pointer rounded-lg",
                  isDark ? "accent-amber-400" : "accent-primary",
                )}
              />
              <span
                className={cn(
                  "w-8 shrink-0 text-right font-mono text-[10.5px] tabular-nums",
                  isDark ? "text-zinc-300" : "text-foreground",
                )}
              >
                {pct}%
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
