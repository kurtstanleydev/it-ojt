"use client";

import { Globe2, Pin, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FeedCommentsSection } from "@/components/feed/feed-comments-section";
import { FeedMediaGrid } from "@/components/feed/feed-media-grid";
import { PrivacyBadge } from "@/components/feed/feed-post-actions-menu";
import { FeedReactionsBar } from "@/components/feed/feed-reactions-bar";
import {
  formatExactManilaTime,
  formatPostMetaTime,
} from "@/components/feed/feed-utils";
import { useMemberPresence } from "@/components/presence/use-workspace-presence";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { RoleBadge } from "@/components/ui/role-badge";
import type {
  FeedCommentItem,
  FeedMediaItem,
  FeedPostItem,
  FeedReactionSummary,
} from "@/lib/feed/feed-types";
import {
  buildMemberProfileHref,
  type ProfileReturnSource,
} from "@/lib/profile/profile-links";

interface FeedPostModalProps {
  post: FeedPostItem;
  currentUserId: string;
  currentUserName: string;
  currentUserAvatarUrl?: string | null;
  isAdmin: boolean;
  nowMs: number;
  profileFrom?: ProfileReturnSource | null;
  onClose: () => void;
  onOpenMedia: (media: FeedMediaItem[], startIndex: number) => void;
  onReactionsUpdated: (postId: string, reactions: FeedReactionSummary) => void;
  onCommentAdded: (postId: string, comment: FeedCommentItem) => void;
  onCommentUpdated: (postId: string, comment: FeedCommentItem) => void;
  onCommentDeleted: (postId: string, commentId: string) => void;
}

export function FeedPostModal({
  post,
  currentUserId,
  currentUserName,
  currentUserAvatarUrl,
  isAdmin,
  nowMs,
  profileFrom = "feed",
  onClose,
  onOpenMedia,
  onReactionsUpdated,
  onCommentAdded,
  onCommentUpdated,
  onCommentDeleted,
}: FeedPostModalProps) {
  const [actionError, setActionError] = useState("");
  const authorPresence = useMemberPresence(post.user_id);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) {
        onClose();
      }
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const timeTitle = post.edited_at
    ? `Posted ${formatExactManilaTime(post.posted_at)} · Edited ${formatExactManilaTime(post.edited_at)}`
    : formatExactManilaTime(post.posted_at);

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${post.authorName}'s post`}
      className="mobile-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="mobile-sheet-panel flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-border bg-surface shadow-[var(--shadow-popover)] sm:max-h-[88dvh] sm:max-w-[640px] sm:rounded-2xl">
        {/* Sticky Modal Header */}
        <div className="relative flex shrink-0 items-center justify-center border-b border-border/80 px-12 py-3.5">
          <h2 className="truncate text-[15px] font-semibold tracking-[-0.015em] text-foreground">
            {post.authorName}&apos;s Post
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close post"
            className="absolute right-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-subtle/80 text-muted-foreground transition-colors duration-150 active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Post + All Comments */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 pt-4 sm:px-5">
          <div className="space-y-3">
            <header className="flex items-center gap-2.5">
              <Link
                href={buildMemberProfileHref(post.user_id, {
                  from: profileFrom,
                })}
                onClick={onClose}
                aria-label={`View ${post.authorName}'s profile`}
                className="shrink-0 rounded-full transition-opacity hover:opacity-85"
              >
                <SettingsAvatar
                  name={post.authorName}
                  seed={post.user_id}
                  avatarUrl={post.authorAvatarUrl}
                  size="md"
                  online={Boolean(authorPresence)}
                  onlineRingClassName="ring-surface"
                />
              </Link>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link
                    href={buildMemberProfileHref(post.user_id, {
                      from: profileFrom,
                    })}
                    onClick={onClose}
                    className="truncate text-[14px] font-semibold leading-tight text-foreground underline-offset-4 hover:underline"
                  >
                    {post.authorName}
                  </Link>
                  <RoleBadge role={post.authorRole} size="xs" hideForMember />
                  {authorPresence?.area === "world" ? (
                    <Link
                      href="/world"
                      onClick={onClose}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/12 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-emerald-700 dark:text-emerald-300"
                    >
                      <Globe2 className="h-2.5 w-2.5" aria-hidden="true" />
                      In World
                    </Link>
                  ) : null}
                  {post.is_pinned ? (
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-accent-soft px-1.5 py-0.5 text-[10px] font-medium leading-none text-primary">
                      <Pin className="h-2.5 w-2.5" aria-hidden="true" />
                      Pinned
                    </span>
                  ) : null}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11.5px] leading-tight text-muted-foreground">
                  <time dateTime={post.posted_at} title={timeTitle}>
                    {formatPostMetaTime(post.posted_at, nowMs)}
                  </time>
                  {post.edited_at ? (
                    <span className="text-[11px] text-muted-foreground/80">
                      · edited
                    </span>
                  ) : null}
                  <span aria-hidden="true" className="text-border">
                    ·
                  </span>
                  <PrivacyBadge visibility={post.visibility} />
                </div>
              </div>
            </header>

            {post.body ? (
              <p className="whitespace-pre-wrap [overflow-wrap:anywhere] text-[14.5px] leading-[1.55] text-foreground">
                {post.body}
              </p>
            ) : null}

            <FeedMediaGrid
              media={post.media}
              authorName={post.authorName}
              onOpenMedia={onOpenMedia}
            />

            <FeedReactionsBar
              postId={post.id}
              reactions={post.reactions}
              commentCount={post.comments.length}
              commentsOpen
              currentUserId={currentUserId}
              currentUserName={currentUserName}
              onToggleComments={() => undefined}
              onReactionsUpdated={onReactionsUpdated}
              onError={setActionError}
            />

            {actionError ? (
              <p role="alert" className="text-xs text-destructive">
                {actionError}
              </p>
            ) : null}

            <FeedCommentsSection
              postId={post.id}
              comments={post.comments}
              currentUserId={currentUserId}
              currentUserName={currentUserName}
              currentUserAvatarUrl={currentUserAvatarUrl}
              isAdmin={isAdmin}
              nowMs={nowMs}
              profileFrom={profileFrom}
              mode="modal"
              onCommentAdded={onCommentAdded}
              onCommentUpdated={onCommentUpdated}
              onCommentDeleted={onCommentDeleted}
              onError={setActionError}
            />
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
