"use client";

import { MessageCircle, Minus, Send, X, Zap } from "lucide-react";
import { memo, useEffect, useMemo, useRef, useState, type FormEvent, type RefObject } from "react";
import { getWorldUiFxProfile } from "@/lib/world/graphics-profile";
import type { WorldActivityEntry, WorldGraphicsQuality } from "@/lib/world/types";
import { cn } from "@/lib/utils";

const QUICK_INVITES = ["Tara karting!", "Badminton?", "Pickleball na!", "Saan kayo?", "Kape muna!"] as const;
const MAX_VISIBLE_MESSAGES = 14;
const IDLE_DIM_DELAY_MS = 6500;

export interface WorldLiveChatboxProps {
  activity: readonly WorldActivityEntry[];
  onlineMembers: ReadonlyArray<{ id: string; firstName: string; x?: number; y?: number }>;
  currentUserName: string;
  chatInputRef?: RefObject<HTMLInputElement | null>;
  graphicsQuality?: WorldGraphicsQuality;
  hidden?: boolean;
  isCompactLandscape?: boolean;
  /** Controlled mobile sheet state when triggered from the unified bottom dock. */
  mobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
  onSendChat: (text: string) => void;
  onWalkToMember?: (memberId: string) => void;
}

export function countUnreadChatEntries(
  activity: readonly WorldActivityEntry[],
  seenId: string | null,
  currentUserName: string,
): number {
  let count = 0;
  for (const entry of activity) {
    if (seenId !== null && entry.id === seenId) return count;
    if (entry.authorName !== currentUserName) count += 1;
  }
  return Math.min(count, MAX_VISIBLE_MESSAGES);
}

