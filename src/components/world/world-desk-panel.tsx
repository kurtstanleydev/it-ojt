"use client";

import {
  Armchair, ArrowUpRight, Award, CalendarDays, Check, Clock, Hand, Loader2, Monitor, Upload, X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { Button } from "@/components/ui/button";
import { DeskShowcaseViewBar, WorldDeskCustomizer } from "@/components/world/world-desk-customizer";
import type { SavedWorldDeskStyle } from "@/lib/preferences/constants";
import { buildMemberProfileHref } from "@/lib/profile/profile-links";
import { calculateRenderedHours, getCurrentManilaTimeHHmm } from "@/lib/time";
import { formatDayHeading } from "@/lib/timeline/grouping";
import { confirmAction } from "@/lib/ui/confirm";
import { DESK_TIER_LABELS } from "@/lib/world/layout";
import type { DeskShowcasePreset } from "@/lib/world/studio/desk-showcase-camera";
import type { WorldMemberSnapshot } from "@/lib/world/types";
import { getRoleDefaultHeadline } from "@/lib/auth/roles";
import { cn } from "@/lib/utils";

export interface DeskLogUpdatePayload {
  timeIn: string | null;
  timeOut: string | null;
  breakMinutes: number;
  renderedHours: number;
  summary: string;
  actionLabel: string;
}

interface WorldDeskPanelProps {
  member: WorldMemberSnapshot;
  todayManila: string;
  defaultBreakMinutes: number;
  isSelf: boolean;
  isSitting: boolean;
  viewerCanSeeTimeline?: boolean;
  viewerCanUpload?: boolean;
  initialTab?: "overview" | "customize";
  onToggleSit: () => void;
  onWave: () => void;
  onDailyLogUpdated: (payload: DeskLogUpdatePayload) => void;
  onChangeDeskStyle?: (next: SavedWorldDeskStyle) => void;
  onDeskShowcaseChange?: (opts: { memberId: string; preset?: DeskShowcasePreset } | null) => void;
  onBoopDesk?: (memberId: string) => void;
  onClose: () => void;
}

function formatShiftStatus(member: WorldMemberSnapshot): {
  label: string;
  tone: string;
} {
  if (member.shiftStatus === "clocked_in") {
    return {
      label: member.todayTimeIn
        ? `Clocked in · ${member.todayTimeIn.slice(0, 5)}`
        : "Clocked in today",
      tone: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
    };
  }
  if (member.shiftStatus === "completed") {
    return {
      label: `Logged ${member.todayRenderedHours.toFixed(1)}h today`,
      tone: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
    };
  }
  return {
    label: "Not clocked in yet",
    tone: "bg-subtle text-muted-foreground",
  };
}

export function WorldDeskPanel({
  member,
  todayManila,
  defaultBreakMinutes,
  isSelf,
  isSitting,
  viewerCanSeeTimeline = true,
  viewerCanUpload = true,
  initialTab = "overview",
  onToggleSit,
  onWave,
  onDailyLogUpdated,
  onChangeDeskStyle,
  onDeskShowcaseChange,
  onBoopDesk,
  onClose,
}: WorldDeskPanelProps) {
  const shift = formatShiftStatus(member);
  const [tab, setTab] = useState<"overview" | "customize">(isSelf ? initialTab : "overview");
  const [angle, setAngle] = useState<DeskShowcasePreset>("hero");
  const [summaryDraft, setSummaryDraft] = useState(member.todaySummary);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const breakMins = member.todayBreakMinutes ?? defaultBreakMinutes;
  const isClockedIn = member.shiftStatus === "clocked_in";

  async function putDailyLog(
    next: Omit<DeskLogUpdatePayload, "actionLabel">,
    actionLabel: string,
  ) {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/daily-logs", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: todayManila,
          timeIn: next.timeIn,
          timeOut: next.timeOut,
          breakMinutes: next.breakMinutes,
          renderedHours: next.renderedHours,
          dayStatus: member.todayDayStatus,
          summary: next.summary.trim(),
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setErrorMsg(data?.error ?? "Unable to save today's shift.");
        return;
      }
      onDailyLogUpdated({ ...next, summary: next.summary.trim(), actionLabel });
      setStatusMsg(actionLabel);
    } catch {
      setErrorMsg("Network error — unable to save today's shift.");
    } finally {
      setBusy(false);
    }
  }

  async function handleClockIn() {
    const nowHHmm = getCurrentManilaTimeHHmm();
    const ok = await confirmAction({
      title: "Clock in for today?",
      meta: `${formatDayHeading(todayManila)} · Start at ${nowHHmm} PHT`,
      confirmLabel: "Clock in",
    });
    if (!ok) return;
    await putDailyLog(
      {
        timeIn: nowHHmm,
        timeOut: null,
        breakMinutes: breakMins,
        renderedHours: 0,
        summary: summaryDraft,
      },
      `Clocked in at ${nowHHmm}`,
    );
  }

  async function handleCancelClockIn() {
    if (!member.todayTimeIn) return;
    const ok = await confirmAction({
      title: "Cancel today's clock-in?",
      description: "Removes your active clock-in so no shift is recorded for today.",
      meta: `${formatDayHeading(todayManila)} · Clocked in at ${member.todayTimeIn.slice(0, 5)} PHT`,
      confirmLabel: "Cancel clock-in",
      cancelLabel: "Keep clocked in",
      tone: "destructive",
    });
    if (!ok) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/daily-logs?date=${encodeURIComponent(todayManila)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setErrorMsg("Unable to cancel clock-in right now.");
        return;
      }
      setSummaryDraft("");
      onDailyLogUpdated({
        timeIn: null,
        timeOut: null,
        breakMinutes: defaultBreakMinutes,
        renderedHours: 0,
        summary: "",
        actionLabel: "Clock-in cancelled",
      });
      setStatusMsg("Clock-in cancelled");
    } catch {
      setErrorMsg("Network error — unable to cancel clock-in.");
    } finally {
      setBusy(false);
    }
  }

  async function handleClockOut() {
    if (!member.todayTimeIn) return;
    const timeInHHmm = member.todayTimeIn.slice(0, 5);
    const nowHHmm = getCurrentManilaTimeHHmm();
    if (nowHHmm <= timeInHHmm) {
      await handleCancelClockIn();
      return;
    }
    const hours = calculateRenderedHours(timeInHHmm, nowHHmm, breakMins);
    const ok = await confirmAction({
      title: "Clock out for today?",
      meta: `${timeInHHmm}–${nowHHmm} · ${hours.toFixed(1)}h (${breakMins}m break)`,
      confirmLabel: "Clock out",
    });
    if (!ok) return;
    await putDailyLog(
      {
        timeIn: timeInHHmm,
        timeOut: nowHHmm,
        breakMinutes: breakMins,
        renderedHours: hours,
        summary: summaryDraft,
      },
      `Clocked out · ${hours.toFixed(1)}h`,
    );
  }

  async function handleSaveSummary() {
    await putDailyLog(
      {
        timeIn: member.todayTimeIn ? member.todayTimeIn.slice(0, 5) : null,
        timeOut: member.todayTimeOut ? member.todayTimeOut.slice(0, 5) : null,
        breakMinutes: breakMins,
        renderedHours: member.todayRenderedHours,
        summary: summaryDraft,
      },
      "Saved today's log",
    );
  }

  const summaryDirty = summaryDraft.trim() !== member.todaySummary.trim();
  const isCustomizing = isSelf && tab === "customize";
  const showcaseCbRef = useRef(onDeskShowcaseChange);
  useEffect(() => { showcaseCbRef.current = onDeskShowcaseChange; }, [onDeskShowcaseChange]);

  useEffect(() => {
    if (isCustomizing) {
      showcaseCbRef.current?.({ memberId: member.id, preset: angle });
      return () => showcaseCbRef.current?.(null);
    }
    showcaseCbRef.current?.(null);
    return undefined;
  }, [angle, isCustomizing, member.id]);

  return (
    <div
      role="dialog"
      aria-modal={!isCustomizing}
      className={cn(
        "fixed inset-0 z-50 flex p-2.5 sm:p-4",
        isCustomizing
          ? "pointer-events-none flex-col items-stretch justify-between md:flex-row md:items-center md:justify-end"
          : "items-end justify-center bg-black/45 sm:items-center",
      )}
      onClick={(e) => { if (!isCustomizing && e.target === e.currentTarget) onClose(); }}
    >
      {isCustomizing ? (
        <DeskShowcaseViewBar
          angle={angle}
          onSelectAngle={setAngle}
          onBoop={onBoopDesk ? () => onBoopDesk(member.id) : undefined}
        />
      ) : null}

      <div
        className={cn(
          "pointer-events-auto flex w-full flex-col overflow-hidden rounded-xl border border-border bg-surface text-foreground shadow-[var(--shadow-popover)]",
          isCustomizing
            ? "max-h-[48dvh] md:max-h-[90dvh] md:max-w-[396px]"
            : "max-h-[88dvh] max-w-md",
        )}
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <SettingsAvatar name={member.fullName} seed={member.id} avatarUrl={member.avatarUrl} size="md" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate text-sm font-semibold text-foreground">{member.fullName}</h2>
                {isSelf ? (
                  <span className="rounded-full bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">You</span>
                ) : null}
              </div>
              <p className="truncate text-xs text-muted-foreground">
                {member.headline || getRoleDefaultHeadline(member.role)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close desk details"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isSelf && onChangeDeskStyle ? (
          <div className="border-b border-border px-4 py-2">
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-subtle/85 p-1">
              {([
                { id: "overview", label: "Overview" },
                { id: "customize", label: "Customize Desk" },
              ] as const).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={cn(
                    "h-8 rounded-md text-xs transition-colors",
                    tab === item.id ? "seg-active font-semibold text-foreground" : "font-medium text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="space-y-3.5 overflow-y-auto p-4">
          {isCustomizing && onChangeDeskStyle ? (
            <WorldDeskCustomizer
              deskStyle={member.deskStyle}
              deskTier={member.deskTier}
              memberFirstName={member.firstName}
              onChange={onChangeDeskStyle}
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums", shift.tone)}>
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {shift.label}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-subtle/50 px-2.5 py-0.5 font-mono text-[11px] text-foreground">
                  {member.deskTier === 4 ? (
                    <Award className="h-3 w-3 text-amber-500" aria-hidden="true" />
                  ) : (
                    <Monitor className="h-3 w-3 text-primary" aria-hidden="true" />
                  )}
                  Tier {member.deskTier} · {DESK_TIER_LABELS[member.deskTier]}
                </span>
              </div>

              <div className="space-y-1.5 rounded-lg border border-border bg-canvas p-3">
                <div className="flex items-baseline justify-between font-mono text-xs tabular-nums">
                  <span className="font-semibold text-foreground">{member.totalRenderedHours.toFixed(1)} / {member.requiredHours}h</span>
                  <span className="text-muted-foreground">{member.percentComplete.toFixed(1)}% · {member.loggedDaysCount}d</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                  <div
                    className={cn("h-full rounded-full", member.percentComplete >= 100 ? "bg-status-success" : "bg-primary")}
                    style={{ width: `${Math.min(100, member.percentComplete)}%` }}
                  />
                </div>
              </div>

              {isSelf && viewerCanSeeTimeline ? (
                <div className="space-y-2.5 rounded-lg border border-border bg-canvas p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {member.shiftStatus === "offline" ? (
                      <Button type="button" size="sm" disabled={busy} onClick={() => void handleClockIn()} className="h-8 flex-1">
                        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Clock className="h-3.5 w-3.5" aria-hidden="true" />}
                        Clock in now
                      </Button>
                    ) : isClockedIn ? (
                      <>
                        <Button type="button" size="sm" disabled={busy} onClick={() => void handleClockOut()} className="h-8 flex-1">
                          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Clock className="h-3.5 w-3.5" aria-hidden="true" />}
                          Clock out
                        </Button>
                        <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void handleCancelClockIn()} className="h-8 text-muted-foreground hover:border-destructive/40 hover:text-destructive">
                          Cancel
                        </Button>
                      </>
                    ) : null}
                    {viewerCanUpload ? (
                      <Button asChild variant="outline" size="sm" className="h-8">
                        <Link href={`/upload?date=${todayManila}`}>
                          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                          Upload Photos
                        </Link>
                      </Button>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor="world-desk-summary" className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Today&apos;s Log
                      </label>
                      {statusMsg ? (
                        <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-status-success">
                          <Check className="h-3 w-3" aria-hidden="true" />
                          {statusMsg}
                        </span>
                      ) : null}
                    </div>
                    <textarea
                      id="world-desk-summary"
                      rows={3}
                      maxLength={2000}
                      value={summaryDraft}
                      onChange={(e) => setSummaryDraft(e.target.value)}
                      placeholder="Log today's tasks, tickets, or notes…"
                      className="w-full resize-none rounded-md border border-input bg-field px-2.5 py-2 text-xs text-foreground placeholder:text-muted-foreground/75 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20"
                    />
                    {errorMsg ? <p className="text-[11px] text-destructive">{errorMsg}</p> : null}
                    {summaryDirty ? (
                      <Button type="button" size="sm" disabled={busy} onClick={() => void handleSaveSummary()} className="h-7 w-full text-xs">
                        Save daily log
                      </Button>
                    ) : null}
                  </div>
                </div>
              ) : member.todaySummary ? (
                <div className="space-y-1 rounded-lg border border-border/80 bg-subtle/35 p-3">
                  <p className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">Today&apos;s Log</p>
                  <p className="line-clamp-4 text-xs leading-relaxed text-foreground">{member.todaySummary}</p>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {isSelf ? (
                  <>
                    <Button type="button" size="sm" variant="outline" onClick={() => { onToggleSit(); onClose(); }} className="h-8 flex-1">
                      <Armchair className="h-3.5 w-3.5" aria-hidden="true" />
                      {isSitting ? "Stand up" : "Sit at desk"}
                    </Button>
                    {viewerCanSeeTimeline ? (
                      <Button asChild variant="outline" size="sm" className="h-8">
                        <Link href={`/day/${todayManila}`}>
                          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                          Full Day View
                        </Link>
                      </Button>
                    ) : null}
                  </>
                ) : (
                  <Button type="button" variant="outline" size="sm" onClick={() => { onWave(); onClose(); }} className="h-8 flex-1">
                    <Hand className="h-3.5 w-3.5" aria-hidden="true" />
                    Wave at {member.firstName}
                  </Button>
                )}
                {viewerCanSeeTimeline ? (
                  <Button asChild variant="outline" size="sm" className="h-8 flex-1">
                    <Link href={buildMemberProfileHref(member.id, { from: "world" })}>
                      Profile
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
