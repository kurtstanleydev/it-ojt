"use client";

import { Check, Copy, Loader2, Lock, MoreHorizontal, Pencil, Pin, PinOff, Shield, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FeedCommentsSection } from "@/components/feed/feed-comments-section";
import { FeedMediaGrid } from "@/components/feed/feed-media-grid";
import { FeedPostEditForm } from "@/components/feed/feed-post-edit-form";
import { FeedReactionsBar } from "@/components/feed/feed-reactions-bar";
import {
  formatExactManilaTime,
  formatPostMetaTime,
  getVisibilityMeta,
  VISIBILITY_OPTIONS,
} from "@/components/feed/feed-utils";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { Button } from "@/components/ui/button";
import type {
  FeedCommentItem,
  FeedMediaItem,
  FeedPostItem,
  FeedReactionSummary,
} from "@/lib/feed/feed-types";
import { buildMemberProfileHref, type ProfileReturnSource } from "@/lib/profile/profile-links";
import { cn } from "@/lib/utils";
import type { FeedPostVisibility } from "@/types/database.types";

interface FeedPostCardProps {
  post: FeedPostItem;
  currentUserId: string;
  currentUserName: string;
  currentUserAvatarUrl?: string | null;
  isAdmin: boolean;
  nowMs: number;
  profileFrom?: ProfileReturnSource | null;
  onOpenMedia: (media: FeedMediaItem[], startIndex: number) => void;
  onPostUpdated: (post: FeedPostItem) => void;
  onPostDeleted: (postId: string) => void;
  onReactionsUpdated: (postId: string, reactions: FeedReactionSummary) => void;
  onCommentAdded: (postId: string, comment: FeedCommentItem) => void;
  onCommentUpdated: (postId: string, comment: FeedCommentItem) => void;
  onCommentDeleted: (postId: string, commentId: string) => void;
}

function PrivacyBadge({ visibility }: { visibility: FeedPostVisibility }) {
  const meta = getVisibilityMeta(visibility);
  if (visibility === "only_me") {
    return (
      <span
        title={meta.description}
        className="inline-flex items-center gap-1 rounded bg-subtle px-1.5 py-0.5 text-[10.5px] font-medium text-foreground/85"
      >
        <Lock className="h-2.5 w-2.5" aria-hidden="true" />
        Only me
      </span>
    );
  }
  if (visibility === "admins") {
    return (
      <span
        title={meta.description}
        className="inline-flex items-center gap-1 rounded bg-amber-500/12 px-1.5 py-0.5 text-[10.5px] font-medium text-amber-800 dark:bg-amber-400/15 dark:text-amber-300"
      >
        <Shield className="h-2.5 w-2.5" aria-hidden="true" />
        Admins only
      </span>
    );
  }
  return (
    <span
      title={meta.description}
      className="inline-flex items-center gap-0.5 text-[11px] text-muted-foreground/85"
    >
      <Users className="h-3 w-3" aria-hidden="true" />
      <span className="sr-only">All team</span>
    </span>
  );
}

