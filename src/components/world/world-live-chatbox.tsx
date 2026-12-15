"use client";

import { ChevronDown, MessageCircle, Send, X } from "lucide-react";
import { memo, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type { WorldActivityEntry } from "@/lib/world/types";
import { cn } from "@/lib/utils";

const QUICK_INVITE_PILLS = ["Tara karting!", "Badminton?", "Pickleball na!", "Saan kayo?", "Kape muna!"] as const;
const MAX_VISIBLE_MESSAGES = 12;
const IDLE_DIM_DELAY_MS = 6000;

export interface WorldLiveChatboxProps {
  activity: readonly WorldActivityEntry[];
  onlineMembers: ReadonlyArray<{ id: string; firstName: string; x?: number; y?: number }>;
  currentUserName: string;
  hidden?: boolean;
  isCompactLandscape?: boolean;
  /** Desktop dock mode: renders inline inside the shared bottom-left minimap stack (`"desktop"`), or mobile top-left pill (`"mobile"`). */
  variant?: "desktop" | "mobile" | "both";
  onSendChat: (text: string) => void;
  onWalkToMember?: (memberId: string) => void;
}

function countUnreadSince(activity: readonly WorldActivityEntry[], seenId: string | null, currentUserName: string): number {
  if (seenId === null) return 0;
  let count = 0;
  for (const entry of activity) {
    if (entry.id === seenId) return count;
    if (entry.authorName !== currentUserName) count += 1;
  }
  return Math.min(count, MAX_VISIBLE_MESSAGES);
}

function UnreadBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="inline-flex min-w-4 items-center justify-center rounded-full bg-primary px-1 font-mono text-[9.5px] font-semibold text-primary-foreground tabular-nums">
      {count > 9 ? "9+" : count}
    </span>
  );
}

