"use client";

import {
  Check,
  Gamepad2,
  Hand,
  Lock,
  Move,
  RotateCcw,
  SlidersHorizontal,
  Unlock,
} from "lucide-react";
import {
  hasCustomControlOffsets,
  type WorldControlSettings,
  type WorldMotoSteerMode,
} from "@/lib/world/control-settings";
import { cn } from "@/lib/utils";

const SCALE_PRESETS = [
  { val: 0.85, label: "85%" },
  { val: 1, label: "100%" },
  { val: 1.15, label: "115%" },
  { val: 1.25, label: "125%" },
] as const;

const OPACITY_PRESETS = [
  { val: 0.55, label: "55%" },
  { val: 0.75, label: "75%" },
  { val: 0.92, label: "92%" },
  { val: 1, label: "100%" },
] as const;

const FOOT_KEYBINDS: ReadonlyArray<{ keys: string; label: string }> = [
  { keys: "WASD", label: "Walk" },
  { keys: "Shift", label: "Sprint" },
  { keys: "Space", label: "Jump" },
  { keys: "E", label: "Interact" },
  { keys: "V / F", label: "1st Person / Full" },
  { keys: "/ / M", label: "Chat / Menu" },
];

const MOTO_KEYBINDS: ReadonlyArray<{ keys: string; label: string }> = [
  { keys: "W / ↑", label: "Gas (Throttle)" },
  { keys: "S / ↓", label: "Brake (ABS Stop)" },
  { keys: "Space", label: "Drift Handbrake" },
  { keys: "N / R", label: "Neutral / Reverse" },
  { keys: "Q / E", label: "Shift Gear / Y-Shift" },
  { keys: "Z / C / L", label: "Signals / High Beam" },
  { keys: "X / H", label: "Ride Mode / Horn" },
  { keys: "F", label: "Park Motorcycle" },
];

interface WorldMenuControlsSectionProps {
  controlSettings: WorldControlSettings;
  controlSaveStatus?: "idle" | "saving" | "saved";
  onChangeControlSettings: (next: WorldControlSettings) => void;
  onResetControlSettings: () => void;
  onOpenLayoutEditor?: () => void;
}

