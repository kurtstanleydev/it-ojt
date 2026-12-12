import Link from "next/link";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/layout/brand-mark";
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
      className="flex min-h-dvh w-full flex-col bg-canvas text-foreground lg:grid lg:grid-cols-2"
    >
      {/* Mobile Apple-Style Glass Top Bar */}
      <header className="apple-glass-header sticky top-0 z-20 shrink-0 pt-[env(safe-area-inset-top)] lg:hidden">
        <div className="flex h-12 items-center justify-between gap-2 px-4">
          <Link
            href="/"
            className="inline-flex min-w-0 items-center gap-2 text-foreground active:opacity-75"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-foreground text-background">
              <BrandMark className="h-3.5 w-3.5" />
            </span>
            <span className="truncate text-[14px] font-semibold tracking-[-0.02em]">
              {settings.workspace_name}
            </span>
          </Link>
          <ThemeToggle />
        </div>
      </header>

      {/* Full-Bleed Team Photo (Zero Overlay Clutter) */}
      <aside className="relative h-44 w-full shrink-0 overflow-hidden border-b border-border bg-subtle sm:h-56 lg:h-full lg:border-r lg:border-b-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/auth-team-hero.webp"
          alt="IT OJT team outdoors at golden hour"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-[center_46%] lg:object-[center_38%]"
        />
      </aside>

      {/* Quiet Swiss Form Column */}
      <div className="flex min-w-0 flex-1 flex-col bg-canvas">
        <div className="hidden items-center justify-between border-b border-border px-6 py-3.5 lg:flex">
          <Link
            href="/"
            className="inline-flex min-w-0 items-center gap-2 text-foreground transition-opacity duration-120 hover:opacity-80"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-foreground text-background">
              <BrandMark className="h-3.5 w-3.5" />
            </span>
            <span className="truncate text-[13px] font-semibold tracking-[-0.015em]">
              {settings.workspace_name}
            </span>
          </Link>
          <ThemeToggle />
        </div>

        <main className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-start px-5 pt-7 pb-[max(2rem,env(safe-area-inset-bottom))] lg:justify-center lg:px-6 lg:py-12">
          {children}
        </main>
      </div>
    </div>
  );
}
