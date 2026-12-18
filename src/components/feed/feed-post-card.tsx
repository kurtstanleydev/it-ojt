"use client";

import { Globe2, Pin } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FeedCommentsSection } from "@/components/feed/feed-comments-section";
import { FeedMediaGrid } from "@/components/feed/feed-media-grid";
import { FeedPostModal } from "@/components/feed/feed-post-modal";
import {
  FeedPostActionsMenu,
  PrivacyBadge,
} from "@/components/feed/feed-post-actions-menu";
import { FeedPostEditForm } from "@/components/feed/feed-post-edit-form";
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
import { toast } from "@/lib/ui/toast";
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
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [actionError, setActionError] = useState("");
  const menuRef = useRef<HTMLDivElement | null>(null);
  const authorPresence = useMemberPresence(post.user_id);

  const isOwner = post.user_id === currentUserId;
  const canDeletePost = isOwner || (isAdmin && post.visibility !== "only_me");
  const canPinPost = isAdmin && post.visibility !== "only_me";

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
      toast.info("Post deleted", { id: "feed-post-action" });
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
      toast.success(payload.post.is_pinned ? "Post pinned" : "Post unpinned", {
        id: "feed-post-action",
      });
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
      toast.success("Post visibility updated", { id: "feed-post-action" });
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
      toast.success("Post text copied", { id: "feed-post-copy" });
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
              online={Boolean(authorPresence)}
              onlineRingClassName="ring-surface"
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
              <RoleBadge role={post.authorRole} size="xs" hideForMember />
              {authorPresence?.area === "world" ? (
                <Link
                  href="/world"
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/12 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-emerald-700 transition-colors hover:bg-emerald-500/20 dark:text-emerald-300"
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
        </div>

        <FeedPostActionsMenu
          menuRef={menuRef}
          menuOpen={menuOpen}
          confirmDelete={confirmDelete}
          isEditing={isEditing}
          isDeleting={isDeleting}
          isPinning={isPinning}
          isChangingPrivacy={isChangingPrivacy}
          copied={copied}
          isOwner={isOwner}
          canPinPost={canPinPost}
          canDeletePost={canDeletePost}
          hasBody={post.body.trim().length > 0}
          isPinned={post.is_pinned}
          visibility={post.visibility}
          onToggleMenu={() => setMenuOpen((prev) => !prev)}
          onStartEdit={() => {
            setMenuOpen(false);
            setIsEditing(true);
          }}
          onTogglePin={() => void handleTogglePin()}
          onCopyText={() => void handleCopyText()}
          onQuickPrivacy={(next) => void handleQuickPrivacy(next)}
          onRequestDelete={() => {
            setMenuOpen(false);
            setConfirmDelete(true);
          }}
          onCancelDelete={() => setConfirmDelete(false)}
          onConfirmDelete={() => void handleDeletePost()}
        />
      </header>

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

      {!isEditing ? (
        <FeedReactionsBar
          postId={post.id}
          reactions={post.reactions}
          commentCount={post.comments.length}
          commentsOpen={postModalOpen}
          currentUserId={currentUserId}
          currentUserName={currentUserName}
          onToggleComments={() => setPostModalOpen(true)}
          onReactionsUpdated={onReactionsUpdated}
          onError={setActionError}
        />
      ) : null}

      {actionError ? (
        <p role="alert" className="text-xs text-destructive">
          {actionError}
        </p>
      ) : null}

      {post.comments.length > 0 && !isEditing ? (
        <FeedCommentsSection
          postId={post.id}
          comments={post.comments}
          currentUserId={currentUserId}
          currentUserName={currentUserName}
          currentUserAvatarUrl={currentUserAvatarUrl}
          isAdmin={isAdmin}
          nowMs={nowMs}
          profileFrom={profileFrom}
          mode="preview"
          onOpenAllComments={() => setPostModalOpen(true)}
          onCommentAdded={onCommentAdded}
          onCommentUpdated={onCommentUpdated}
          onCommentDeleted={onCommentDeleted}
          onError={setActionError}
        />
      ) : null}

      {postModalOpen && !isEditing ? (
        <FeedPostModal
          post={post}
          currentUserId={currentUserId}
          currentUserName={currentUserName}
          currentUserAvatarUrl={currentUserAvatarUrl}
          isAdmin={isAdmin}
          nowMs={nowMs}
          profileFrom={profileFrom}
          onClose={() => setPostModalOpen(false)}
          onOpenMedia={onOpenMedia}
          onReactionsUpdated={onReactionsUpdated}
          onCommentAdded={onCommentAdded}
          onCommentUpdated={onCommentUpdated}
          onCommentDeleted={onCommentDeleted}
        />
      ) : null}
    </article>
  );
}