export const WorldLiveChatbox = memo(function WorldLiveChatbox({
  activity,
  onlineMembers,
  currentUserName,
  hidden = false,
  isCompactLandscape = false,
  variant = "both",
  onSendChat,
  onWalkToMember,
}: WorldLiveChatboxProps) {
  const [desktopExpanded, setDesktopExpanded] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopSeenId, setDesktopSeenId] = useState<string | null>(() => activity[0]?.id ?? null);
  const [mobileSeenId, setMobileSeenId] = useState<string | null>(() => activity[0]?.id ?? null);
  const [dimmedForId, setDimmedForId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const desktopListRef = useRef<HTMLDivElement | null>(null);
  const mobileListRef = useRef<HTMLDivElement | null>(null);

  const latestId = activity[0]?.id ?? null;

  useEffect(() => {
    if (!latestId) return;
    const timer = window.setTimeout(() => setDimmedForId(latestId), IDLE_DIM_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [latestId]);

  const visibleMessages = useMemo(() => activity.slice(0, MAX_VISIBLE_MESSAGES).reverse(), [activity]);

  const memberIdByFirstName = useMemo(() => {
    const map = new Map<string, string>();
    for (const member of onlineMembers) {
      const key = member.firstName.trim().toLowerCase();
      if (key && !map.has(key)) map.set(key, member.id);
    }
    return map;
  }, [onlineMembers]);

  useEffect(() => {
    if (desktopExpanded && desktopListRef.current) desktopListRef.current.scrollTop = desktopListRef.current.scrollHeight;
    if (mobileOpen && mobileListRef.current) mobileListRef.current.scrollTop = mobileListRef.current.scrollHeight;
  }, [latestId, desktopExpanded, mobileOpen]);

  if (hidden) return null;

  const hasRecentMessage = latestId !== null && dimmedForId !== latestId;
  const desktopUnread = desktopExpanded ? 0 : countUnreadSince(activity, desktopSeenId, currentUserName);
  const mobileUnread = mobileOpen ? 0 : countUnreadSince(activity, mobileSeenId, currentUserName);

  const sendText = (text: string) => {
    const cleaned = text.trim();
    if (!cleaned) return;
    onSendChat(cleaned);
    setDraft("");
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    sendText(draft);
  };
  const toggleDesktop = (next: boolean) => { setDesktopExpanded(next); setDesktopSeenId(latestId); };
  const toggleMobile = (next: boolean) => { setMobileOpen(next); setMobileSeenId(latestId); };

  const renderFeedBody = (listRef: React.RefObject<HTMLDivElement | null>, closeMobileOnWalk: boolean) => (
    <>
      <div ref={listRef} className="max-h-[144px] space-y-1 overflow-y-auto px-2.5 py-1.5 text-[11.5px] leading-snug">
        {visibleMessages.length === 0 ? (
          <p className="py-2 text-[11px] text-muted-foreground">No messages yet. Say hi or tap an invite below.</p>
        ) : (
          visibleMessages.map((entry) => {
            const isSelf = entry.authorName === currentUserName;
            const memberId = !isSelf ? memberIdByFirstName.get(entry.authorName.trim().toLowerCase()) : undefined;
            const isChat = entry.kind === "chat";
            return (
              <div key={entry.id} className="break-words">
                {memberId && onWalkToMember ? (
                  <button
                    type="button"
                    onClick={() => {
                      onWalkToMember(memberId);
                      if (closeMobileOnWalk) toggleMobile(false);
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
                <span className={isChat ? "text-foreground" : "text-muted-foreground"}>
                  {isChat ? ": " : " "}
                  {entry.text}
                </span>
              </div>
            );
          })
        )}
      </div>

      <div className="flex items-center gap-1 overflow-x-auto border-t border-border/75 px-2 py-1.5">
        {QUICK_INVITE_PILLS.map((pill) => (
          <button key={pill} type="button" onClick={() => sendText(pill)} className="shrink-0 whitespace-nowrap rounded-full border border-border/80 bg-subtle/80 px-2 py-0.5 text-[10.5px] font-medium text-foreground transition-colors active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary/40 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-primary/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {pill}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-1 border-t border-border/75 px-2 py-1.5">
        <input type="text" maxLength={120} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Message team…" className="h-7 min-w-0 flex-1 rounded-md bg-subtle/70 px-2 text-xs text-foreground placeholder:text-muted-foreground/75 focus:outline-none focus:ring-1 focus:ring-ring" />
        <button type="submit" disabled={!draft.trim()} aria-label="Send live chat message" className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground transition-opacity disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </form>
    </>
  );

  const idleClass = hasRecentMessage ? "opacity-100" : "opacity-75 hover:opacity-100 focus-within:opacity-100";

  const showDesktop = variant === "desktop" || variant === "both";
  const showMobile = variant === "mobile" || variant === "both";

  return (
    <>
      {showDesktop && !isCompactLandscape ? (
        <div
          className={cn(
            variant === "desktop"
              ? "transition-opacity duration-200"
              : "absolute bottom-[244px] left-3 z-20 hidden transition-opacity duration-200 md:block",
            idleClass,
          )}
        >
          {desktopExpanded ? (
            <div className="w-[244px] overflow-hidden rounded-lg border border-border/90 bg-surface/88 shadow-[var(--shadow-popover)]">
              <div className="flex items-center justify-between gap-2 border-b border-border/80 px-2.5 py-1">
                <span className="flex min-w-0 items-center gap-1.5 font-mono text-[10px] font-semibold tracking-tight text-foreground">
                  <MessageCircle className="h-3 w-3 shrink-0 text-primary" aria-hidden="true" />
                  <span className="truncate">Live Chat</span>
                </span>
                <button
                  type="button"
                  onClick={() => toggleDesktop(false)}
                  aria-label="Collapse live chat"
                  className="inline-flex h-5 w-5 items-center justify-center rounded text-muted-foreground hover:bg-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              {renderFeedBody(desktopListRef, false)}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => toggleDesktop(true)}
              aria-label="Open live chat"
              className="inline-flex items-center gap-1.5 rounded-full border border-border/90 bg-surface/92 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-foreground shadow-[var(--shadow-popover)] hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <MessageCircle className="h-3 w-3 text-primary" aria-hidden="true" />
              <span>Live Chat</span>
              <UnreadBadge count={desktopUnread} />
            </button>
          )}
        </div>
      ) : null}

      {showMobile ? (
        <div
          className={cn(
            "absolute left-2.5 z-20 flex flex-col items-start gap-1.5",
            isCompactLandscape ? "top-11" : "top-12 md:hidden",
          )}
        >
          <button
            type="button"
            onClick={() => toggleMobile(!mobileOpen)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close live chat" : "Open live chat"}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border/90 bg-surface/92 px-2.5 font-mono text-[10.5px] font-semibold text-foreground shadow-[var(--shadow-popover)] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <MessageCircle className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>Chat</span>
            <UnreadBadge count={mobileUnread} />
          </button>

          {mobileOpen ? (
            <div className="w-[min(18.5rem,calc(100vw-1.5rem))] overflow-hidden rounded-lg border border-border/90 bg-surface/95 shadow-[var(--shadow-popover)]">
              <div className="flex items-center justify-between gap-2 border-b border-border/80 px-2.5 py-1.5">
                <span className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold text-foreground">
                  <MessageCircle className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>Live Chat</span>
                </span>
                <button
                  type="button"
                  onClick={() => toggleMobile(false)}
                  aria-label="Close live chat"
                  className="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              {renderFeedBody(mobileListRef, true)}
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  );
});
