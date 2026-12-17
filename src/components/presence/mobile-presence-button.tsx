"use client";

import { Globe2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PresencePopoverContent } from "@/components/presence/presence-popover-content";
import { useWorkspacePresenceSnapshot } from "@/components/presence/use-workspace-presence";
import { cn } from "@/lib/utils";

interface MobilePresenceButtonProps {
  isWorldActive: boolean;
}

export function MobilePresenceButton({
  isWorldActive,
}: MobilePresenceButtonProps) {
  const { peers, worldPeers } = useWorkspacePresenceSnapshot();
  const [open, setOpen] = useState(false);
  const sheetRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  const onlineCount = peers.length;
  const worldCount = worldPeers.length;

  // When nobody else is online, keep 1-tap direct navigation to /world with zero extra taps.
  if (onlineCount === 0) {
    return (
      <Link
        href="/world"
        aria-label="Open OJT World"
        aria-current={isWorldActive ? "page" : undefined}
        title="OJT World"
        className={cn(
          "inline-flex h-8 w-8 items-center justify-center rounded-full text-[11px] transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.95] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isWorldActive
            ? "bg-primary/14 text-primary ring-1 ring-inset ring-primary/25"
            : "bg-foreground/[0.05] text-muted-foreground active:bg-foreground/[0.1] active:text-foreground dark:bg-white/[0.07] dark:text-zinc-300 dark:ring-1 dark:ring-inset dark:ring-white/[0.08] dark:active:bg-white/[0.14]",
        )}
      >
        <Globe2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      </Link>
    );
  }

  const badgeCount = worldCount > 0 ? worldCount : onlineCount;
  const ariaLabel =
    worldCount > 0
      ? `${worldCount} in OJT World, ${onlineCount} online`
      : `${onlineCount} online in workspace`;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={ariaLabel}
        title={ariaLabel}
        className={cn(
          "inline-flex h-8 items-center justify-center gap-1 rounded-full px-2 font-mono text-[11px] font-semibold tabular-nums transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.95] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          worldCount > 0
            ? "bg-emerald-500/14 text-emerald-700 ring-1 ring-inset ring-emerald-500/30 dark:text-emerald-300"
            : isWorldActive
              ? "bg-primary/14 text-primary ring-1 ring-inset ring-primary/25"
              : "bg-foreground/[0.05] text-foreground/85 active:bg-foreground/[0.1] dark:bg-white/[0.07] dark:text-zinc-200 dark:ring-1 dark:ring-inset dark:ring-white/[0.08]",
        )}
      >
        <Globe2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span
          aria-hidden="true"
          className="cozy-pulse-dot h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500"
        />
        <span>{badgeCount > 9 ? "9+" : badgeCount}</span>
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <>
              <button
                type="button"
                aria-label="Dismiss online teammates"
                onClick={() => setOpen(false)}
                className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px] dark:bg-black/55"
              />
              <div
                ref={sheetRef}
                role="dialog"
                aria-label="Online teammates"
                className="popover-enter fixed inset-x-0 bottom-0 z-50 mx-auto max-w-md overflow-hidden rounded-t-2xl border-t border-border bg-surface pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[var(--shadow-popover)] dark:border-white/[0.1]"
              >
                <div
                  aria-hidden="true"
                  className="mx-auto mt-2 mb-0.5 h-1 w-9 rounded-full bg-border"
                />
                <PresencePopoverContent
                  peers={peers}
                  worldPeers={worldPeers}
                  isWorldActive={isWorldActive}
                  onClose={() => setOpen(false)}
                />
              </div>
            </>,
            document.body,
          )
        : null}
    </>
  );
}
