"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  FeedCommentBubble,
  FeedCommentComposer,
} from "@/components/feed/feed-comment-bubble";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { groupFeedCommentsIntoThreads } from "@/lib/feed/comment-threads";
import type { FeedCommentItem } from "@/lib/feed/feed-types";
import type { ProfileReturnSource } from "@/lib/profile/profile-links";
import { confirmAction } from "@/lib/ui/confirm";

const INITIAL_VISIBLE_THREADS = 1;

const FB_ELBOW_CLASSES =
  "relative before:pointer-events-none before:absolute before:-left-[20px] before:-top-2 before:h-[20px] before:w-[17px] before:rounded-bl-[10px] before:border-b-[1.5px] before:border-l-[1.5px] before:border-border last:after:pointer-events-none last:after:absolute last:after:-left-[22px] last:after:top-[12px] last:after:-bottom-3 last:after:w-[5px] last:after:bg-surface";

interface ActiveReplyTarget {
  rootCommentId: string;
  targetCommentId: string;
  targetUserId: string;
  targetName: string;
}

interface FeedCommentsSectionProps {
  postId: string;
  comments: FeedCommentItem[];
  currentUserId: string;
  currentUserName: string;
  currentUserAvatarUrl?: string | null;
  isAdmin: boolean;
  nowMs: number;
  profileFrom?: ProfileReturnSource | null;
  mode?: "preview" | "modal";
  onOpenAllComments?: () => void;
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
  currentUserAvatarUrl,
  isAdmin,
  nowMs,
  profileFrom = "feed",
  mode = "preview",
  onOpenAllComments,
  onCommentAdded,
  onCommentUpdated,
  onCommentDeleted,
  onError,
}: FeedCommentsSectionProps) {
  const [showAllThreads, setShowAllThreads] = useState(false);
  const [expandedThreadIds, setExpandedThreadIds] = useState<Set<string>>(() => new Set());
  const [pendingComments, setPendingComments] = useState<FeedCommentItem[]>([]);
  const [replyTarget, setReplyTarget] = useState<ActiveReplyTarget | null>(null);
  const [commentDraft, setCommentDraft] = useState("");
  const [isCommenting, setIsCommenting] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null);
  const composerInputRef = useRef<HTMLInputElement | null>(null);
  const bottomSentinelRef = useRef<HTMLDivElement | null>(null);
  const isModalMode = mode === "modal";

  useEffect(() => {
    if (!isModalMode) return;
    const raf = window.requestAnimationFrame(() => composerInputRef.current?.focus({ preventScroll: true }));
    return () => window.cancelAnimationFrame(raf);
  }, [isModalMode]);

  const pendingIds = useMemo(() => new Set(pendingComments.map((c) => c.id)), [pendingComments]);
  const threads = useMemo(() => groupFeedCommentsIntoThreads([...comments, ...pendingComments]), [comments, pendingComments]);
  const activeReplyTarget = useMemo(() => {
    if (!replyTarget) return null;
    return comments.some((c) => c.id === replyTarget.rootCommentId || c.id === replyTarget.targetCommentId) ? replyTarget : null;
  }, [replyTarget, comments]);
  const hiddenThreadsCount = !isModalMode && !showAllThreads && threads.length > INITIAL_VISIBLE_THREADS ? threads.length - INITIAL_VISIBLE_THREADS : 0;
  const visibleThreads = hiddenThreadsCount > 0 ? threads.slice(-INITIAL_VISIBLE_THREADS) : threads;

  function expandThread(rootCommentId: string) {
    setExpandedThreadIds((prev) => {
      if (prev.has(rootCommentId)) return prev;
      const next = new Set(prev);
      next.add(rootCommentId);
      return next;
    });
  }

  function collapseThread(rootCommentId: string) {
    setExpandedThreadIds((prev) => {
      if (!prev.has(rootCommentId)) return prev;
      const next = new Set(prev);
      next.delete(rootCommentId);
      return next;
    });
  }

  function handleStartReply(comment: FeedCommentItem, rootCommentId: string) {
    setEditingCommentId(null);
    setEditDraft("");
    setReplyTarget({
      rootCommentId,
      targetCommentId: comment.id,
      targetUserId: comment.user_id,
      targetName: comment.authorName,
    });
    onError("");
    window.requestAnimationFrame(() => {
      composerInputRef.current?.focus();
    });
  }

  async function handleAddComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = commentDraft.trim();
    if (!cleaned || isCommenting) return;

    const currentTarget = activeReplyTarget;
    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const optimisticReplyToUserId =
      currentTarget && currentTarget.targetUserId !== currentUserId
        ? currentTarget.targetUserId
        : null;
    const optimisticItem: FeedCommentItem = {
      id: tempId,
      post_id: postId,
      user_id: currentUserId,
      parent_comment_id: currentTarget?.rootCommentId ?? null,
      reply_to_user_id: optimisticReplyToUserId,
      replyToAuthorName: optimisticReplyToUserId
        ? currentTarget?.targetName ?? null
        : null,
      authorName: currentUserName,
      authorAvatarUrl: currentUserAvatarUrl ?? null,
      body: cleaned,
      created_at: new Date().toISOString(),
      edited_at: null,
    };

    setIsCommenting(true);
    onError("");
    setCommentDraft("");
    setReplyTarget(null);
    setPendingComments((prev) => [...prev, optimisticItem]);
    if (currentTarget) {
      expandThread(currentTarget.rootCommentId);
    }
    if (isModalMode) {
      window.requestAnimationFrame(() => {
        bottomSentinelRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
      });
    }

    try {
      const response = await fetch(`/api/feed/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: cleaned,
          parentCommentId: currentTarget?.targetCommentId ?? null,
        }),
      });
      const payload = (await response.json()) as {
        comment?: FeedCommentItem;
        error?: string;
      };
      setPendingComments((prev) => prev.filter((c) => c.id !== tempId));

      if (!response.ok || !payload.comment) {
        setCommentDraft((prev) => (prev.length === 0 ? cleaned : prev));
        if (currentTarget) setReplyTarget(currentTarget);
        onError(payload.error ?? "Unable to post comment.");
        return;
      }

      onCommentAdded(postId, payload.comment);
    } catch {
      setPendingComments((prev) => prev.filter((c) => c.id !== tempId));
      setCommentDraft((prev) => (prev.length === 0 ? cleaned : prev));
      if (currentTarget) setReplyTarget(currentTarget);
      onError("Network error while posting comment.");
    } finally {
      setIsCommenting(false);
    }
  }

  function startEdit(comment: FeedCommentItem) {
    setReplyTarget(null);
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

  function handleComposerKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape" && activeReplyTarget) {
      event.preventDefault();
      setReplyTarget(null);
    }
  }

  async function handleDeleteComment(commentId: string) {
    const hasChildReplies = comments.some(
      (c) => c.parent_comment_id === commentId,
    );
    const confirmed = await confirmAction({
      title: "Delete comment?",
      description: hasChildReplies
        ? "Deleting this comment will also permanently remove its replies."
        : "This comment will be permanently removed.",
      confirmLabel: "Delete",
      tone: "destructive",
    });
    if (!confirmed) return;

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
      if (
        replyTarget &&
        (replyTarget.rootCommentId === commentId ||
          replyTarget.targetCommentId === commentId)
      ) {
        setReplyTarget(null);
      }
      onCommentDeleted(postId, commentId);
    } catch {
      onError("Network error while deleting comment.");
    } finally {
      setDeletingCommentId(null);
    }
  }

  return (
    <div className="space-y-3 border-t border-border/65 pt-3">
      {hiddenThreadsCount > 0 ? (
        <button
          type="button"
          onClick={() => {
            if (onOpenAllComments) {
              onOpenAllComments();
            } else {
              setShowAllThreads(true);
            }
          }}
          className="text-xs font-semibold text-muted-foreground transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
        >
          View all {comments.length} comments
        </button>
      ) : null}

      {visibleThreads.length > 0 ? (
        <div className="space-y-3">
          {visibleThreads.map(({ root, replies }) => {
            const hasReplies = replies.length > 0;
            const isExpanded = expandedThreadIds.has(root.id);
            const latestReply = hasReplies ? replies[replies.length - 1] : null;

            return (
              <div key={root.id} className="relative">
                {hasReplies ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-[30px] bottom-0 left-[11.5px] w-[1.5px] bg-border"
                  />
                ) : null}

                <FeedCommentBubble
                  comment={root}
                  isPending={pendingIds.has(root.id)}
                  currentUserId={currentUserId}
                  isAdmin={isAdmin}
                  nowMs={nowMs}
                  profileFrom={profileFrom}
                  isActiveReplyTarget={activeReplyTarget?.targetCommentId === root.id}
                  isEditing={editingCommentId === root.id}
                  editDraft={editDraft}
                  isSavingEdit={isSavingEdit}
                  isDeleting={deletingCommentId === root.id}
                  onReply={(c) => handleStartReply(c, root.id)}
                  onStartEdit={startEdit}
                  onEditDraftChange={setEditDraft}
                  onEditKeyDown={handleEditKeyDown}
                  onSaveEdit={(id) => void handleSaveEdit(id)}
                  onCancelEdit={cancelEdit}
                  onDelete={(id) => void handleDeleteComment(id)}
                />

                {hasReplies ? (
                  <div className="relative mt-2 ml-[11.5px] space-y-2 pl-[20px]">
                    {!isExpanded && latestReply ? (
                      <div className={FB_ELBOW_CLASSES}>
                        <button
                          type="button"
                          onClick={() => expandThread(root.id)}
                          className="inline-flex min-h-[24px] items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground [touch-action:manipulation]"
                        >
                          <SettingsAvatar
                            name={latestReply.authorName}
                            seed={latestReply.user_id}
                            avatarUrl={latestReply.authorAvatarUrl}
                            size="xs"
                            className="h-5 w-5 text-[9px]"
                          />
                          <span>
                            View {replies.length}{" "}
                            {replies.length === 1 ? "reply" : "replies"}
                          </span>
                        </button>
                      </div>
                    ) : (
                      <>
                        {replies.map((reply) => {
                          const showMention =
                            Boolean(reply.reply_to_user_id) &&
                            Boolean(reply.replyToAuthorName) &&
                            reply.reply_to_user_id !== root.user_id;

                          return (
                            <div key={reply.id} className={FB_ELBOW_CLASSES}>
                              <FeedCommentBubble
                                comment={reply}
                                isReply
                                isPending={pendingIds.has(reply.id)}
                                mentionAuthorName={showMention ? reply.replyToAuthorName : null}
                                currentUserId={currentUserId}
                                isAdmin={isAdmin}
                                nowMs={nowMs}
                                profileFrom={profileFrom}
                                isActiveReplyTarget={activeReplyTarget?.targetCommentId === reply.id}
                                isEditing={editingCommentId === reply.id}
                                editDraft={editDraft}
                                isSavingEdit={isSavingEdit}
                                isDeleting={deletingCommentId === reply.id}
                                onReply={(c) => handleStartReply(c, root.id)}
                                onStartEdit={startEdit}
                                onEditDraftChange={setEditDraft}
                                onEditKeyDown={handleEditKeyDown}
                                onSaveEdit={(id) => void handleSaveEdit(id)}
                                onCancelEdit={cancelEdit}
                                onDelete={(id) => void handleDeleteComment(id)}
                              />
                            </div>
                          );
                        })}

                        <div className={FB_ELBOW_CLASSES}>
                          <button
                            type="button"
                            onClick={() => collapseThread(root.id)}
                            className="inline-flex min-h-[22px] items-center text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground [touch-action:manipulation]"
                          >
                            Hide {replies.length === 1 ? "reply" : "replies"}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}

      <div ref={bottomSentinelRef} aria-hidden="true" />

      {!isModalMode && onOpenAllComments ? (
        <button
          type="button"
          onClick={onOpenAllComments}
          className="flex w-full items-center gap-2 text-left transition-opacity duration-150 active:opacity-80"
        >
          <SettingsAvatar
            name={currentUserName}
            seed={currentUserId}
            avatarUrl={currentUserAvatarUrl}
            size="xs"
            className="h-7 w-7 text-[10px]"
          />
          <span className="flex h-9 flex-1 items-center rounded-full border border-border bg-subtle/45 px-3.5 text-xs text-muted-foreground/80 transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/75 sm:h-8.5 sm:text-[13px]">
            Comment as {currentUserName}…
          </span>
        </button>
      ) : (
        <div
          className={
            isModalMode
              ? "sticky bottom-0 -mx-4 border-t border-border/75 bg-surface px-4 py-3 sm:-mx-5 sm:px-5"
              : undefined
          }
        >
          <FeedCommentComposer
            inputRef={composerInputRef}
            currentUserId={currentUserId}
            currentUserName={currentUserName}
            currentUserAvatarUrl={currentUserAvatarUrl}
            draft={commentDraft}
            isSubmitting={isCommenting}
            replyTargetName={activeReplyTarget?.targetName ?? null}
            placeholder={
              isModalMode ? `Comment as ${currentUserName}…` : undefined
            }
            onDraftChange={setCommentDraft}
            onKeyDown={handleComposerKeyDown}
            onCancelReply={() => setReplyTarget(null)}
            onSubmit={(e) => void handleAddComment(e)}
          />
        </div>
      )}
    </div>
  );
}
