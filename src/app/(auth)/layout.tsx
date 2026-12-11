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
      className="relative flex min-h-dvh w-full flex-col overflow-x-clip bg-sidebar text-foreground lg:flex-row lg:gap-3.5 lg:p-3.5"
    >
      {/* Mobile / Tablet Sunlit Team Hero */}
      <div className="relative h-60 w-full shrink-0 overflow-hidden bg-zinc-900 sm:h-72 lg:hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/auth-team-hero.webp"
          alt="IT OJT team outdoors at golden hour"
          fetchPriority="high"
          className="h-full w-full object-cover object-[center_34%]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/70 via-black/30 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/45 to-transparent"
        />

        <header className="absolute inset-x-0 top-0 flex h-16 items-center justify-between gap-2 px-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-h-10 min-w-0 items-center gap-2 rounded-xl bg-black/40 px-2.5 py-1.5 text-white backdrop-blur-md transition-opacity hover:opacity-90"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <BrandMark className="h-4 w-4" />
            </span>
            <span className="truncate text-sm font-semibold tracking-[-0.015em]">
              {settings.workspace_name}
            </span>
          </Link>
          <div className="shrink-0 rounded-xl bg-black/40 text-white backdrop-blur-md [&_button]:text-white [&_button:hover]:bg-white/15 [&_button:hover]:text-white">
            <ThemeToggle />
          </div>
        </header>
      </div>

      {/* Desktop Sunlit Editorial Showcase Panel */}
      <aside className="relative hidden overflow-hidden rounded-3xl bg-zinc-900 shadow-[var(--shadow-card-hover)] lg:flex lg:w-[52%] lg:shrink-0 lg:flex-col lg:justify-between xl:w-[54%]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/auth-team-hero.webp"
          alt="IT OJT team outdoors at golden hour"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-[center_36%]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/55 via-black/20 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-60 bg-gradient-to-t from-black/80 via-black/35 to-transparent"
        />

        <div className="relative z-10 flex items-center justify-between p-6 xl:p-7">
          <Link
            href="/"
            className="inline-flex min-w-0 items-center gap-2.5 rounded-xl bg-black/30 px-3 py-2 text-white backdrop-blur-md transition-opacity hover:opacity-90"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <BrandMark className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold leading-tight tracking-[-0.015em]">
                {settings.workspace_name}
              </p>
              {settings.organization_name ? (
                <p className="mt-0.5 truncate text-[11px] leading-tight text-white/80">
                  {settings.organization_name}
                </p>
              ) : null}
            </div>
          </Link>
        </div>

        <div className="relative z-10 max-w-lg space-y-2.5 p-7 text-white xl:p-9">
          <span className="inline-flex items-center rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-medium tracking-wide text-white backdrop-blur-md">
            Private OJT Workspace
          </span>
          <h2 className="text-2xl font-semibold leading-snug tracking-[-0.025em] text-white xl:text-[28px]">
            Every shift, photo, and rendered hour — organized together.
          </h2>
          <p className="font-mono text-xs text-white/80">
            Auto-dated EXIF · Hourly timeline · DTR &amp; ZIP exports
          </p>
        </div>
      </aside>

      {/* Form Panel */}
      <div className="relative z-10 -mt-5 flex w-full min-w-0 flex-1 flex-col rounded-t-3xl bg-canvas shadow-[var(--shadow-shell)] lg:mt-0 lg:rounded-3xl">
        <div className="hidden items-center justify-end p-5 lg:flex">
          <ThemeToggle />
        </div>

        <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-start px-5 pt-6 pb-8 lg:justify-center lg:px-8 lg:pt-0 lg:pb-10">
          <div className="page-enter">{children}</div>
        </main>

        <p className="pb-6 text-center font-mono text-[11px] text-muted-foreground">
          Invite-only team workspace · Private encrypted storage
        </p>
      </div>
    </div>
  );
}
