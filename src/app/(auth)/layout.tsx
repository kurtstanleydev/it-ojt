import { Camera } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";

export const dynamic = "force-dynamic";

interface AuthLayoutProps {
  children: ReactNode;
}

export default async function AuthLayout({ children }: AuthLayoutProps) {
  const settings = await getPublicWorkspaceSettings();

  return (
    <div
      data-accent={settings.accent_preset}
      className="flex min-h-dvh flex-col bg-sidebar text-foreground"
    >
      <header className="flex h-16 items-center justify-between px-5 sm:px-8">
        <Link
          href="/"
          className="flex min-h-11 min-w-0 items-center gap-2.5 text-foreground transition-opacity hover:opacity-85"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
            <Camera className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="max-w-56 truncate text-sm font-semibold tracking-[-0.015em]">
            {settings.workspace_name}
          </span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center px-4 pb-10 pt-2">
        <div className="page-enter rounded-2xl border border-border/80 bg-surface p-7 shadow-[var(--shadow-card-hover)] sm:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