export function FeedPostCard({
  post,
  currentUserId,
  currentUserName,
  currentUserAvatarUrl,
  isAdmin,
  nowMs,
  profileFrom = "feed",
  onOpenMedia,
  onPostUpdated,
  onPostDeleted,
  onReactionsUpdated,
  onCommentAdded,
  onCommentUpdated,
  onCommentDeleted,
}: FeedPostCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPinning, setIsPinning] = useState(false);
  const [isChangingPrivacy, setIsChangingPrivacy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(post.comments.length > 0);
  const [actionError, setActionError] = useState("");
  const menuRef = useRef<HTMLDivElement | null>(null);

  const isOwner = post.user_id === currentUserId;
  const canDeletePost = isOwner || (isAdmin && post.visibility !== "only_me");
  const canPinPost = isAdmin && post.visibility !== "only_me";
  const hasMenuActions =
    isOwner || canPinPost || canDeletePost || post.body.trim().length > 0;

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [menuOpen]);

  async function handleDeletePost() {
    setIsDeleting(true);
    setActionError("");
    try {
      const response = await fetch(`/api/feed/${post.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        setActionError(payload.error ?? "Unable to delete post.");
        setIsDeleting(false);
        return;
      }
      onPostDeleted(post.id);
    } catch {
      setActionError("Network error while deleting post.");
      setIsDeleting(false);
    }
  }

  async function handleTogglePin() {
    if (isPinning) return;
    setIsPinning(true);
    setMenuOpen(false);
    setActionError("");
    try {
      const response = await fetch(`/api/feed/${post.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPinned: !post.is_pinned }),
      });
      const payload = (await response.json()) as {
        post?: FeedPostItem;
        error?: string;
      };
      if (!response.ok || !payload.post) {
        setActionError(payload.error ?? "Unable to update pin status.");
        return;
      }
      onPostUpdated(payload.post);
    } catch {
      setActionError("Network error while pinning post.");
    } finally {
      setIsPinning(false);
    }
  }

  async function handleQuickPrivacy(nextVisibility: FeedPostVisibility) {
    if (isChangingPrivacy || nextVisibility === post.visibility) {
      setMenuOpen(false);
      return;
    }
    setIsChangingPrivacy(true);
    setMenuOpen(false);
    setActionError("");
    try {
      const response = await fetch(`/api/feed/${post.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visibility: nextVisibility }),
      });
      const payload = (await response.json()) as {
        post?: FeedPostItem;
        error?: string;
      };
      if (!response.ok || !payload.post) {
        setActionError(payload.error ?? "Unable to update privacy.");
        return;
      }
      onPostUpdated(payload.post);
    } catch {
      setActionError("Network error while updating privacy.");
    } finally {
      setIsChangingPrivacy(false);
    }
  }

  async function handleCopyText() {
    try {
      await navigator.clipboard.writeText(post.body);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setActionError("Unable to copy text.");
    }
    setMenuOpen(false);
  }

  const timeTitle = post.edited_at
    ? `Posted ${formatExactManilaTime(post.posted_at)} · Edited ${formatExactManilaTime(post.edited_at)}`
    : formatExactManilaTime(post.posted_at);

  return (
    <article
      className={cn(
        "space-y-3 rounded-xl border bg-surface px-4 py-4 sm:px-5",
        post.is_pinned ? "border-primary/35 dark:border-primary/45" : "border-border",
      )}
    >
      {/* Author Header */}
      <header className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href={buildMemberProfileHref(post.user_id, { from: profileFrom })}
            aria-label={`View ${post.authorName}'s profile`}
            className="shrink-0 rounded-full transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <SettingsAvatar
              name={post.authorName}
              seed={post.user_id}
              avatarUrl={post.authorAvatarUrl}
              size="md"
            />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Link
                href={buildMemberProfileHref(post.user_id, { from: profileFrom })}
                className="truncate text-[14px] font-semibold leading-tight text-foreground underline-offset-4 hover:underline"
              >
                {post.authorName}
              </Link>
              {post.authorRole === "admin" ? (
                <span className="shrink-0 rounded bg-subtle px-1.5 py-0.5 text-[10px] font-medium leading-none text-muted-foreground">
                  Admin
                </span>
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
        </div>

        {/* Actions Menu / Inline Delete Confirm */}
        {confirmDelete ? (
          <div className="flex shrink-0 items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isDeleting}
              onClick={() => setConfirmDelete(false)}
              className="h-7 rounded-full px-2.5 text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={isDeleting}
              onClick={() => void handleDeletePost()}
              className="h-7 rounded-full px-3 text-xs"
            >
              {isDeleting ? (
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              ) : null}
              Delete
            </Button>
          </div>
        ) : hasMenuActions && !isEditing ? (
          <div ref={menuRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Post options"
              aria-expanded={menuOpen}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
            >
              {isPinning || isChangingPrivacy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            {menuOpen ? (
              <div
                role="menu"
                className="popover-enter absolute right-0 z-20 mt-1 w-48 origin-top-right rounded-xl border border-border bg-surface p-1 text-xs shadow-[var(--shadow-popover)]"
              >
                {isOwner ? (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      setIsEditing(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-foreground hover:bg-subtle"
                  >
                    <Pencil className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                    Edit post
                  </button>
                ) : null}

                {canPinPost ? (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void handleTogglePin()}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-foreground hover:bg-subtle"
                  >
                    {post.is_pinned ? (
                      <PinOff className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                    ) : (
                      <Pin className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                    )}
                    {post.is_pinned ? "Unpin post" : "Pin to top"}
                  </button>
                ) : null}

                {post.body.trim().length > 0 ? (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void handleCopyText()}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-foreground hover:bg-subtle"
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                    )}
                    {copied ? "Copied" : "Copy text"}
                  </button>
                ) : null}

                {isOwner ? (
                  <div className="my-1 border-t border-border/70 pt-1">
                    <p className="px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      Privacy
                    </p>
                    {VISIBILITY_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        role="menuitem"
                        onClick={() => void handleQuickPrivacy(opt.value)}
                        className={cn(
                          "flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left hover:bg-subtle",
                          post.visibility === opt.value
                            ? "font-medium text-primary"
                            : "text-foreground",
                        )}
                      >
                        <span>{opt.label}</span>
                        {post.visibility === opt.value ? (
                          <Check className="h-3 w-3" aria-hidden="true" />
                        ) : null}
                      </button>
                    ))}
                  </div>
                ) : null}

                {canDeletePost ? (
                  <div className="mt-1 border-t border-border/70 pt-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setConfirmDelete(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete post
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </header>

      {/* Body + Media OR Inline Edit Form */}
      {isEditing ? (
        <FeedPostEditForm
          post={post}
          onCancel={() => setIsEditing(false)}
          onSaved={(updated) => {
            onPostUpdated(updated);
            setIsEditing(false);
          }}
        />
      ) : (
        <>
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
        </>
      )}

      {/* Reactions + Unreact + Comments Toggle */}
      {!isEditing ? (
        <FeedReactionsBar
          postId={post.id}
          reactions={post.reactions}
          commentCount={post.comments.length}
          commentsOpen={commentsOpen}
          currentUserId={currentUserId}
          currentUserName={currentUserName}
          onToggleComments={() => setCommentsOpen((prev) => !prev)}
          onReactionsUpdated={onReactionsUpdated}
          onError={setActionError}
        />
      ) : null}

      {actionError ? (
        <p role="alert" className="text-xs text-destructive">
          {actionError}
        </p>
      ) : null}

      {commentsOpen && !isEditing ? (
        <FeedCommentsSection
          postId={post.id}
          comments={post.comments}
          currentUserId={currentUserId}
          currentUserName={currentUserName}
          currentUserAvatarUrl={currentUserAvatarUrl}
          isAdmin={isAdmin}
          nowMs={nowMs}
          profileFrom={profileFrom}
          onCommentAdded={onCommentAdded}
          onCommentUpdated={onCommentUpdated}
          onCommentDeleted={onCommentDeleted}
          onError={setActionError}
        />
      ) : null}
    </article>
  );
}