export const WorldLiveChatbox = memo(function WorldLiveChatbox({
  activity,
  onlineMembers,
  currentUserName,
  chatInputRef,
  graphicsQuality = "balanced",
  hidden = false,
  isCompactLandscape = false,
  mobileOpen = false,
  onMobileOpenChange,
  onSendChat,
  onWalkToMember,
}: WorldLiveChatboxProps) {
  const [desktopCollapsed, setDesktopCollapsed] = useState(true);
  const [desktopSeenId, setDesktopSeenId] = useState<string | null>(() => activity[0]?.id ?? null);
  const [dimmedForId, setDimmedForId] = useState<string | null>(null);
  const [quickOpen, setQuickOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const desktopListRef = useRef<HTMLDivElement | null>(null);
  const mobileListRef = useRef<HTMLDivElement | null>(null);

  const uiFx = getWorldUiFxProfile(graphicsQuality);
  const latestId = activity[0]?.id ?? null;

  useEffect(() => {
    if (!latestId) return;
    const timer = window.setTimeout(() => setDimmedForId(latestId), IDLE_DIM_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [latestId]);

  const visibleMessages = useMemo(
    () => activity.slice(0, MAX_VISIBLE_MESSAGES).reverse(),
    [activity],
  );

  const memberIdByFirstName = useMemo(() => {
    const map = new Map<string, string>();
    for (const member of onlineMembers) {
      const key = member.firstName.trim().toLowerCase();
      if (key && !map.has(key)) map.set(key, member.id);
    }
    return map;
  }, [onlineMembers]);

  useEffect(() => {
    if (!desktopCollapsed && desktopListRef.current) {
      desktopListRef.current.scrollTop = desktopListRef.current.scrollHeight;
    }
    if (mobileOpen && mobileListRef.current) {
      mobileListRef.current.scrollTop = mobileListRef.current.scrollHeight;
    }
  }, [latestId, desktopCollapsed, mobileOpen]);

  if (hidden) return null;

  const hasRecentMessage = latestId !== null && dimmedForId !== latestId;
  const desktopUnread = desktopCollapsed
    ? countUnreadChatEntries(activity, desktopSeenId, currentUserName)
    : 0;

  const sendText = (text: string) => {
    const cleaned = text.trim();
    if (!cleaned) return;
    onSendChat(cleaned);
    setDraft("");
    setQuickOpen(false);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    sendText(draft);
  };

  const toggleDesktopCollapse = (collapsed: boolean) => {
    setDesktopCollapsed(collapsed);
    setDesktopSeenId(latestId);
    if (collapsed) setQuickOpen(false);
  };

  const renderMessageRows = (
    listRef: RefObject<HTMLDivElement | null>,
    closeMobileOnWalk: boolean,
    compactEmpty: boolean,
  ) => {
    if (visibleMessages.length === 0) {
      if (compactEmpty) return null;
      return (
        <p className="px-3 py-3 text-xs text-muted-foreground">
          No messages yet. Say hi or pick a quick invite.
        </p>
      );
    }
    return (
      <div
        ref={listRef}
        className={cn(
          "space-y-1 overflow-y-auto px-2.5 py-2 text-[12px] leading-[1.35]",
          closeMobileOnWalk && isCompactLandscape ? "max-h-[84px]" : "max-h-[132px]",
        )}
      >
        {visibleMessages.map((entry) => {
          const isSelf = entry.authorName === currentUserName;
          const memberId = !isSelf
            ? memberIdByFirstName.get(entry.authorName.trim().toLowerCase())
            : undefined;
          const isChat = entry.kind === "chat";
          return (
            <div key={entry.id} className="break-words">
              {memberId && onWalkToMember ? (
                <button
                  type="button"
                  onClick={() => {
                    onWalkToMember(memberId);
                    if (closeMobileOnWalk) onMobileOpenChange?.(false);
                  }}
                  title={`Walk to ${entry.authorName}`}
                  className="font-semibold text-primary underline-offset-2 [@media(hover:hover)_and_(pointer:fine)]:hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {entry.authorName}
                </button>
              ) : (
                <span className={cn("font-semibold", isSelf ? "text-foreground" : "text-muted-foreground")}>
                  {entry.authorName}
                </span>
              )}
              <span className={isChat ? "text-foreground/95" : "text-muted-foreground"}>
                {isChat ? ": " : " "}
                {entry.text}
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  const quickInviteRow = quickOpen ? (
    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar border-t border-border/60 px-2 py-1.5">
      {QUICK_INVITES.map((phrase) => (
        <button
          key={phrase}
          type="button"
          onClick={() => sendText(phrase)}
          className="shrink-0 whitespace-nowrap rounded-md border border-border/75 bg-subtle/85 px-2 py-0.5 text-[11px] font-medium text-foreground transition-[transform,color,border-color] duration-120 ease-[var(--ease-out)] active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary/40 [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
        >
          {phrase}
        </button>
      ))}
    </div>
  ) : null;

  return (
    <>
      {/* Desktop Unified Bottom-Left Ambient Chat */}
      {!isCompactLandscape ? (
        <div
          className={cn(
            "pointer-events-auto absolute bottom-3 left-3 z-20 hidden w-[276px] flex-col items-start transition-opacity duration-200 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:flex",
            !desktopCollapsed && !hasRecentMessage && !quickOpen && !draft
              ? "opacity-75 hover:opacity-100 focus-within:opacity-100"
              : "opacity-100",
          )}
        >
          {desktopCollapsed ? (
            <>
              <input
                ref={chatInputRef}
                tabIndex={-1}
                aria-hidden="true"
                onFocus={() => {
                  toggleDesktopCollapse(false);
                  window.requestAnimationFrame(() => chatInputRef?.current?.focus());
                }}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() => toggleDesktopCollapse(false)}
                aria-label="Open team chat"
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-full border border-border/75 bg-surface/82 px-2.5 text-xs font-medium text-foreground transition-[transform,background-color,opacity] duration-150 ease-[var(--ease-out)] active:scale-[0.97] hover:bg-surface/96 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  uiFx.cardShadows && "shadow-[var(--shadow-popover)]",
                  uiFx.backdropBlur && "backdrop-blur-sm",
                )}
              >
                <MessageCircle className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Chat</span>
                {desktopUnread > 0 ? (
                  <span className="inline-flex min-w-4 items-center justify-center rounded-full bg-primary px-1 font-mono text-[9.5px] font-semibold text-primary-foreground tabular-nums">
                    {desktopUnread > 9 ? "9+" : desktopUnread}
                  </span>
                ) : (
                  <kbd className="rounded bg-subtle/80 px-1 py-0.5 font-mono text-[9.5px] text-muted-foreground">/</kbd>
                )}
              </button>
            </>
          ) : (
            <div
              className={cn(
                "w-full overflow-hidden rounded-xl border border-border/75 bg-surface/84",
                uiFx.cardShadows && "shadow-[var(--shadow-popover)]",
                uiFx.backdropBlur && "backdrop-blur-sm",
              )}
            >
              {renderMessageRows(desktopListRef, false, true)}
              {quickInviteRow}

              <form
                onSubmit={handleSubmit}
                className={cn(
                  "flex items-center gap-1 px-1.5 py-1",
                  (visibleMessages.length > 0 || quickOpen) && "border-t border-border/60",
                )}
              >
                <input
                  ref={chatInputRef}
                  type="text"
                  maxLength={120}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setQuickOpen(false);
                      e.currentTarget.blur();
                    }
                  }}
                  placeholder="Say something…"
                  className="h-7 min-w-0 flex-1 bg-transparent px-1.5 text-xs text-foreground placeholder:text-muted-foreground/75 focus:outline-none"
                />

                {!draft ? (
                  <kbd
                    aria-hidden="true"
                    className="hidden rounded border border-border/80 bg-subtle/80 px-1 py-0.5 font-mono text-[9.5px] text-muted-foreground sm:inline-block"
                  >
                    /
                  </kbd>
                ) : null}

                <button
                  type="button"
                  onClick={() => setQuickOpen((prev) => !prev)}
                  aria-pressed={quickOpen}
                  aria-label="Quick invites"
                  title="Quick invites"
                  className={cn(
                    "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors",
                    quickOpen
                      ? "bg-primary/15 text-primary"
                      : "text-muted-foreground hover:bg-subtle hover:text-foreground",
                  )}
                >
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                {draft.trim() ? (
                  <button
                    type="submit"
                    aria-label="Send message"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-transform active:scale-95"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleDesktopCollapse(true)}
                    aria-label="Hide chat"
                    title="Hide chat"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-subtle hover:text-foreground"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </form>
            </div>
          )}
        </div>
      ) : null}

      {/* Mobile / Touch Unified Chat Sheet (Opened from Single Bottom-Center Chat Button) */}
      {mobileOpen ? (
        <div
          className={cn(
            "pointer-events-auto absolute right-2.5 left-2.5 z-30 flex justify-center [@media(hover:hover)_and_(pointer:fine)]:hidden",
            isCompactLandscape
              ? "bottom-[3.35rem]"
              : "bottom-[max(4.15rem,calc(env(safe-area-inset-bottom)+3.5rem))]",
          )}
        >
          <div
            className={cn(
              "w-full max-w-[20.5rem] overflow-hidden rounded-xl border border-border/85 bg-surface/96",
              uiFx.cardShadows && "shadow-[var(--shadow-popover)]",
              uiFx.backdropBlur && "backdrop-blur-sm",
            )}
          >
            <div className="flex items-center justify-between border-b border-border/70 px-3 py-1.5">
              <span className="text-xs font-semibold tracking-[-0.01em] text-foreground">
                Team Chat
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setQuickOpen((prev) => !prev)}
                  aria-pressed={quickOpen}
                  aria-label="Quick invites"
                  className={cn(
                    "inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-[11px] font-medium transition-colors",
                    quickOpen
                      ? "bg-primary/15 text-primary"
                      : "text-muted-foreground hover:bg-subtle hover:text-foreground",
                  )}
                >
                  <Zap className="h-3 w-3" aria-hidden="true" />
                  <span>Quick</span>
                </button>
                <button
                  type="button"
                  onClick={() => onMobileOpenChange?.(false)}
                  aria-label="Close chat"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {renderMessageRows(mobileListRef, true, false)}
            {quickInviteRow}

            <form
              onSubmit={(e) => {
                handleSubmit(e);
              }}
              className="flex items-center gap-1.5 border-t border-border/70 p-1.5"
            >
              <input
                autoFocus
                type="text"
                maxLength={120}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") onMobileOpenChange?.(false);
                }}
                placeholder="Message team…"
                className="h-8 min-w-0 flex-1 rounded-lg bg-subtle/80 px-2.5 text-xs text-foreground placeholder:text-muted-foreground/75 focus:outline-none focus:ring-1 focus:ring-ring"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label="Send message"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-opacity disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
});
