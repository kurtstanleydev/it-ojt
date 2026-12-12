"use client";

import {
  CalendarDays,
  FileText,
  Loader2,
  MessageSquare,
  Settings,
  ShieldCheck,
  Upload,
} from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { BrandMark } from "@/components/layout/brand-mark";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import type { OjtProgressSummary } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";
import type { ProfileRole } from "@/types/database.types";

export const MOBILE_NAV_ITEMS = [
  { href: "/", label: "Timeline", icon: CalendarDays },
  { href: "/feed", label: "Feed", icon: MessageSquare },
  { href: "/upload", label: "Upload", icon: Upload },
  { href: "/reports", label: "Reports", icon: FileText },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

function MobileNavIcon({
  icon: Icon,
  active,
}: {
  icon: (typeof MOBILE_NAV_ITEMS)[number]["icon"];
  active: boolean;
}) {
  const { pending } = useLinkStatus();
  if (pending) {
    return (
      <Loader2
        className="h-[18px] w-[18px] shrink-0 animate-spin text-primary"
        aria-hidden="true"
      />
    );
  }
  return (
    <Icon
      strokeWidth={active ? 2.15 : 1.7}
      className={cn(
        "h-[18px] w-[18px] shrink-0 transition-colors duration-150",
        active ? "text-primary" : "text-foreground/65",
      )}
      aria-hidden="true"
    />
  );
}

interface MobileWorkspaceHeaderProps {
  workspaceName: string;
  role: ProfileRole;
  progress: OjtProgressSummary;
  currentOjtWeek: number | null;
  todayManila: string;
  pendingReviewCount: number;
}

export function MobileWorkspaceHeader({
  workspaceName,
  role,
  progress,
  currentOjtWeek,
  todayManila,
  pendingReviewCount,
}: MobileWorkspaceHeaderProps) {
  return (
    <header className="no-print apple-glass-header sticky top-0 z-30 pt-[env(safe-area-inset-top)] md:hidden">
      <div className="flex h-12 items-center justify-between gap-2 px-4">
        <Link
          href="/"
          className="flex min-h-9 min-w-0 items-center gap-2 text-foreground transition-opacity duration-150 active:opacity-70"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-foreground text-background">
            <BrandMark className="h-3.5 w-3.5" />
          </span>
          <span className="truncate text-[14px] font-semibold tracking-[-0.02em]">
            {workspaceName}
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-1">
          {role === "admin" && pendingReviewCount > 0 ? (
            <Link
              href="/review"
              aria-label={`${pendingReviewCount} photos waiting for approval`}
              className="inline-flex h-8 items-center gap-1 rounded-full bg-primary/12 px-2.5 font-mono text-[11px] font-semibold text-primary tabular-nums transition-opacity duration-150 active:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{pendingReviewCount}</span>
            </Link>
          ) : null}
          <Link
            href={`/day/${todayManila}`}
            aria-label={`OJT progress: ${progress.totalRendered.toFixed(1)} of ${progress.requiredHours.toFixed(0)} hours rendered (${progress.percentComplete.toFixed(0)}%)`}
            title={
              currentOjtWeek
                ? `OJT Week ${currentOjtWeek} · ${progress.percentComplete.toFixed(0)}% complete`
                : `${progress.percentComplete.toFixed(0)}% complete`
            }
            className="inline-flex h-8 items-center gap-0.5 rounded-full bg-foreground/[0.05] px-2.5 font-mono text-[11px] text-muted-foreground tabular-nums transition-colors duration-150 active:bg-foreground/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-white/[0.08] dark:active:bg-white/[0.14]"
          >
            <strong
              className={cn(
                "font-semibold",
                progress.isComplete ? "text-status-success" : "text-foreground",
              )}
            >
              {progress.totalRendered.toFixed(1)}
            </strong>
            <span className="text-muted-foreground/80">
              /{progress.requiredHours.toFixed(0)}h
            </span>
          </Link>
          <ThemeToggle />
        </div>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -bottom-px h-[2px] overflow-hidden"
      >
        <div
          className={cn(
            "h-full w-full origin-left transition-transform duration-300",
            progress.isComplete ? "bg-status-success" : "bg-primary",
          )}
          style={{
            transform: `scaleX(${Math.min(1, Math.max(0, progress.percentComplete / 100))})`,
          }}
        />
      </div>
    </header>
  );
}

function MobileFabIcon({
  icon: Icon,
}: {
  icon: (typeof MOBILE_NAV_ITEMS)[number]["icon"];
}) {
  const { pending } = useLinkStatus();
  if (pending) {
    return (
      <Loader2
        className="h-[21px] w-[21px] shrink-0 animate-spin"
        aria-hidden="true"
      />
    );
  }
  return (
    <Icon
      strokeWidth={2.2}
      className="h-[21px] w-[21px] shrink-0"
      aria-hidden="true"
    />
  );
}

interface MobileGlassDockProps {
  activeNavIndex: number;
  isActive: (href: string) => boolean;
}

export function MobileGlassDock({
  activeNavIndex,
  isActive,
}: MobileGlassDockProps) {
  const showSidePill = activeNavIndex >= 0 && activeNavIndex !== 2;

  return (
    <nav
      aria-label="Mobile workspace navigation"
      className="no-print pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-5 md:hidden"
    >
      <div className="apple-glass-dock pointer-events-auto relative mx-auto max-w-[396px] rounded-full px-1.5 py-1.5">
        <div className="relative grid grid-cols-5 items-center">
          {/* Sliding frosted active pill for the 4 destination tabs (hides when center Upload FAB is active) */}
          <span
            aria-hidden="true"
            className={cn(
              "apple-glass-pill pointer-events-none absolute inset-y-0 left-0 w-1/5 rounded-full transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
              showSidePill ? "opacity-100" : "opacity-0",
            )}
            style={{
              transform: `translateX(${Math.max(0, activeNavIndex) * 100}%)`,
            }}
          />

          {MOBILE_NAV_ITEMS.map(({ href, label, icon }, index) => {
            const active = isActive(href);

            if (index === 2) {
              return (
                <div
                  key={href}
                  className="relative z-20 flex flex-col items-center justify-center"
                >
                  <Link
                    href={href}
                    aria-label="Upload documentation photos"
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "apple-glass-fab -mt-6 flex h-[54px] w-[54px] select-none items-center justify-center rounded-full text-primary-foreground ring-[4px] ring-canvas/95 transition-[transform,filter] duration-150 ease-[var(--ease-out)] active:scale-[0.92] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
                      active ? "brightness-105" : "",
                    )}
                  >
                    <MobileFabIcon icon={icon} />
                  </Link>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "mt-1 h-1 w-1 rounded-full bg-primary transition-opacity duration-200",
                      active ? "opacity-100" : "opacity-0",
                    )}
                  />
                </div>
              );
            }

            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative z-10 flex h-[48px] select-none flex-col items-center justify-center gap-1 rounded-full px-0.5 text-[10px] leading-none tracking-[0.01em] transition-[color,opacity,transform] duration-150 active:scale-[0.95] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "font-semibold text-primary"
                    : "font-medium text-foreground/65",
                )}
              >
                <MobileNavIcon icon={icon} active={active} />
                <span className="truncate">{label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
