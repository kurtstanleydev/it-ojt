"use client";

import {
  Activity,
  CheckCircle2,
  ChevronRight,
  Compass,
  KeyRound,
  Link2,
  Loader2,
  LogOut,
  Moon,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  UserPen,
  Users,
} from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { RoleBadge } from "@/components/ui/role-badge";
import { signOutWithTransition } from "@/lib/auth/auth-transition";
import {
  canReviewSubmissions,
  isInternTrackedRole,
} from "@/lib/auth/roles";
import { triggerWorkspaceTutorial } from "@/lib/preferences/client";
import { switchThemeWithTransition } from "@/lib/preferences/theme-transition";
import { buildMemberProfileHref } from "@/lib/profile/profile-links";
import { confirmAction } from "@/lib/ui/confirm";
import { cn } from "@/lib/utils";
import type { ProfileRole } from "@/types/database.types";

export type SettingsSectionId =
  | "profile"
  | "directory"
  | "sharing"
  | "progress"
  | "workspace"
  | "team";

export interface MobileSettingsHubStats {
  renderedHours: number;
  requiredHours: number;
  approvedDocsCount: number;
  feedPostsCount: number;
  memberCount: number;
  internCount: number;
  activeShareLinksCount: number;
  pendingReviewCount: number;
  storagePercentUsed: number | null;
}

interface MobileSettingsHubProps {
  userId: string;
  fullName: string;
  headline?: string;
  email: string;
  role: ProfileRole;
  avatarUrl?: string | null;
  isAdmin: boolean;
  tracksOjtHours?: boolean;
  canReviewAccess?: boolean;
  canShareLinks?: boolean;
  canTakeTour?: boolean;
  stats: MobileSettingsHubStats;
  onSelectSection: (section: SettingsSectionId) => void;
}

interface HubRowProps {
  icon: typeof UserPen;
  label: string;
  badge?: string;
  badgeTone?: "default" | "primary";
  destructive?: boolean;
  onClick?: () => void;
  href?: string;
  trailing?: ReactNode;
  disabled?: boolean;
  tourId?: string;
}

function HubRow({
  icon: Icon,
  label,
  badge,
  badgeTone = "default",
  destructive = false,
  onClick,
  href,
  trailing,
  disabled = false,
  tourId,
}: HubRowProps) {
  const inner = (
    <>
      <span
        aria-hidden="true"
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
          destructive
            ? "bg-destructive/10 text-destructive"
            : "bg-subtle text-foreground/80",
        )}
      >
        <Icon className="h-4 w-4" />
      </span>
      <span
        className={cn(
          "min-w-0 flex-1 truncate text-left text-[13.5px] font-medium leading-tight",
          destructive ? "text-destructive" : "text-foreground",
        )}
      >
        {label}
      </span>
      {badge ? (
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums",
            badgeTone === "primary"
              ? "bg-primary/12 text-primary"
              : "bg-subtle text-muted-foreground",
          )}
        >
          {badge}
        </span>
      ) : null}
      {trailing ?? (
        <ChevronRight
          className="h-4 w-4 shrink-0 text-muted-foreground/55"
          aria-hidden="true"
        />
      )}
    </>
  );

  const rowClass =
    "flex min-h-[48px] w-full items-center gap-3 px-3.5 py-2.5 transition-colors duration-120 active:bg-subtle/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:opacity-55";

  if (href) {
    return (
      <Link href={href} data-tour={tourId} className={rowClass}>
        {inner}
      </Link>
    );
  }

  return (
    <button
      type="button"
      data-tour={tourId}
      disabled={disabled}
      onClick={onClick}
      className={rowClass}
    >
      {inner}
    </button>
  );
}

const emptySubscribe = () => () => {};

