"use client";

import { ArrowUp, Check, Loader2, Pencil, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent, type KeyboardEvent } from "react";
import {
  formatExactManilaTime,
  formatPostMetaTime,
  getAvatarTone,
  getInitials,
} from "@/components/feed/feed-utils";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import type { FeedCommentItem } from "@/lib/feed/feed-types";
import {
  buildMemberProfileHref,
  type ProfileReturnSource,
} from "@/lib/profile/profile-links";
import { cn } from "@/lib/utils";

const INITIAL_VISIBLE_COMMENTS = 3;

interface FeedCommentsSectionProps {
  postId: string;
  comments: FeedCommentItem[];
  currentUserId: string;
  currentUserName: string;
  isAdmin: boolean;
  nowMs: number;
  profileFrom?: ProfileReturnSource | null;
  onCommentAdded: (postId: string, comment: FeedCommentItem) => void;
  onCommentUpdated: (postId: string, comment: FeedCommentItem) => void;
  onCommentDeleted: (postId: string, commentId: string) => void;
  onError: (message: string) => void;
}

export function FeedCommentsSection({
  postId,
  comments,
  currentUserId,
  currentUserName,
  isAdmin,
  nowMs,
  profileFrom = "feed",
  onCommentAdded,
  onCommentUpdated,
  onCommentDeleted,
  onError,
}: FeedCommentsSectionProps) {
  const [showAllComments, setShowAllComments] = useState(false);
  const [commentDraft, setCommentDraft] = useState("");
  const [isCommenting, setIsCommenting] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(
    null,
  );

  const hiddenCommentsCount =
    !showAllComments && comments.length > INITIAL_VISIBLE_COMMENTS
      ? comments.length - INITIAL_VISIBLE_COMMENTS
      : 0;
  const visibleComments =
    hiddenCommentsCount > 0
      ? comments.slice(-INITIAL_VISIBLE_COMMENTS)
      : comments;

  async function handleAddComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = commentDraft.trim();
    if (!cleaned || isCommenting) return;
    setIsCommenting(true);
    onError("");

    try {
      const response = await fetch(`/api/feed/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: cleaned }),
      });
      const payload = (await response.json()) as {
        comment?: FeedCommentItem;
        error?: string;
      };
      if (!response.ok || !payload.comment) {
        onError(payload.error ?? "Unable to post comment.");
        return;
      }
      setCommentDraft("");
      onCommentAdded(postId, payload.comment);
    } catch {
      onError("Network error while posting comment.");
    } finally {
      setIsCommenting(false);
    }
  }

  function startEdit(comment: FeedCommentItem) {
    setEditingCommentId(comment.id);
    setEditDraft(comment.body);
    onError("");
  }

  function cancelEdit() {
    setEditingCommentId(null);
    setEditDraft("");
  }

  async function handleSaveEdit(commentId: string) {
    const cleaned = editDraft.trim();
    if (!cleaned || isSavingEdit) return;
    setIsSavingEdit(true);
    onError("");

    try {
      const response = await fetch(`/api/feed/comments/${commentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: cleaned }),
      });
      const payload = (await response.json()) as {
        comment?: FeedCommentItem;
        error?: string;
      };
      if (!response.ok || !payload.comment) {
        onError(payload.error ?? "Unable to update comment.");
        return;
      }
      onCommentUpdated(postId, payload.comment);
      cancelEdit();
    } catch {
      onError("Network error while updating comment.");
    } finally {
      setIsSavingEdit(false);
    }
  }

  function handleEditKeyDown(
    event: KeyboardEvent<HTMLInputElement>,
    commentId: string,
  ) {
    if (event.key === "Escape") {
      event.preventDefault();
      cancelEdit();
    } else if (event.key === "Enter") {
      event.preventDefault();
      void handleSaveEdit(commentId);
    }
  }

  async function handleDeleteComment(commentId: string) {
    setDeletingCommentId(commentId);
    onError("");
    try {
      const response = await fetch(`/api/feed/comments/${commentId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        onError(payload.error ?? "Unable to delete comment.");
        return;
      }
      if (editingCommentId === commentId) {
        cancelEdit();
      }
      onCommentDeleted(postId, commentId);
    } catch {
      onError("Network error while deleting comment.");
    } finally {
      setDeletingCommentId(null);
    }
  }

  return (
    <div className="space-y-2.5 border-t border-border/65 pt-3">
      {hiddenCommentsCount > 0 ? (
        <button
          type="button"
          onClick={() => setShowAllComments(true)}
          className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          View {hiddenCommentsCount} earlier comment
          {hiddenCommentsCount === 1 ? "" : "s"}
        </button>
      ) : null}

      {visibleComments.length > 0 ? (
        <div className="space-y-2">
          {visibleComments.map((comment) => {
            const isCommentOwner = comment.user_id === currentUserId;
            const canDeleteComment = isCommentOwner || isAdmin;
            const isEditing = editingCommentId === comment.id;

            return (
              <div key={comment.id} className="group flex items-start gap-2">
                <Link
                  href={buildMemberProfileHref(comment.user_id, {
                    from: profileFrom,
                  })}
                  aria-label={`View ${comment.authorName}'s profile`}
                  className="mt-0.5 shrink-0 rounded-full transition-opacity hover:opacity-85"
                >
                  <SettingsAvatar
                    name={comment.authorName}
                    seed={comment.user_id}
                    avatarUrl={comment.authorAvatarUrl}
                    size="xs"
                  />
                </Link>

                <div className="min-w-0 flex-1 rounded-xl bg-subtle/70 px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
                      <Link
                        href={buildMemberProfileHref(comment.user_id, {
                          from: profileFrom,
                        })}
                        className="truncate text-xs font-semibold text-foreground underline-offset-4 hover:underline"
                      >
                        {comment.authorName}
                      </Link>
                      <time
                        dateTime={comment.created_at}
                        title={
                          comment.edited_at
                            ? `Posted ${formatExactManilaTime(comment.created_at)} · Edited ${formatExactManilaTime(comment.edited_at)}`
                            : formatExactManilaTime(comment.created_at)
                        }
                        className="shrink-0 text-[11px] text-muted-foreground"
                      >
                        {formatPostMetaTime(comment.created_at, nowMs)}
                      </time>
                      {comment.edited_at ? (
                        <span className="text-[10.5px] text-muted-foreground/80">
                          · edited
                        </span>
                      ) : null}
                    </div>

                    {!isEditing && (isCommentOwner || canDeleteComment) ? (
                      <div className="flex shrink-0 items-center gap-0.5 transition-opacity duration-150 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100">
                        {isCommentOwner ? (
                          <button
                            type="button"
                            onClick={() => startEdit(comment)}
                            aria-label="Edit comment"
                            className="inline-flex h-5 w-5 items-center justify-center rounded text-muted-foreground/70 hover:text-foreground"
                          >
                            <Pencil className="h-3 w-3" aria-hidden="true" />
                          </button>
                        ) : null}
                        {canDeleteComment ? (
                          <button
                            type="button"
                            disabled={deletingCommentId === comment.id}
                            onClick={() => void handleDeleteComment(comment.id)}
                            aria-label="Delete comment"
                            className="inline-flex h-5 w-5 items-center justify-center rounded text-muted-foreground/70 hover:text-destructive"
                          >
                            {deletingCommentId === comment.id ? (
                              <Loader2
                                className="h-3 w-3 animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                            )}
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  {isEditing ? (
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <input
                        type="text"
                        autoFocus
                        maxLength={2000}
                        disabled={isSavingEdit}
                        value={editDraft}
                        onChange={(e) => setEditDraft(e.target.value)}
                        onKeyDown={(e) => handleEditKeyDown(e, comment.id)}
                        aria-label="Edit comment text"
                        className="h-8 min-w-0 flex-1 rounded-lg border border-border bg-input px-2.5 text-base text-foreground focus:border-primary focus:outline-none sm:text-[13px]"
                      />
                      <button
                        type="button"
                        disabled={isSavingEdit || editDraft.trim().length === 0}
                        onClick={() => void handleSaveEdit(comment.id)}
                        aria-label="Save comment edit"
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-40"
                      >
                        {isSavingEdit ? (
                          <Loader2
                            className="h-3 w-3 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={isSavingEdit}
                        onClick={cancelEdit}
                        aria-label="Cancel comment edit"
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-subtle hover:text-foreground"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <p className="mt-0.5 whitespace-pre-wrap [overflow-wrap:anywhere] text-[13px] leading-relaxed text-foreground/90">
                      {comment.body}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      <form
        onSubmit={handleAddComment}
        className="flex items-center gap-2 pt-0.5"
      >
        <span
          aria-hidden="true"
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold",
            getAvatarTone(currentUserId),
          )}
        >
          {getInitials(currentUserName)}
        </span>
        <div className="flex flex-1 items-center gap-1 rounded-full border border-border bg-subtle/45 py-1 pr-1 pl-3.5 transition-colors duration-150 focus-within:border-foreground/25 focus-within:bg-canvas">
          <input
            type="text"
            maxLength={2000}
            disabled={isCommenting}
            value={commentDraft}
            onChange={(e) => setCommentDraft(e.target.value)}
            placeholder="Add a comment…"
            aria-label="Write a comment"
            className="min-w-0 flex-1 bg-transparent text-base text-foreground placeholder:text-muted-foreground/75 focus:outline-none sm:text-[13px]"
          />
          <button
            type="submit"
            disabled={isCommenting || commentDraft.trim().length === 0}
            aria-label="Send comment"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-[opacity,transform] duration-150 active:scale-90 disabled:opacity-35"
          >
            {isCommenting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
