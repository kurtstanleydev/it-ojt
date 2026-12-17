"use client";

import { Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PresencePopoverContent } from "@/components/presence/presence-popover-content";
import { useWorkspacePresenceSnapshot } from "@/components/presence/use-workspace-presence";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { cn } from "@/lib/utils";

interface DesktopPresenceBarProps {
  collapsed: boolean;
  isWorldActive: boolean;
}

export function DesktopPresenceBar({
  collapsed,
  isWorldActive,
}: DesktopPresenceBarProps) {
  const { peers, worldPeers } = useWorkspacePresenceSnapshot();
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ left: number; bottom: number } | null>(
    null,
  );
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    function updatePosition() {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const left = collapsed ? Math.max(rect.right + 18, 68) : rect.left;
      const bottom = Math.max(
        16,
        window.innerHeight - (collapsed ? rect.bottom : rect.top - 8),
      );
      setCoords({ left, bottom });
    }

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (
        !triggerRef.current?.contains(target) &&
        !panelRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    updatePosition();
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", updatePosition);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", updatePosition);
    };
  }, [open, collapsed]);

  if (peers.length === 0) {
    return null;
  }

  const worldCount = worldPeers.length;
  const visibleAvatars = peers.slice(0, 3);
  const extraCount = Math.max(0, peers.length - visibleAvatars.length);
  const summaryLabel =
    worldCount > 0
      ? `${peers.length} online · ${worldCount} in World`
      : `${peers.length} ${peers.length === 1 ? "teammate" : "teammates"} online`;

  return (
    <>
      {collapsed ? (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={summaryLabel}
          className={cn(
            "group relative mx-auto flex h-9 w-9 items-center justify-center rounded-lg transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            open
              ? "bg-subtle text-foreground"
              : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
          )}
        >
          <Users className="h-4 w-4" aria-hidden="true" />
          <span
            aria-hidden="true"
            className="absolute top-1 right-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-emerald-500 px-0.5 font-mono text-[9px] font-bold leading-none text-white tabular-nums ring-2 ring-sidebar"
          >
            {peers.length > 9 ? "9+" : peers.length}
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-[calc(100%+10px)] z-40 hidden whitespace-nowrap rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground opacity-0 shadow-[var(--shadow-popover)] transition-opacity duration-120 [@media(hover:hover)_and_(pointer:fine)]:block [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
          >
            {summaryLabel}
          </span>
        </button>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={summaryLabel}
          className={cn(
            "flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            open
              ? "border-border bg-subtle/80"
              : "border-border/80 bg-canvas/70 [@media(hover:hover)_and_(pointer:fine)]:hover:border-border [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/50",
          )}
        >
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex -space-x-1.5">
              {visibleAvatars.map((peer) => (
                <SettingsAvatar
                  key={peer.userId}
                  name={peer.fullName}
                  seed={peer.userId}
                  avatarUrl={peer.avatarUrl}
                  size="xs"
                  className="ring-2 ring-sidebar"
                />
              ))}
              {extraCount > 0 ? (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-subtle font-mono text-[9.5px] font-semibold text-muted-foreground tabular-nums ring-2 ring-sidebar">
                  +{extraCount}
                </span>
              ) : null}
            </span>
            <span className="truncate text-[11.5px] font-medium text-foreground">
              {peers.length} online
            </span>
          </div>

          {worldCount > 0 ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-emerald-700 tabular-nums dark:text-emerald-300">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-emerald-500"
              />
              {worldCount} World
            </span>
          ) : (
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500"
            />
          )}
        </button>
      )}

      {open && coords && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={panelRef}
              role="dialog"
              aria-label="Online teammates"
              style={{
                left: `${coords.left}px`,
                bottom: `${coords.bottom}px`,
              }}
              className="popover-enter fixed z-50 w-72 overflow-hidden rounded-xl border border-border bg-surface shadow-[var(--shadow-popover)] dark:border-white/[0.1]"
            >
              <PresencePopoverContent
                peers={peers}
                worldPeers={worldPeers}
                isWorldActive={isWorldActive}
                onClose={() => setOpen(false)}
                compact
              />
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