export function MobileSettingsHub({
  userId,
  fullName,
  headline,
  email,
  role,
  avatarUrl,
  isAdmin,
  tracksOjtHours: tracksOjtHoursProp,
  canReviewAccess,
  canShareLinks = true,
  canTakeTour = true,
  stats,
  onSelectSection,
}: MobileSettingsHubProps) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const isDark = isHydrated && resolvedTheme === "dark";
  const canReview = canReviewAccess ?? canReviewSubmissions(role);
  const tracksOjtHours = tracksOjtHoursProp ?? isInternTrackedRole(role);

  function handleToggleDarkMode() {
    const currentlyDark = resolvedTheme === "dark";
    switchThemeWithTransition(currentlyDark ? "light" : "dark", setTheme, true);
  }

  async function handleSignOut() {
    const confirmed = await confirmAction({
      title: "Sign out?",
      description:
        "You'll need to sign back in to access your workspace.",
      confirmLabel: "Sign out",
      tone: "destructive",
    });
    if (!confirmed) return;
    setIsSigningOut(true);
    const ok = await signOutWithTransition(router);
    if (!ok) {
      setIsSigningOut(false);
    }
  }

  return (
    <div className="space-y-4 lg:hidden">
      {/* Profile Hero Card */}
      <Link
        href={buildMemberProfileHref(userId, { from: "settings" })}
        className="flex items-center gap-3.5 rounded-2xl border border-border bg-surface p-3.5 transition-colors duration-120 active:bg-subtle/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <SettingsAvatar
          name={fullName}
          seed={userId}
          avatarUrl={avatarUrl}
          size="lg"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="truncate text-[15px] font-semibold tracking-[-0.015em] text-foreground">
              {fullName}
            </p>
            <RoleBadge role={role} size="xs" />
          </div>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {headline?.trim() ? headline : email || "View your profile"}
          </p>
        </div>
        <ChevronRight
          className="h-4 w-4 shrink-0 text-muted-foreground/60"
          aria-hidden="true"
        />
      </Link>

      {/* Role-Aware 3-Tile Stat Strip */}
      {tracksOjtHours ? (
        <div className="grid grid-cols-3 gap-2">
          <Link
            href="/"
            className="rounded-xl border border-border bg-surface px-2.5 py-3 text-center transition-colors duration-120 active:bg-subtle/60"
          >
            <p className="font-mono text-[15px] font-semibold leading-tight text-primary tabular-nums">
              {stats.renderedHours.toFixed(1)}h
            </p>
            <p className="mt-1 truncate text-[11px] text-muted-foreground">
              of {stats.requiredHours.toFixed(0)}h
            </p>
          </Link>
          <Link
            href={buildMemberProfileHref(userId, {
              tab: "docs",
              from: "settings",
            })}
            className="rounded-xl border border-border bg-surface px-2.5 py-3 text-center transition-colors duration-120 active:bg-subtle/60"
          >
            <p className="font-mono text-[15px] font-semibold leading-tight text-foreground tabular-nums">
              {stats.approvedDocsCount}
            </p>
            <p className="mt-1 truncate text-[11px] text-muted-foreground">
              Official docs
            </p>
          </Link>
          <Link
            href={buildMemberProfileHref(userId, { from: "settings" })}
            className="rounded-xl border border-border bg-surface px-2.5 py-3 text-center transition-colors duration-120 active:bg-subtle/60"
          >
            <p className="font-mono text-[15px] font-semibold leading-tight text-foreground tabular-nums">
              {stats.feedPostsCount}
            </p>
            <p className="mt-1 truncate text-[11px] text-muted-foreground">
              Feed posts
            </p>
          </Link>
        </div>
      ) : canReview ? (
        <div className="grid grid-cols-3 gap-2">
          <Link
            href="/review"
            className="rounded-xl border border-border bg-surface px-2.5 py-3 text-center transition-colors duration-120 active:bg-subtle/60"
          >
            <p className="font-mono text-[15px] font-semibold leading-tight text-primary tabular-nums">
              {stats.pendingReviewCount}
            </p>
            <p className="mt-1 truncate text-[11px] text-muted-foreground">
              Pending review
            </p>
          </Link>
          <button
            type="button"
            onClick={() => onSelectSection("progress")}
            className="rounded-xl border border-border bg-surface px-2.5 py-3 text-center transition-colors duration-120 active:bg-subtle/60"
          >
            <p className="font-mono text-[15px] font-semibold leading-tight text-foreground tabular-nums">
              {stats.internCount}
            </p>
            <p className="mt-1 truncate text-[11px] text-muted-foreground">
              {stats.internCount === 1 ? "Intern" : "Interns"}
            </p>
          </button>
          <Link
            href={buildMemberProfileHref(userId, { from: "settings" })}
            className="rounded-xl border border-border bg-surface px-2.5 py-3 text-center transition-colors duration-120 active:bg-subtle/60"
          >
            <p className="font-mono text-[15px] font-semibold leading-tight text-foreground tabular-nums">
              {stats.feedPostsCount}
            </p>
            <p className="mt-1 truncate text-[11px] text-muted-foreground">
              Feed posts
            </p>
          </Link>
        </div>
      ) : null}

      {/* Inline Appearance Switch */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-3.5 py-2.5">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-subtle text-foreground/80"
          >
            <Moon className="hidden h-4 w-4 text-amber-300 dark:block" />
            <Sun className="h-4 w-4 dark:hidden" />
          </span>
          <p className="text-[13.5px] font-medium leading-tight text-foreground">
            Dark Mode
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={isDark}
          aria-label="Toggle dark mode"
          onClick={handleToggleDarkMode}
          className="relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full bg-foreground/15 p-0.5 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-primary"
        >
          <span
            aria-hidden="true"
            className="h-6 w-6 translate-x-0 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[var(--ease-out)] dark:translate-x-5"
          />
        </button>
      </div>

      {/* Account Group */}
      <section className="divide-y divide-border/75 overflow-hidden rounded-xl border border-border bg-surface">
        <HubRow
          icon={UserPen}
          label="Edit Profile"
          onClick={() => onSelectSection("profile")}
        />
        <HubRow
          icon={Users}
          label="Team Directory"
          badge={String(stats.memberCount)}
          onClick={() => onSelectSection("directory")}
        />
        {canShareLinks ? (
          <HubRow
            icon={Link2}
            label="Share Links"
            badge={
              stats.activeShareLinksCount > 0
                ? String(stats.activeShareLinksCount)
                : undefined
            }
            onClick={() => onSelectSection("sharing")}
          />
        ) : null}
        {canTakeTour ? (
          <HubRow
            icon={Compass}
            label="Workspace Walkthrough"
            tourId="settings-walkthrough"
            onClick={triggerWorkspaceTutorial}
          />
        ) : null}
      </section>

      {/* Mentor Oversight Group (Mentors only; Admins see full Administration below) */}
      {!isAdmin && canReview ? (
        <section className="divide-y divide-border/75 overflow-hidden rounded-xl border border-border bg-surface">
          <HubRow
            icon={Activity}
            label="Intern Progress"
            badge={String(stats.internCount)}
            onClick={() => onSelectSection("progress")}
          />
          <HubRow
            icon={CheckCircle2}
            label="Review Queue"
            badge={
              stats.pendingReviewCount > 0
                ? String(stats.pendingReviewCount)
                : undefined
            }
            badgeTone="primary"
            href="/review"
          />
        </section>
      ) : null}

      {/* Administration Group (Admins Only) */}
      {isAdmin ? (
        <section className="divide-y divide-border/75 overflow-hidden rounded-xl border border-border bg-surface">
          <HubRow
            icon={SlidersHorizontal}
            label="Workspace & Storage"
            badge={
              stats.storagePercentUsed !== null
                ? `${stats.storagePercentUsed.toFixed(0)}%`
                : undefined
            }
            onClick={() => onSelectSection("workspace")}
          />
          <HubRow
            icon={ShieldCheck}
            label="Team & Access"
            badge={String(stats.memberCount)}
            onClick={() => onSelectSection("team")}
          />
          <HubRow
            icon={CheckCircle2}
            label="Review Queue"
            badge={
              stats.pendingReviewCount > 0
                ? String(stats.pendingReviewCount)
                : undefined
            }
            badgeTone="primary"
            href="/review"
          />
        </section>
      ) : null}

      {/* Security & Session Group */}
      <section className="divide-y divide-border/75 overflow-hidden rounded-xl border border-border bg-surface">
        <HubRow
          icon={KeyRound}
          label="Change Password"
          href="/reset-password"
        />
        <HubRow
          icon={LogOut}
          label={isSigningOut ? "Signing out…" : "Sign Out"}
          destructive
          disabled={isSigningOut}
          onClick={() => void handleSignOut()}
          trailing={
            isSigningOut ? (
              <Loader2
                className="h-4 w-4 shrink-0 animate-spin text-destructive"
                aria-hidden="true"
              />
            ) : undefined
          }
        />
      </section>
    </div>
  );
}
