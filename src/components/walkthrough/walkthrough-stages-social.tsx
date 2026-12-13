"use client";

import {
  FileSpreadsheet,
  FileText,
  FolderArchive,
  Link2,
  Lock,
  Shield,
  Users,
} from "lucide-react";
import { useState } from "react";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { cn } from "@/lib/utils";
import type { FeedPostVisibility } from "@/types/database.types";

const TOUR_REACTIONS = [
  { id: "like", label: "Like", src: "/reactions/like.webp" },
  { id: "heart", label: "Love", src: "/reactions/heart.webp" },
  { id: "care", label: "Care", src: "/reactions/care.webp" },
  { id: "laugh", label: "Haha", src: "/reactions/laugh.webp" },
  { id: "wow", label: "Wow", src: "/reactions/wow.webp" },
  { id: "sad", label: "Sad", src: "/reactions/sad.webp" },
  { id: "angry", label: "Angry", src: "/reactions/angry.webp" },
] as const;

const VISIBILITY_CYCLE = [
  { id: "team" as FeedPostVisibility, label: "Team", icon: Users },
  { id: "admins" as FeedPostVisibility, label: "Admins", icon: Shield },
  { id: "only_me" as FeedPostVisibility, label: "Only me", icon: Lock },
] as const;

type ReportFormat = "pdf" | "csv" | "zip" | "share";

const REPORT_TABS: ReadonlyArray<{
  id: ReportFormat;
  label: string;
  icon: typeof FileText;
}> = [
  { id: "pdf", label: "PDF", icon: FileText },
  { id: "csv", label: "CSV", icon: FileSpreadsheet },
  { id: "zip", label: "ZIP", icon: FolderArchive },
  { id: "share", label: "Share", icon: Link2 },
];

export function FeedStage({
  userId,
  fullName,
  avatarUrl,
  onInteract,
}: {
  userId: string;
  fullName: string;
  avatarUrl?: string | null;
  onInteract: () => void;
}) {
  const [pickedId, setPickedId] = useState<string>("like");
  const [visIdx, setVisIdx] = useState(0);

  const vis = VISIBILITY_CYCLE[visIdx] ?? VISIBILITY_CYCLE[0];
  const VisIcon = vis.icon;
  const activeReaction =
    TOUR_REACTIONS.find((r) => r.id === pickedId) ?? TOUR_REACTIONS[0];

  return (
    <div className="rounded-2xl border border-border bg-subtle/40 p-3.5">
      <div className="space-y-3 rounded-xl border border-border bg-surface p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <SettingsAvatar
              name={fullName}
              seed={userId}
              avatarUrl={avatarUrl}
              size="xs"
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-foreground">
                {fullName}
              </p>
              <p className="font-mono text-[10px] text-muted-foreground">
                Just now · Feed only
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setVisIdx((prev) => (prev + 1) % VISIBILITY_CYCLE.length);
              onInteract();
            }}
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full border border-border bg-subtle/75 px-2.5 text-[11px] font-medium text-foreground transition-transform active:scale-95"
          >
            <VisIcon className="h-3 w-3 text-primary" aria-hidden="true" />
            <span>{vis.label}</span>
          </button>
        </div>

        <p className="text-xs leading-relaxed text-foreground/90">
          Finished cabling the Floor 3 switch rack before lunch — coffee break!
        </p>

        <div className="space-y-2 border-t border-border/80 pt-2.5">
          <div className="grid grid-cols-7 gap-1">
            {TOUR_REACTIONS.map((item) => {
              const selected = item.id === pickedId;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={item.label}
                  aria-pressed={selected}
                  onClick={() => {
                    setPickedId(item.id);
                    onInteract();
                  }}
                  className={cn(
                    "relative mx-auto inline-flex h-9 w-9 items-center justify-center rounded-full transition-transform duration-150 ease-[var(--ease-out)] active:scale-90",
                    selected
                      ? "scale-110 bg-accent-soft ring-1 ring-primary/45"
                      : "hover:scale-110 hover:bg-subtle",
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.src}
                    alt=""
                    width={26}
                    height={26}
                    decoding="async"
                    className="h-[26px] w-[26px] select-none object-contain"
                  />
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Hold Like in Team Feed to pick</span>
            <span
              key={activeReaction.id}
              className="tour-pop inline-flex shrink-0 items-center gap-1 rounded-full bg-subtle px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground tabular-nums"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeReaction.src}
                alt=""
                width={15}
                height={15}
                className="h-[15px] w-[15px] object-contain"
              />
              {activeReaction.label}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ReportsStage({ onInteract }: { onInteract: () => void }) {
  const [format, setFormat] = useState<ReportFormat>("pdf");

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-subtle/40 p-3.5">
      <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-subtle/90 p-1">
        {REPORT_TABS.map(({ id, label, icon: Icon }) => {
          const active = format === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setFormat(id);
                onInteract();
              }}
              className={cn(
                "inline-flex h-8 items-center justify-center gap-1 rounded-lg text-xs font-medium transition-all duration-150 active:scale-[0.97]",
                active
                  ? "seg-active font-semibold"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      <div
        key={format}
        className="tour-pop rounded-xl border border-border bg-surface p-3.5"
      >
        {format === "pdf" ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-foreground">
                Weekly OJT DTR + Photo Appendix
              </span>
              <span className="font-mono text-[11px] font-semibold text-primary tabular-nums">
                40.0h
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 font-mono text-[10.5px] text-muted-foreground">
              <div className="rounded-md bg-subtle/75 px-2 py-1.5">
                Mon · 8.0h
              </div>
              <div className="rounded-md bg-subtle/75 px-2 py-1.5">
                Tue · 8.0h
              </div>
              <div className="rounded-md bg-subtle/75 px-2 py-1.5">
                Wed · 8.0h
              </div>
            </div>
          </div>
        ) : format === "csv" ? (
          <div className="space-y-1.5 font-mono text-[11px] text-muted-foreground tabular-nums">
            <p className="font-semibold text-foreground">
              Date, In, Out, Break, Hours
            </p>
            <p className="truncate">2026-12-07, 08:00, 17:00, 60m, 8.0</p>
            <p className="truncate">2026-12-08, 08:00, 17:00, 60m, 8.0</p>
          </div>
        ) : format === "zip" ? (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-foreground">
              OJT_Photos_Week_08.zip
            </p>
            <div className="flex flex-wrap gap-1.5 font-mono text-[10.5px] text-muted-foreground">
              <span className="rounded-md bg-subtle px-2 py-1">
                2026-12-07_0915.webp
              </span>
              <span className="rounded-md bg-subtle px-2 py-1">
                2026-12-08_1430.webp
              </span>
              <span className="rounded-md bg-accent-soft px-2 py-1 text-primary">
                Client-side ZIP
              </span>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground">
                Read-only supervisor link
              </span>
              <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10.5px] font-semibold text-status-success">
                Revocable
              </span>
            </div>
            <p className="truncate rounded-md border border-border bg-subtle/60 px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground">
              /share/9f4c2a••• · Approved docs only
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
