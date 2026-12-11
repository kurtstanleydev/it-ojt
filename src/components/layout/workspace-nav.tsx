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
import { useCallback, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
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
}: {
  icon: (typeof NAV_ITEMS)[number]["icon"];
  active?: boolean;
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
      className={cn(
        "h-[18px] w-[18px] shrink-0 transition-colors duration-150",
        active ? "text-primary" : "text-muted-foreground group-hover:text-foreground",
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
    <div className="flex min-h-dvh flex-col bg-sidebar text-foreground print:block print:h-auto print:min-h-0 print:overflow-visible print:bg-white md:h-dvh md:flex-row md:overflow-hidden">
      {/* Desktop collapsible sidebar */}
      <aside
        aria-label="Workspace sidebar"
        className={cn(
          "no-print hidden shrink-0 flex-col justify-between bg-sidebar transition-[width] duration-200 ease-[var(--ease-out)] motion-reduce:transition-none md:flex md:h-full",
          collapsed ? "w-[74px]" : "w-[224px] lg:w-[264px]",
        )}
      >
        <div className="flex flex-col gap-5 p-3.5">
          {/* Workspace Brand + Collapse Toggle */}
          <div
            className={cn(
              "flex items-center gap-2 pt-0.5",
              collapsed ? "flex-col" : "justify-between px-1",
            )}
          >
            <Link
              href="/"
              title={workspaceName}
              className="group flex min-w-0 items-center gap-2.5 rounded-lg py-1 text-foreground transition-opacity hover:opacity-90"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
                <BrandMark className="h-[18px] w-[18px]" />
              </span>
              {!collapsed ? (
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-semibold leading-tight tracking-[-0.015em] text-foreground">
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
              className="pressable inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:h-8 lg:w-8"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Primary Navigation */}
          <nav
            aria-label="Primary workspace navigation"
            className="flex flex-col gap-1"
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
                    "group pressable relative flex items-center rounded-lg text-[13.5px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    collapsed
                      ? "mx-auto h-10 w-10 justify-center"
                      : "h-10 gap-3 px-3",
                    active
                      ? "bg-surface text-foreground shadow-[var(--shadow-pill)]"
                      : "text-muted-foreground hover:bg-foreground/[0.045] hover:text-foreground",
                  )}
                >
                  {active ? (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute left-0 w-[3px] rounded-r-full bg-primary",
                        collapsed ? "h-3.5" : "h-4",
                      )}
                    />
                  ) : null}
                  <NavIcon icon={icon} active={active} />
                  {!collapsed ? <span className="truncate">{label}</span> : null}
                  {collapsed ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-[calc(100%+10px)] z-40 hidden whitespace-nowrap rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground opacity-0 shadow-[var(--shadow-card-hover)] transition-[opacity,transform] duration-150 ease-[var(--ease-out)] -translate-x-1 [@media(hover:hover)_and_(pointer:fine)]:block [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
                    >
                      {label}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Dock: Live OJT Progress + User Profile */}
        <div className="flex flex-col gap-3 p-3">
          <SidebarProgressWidget
            progress={progress}
            currentOjtWeek={currentOjtWeek}
            todayManila={todayManila}
            collapsed={collapsed}
          />

          {/* Account Footer */}
          <div
            className={cn(
              "flex items-center border-t border-border/80 pt-3",
              collapsed ? "flex-col gap-1.5" : "justify-between gap-1.5",
            )}
          >
            <Link
              href="/settings"
              title={fullName}
              className="flex min-w-0 flex-1 items-center gap-2 rounded-lg py-0.5 transition-opacity hover:opacity-85"
            >
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[11px] font-semibold text-primary"
              >
                {initials}
              </span>
              {!collapsed ? (
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-medium leading-tight text-foreground">
                    {fullName}
                  </p>
                  <p className="mt-0.5 text-[11px] capitalize leading-tight text-muted-foreground">
                    {role}
                  </p>
                </div>
              ) : null}
            </Link>

            <div
              className={cn(
                "flex shrink-0 items-center",
                collapsed ? "flex-col gap-1" : "gap-0.5",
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
                className="h-10 w-10 text-muted-foreground hover:text-foreground lg:h-8 lg:w-8"
              >
                {isSigningOut ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-border/80 bg-sidebar/90 pt-[env(safe-area-inset-top)] backdrop-blur-md md:hidden">
        <div className="flex h-14 items-center justify-between gap-3 px-4">
          <Link
            href="/"
            className="flex min-h-11 min-w-0 items-center gap-2.5 text-foreground"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <BrandMark className="h-4 w-4" />
            </span>
            <span className="truncate text-sm font-semibold tracking-[-0.015em]">
              {workspaceName}
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-1.5">
            <ThemeToggle />
            <Link
              href="/settings"
              aria-label="Profile and settings"
              title={fullName}
              className="pressable inline-flex h-11 w-11 items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span
                aria-hidden="true"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-primary"
              >
                {initials}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* Inset Workspace Main Canvas */}
      <div className="flex min-w-0 flex-1 flex-col print:block print:h-auto print:overflow-visible print:p-0 md:h-full md:py-2.5 md:pr-2.5">
        <main className="flex-1 bg-canvas pb-[calc(5.5rem+env(safe-area-inset-bottom))] print:block print:h-auto print:overflow-visible print:rounded-none print:border-0 print:bg-white print:p-0 print:shadow-none md:h-full md:overflow-y-auto md:rounded-2xl md:border md:border-border/80 md:pb-0 md:shadow-[var(--shadow-shell)]">
          <div className="mx-auto w-full max-w-5xl px-4 py-3.5 print:max-w-none print:p-0 sm:px-7 sm:py-8 lg:px-10">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile workspace navigation"
        className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-border/80 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4">
          {NAV_ITEMS.map(({ href, label, icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "pressable relative flex min-h-14 flex-col items-center justify-center gap-1 px-2 text-[11px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 z-10 mx-auto h-[3px] w-7 rounded-full bg-primary"
                  />
                ) : null}
                <NavIcon icon={icon} active={active} />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
