import { Camera } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { getPublicWorkspaceSettings } from "@/lib/workspace/settings";

interface AuthLayoutProps {
  children: ReactNode;
}

export default async function AuthLayout({ children }: AuthLayoutProps) {
  const settings = await getPublicWorkspaceSettings();

  return (
    <div
      data-accent={settings.accent_preset}
      className="flex min-h-screen flex-col bg-background text-foreground"
    >
      <header className="border-b border-border bg-card/85 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="flex min-h-11 min-w-0 items-center gap-2.5 text-foreground transition-opacity hover:opacity-85"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="max-w-56 truncate text-sm font-semibold tracking-[-0.01em]">
              {settings.workspace_name}
            </span>
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center px-4 py-10 sm:py-16">
        <div className="rounded-xl border border-border bg-card p-6 shadow-[0_1px_2px_rgb(0_0_0/0.03)] sm:p-7">
          {children}
        </div>
      </main>
    </div>
  );
}
