"use client";

import {
  CalendarDays,
  FileText,
  Globe2,
  Loader2,
  MessageSquare,
  Settings,
  ShieldCheck,
  Upload,
} from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { BrandIcon } from "@/components/layout/brand-mark";
import {
  NotificationBell,
  type WorkspaceNotificationsState,
} from "@/components/layout/notification-bell";
import { MobilePresenceButton } from "@/components/presence/mobile-presence-button";
import type { WorkspaceModule } from "@/lib/auth/modules";
import { canReviewSubmissions, isInternTrackedRole } from "@/lib/auth/roles";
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
  tracksOjtHours?: boolean;
  canReviewAccess?: boolean;
  homeHref?: string;
  progress: OjtProgressSummary;
  currentOjtWeek: number | null;
  todayManila: string;
  pendingReviewCount: number;
  notifications: WorkspaceNotificationsState;
  isWorldActive?: boolean;
}

export function MobileWorkspaceHeader({
  workspaceName,
  role,
  tracksOjtHours: tracksOjtHoursProp,
  canReviewAccess,
  homeHref = "/",
  progress,
  currentOjtWeek,
  todayManila,
  pendingReviewCount,
  notifications,
  isWorldActive = false,
}: MobileWorkspaceHeaderProps) {
  const canReview = canReviewAccess ?? canReviewSubmissions(role);
  const tracksOjtHours = tracksOjtHoursProp ?? isInternTrackedRole(role);

  return (
    <header
      className={cn(
        "no-print apple-glass-header sticky top-0 z-30 pt-[env(safe-area-inset-top)] md:hidden",
        isWorldActive
          ? "[@media(max-height:540px)_and_(orientation:landscape)]:hidden"
          : "[@media(max-height:540px)_and_(orientation:landscape)]:block",
      )}
    >
      <div className="flex h-12 items-center justify-between gap-2 px-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] [@media(max-height:540px)_and_(orientation:landscape)]:h-10">
        <Link
          href={homeHref}
          className="flex min-h-9 min-w-0 items-center gap-2 text-foreground transition-opacity duration-150 active:opacity-70"
        >
          <BrandIcon />
          <span className="truncate text-[14px] font-semibold tracking-[-0.02em]">
            {workspaceName}
          </span>
        </Link>

        <div
          data-tour="progress-bell"
          className="flex shrink-0 items-center gap-1.5"
        >
          <MobilePresenceButton isWorldActive={isWorldActive} />
          {canReview ? (
            <Link
              href="/review"
              aria-label={
                pendingReviewCount > 0
                  ? `${pendingReviewCount} photos waiting for approval`
                  : "Open documentation review queue"
              }
              title="Documentation review queue"
              className={cn(
                "inline-flex h-8 items-center justify-center gap-1 rounded-full text-[11px] transition-[transform,color,background-color,opacity] duration-150 ease-[var(--ease-out)] active:scale-[0.95] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                pendingReviewCount > 0
                  ? "bg-primary/14 px-2.5 font-mono font-semibold text-primary tabular-nums ring-1 ring-inset ring-primary/25 active:opacity-80"
                  : "w-8 bg-foreground/[0.05] font-medium text-muted-foreground active:bg-foreground/[0.1] active:text-foreground dark:bg-white/[0.07] dark:text-zinc-300 dark:ring-1 dark:ring-inset dark:ring-white/[0.08] dark:active:bg-white/[0.14] min-[380px]:w-auto min-[380px]:px-2.5",
              )}
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {pendingReviewCount > 0 ? (
                <span>{pendingReviewCount}</span>
              ) : (
                <span className="hidden min-[380px]:inline">Review</span>
              )}
            </Link>
          ) : null}
          {tracksOjtHours ? (
            <Link
              href={`/day/${todayManila}`}
              aria-label={`OJT progress: ${progress.totalRendered.toFixed(1)} of ${progress.requiredHours.toFixed(0)} hours rendered (${progress.percentComplete.toFixed(0)}%)`}
              title={
                currentOjtWeek
                  ? `OJT Week ${currentOjtWeek} · ${progress.percentComplete.toFixed(0)}% complete`
                  : `${progress.percentComplete.toFixed(0)}% complete`
              }
              className="inline-flex h-8 items-center gap-0.5 rounded-full bg-foreground/[0.05] px-2.5 font-mono text-[11px] text-muted-foreground tabular-nums transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.95] active:bg-foreground/[0.1] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-white/[0.07] dark:ring-1 dark:ring-inset dark:ring-white/[0.08] dark:active:bg-white/[0.14]"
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
          ) : null}
          <NotificationBell variant="mobile-header" state={notifications} />
        </div>
      </div>

      {tracksOjtHours ? (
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
      ) : null}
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
  isWorldActive?: boolean;
  allowedModules?: Set<WorkspaceModule>;
}

export function MobileGlassDock({
  activeNavIndex,
  isActive,
  isWorldActive = false,
  allowedModules,
}: MobileGlassDockProps) {
  const hasFullStandardDock =
    !allowedModules ||
    (allowedModules.has("timeline") &&
      allowedModules.has("feed") &&
      allowedModules.has("upload") &&
      allowedModules.has("reports"));

  if (!hasFullStandardDock && allowedModules) {
    const customItems = [
      ...(allowedModules.has("timeline")
        ? [{ href: "/", label: "Timeline", icon: CalendarDays }]
        : []),
      ...(allowedModules.has("world")
        ? [{ href: "/world", label: "World", icon: Globe2 }]
        : []),
      ...(allowedModules.has("feed")
        ? [{ href: "/feed", label: "Feed", icon: MessageSquare }]
        : []),
      ...(allowedModules.has("upload")
        ? [{ href: "/upload", label: "Upload", icon: Upload }]
        : []),
      ...(allowedModules.has("reports")
        ? [{ href: "/reports", label: "Reports", icon: FileText }]
        : []),
      { href: "/settings", label: "Settings", icon: Settings },
    ];
    const customActiveIdx = customItems.findIndex((i) => isActive(i.href));

    return (
      <nav
        aria-label="Mobile workspace navigation"
        className={cn(
          "no-print pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-5 md:hidden [@media(max-height:540px)_and_(orientation:landscape)]:pt-2 [@media(max-height:540px)_and_(orientation:landscape)]:pb-[calc(0.25rem+env(safe-area-inset-bottom))]",
          isWorldActive
            ? "[@media(max-height:540px)_and_(orientation:landscape)]:hidden"
            : "[@media(max-height:540px)_and_(orientation:landscape)]:block",
        )}
      >
        <div className="apple-glass-dock pointer-events-auto relative mx-auto max-w-[360px] rounded-full px-1.5 py-1.5">
          <div
            className="relative grid items-center"
            style={{
              gridTemplateColumns: `repeat(${customItems.length}, minmax(0, 1fr))`,
            }}
          >
            {customActiveIdx >= 0 ? (
              <span
                aria-hidden="true"
                className="apple-glass-pill pointer-events-none absolute inset-y-[1px] left-0 rounded-full transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
                style={{
                  width: `${100 / customItems.length}%`,
                  transform: `translateX(${customActiveIdx * 100}%)`,
                }}
              />
            ) : null}
            {customItems.map(({ href, label, icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative z-10 flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1 text-[10px] font-medium leading-[1.15] transition-colors duration-150 active:scale-[0.95]",
                    active ? "text-primary" : "text-foreground/65",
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

  const showSidePill = activeNavIndex >= 0 && activeNavIndex !== 2;

  return (
    <nav
      aria-label="Mobile workspace navigation"
      className={cn(
        "no-print pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-5 md:hidden [@media(max-height:540px)_and_(orientation:landscape)]:pt-2 [@media(max-height:540px)_and_(orientation:landscape)]:pb-[calc(0.25rem+env(safe-area-inset-bottom))]",
        isWorldActive
          ? "[@media(max-height:540px)_and_(orientation:landscape)]:hidden"
          : "[@media(max-height:540px)_and_(orientation:landscape)]:block",
      )}
    >
      <div className="apple-glass-dock pointer-events-auto relative mx-auto max-w-[396px] rounded-full px-1.5 py-1.5">
        <div className="relative grid grid-cols-5 items-center">
          {/* Sliding liquid-glass active lens for the 4 destination tabs (hides when center Upload FAB is active) */}
          <span
            aria-hidden="true"
            className={cn(
              "apple-glass-pill pointer-events-none absolute inset-y-[1px] left-0 w-1/5 rounded-full transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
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
                      "apple-glass-fab -mt-4 flex h-[50px] w-[50px] select-none items-center justify-center rounded-full text-primary-foreground transition-[transform,filter] duration-150 ease-[var(--ease-out)] active:scale-[0.92] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
                      active ? "brightness-110" : "",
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
                  "relative z-10 flex h-[48px] select-none flex-col items-center justify-center gap-1 rounded-full px-0.5 text-[10px] leading-[1.15] tracking-[0.01em] transition-[color,opacity,transform] duration-150 active:scale-[0.95] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "font-semibold text-primary"
                    : "font-medium text-foreground/72",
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
