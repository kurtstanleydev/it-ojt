"use client";

import {
  AlertCircle,
  CalendarDays,
  Camera,
  Check,
  Clock,
  FileText,
  MessageSquare,
  RotateCw,
  ShieldCheck,
  Undo2,
} from "lucide-react";
import { useState } from "react";
import { BrandIcon } from "@/components/layout/brand-mark";
import type { OjtProgressSummary } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";
import {
  computeDemoShiftHours,
  getFirstName,
} from "@/lib/walkthrough/walkthrough-steps";
import type { ProfileRole } from "@/types/database.types";

const SHIFT_PRESETS = [
  { id: "standard", label: "08:00–17:00", timeIn: "08:00", timeOut: "17:00" },
  { id: "mid", label: "09:00–18:00", timeIn: "09:00", timeOut: "18:00" },
  { id: "short", label: "08:00–15:30", timeIn: "08:00", timeOut: "15:30" },
] as const;

const SAMPLE_TAGS = ["Development", "Hardware", "Testing"] as const;

export function WelcomeStage({
  fullName,
  workspaceName,
  role,
  requiredHours,
}: {
  fullName: string;
  workspaceName: string;
  role: ProfileRole;
  requiredHours: number;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const firstName = getFirstName(fullName);

  return (
    <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-border bg-subtle/40 px-5 py-6 text-center">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-14 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full bg-primary/15 blur-2xl"
      />

      <div className="tour-emblem-float relative mb-3.5 flex h-28 w-28 items-center justify-center">
        {!imgFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="/images/walkthrough-emblem.webp"
            alt=""
            width={112}
            height={112}
            decoding="async"
            onError={() => setImgFailed(true)}
            className="h-28 w-28 select-none object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.22)]"
          />
        ) : (
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-border bg-surface shadow-sm">
            <BrandIcon className="h-11 w-11 rounded-xl" />
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-foreground ring-1 ring-inset ring-border">
          Hi, {firstName}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary">
          {role === "admin" ? (
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
          ) : null}
          {role === "admin" ? "Admin" : "Intern"}
        </span>
        <span className="rounded-full bg-surface px-2.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground ring-1 ring-inset ring-border tabular-nums">
          {requiredHours.toFixed(0)}h target
        </span>
      </div>

      <p className="mt-2 truncate text-xs font-medium text-muted-foreground">
        {workspaceName}
      </p>

      <div className="mt-4 grid w-full grid-cols-4 gap-1.5">
        {[
          { icon: CalendarDays, label: "Logs" },
          { icon: Camera, label: "Photos" },
          { icon: MessageSquare, label: "Feed" },
          { icon: FileText, label: "Reports" },
        ].map(({ icon: Icon, label }) => (
          <div
            key={label}
            className="flex flex-col items-center gap-1 rounded-xl border border-border/80 bg-surface/90 py-2 text-[11px] font-medium text-foreground/85"
          >
            <Icon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ShiftsStage({
  progress,
  onInteract,
}: {
  progress: OjtProgressSummary;
  onInteract: () => void;
}) {
  const [presetIdx, setPresetIdx] = useState(0);
  const [breakMinutes, setBreakMinutes] = useState<60 | 30>(60);

  const preset = SHIFT_PRESETS[presetIdx] ?? SHIFT_PRESETS[0];
  const shiftHours = computeDemoShiftHours(
    preset.timeIn,
    preset.timeOut,
    breakMinutes,
  );
  const projectedTotal = progress.totalRendered + shiftHours;
  const projectedPct = Math.min(
    100,
    Math.round((projectedTotal / Math.max(1, progress.requiredHours)) * 1000) /
      10,
  );

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-subtle/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {SHIFT_PRESETS.map((item, idx) => {
            const active = idx === presetIdx;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setPresetIdx(idx);
                  onInteract();
                }}
                className={cn(
                  "inline-flex h-8 items-center rounded-lg border px-2.5 font-mono text-[11.5px] font-medium tabular-nums transition-all duration-150 active:scale-[0.96]",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface text-foreground hover:bg-subtle",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            setBreakMinutes((prev) => (prev === 60 ? 30 : 60));
            onInteract();
          }}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-surface px-2.5 font-mono text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground active:scale-[0.96]"
        >
          <Clock className="h-3 w-3 text-primary" aria-hidden="true" />
          {breakMinutes}m break
        </button>
      </div>

      <div className="rounded-xl border border-border bg-surface p-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Rendered shift
          </span>
          <span
            key={`${preset.id}-${breakMinutes}`}
            className="tour-pop font-mono text-lg font-semibold text-foreground tabular-nums"
          >
            +{shiftHours.toFixed(1)}h
          </span>
        </div>

        <div className="mt-3 space-y-1.5">
          <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
            <span className="text-foreground">
              {projectedTotal.toFixed(1)} / {progress.requiredHours.toFixed(0)}h
            </span>
            <span className="font-semibold text-primary">
              {projectedPct.toFixed(1)}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-subtle">
            <div
              className="h-full w-full origin-left rounded-full bg-primary transition-transform duration-300 ease-[var(--ease-out)]"
              style={{
                transform: `scaleX(${Math.max(0.04, projectedPct / 100)})`,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function PhotosStage({
  role,
  onInteract,
}: {
  role: ProfileRole;
  onInteract: () => void;
}) {
  const isAdmin = role === "admin";
  const [rotation, setRotation] = useState(0);
  const [selectedTags, setSelectedTags] = useState<string[]>(["Development"]);
  const [reviewState, setReviewState] = useState<
    "pending" | "approved" | "rejected"
  >("pending");

  function toggleTag(tag: string) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
    onInteract();
  }

  return (
    <div className="rounded-2xl border border-border bg-subtle/40 p-3.5">
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="relative flex h-36 items-center justify-center overflow-hidden bg-zinc-950">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/auth-team-hero.webp"
            alt="Sample shift documentation photo"
            decoding="async"
            style={{ transform: `rotate(${rotation}deg)` }}
            className="h-full w-full object-cover object-[center_33%] transition-transform duration-300 ease-[var(--ease-out)]"
          />

          <span
            key={reviewState}
            className={cn(
              "tour-pop absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-semibold",
              reviewState === "approved"
                ? "bg-emerald-600 text-white"
                : reviewState === "rejected"
                  ? "bg-destructive text-white"
                  : "bg-amber-500/95 text-zinc-950",
            )}
          >
            {reviewState === "approved" ? (
              <Check className="h-3 w-3" aria-hidden="true" />
            ) : reviewState === "rejected" ? (
              <AlertCircle className="h-3 w-3" aria-hidden="true" />
            ) : null}
            {reviewState === "approved"
              ? "Approved"
              : reviewState === "rejected"
                ? "Needs edit"
                : "Pending"}
          </span>

          {!isAdmin ? (
            <button
              type="button"
              onClick={() => {
                setRotation((prev) => (prev + 90) % 360);
                onInteract();
              }}
              className="absolute right-2.5 bottom-2.5 inline-flex h-8 items-center gap-1.5 rounded-full border border-white/20 bg-zinc-950/78 px-3 text-xs font-medium text-white transition-transform active:scale-95"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              Rotate
            </button>
          ) : null}
        </div>

        <div className="space-y-2.5 p-3">
          {isAdmin ? (
            <div className="flex items-center gap-2">
              {reviewState === "pending" ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setReviewState("rejected");
                      onInteract();
                    }}
                    className="inline-flex h-9 flex-1 items-center justify-center rounded-lg border border-destructive/35 bg-destructive/8 text-xs font-semibold text-destructive transition-transform active:scale-[0.97]"
                  >
                    Needs edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReviewState("approved");
                      onInteract();
                    }}
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg bg-primary text-xs font-semibold text-primary-foreground transition-transform active:scale-[0.97]"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Approve
                  </button>
                </>
              ) : (
                <div className="flex w-full items-center justify-between gap-2 rounded-lg bg-subtle/80 px-3 py-1.5 text-xs">
                  <span className="font-medium text-foreground">
                    {reviewState === "approved"
                      ? "Added to official docs & reports"
                      : "Sent back with revision note"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setReviewState("pending")}
                    className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                  >
                    <Undo2 className="h-3 w-3" aria-hidden="true" />
                    Undo
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {SAMPLE_TAGS.map((tag) => {
                  const active = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleTag(tag)}
                      className={cn(
                        "inline-flex h-7 items-center rounded-full border px-2.5 text-[11.5px] font-medium transition-all active:scale-95",
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-canvas text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => {
                  setReviewState((prev) =>
                    prev === "approved" ? "pending" : "approved",
                  );
                  onInteract();
                }}
                className="text-[11px] font-semibold text-primary hover:underline"
              >
                {reviewState === "approved" ? "Reset" : "Preview approval"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