export function WorldMenuControlsSection({
  controlSettings,
  controlSaveStatus = "idle",
  onChangeControlSettings,
  onResetControlSettings,
  onOpenLayoutEditor,
}: WorldMenuControlsSectionProps) {
  const customActive = hasCustomControlOffsets(controlSettings);

  function patch(partial: Partial<WorldControlSettings>) {
    onChangeControlSettings({ ...controlSettings, ...partial });
  }

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      {/* Left Column: Touch, Analog Stick & Layout Customization */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between px-0.5">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Analog Stick &amp; Touch HUD
          </p>
          {controlSaveStatus === "saved" ? (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              <Check className="h-3 w-3" aria-hidden="true" />
              Saved
            </span>
          ) : null}
        </div>

        {/* Analog Stick Mode: Locked (Fixed) vs Floating */}
        <div className="space-y-1.5">
          <p className="px-0.5 text-[11px] font-medium text-foreground">
            Analog Stick Mode
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              aria-pressed={controlSettings.analogLocked}
              onClick={() => patch({ analogLocked: true })}
              className={cn(
                "flex flex-col gap-0.5 rounded-lg border p-2.5 text-left transition-colors active:scale-[0.98]",
                controlSettings.analogLocked
                  ? "border-primary bg-primary/10"
                  : "border-border bg-canvas hover:bg-subtle",
              )}
            >
              <span
                className={cn(
                  "flex items-center gap-1.5 text-xs font-semibold",
                  controlSettings.analogLocked ? "text-primary" : "text-foreground",
                )}
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Locked Stick
              </span>
              <span className="text-[10px] leading-snug text-muted-foreground">
                Fixed in one spot so it never shifts under your thumb.
              </span>
            </button>

            <button
              type="button"
              aria-pressed={!controlSettings.analogLocked}
              onClick={() => patch({ analogLocked: false })}
              className={cn(
                "flex flex-col gap-0.5 rounded-lg border p-2.5 text-left transition-colors active:scale-[0.98]",
                !controlSettings.analogLocked
                  ? "border-primary bg-primary/10"
                  : "border-border bg-canvas hover:bg-subtle",
              )}
            >
              <span
                className={cn(
                  "flex items-center gap-1.5 text-xs font-semibold",
                  !controlSettings.analogLocked ? "text-primary" : "text-foreground",
                )}
              >
                <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                Floating Stick
              </span>
              <span className="text-[10px] leading-snug text-muted-foreground">
                Centers wherever your thumb touches the movement side.
              </span>
            </button>
          </div>
        </div>

        {/* Interactive Layout Customizer Launch Card */}
        {onOpenLayoutEditor ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-primary/35 bg-primary/8 p-3">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Move className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Customize Controls Layout</span>
              </p>
              <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                {customActive
                  ? "Custom button positions active (On Foot & Moto)"
                  : "Drag stick, jump, D/N/R, brake, drift & gas anywhere"}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenLayoutEditor}
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-primary px-3 font-mono text-[10.5px] font-semibold text-primary-foreground hover:opacity-90 active:scale-95"
            >
              <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
              <span>Edit HUD</span>
            </button>
          </div>
        ) : null}

        {/* Motorcycle Steering Style + Handedness */}
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Moto Steering
            </p>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-subtle/80 p-1">
              {(["buttons", "analog"] as const).map((m: WorldMotoSteerMode) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={controlSettings.motoSteerMode === m}
                  onClick={() => patch({ motoSteerMode: m })}
                  className={cn(
                    "h-7 rounded-md font-mono text-[10.5px] font-medium transition-colors",
                    controlSettings.motoSteerMode === m
                      ? "seg-active font-semibold"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {m === "buttons" ? "Arrows" : "Analog"}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Handedness
            </p>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-subtle/80 p-1">
              {[
                { val: false, label: "Standard" },
                { val: true, label: "Lefty" },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  aria-pressed={controlSettings.leftHanded === opt.val}
                  onClick={() => patch({ leftHanded: opt.val })}
                  className={cn(
                    "inline-flex h-7 items-center justify-center gap-1 rounded-md font-mono text-[10.5px] font-medium transition-colors",
                    controlSettings.leftHanded === opt.val
                      ? "seg-active font-semibold"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Hand className="h-3 w-3" aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Button Scale & Opacity */}
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Button Size
            </p>
            <div className="grid grid-cols-4 gap-0.5 rounded-lg bg-subtle/80 p-1">
              {SCALE_PRESETS.map((p) => {
                const active = Math.abs(controlSettings.buttonScale - p.val) < 0.03;
                return (
                  <button
                    key={p.label}
                    type="button"
                    aria-pressed={active}
                    onClick={() => patch({ buttonScale: p.val })}
                    className={cn(
                      "h-7 rounded-md font-mono text-[9.5px] font-medium tabular-nums",
                      active ? "seg-active font-semibold" : "text-muted-foreground",
                    )}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Opacity
            </p>
            <div className="grid grid-cols-4 gap-0.5 rounded-lg bg-subtle/80 p-1">
              {OPACITY_PRESETS.map((p) => {
                const active = Math.abs(controlSettings.controlOpacity - p.val) < 0.05;
                return (
                  <button
                    key={p.label}
                    type="button"
                    aria-pressed={active}
                    onClick={() => patch({ controlOpacity: p.val })}
                    className={cn(
                      "h-7 rounded-md font-mono text-[9.5px] font-medium tabular-nums",
                      active ? "seg-active font-semibold" : "text-muted-foreground",
                    )}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onResetControlSettings}
          className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-canvas font-mono text-[10.5px] font-medium text-muted-foreground hover:bg-subtle hover:text-foreground active:scale-[0.98]"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          <span>Reset Controls to Default</span>
        </button>
      </div>

      {/* Right Column: Clean Categorized Controls Guide (On Foot vs Motorcycle) */}
      <div className="space-y-3.5">
        <section className="space-y-1.5">
          <p className="flex items-center gap-1.5 px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            <Gamepad2 className="h-3 w-3 text-primary" aria-hidden="true" />
            <span>Motorcycle Controls</span>
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {MOTO_KEYBINDS.map(({ keys, label }) => (
              <div
                key={keys}
                className="flex items-center justify-between gap-1 rounded-lg border border-border/80 bg-canvas px-2.5 py-1.5"
              >
                <span className="truncate text-[11px] text-muted-foreground">{label}</span>
                <kbd className="shrink-0 rounded border border-border bg-subtle px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-foreground">
                  {keys}
                </kbd>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-1.5 border-t border-border/80 pt-3">
          <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            On-Foot &amp; Hub Shortcuts
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {FOOT_KEYBINDS.map(({ keys, label }) => (
              <div
                key={keys}
                className="flex items-center justify-between gap-1 rounded-lg border border-border/80 bg-canvas px-2.5 py-1.5"
              >
                <span className="truncate text-[11px] text-muted-foreground">{label}</span>
                <kbd className="shrink-0 rounded border border-border bg-subtle px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-foreground">
                  {keys}
                </kbd>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
