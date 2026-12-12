"use client";

import {
  CheckCircle2,
  ChevronRight,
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
import { useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { persistUserUiPreferences } from "@/lib/preferences/client";
import type { SavedTheme } from "@/lib/preferences/ui-preferences";
import { buildMemberProfileHref } from "@/lib/profile/profile-links";
import { cn } from "@/lib/utils";
import type { ProfileRole } from "@/types/database.types";

type ViewTransitionDocument = Document & {
  startViewTransition?: (updateCallback: () => void) => {
    ready: Promise<void>;
  };
};

export type SettingsSectionId =
  | "profile"
  | "directory"
  | "sharing"
  | "workspace"
  | "team";

export interface MobileSettingsHubStats {
  renderedHours: number;
  requiredHours: number;
  approvedDocsCount: number;
  feedPostsCount: number;
  memberCount: number;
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
  stats: MobileSettingsHubStats;
  onSelectSection: (section: SettingsSectionId) => void;
}

interface HubRowProps {
  icon: typeof UserPen;
  label: string;
  description?: string;
  badge?: string;
  badgeTone?: "default" | "primary";
  destructive?: boolean;
  onClick?: () => void;
  href?: string;
  trailing?: ReactNode;
  disabled?: boolean;
}

function HubRow({
  icon: Icon,
  label,
  description,
  badge,
  badgeTone = "default",
  destructive = false,
  onClick,
  href,
  trailing,
  disabled = false,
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
      <span className="min-w-0 flex-1 text-left">
        <span
          className={cn(
            "block truncate text-[13.5px] font-medium leading-tight",
            destructive ? "text-destructive" : "text-foreground",
          )}
        >
          {label}
        </span>
        {description ? (
          <span className="mt-0.5 block truncate text-[11.5px] text-muted-foreground">
            {description}
          </span>
        ) : null}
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
    "flex min-h-[52px] w-full items-center gap-3 px-3.5 py-2.5 transition-colors duration-120 active:bg-subtle/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:opacity-55";

  if (href) {
    return (
      <Link href={href} className={rowClass}>
        {inner}
      </Link>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={rowClass}
    >
      {inner}
    </button>
  );
}

export function MobileSettingsHub({
  userId,
  fullName,
  headline,
  email,
  role,
  avatarUrl,
  isAdmin,
  stats,
  onSelectSection,
}: MobileSettingsHubProps) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const isDark = resolvedTheme === "dark";

  function handleToggleDarkMode() {
    const nextTheme: SavedTheme = isDark ? "light" : "dark";
    persistUserUiPreferences({ theme: nextTheme });
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const doc = document as ViewTransitionDocument;

    if (typeof doc.startViewTransition !== "function" || prefersReducedMotion) {
      setTheme(nextTheme);
      return;
    }

    const transition = doc.startViewTransition(() => {
      const root = document.documentElement;
      root.classList.remove("light", "dark");
      root.classList.add(nextTheme);
      root.style.colorScheme = nextTheme;
      flushSync(() => {
        setTheme(nextTheme);
      });
    });
    transition.ready.catch(() => undefined);
  }

  async function handleSignOut() {
    setIsSigningOut(true);
    try {
      await fetch("/api/auth/signout", { method: "POST" });
      router.replace("/login");
      router.refresh();
    } catch {
      setIsSigningOut(false);
    }
  }

  return (
    <div className="space-y-4 lg:hidden">
      {/* Profile Hero Card (taps through to public profile) */}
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
          <div className="flex items-center gap-1.5">
            <p className="truncate text-[15px] font-semibold tracking-[-0.015em] text-foreground">
              {fullName}
            </p>
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize",
                role === "admin"
                  ? "bg-accent-soft text-primary"
                  : "bg-subtle text-muted-foreground",
              )}
            >
              {role === "admin" ? (
                <ShieldCheck className="h-2.5 w-2.5" aria-hidden="true" />
              ) : null}
              {role === "admin" ? "Admin" : "Intern"}
            </span>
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

      {/* 3 Compact OJT Stat Tiles */}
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

      {/* Inline Appearance Switch */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-3.5 py-2.5">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-subtle text-foreground/80"
          >
            {isDark ? (
              <Moon className="h-4 w-4 text-amber-300" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </span>
          <div>
            <p className="text-[13.5px] font-medium leading-tight text-foreground">
              Dark Mode
            </p>
            <p className="mt-0.5 text-[11.5px] text-muted-foreground">
              Synced to your account
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={isDark}
          aria-label="Toggle dark mode"
          onClick={handleToggleDarkMode}
          className={cn(
            "relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            isDark ? "bg-primary" : "bg-foreground/15 dark:bg-white/15",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "h-6 w-6 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[var(--ease-out)]",
              isDark ? "translate-x-5" : "translate-x-0",
            )}
          />
        </button>
      </div>

      {/* Account Group */}
      <section className="overflow-hidden rounded-xl border border-border bg-surface divide-y divide-border/75">
        <HubRow
          icon={UserPen}
          label="Edit Profile"
          description="Photo, name, bio & OJT hours"
          onClick={() => onSelectSection("profile")}
        />
        <HubRow
          icon={Users}
          label="Team Directory"
          description="Browse teammates & their posts"
          badge={String(stats.memberCount)}
          onClick={() => onSelectSection("directory")}
        />
        <HubRow
          icon={Link2}
          label="Share Links"
          description="Read-only supervisor links"
          badge={
            stats.activeShareLinksCount > 0
              ? String(stats.activeShareLinksCount)
              : undefined
          }
          onClick={() => onSelectSection("sharing")}
        />
      </section>

      {/* Administration Group (Admins Only) */}
      {isAdmin ? (
        <section className="overflow-hidden rounded-xl border border-border bg-surface divide-y divide-border/75">
          <HubRow
            icon={SlidersHorizontal}
            label="Workspace & Storage"
            description="Branding, accent, tags & quota"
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
            description="Roles, targets & invite code"
            badge={String(stats.memberCount)}
            onClick={() => onSelectSection("team")}
          />
          <HubRow
            icon={CheckCircle2}
            label="Review Queue"
            description="Approve intern documentation"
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
      <section className="overflow-hidden rounded-xl border border-border bg-surface divide-y divide-border/75">
        <HubRow
          icon={KeyRound}
          label="Change Password"
          description="Update your account password"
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
