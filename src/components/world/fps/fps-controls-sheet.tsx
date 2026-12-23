"use client";

import { useEffect, useState } from "react";
import { RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { WorldAudioVolumeSliders } from "@/components/world/world-audio-controls";
import type {
  FpsControlSettings,
  FpsKeybinds,
} from "@/lib/world/fps/fps-types";

interface FpsControlsSheetProps {
  open: boolean;
  onClose: () => void;
  isTouchDevice?: boolean;
  settings: FpsControlSettings;
  onUpdate: (patch: Partial<FpsControlSettings>) => void;
  onUpdateKeybind: (action: keyof FpsKeybinds, code: string) => void;
  onReset: () => void;
  onEditMobileLayout?: () => void;
}

const KEYBIND_LABELS: ReadonlyArray<{ key: keyof FpsKeybinds; label: string }> = [
  { key: "forward", label: "Move Forward" },
  { key: "backward", label: "Move Backward" },
  { key: "left", label: "Strafe Left" },
  { key: "right", label: "Strafe Right" },
  { key: "jump", label: "Jump" },
  { key: "sprint", label: "Sprint" },
  { key: "crouch", label: "Crouch (also C)" },
  { key: "reload", label: "Reload" },
  { key: "quickSwitch", label: "Quick Switch" },
  { key: "throwHe", label: "HE Grenade" },
  { key: "throwFlash", label: "Flashbang" },
  { key: "loadout", label: "Buy Menu" },
  { key: "scoreboard", label: "Scoreboard" },
];

const CROSSHAIR_COLORS: readonly FpsControlSettings["crosshairColor"][] = [
  "#22C55E",
  "#38BDF8",
  "#FACC15",
  "#F43F5E",
  "#FFFFFF",
];

function formatKeyCode(code: string): string {
  return code
    .replace(/^Key/, "")
    .replace(/^Digit/, "")
    .replace("ShiftLeft", "L-Shift")
    .replace("ControlLeft", "L-Ctrl");
}

export function FpsControlsSheet({
  open,
  onClose,
  isTouchDevice = false,
  settings,
  onUpdate,
  onUpdateKeybind,
  onReset,
  onEditMobileLayout,
}: FpsControlsSheetProps) {
  const [rebinding, setRebinding] = useState<keyof FpsKeybinds | null>(null);

  useEffect(() => {
    if (!open || !rebinding) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code !== "Escape") {
        onUpdateKeybind(rebinding, e.code);
      }
      setRebinding(null);
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [open, rebinding, onUpdateKeybind]);

  if (!open) return null;

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] pb-[max(0.625rem,env(safe-area-inset-bottom))] pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-white/15 bg-zinc-950 text-zinc-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2.5 sm:px-4 [@media(max-height:520px)]:py-1.5">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-amber-400" />
            <h3 className="text-sm font-semibold tracking-tight">FPS Controls &amp; HUD</h3>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onReset}
              className="inline-flex h-9 items-center gap-1 rounded-md border border-white/15 px-2.5 text-xs text-zinc-300 hover:bg-white/10 active:scale-95"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close controls"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/15 bg-white/10 text-white hover:bg-white/20 active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-3.5 text-xs sm:p-4">
          {/* Sensitivity */}
          <section className="space-y-2.5">
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Aim &amp; Sensitivity
            </p>
            <label className="flex items-center justify-between gap-2.5">
              <span className="min-w-0">Mouse Sensitivity</span>
              <div className="flex shrink-0 items-center gap-2">
                <input
                  type="range" min={0.25} max={3} step={0.05}
                  value={settings.mouseSensitivity}
                  onChange={(e) => onUpdate({ mouseSensitivity: Number(e.target.value) })}
                  className="w-24 accent-amber-400 sm:w-32"
                />
                <span className="w-10 text-right font-mono tabular-nums">{settings.mouseSensitivity.toFixed(2)}x</span>
              </div>
            </label>
            <label className="flex items-center justify-between gap-2.5">
              <span className="min-w-0">Touch Look Sensitivity</span>
              <div className="flex shrink-0 items-center gap-2">
                <input
                  type="range" min={0.3} max={3} step={0.05}
                  value={settings.touchSensitivity}
                  onChange={(e) => onUpdate({ touchSensitivity: Number(e.target.value) })}
                  className="w-24 accent-amber-400 sm:w-32"
                />
                <span className="w-10 text-right font-mono tabular-nums">{settings.touchSensitivity.toFixed(2)}x</span>
              </div>
            </label>
            <label className="flex items-center justify-between gap-2.5">
              <span className="min-w-0">Scope / ADS Multiplier</span>
              <div className="flex shrink-0 items-center gap-2">
                <input
                  type="range" min={0.2} max={1} step={0.05}
                  value={settings.adsSensitivityMult}
                  onChange={(e) => onUpdate({ adsSensitivityMult: Number(e.target.value) })}
                  className="w-24 accent-amber-400 sm:w-32"
                />
                <span className="w-10 text-right font-mono tabular-nums">{Math.round(settings.adsSensitivityMult * 100)}%</span>
              </div>
            </label>
            <div className="grid grid-cols-2 gap-2 pt-1">
              {[
                { key: "invertY" as const, label: "Invert Y-Axis" },
                { key: "aimAssist" as const, label: "Mobile Aim Assist" },
                { key: "autoFire" as const, label: "Mobile Auto-Fire" },
                { key: "leftHanded" as const, label: "Left-Handed HUD" },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => onUpdate({ [t.key]: !settings[t.key] })}
                  className={`flex min-h-10 touch-manipulation items-center justify-between gap-1.5 rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition sm:text-xs ${
                    settings[t.key]
                      ? "border-amber-400/60 bg-amber-400/15 text-amber-200"
                      : "border-white/10 bg-white/5 text-zinc-300"
                  }`}
                >
                  <span className="min-w-0 leading-tight">{t.label}</span>
                  <span className="shrink-0 font-mono text-[10px] uppercase">{settings[t.key] ? "ON" : "OFF"}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Mobile HUD Size & Reposition */}
          <section className="space-y-2.5 border-t border-white/10 pt-3">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                Mobile Touch HUD
              </p>
              {onEditMobileLayout && (
                <button
                  type="button"
                  onClick={() => { onClose(); onEditMobileLayout(); }}
                  className="rounded-md bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-zinc-950 hover:bg-amber-400"
                >
                  Drag Button Positions
                </button>
              )}
            </div>
            <label className="flex items-center justify-between gap-2.5">
              <span className="min-w-0">Button Scale</span>
              <div className="flex shrink-0 items-center gap-2">
                <input
                  type="range" min={0.75} max={1.35} step={0.05}
                  value={settings.buttonScale}
                  onChange={(e) => onUpdate({ buttonScale: Number(e.target.value) })}
                  className="w-24 accent-amber-400 sm:w-32"
                />
                <span className="w-10 text-right font-mono tabular-nums">{Math.round(settings.buttonScale * 100)}%</span>
              </div>
            </label>
            <label className="flex items-center justify-between gap-2.5">
              <span className="min-w-0">Button Opacity</span>
              <div className="flex shrink-0 items-center gap-2">
                <input
                  type="range" min={0.25} max={1} step={0.05}
                  value={settings.controlOpacity}
                  onChange={(e) => onUpdate({ controlOpacity: Number(e.target.value) })}
                  className="w-24 accent-amber-400 sm:w-32"
                />
                <span className="w-10 text-right font-mono tabular-nums">{Math.round(settings.controlOpacity * 100)}%</span>
              </div>
            </label>
          </section>

          {/* Crosshair */}
          <section className="space-y-2.5 border-t border-white/10 pt-3">
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Crosshair
            </p>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5">
              <div className="flex items-center gap-2">
                {CROSSHAIR_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Crosshair color ${hex}`}
                    onClick={() => onUpdate({ crosshairColor: hex })}
                    style={{ backgroundColor: hex }}
                    className={`h-7 w-7 touch-manipulation rounded-full border-2 ${
                      settings.crosshairColor === hex ? "border-white scale-110" : "border-white/20"
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-zinc-400">Gap</span>
                <input
                  type="range" min={1} max={14} step={1}
                  value={settings.crosshairGap}
                  onChange={(e) => onUpdate({ crosshairGap: Number(e.target.value) })}
                  className="w-24 accent-amber-400"
                />
                <span className="w-6 text-right font-mono tabular-nums">{settings.crosshairGap}</span>
              </div>
            </div>
          </section>

          {/* Audio Volume */}
          <section className="border-t border-white/10 pt-3">
            <WorldAudioVolumeSliders variant="dark" />
          </section>

          {/* Desktop Keybinds (hidden on touch devices so mobile settings stay concise) */}
          {!isTouchDevice && (
            <section className="space-y-2 border-t border-white/10 pt-3">
              <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                Desktop Keybinds (Click to Rebind)
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {KEYBIND_LABELS.map((item) => {
                  const active = rebinding === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setRebinding(active ? null : item.key)}
                      className={`flex h-9 items-center justify-between rounded-md border px-2.5 text-left ${
                        active
                          ? "border-amber-400 bg-amber-400/20 text-amber-200"
                          : "border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10"
                      }`}
                    >
                      <span className="truncate">{item.label}</span>
                      <span className="rounded bg-black/50 px-1.5 py-0.5 font-mono text-[10px]">
                        {active ? "Press key..." : formatKeyCode(settings.keybinds[item.key])}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-end border-t border-white/10 bg-black/40 px-4 py-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg bg-amber-500 px-5 text-xs font-bold text-zinc-950 hover:bg-amber-400 active:scale-95"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
