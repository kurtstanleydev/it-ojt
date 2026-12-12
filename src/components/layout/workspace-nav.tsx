"use client";

import {
  CalendarDays,
  FileText,
  Loader2,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Upload,
} from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { BrandMark } from "@/components/layout/brand-mark";
import { SidebarProgressWidget } from "@/components/layout/sidebar-progress-widget";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import type { OjtProgressSummary } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";
import type { ProfileRole } from "@/types/database.types";

interface WorkspaceShellProps {
  workspaceName: string;
  organizationName?: string;
  fullName: string;
  role: ProfileRole;
  progress: OjtProgressSummary;
  currentOjtWeek: number | null;
  todayManila: string;
  children: ReactNode;
}

const SIDEBAR_STORAGE_KEY = "it-ojt.sidebar-collapsed";
const sidebarListeners = new Set<() => void>();

function subscribeSidebar(listener: () => void): () => void {
  sidebarListeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === SIDEBAR_STORAGE_KEY) {
      listener();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    sidebarListeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function getSidebarSnapshot(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getSidebarServerSnapshot(): boolean {
  return false;
}

const NAV_ITEMS = [
  { href: "/", label: "Timeline", icon: CalendarDays },
  { href: "/upload", label: "Upload", icon: Upload },
  { href: "/reports", label: "Reports", icon: FileText },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) {
    return "U";
  }
  const last = parts[parts.length - 1];
  if (parts.length === 1 || !last) {
    return first.slice(0, 2).toUpperCase();
  }
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

function NavIcon({
  icon: Icon,
  active,
  mobile = false,
}: {
  icon: (typeof NAV_ITEMS)[number]["icon"];
  active?: boolean;
  mobile?: boolean;
}) {
  const { pending } = useLinkStatus();
  if (pending) {
    return (
      <Loader2
        className={cn(
          "shrink-0 animate-spin text-primary",
          mobile ? "h-[19px] w-[19px]" : "h-4 w-4",
        )}
        aria-hidden="true"
      />
    );
  }
  return (
    <Icon
      strokeWidth={mobile ? (active ? 2.15 : 1.7) : 1.9}
      className={cn(
        "shrink-0 transition-colors duration-150",
        mobile ? "h-[19px] w-[19px]" : "h-4 w-4",
        active
          ? mobile
            ? "text-primary"
            : "text-foreground"
          : mobile
            ? "text-foreground/65"
            : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-foreground",
      )}
      aria-hidden="true"
    />
  );
}

export function WorkspaceNav({
  workspaceName,
  organizationName,
  fullName,
  role,
  progress,
  currentOjtWeek,
  todayManila,
  children,
}: WorkspaceShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const collapsed = useSyncExternalStore(
    subscribeSidebar,
    getSidebarSnapshot,
    getSidebarServerSnapshot,
  );

  const toggleSidebar = useCallback(() => {
    const next = !getSidebarSnapshot();
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
    } catch {
      // Ignore storage write errors.
    }
    sidebarListeners.forEach((listener) => listener());
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "[" || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (
        !window.matchMedia("(min-width: 768px)").matches ||
        document.querySelector("dialog[open]")
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      toggleSidebar();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleSidebar]);

  const initials = getInitials(fullName);

  function isActive(href: string): boolean {
    if (href === "/") {
      return pathname === "/" || pathname.startsWith("/day/");
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const activeNavIndex = NAV_ITEMS.findIndex((item) => isActive(item.href));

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
    <div className="flex min-h-dvh flex-col bg-canvas text-foreground print:block print:h-auto print:min-h-0 print:overflow-visible print:bg-white md:h-dvh md:flex-row md:overflow-hidden">
      {/* Desktop Flush Hairline Sidebar */}
      <aside
        aria-label="Workspace sidebar"
        className={cn(
          "no-print hidden shrink-0 flex-col justify-between border-r border-border bg-sidebar transition-[width] duration-150 motion-reduce:transition-none md:flex md:h-full",
          collapsed ? "w-[56px]" : "w-[220px]",
        )}
      >
        <div className="flex flex-col gap-4 p-2.5">
          {/* Workspace Brand + Collapse Toggle */}
          <div
            className={cn(
              "flex items-center gap-1.5 pt-0.5",
              collapsed ? "flex-col" : "justify-between px-1.5",
            )}
          >
            <Link
              href="/"
              title={workspaceName}
              className="flex min-w-0 items-center gap-2 rounded-md py-1 text-foreground transition-opacity duration-120 hover:opacity-80"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-foreground text-background">
                <BrandMark className="h-3.5 w-3.5" />
              </span>
              {!collapsed ? (
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold leading-tight tracking-[-0.015em] text-foreground">
                    {workspaceName}
                  </p>
                  {organizationName ? (
                    <p className="mt-0.5 truncate text-[11px] leading-tight text-muted-foreground">
                      {organizationName}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </Link>

            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={collapsed ? "Expand sidebar ([)" : "Collapse sidebar ([)"}
              title={collapsed ? "Expand sidebar ([)" : "Collapse sidebar ([)"}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors duration-120 hover:bg-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Primary Navigation */}
          <nav
            aria-label="Primary workspace navigation"
            className="flex flex-col gap-0.5"
          >
            {NAV_ITEMS.map(({ href, label, icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  aria-label={collapsed ? label : undefined}
                  className={cn(
                    "group relative flex items-center rounded-md text-[13px] transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    collapsed
                      ? "mx-auto h-9 w-9 justify-center"
                      : "h-8 gap-2.5 px-2.5",
                    active
                      ? "bg-subtle font-medium text-foreground"
                      : "text-muted-foreground hover:bg-subtle/70 hover:text-foreground",
                  )}
                >
                  {active ? (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 h-4 w-[2px] rounded-r-sm bg-primary"
                    />
                  ) : null}
                  <NavIcon icon={icon} active={active} />
                  {!collapsed ? <span className="truncate">{label}</span> : null}
                  {collapsed ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-[calc(100%+8px)] z-40 hidden whitespace-nowrap rounded-md border border-border bg-surface px-2 py-1 text-xs font-medium text-foreground opacity-0 shadow-[var(--shadow-popover)] transition-opacity duration-120 [@media(hover:hover)_and_(pointer:fine)]:block [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
                    >
                      {label}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Dock: Unboxed OJT Progress + Account */}
        <div className="flex flex-col gap-2.5 p-2.5">
          <SidebarProgressWidget
            progress={progress}
            currentOjtWeek={currentOjtWeek}
            todayManila={todayManila}
            collapsed={collapsed}
          />

          <div
            className={cn(
              "flex items-center border-t border-border pt-2.5",
              collapsed ? "flex-col gap-1" : "justify-between gap-1 px-1",
            )}
          >
            <Link
              href="/settings"
              title={fullName}
              className="flex min-w-0 flex-1 items-center gap-2 rounded-md py-0.5 transition-opacity duration-120 hover:opacity-80"
            >
              <span
                aria-hidden="true"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-border bg-canvas font-mono text-[10px] font-semibold text-foreground"
              >
                {initials}
              </span>
              {!collapsed ? (
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium leading-tight text-foreground">
                    {fullName}
                  </p>
                  <p className="truncate text-[10.5px] capitalize leading-tight text-muted-foreground">
                    {role}
                  </p>
                </div>
              ) : null}
            </Link>

            <div
              className={cn(
                "flex shrink-0 items-center",
                collapsed ? "flex-col gap-0.5" : "gap-0.5",
              )}
            >
              <ThemeToggle />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleSignOut}
                disabled={isSigningOut}
                aria-label="Sign out"
                title="Sign out"
                className="h-8 w-8 text-muted-foreground hover:text-foreground"
              >
                {isSigningOut ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Apple-Style Glass Top Bar + Integrated Progress Rail */}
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

      {/* Main Content Pane (Full-Bleed Flat Canvas) */}
      <main className="min-w-0 flex-1 bg-canvas pb-[calc(6rem+env(safe-area-inset-bottom))] print:block print:h-auto print:overflow-visible print:bg-white print:p-0 md:h-full md:overflow-y-auto md:pb-0">
        <div className="mx-auto w-full max-w-[1080px] px-4 py-4 print:max-w-none print:p-0 sm:px-8 sm:py-6">
          {children}
        </div>
      </main>

      {/* Mobile Apple Liquid-Glass Floating Pill Navigation */}
      <nav
        aria-label="Mobile workspace navigation"
        className="no-print pointer-events-none fixed inset-x-0 bottom-0 z-30 px-4 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-2 md:hidden"
      >
        <div className="apple-glass-dock pointer-events-auto relative mx-auto max-w-[364px] rounded-full p-1.5">
          <div className="relative grid grid-cols-4">
            {activeNavIndex >= 0 ? (
              <span
                aria-hidden="true"
                className="apple-glass-pill pointer-events-none absolute inset-y-0 left-0 w-1/4 rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
                style={{ transform: `translateX(${activeNavIndex * 100}%)` }}
              />
            ) : null}

            {NAV_ITEMS.map(({ href, label, icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative z-10 flex h-[50px] select-none flex-col items-center justify-center gap-1 rounded-full px-1 text-[10px] leading-none tracking-[0.01em] transition-[color,opacity,transform] duration-150 active:scale-[0.95] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "font-semibold text-primary"
                      : "font-medium text-foreground/65",
                  )}
                >
                  <NavIcon icon={icon} active={active} mobile />
                  <span>{label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
}
