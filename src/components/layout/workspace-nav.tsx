"use client";

import {
  CalendarDays,
  Camera,
  FileText,
  Loader2,
  LogOut,
  Settings,
  Upload,
} from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ProfileRole } from "@/types/database.types";

interface WorkspaceNavProps {
  workspaceName?: string;
  fullName: string;
  role: ProfileRole;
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
    return <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />;
  }
  return (
    <Icon
      className={cn("h-4 w-4", active && "text-primary")}
      aria-hidden="true"
    />
  );
}

export function WorkspaceNav({
  workspaceName = "IT OJT Documentation",
  fullName,
  role,
}: WorkspaceNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);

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
    <>
      <header className="no-print sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-4">
            <Link
              href="/"
              prefetch={true}
              className="flex min-h-11 min-w-0 items-center gap-2.5 text-foreground transition-opacity hover:opacity-85"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="max-w-44 truncate text-sm font-semibold tracking-[-0.01em] sm:max-w-56">
                {workspaceName}
              </span>
            </Link>

            <span
              aria-hidden="true"
              className="hidden h-4 w-px bg-border md:block"
            />

            <nav
              aria-label="Primary workspace navigation"
              className="hidden items-center gap-0.5 md:flex"
            >
              {NAV_ITEMS.map(({ href, label, icon }) => {
                const active = isActive(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    prefetch={true}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex h-9 items-center gap-2 rounded-md px-3 text-[13px] font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] motion-reduce:active:scale-100",
                      active
                        ? "bg-secondary text-foreground"
                        : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                    )}
                  >
                    <NavIcon icon={icon} active={active} />
                    {label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <div className="hidden items-center gap-2 pr-1.5 sm:flex">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-border bg-secondary text-[11px] font-semibold tracking-tight text-foreground"
              >
                {initials}
              </span>
              <span className="max-w-36 truncate text-[13px] font-medium text-foreground">
                {fullName}
              </span>
              {role === "admin" ? (
                <span className="rounded border border-border bg-secondary/70 px-1.5 py-0.5 text-[11px] font-medium leading-none text-muted-foreground">
                  Admin
                </span>
              ) : null}
            </div>

            <span
              aria-hidden="true"
              className="hidden h-4 w-px bg-border sm:block"
            />

            <ThemeToggle />

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleSignOut}
              disabled={isSigningOut}
              aria-label="Sign out"
              title="Sign out"
              className="h-11 w-11 text-muted-foreground hover:text-foreground sm:h-9 sm:w-9"
            >
              {isSigningOut ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <LogOut className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>
      </header>

      <nav
        aria-label="Mobile workspace navigation"
        className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4">
          {NAV_ITEMS.map(({ href, label, icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                prefetch={true}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-14 flex-col items-center justify-center gap-1 px-2 text-[11px] font-medium transition-[transform,color] duration-150 ease-[var(--ease-out)] active:scale-[0.96] motion-reduce:active:scale-100",
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 h-0.5 w-6 rounded-full bg-primary"
                  />
                ) : null}
                <NavIcon icon={icon} active={active} />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
