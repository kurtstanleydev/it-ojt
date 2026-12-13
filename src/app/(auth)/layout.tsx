import Link from "next/link";
import type { ReactNode } from "react";
import { BrandIcon } from "@/components/layout/brand-mark";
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
      {/* Full-Bleed Edge-to-Edge Team Hero (with Floating Glass Chrome on Mobile) */}
      <aside className="relative h-[38dvh] min-h-[260px] max-h-[360px] w-full shrink-0 overflow-hidden bg-zinc-950 sm:h-[42dvh] sm:max-h-[400px] lg:h-full lg:max-h-none lg:border-r lg:border-border">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/auth-team-hero.webp"
          srcSet="/images/auth-team-hero-sm.webp 540w, /images/auth-team-hero.webp 864w"
          sizes="(min-width: 1024px) 50vw, 100vw"
          width={864}
          height={1152}
          alt="IT OJT team outdoors at golden hour"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-[center_31%] lg:object-[center_36%]"
        />

        {/* Delicate edge scrims for mobile chrome legibility & sheet depth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/48 via-black/15 to-transparent lg:hidden"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/38 to-transparent lg:hidden"
        />

        {/* Floating Frosted Brand Pill & Theme Toggle */}
        <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-2 px-4 pt-[max(0.85rem,env(safe-area-inset-top))] lg:hidden">
          <Link
            href="/"
            className="inline-flex min-w-0 items-center gap-2 rounded-full border border-white/18 bg-black/38 py-1 pr-3 pl-1.5 text-white shadow-[0_4px_16px_rgb(0_0_0/0.22)] backdrop-blur-md transition-opacity active:opacity-80"
          >
            <BrandIcon className="h-[22px] w-[22px] rounded-[6px]" />
            <span className="truncate text-[13px] font-semibold tracking-[-0.015em]">
              {settings.workspace_name}
            </span>
          </Link>
          <ThemeToggle
            persistToAccount={false}
            className="h-9 w-9 shrink-0 rounded-full border border-white/18 bg-black/38 text-white shadow-[0_4px_16px_rgb(0_0_0/0.22)] backdrop-blur-md hover:bg-black/55 hover:text-white dark:bg-black/42 dark:text-white dark:hover:bg-black/60"
          />
        </header>
      </aside>

      {/* Rising Native Mobile Sheet -> Quiet Swiss Desktop Form Column */}
      <div className="relative z-10 -mt-7 flex min-w-0 flex-1 flex-col rounded-t-[28px] border-t border-border/90 bg-canvas shadow-[0_-14px_34px_-12px_rgb(0_0_0/0.45)] lg:mt-0 lg:rounded-none lg:border-t-0 lg:shadow-none">
        <div className="hidden items-center justify-between border-b border-border px-6 py-3.5 lg:flex">
          <Link
            href="/"
            className="inline-flex min-w-0 items-center gap-2 text-foreground transition-opacity duration-120 hover:opacity-80"
          >
            <BrandIcon />
            <span className="truncate text-[13px] font-semibold tracking-[-0.015em]">
              {settings.workspace_name}
            </span>
          </Link>
          <ThemeToggle persistToAccount={false} />
        </div>

        <main className="mx-auto flex w-full max-w-[396px] flex-1 flex-col px-6 pt-7 pb-[max(1.75rem,env(safe-area-inset-bottom))] lg:justify-center lg:py-12">
          {children}
        </main>
      </div>
    </div>
  );
}
