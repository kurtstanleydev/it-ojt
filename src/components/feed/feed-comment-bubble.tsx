"use client";

import { ArrowUp, Check, Loader2, X } from "lucide-react";
import Link from "next/link";
import type { FormEvent, KeyboardEvent, RefObject } from "react";
import {
  formatExactManilaTime,
  formatRelativeManilaTime,
} from "@/components/feed/feed-utils";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { getReplyFirstName } from "@/lib/feed/comment-threads";
import type { FeedCommentItem } from "@/lib/feed/feed-types";
import {
  buildMemberProfileHref,
  type ProfileReturnSource,
} from "@/lib/profile/profile-links";
import { cn } from "@/lib/utils";

interface FeedCommentBubbleProps {
  comment: FeedCommentItem;
  isReply?: boolean;
  isPending?: boolean;
  mentionAuthorName?: string | null;
  currentUserId: string;
  isAdmin: boolean;
  nowMs: number;
  profileFrom?: ProfileReturnSource | null;
  isActiveReplyTarget: boolean;
  isEditing: boolean;
  editDraft: string;
  isSavingEdit: boolean;
  isDeleting: boolean;
  onReply: (comment: FeedCommentItem) => void;
  onStartEdit: (comment: FeedCommentItem) => void;
  onEditDraftChange: (value: string) => void;
  onEditKeyDown: (
    event: KeyboardEvent<HTMLInputElement>,
    commentId: string,
  ) => void;
  onSaveEdit: (commentId: string) => void;
  onCancelEdit: () => void;
  onDelete: (commentId: string) => void;
}

export function FeedCommentBubble({
  comment,
  isReply = false,
  isPending = false,
  mentionAuthorName = null,
  currentUserId,
  isAdmin,
  nowMs,
  profileFrom = "feed",
  isActiveReplyTarget,
  isEditing,
  editDraft,
  isSavingEdit,
  isDeleting,
  onReply,
  onStartEdit,
  onEditDraftChange,
  onEditKeyDown,
  onSaveEdit,
  onCancelEdit,
  onDelete,
}: FeedCommentBubbleProps) {
  const isCommentOwner = comment.user_id === currentUserId;
  const canDeleteComment = isCommentOwner || isAdmin;
  const timeTitle = comment.edited_at
    ? `Posted ${formatExactManilaTime(comment.created_at)} · Edited ${formatExactManilaTime(comment.edited_at)}`
    : formatExactManilaTime(comment.created_at);

  return (
    <div className={cn("flex items-start gap-2", isPending && "opacity-70")}>
      <Link
        href={buildMemberProfileHref(comment.user_id, { from: profileFrom })}
        aria-label={`View ${comment.authorName}'s profile`}
        className="mt-0.5 shrink-0 rounded-full transition-opacity hover:opacity-85"
      >
        <SettingsAvatar
          name={comment.authorName}
          seed={comment.user_id}
          avatarUrl={comment.authorAvatarUrl}
          size="xs"
          className={isReply ? "h-5 w-5 text-[9px]" : undefined}
        />
      </Link>

      <div className="min-w-0 flex-1">
        <div
          className={cn(
            "inline-block max-w-full rounded-2xl bg-subtle/75 px-3 py-1.5",
            isEditing && "block w-full",
          )}
        >
          <Link
            href={buildMemberProfileHref(comment.user_id, {
              from: profileFrom,
            })}
            className="block truncate text-[12px] font-semibold leading-snug text-foreground underline-offset-4 hover:underline"
          >
            {comment.authorName}
          </Link>

          {isEditing ? (
            <div className="mt-1.5 flex items-center gap-1.5 pb-0.5">
              <input
                type="text"
                autoFocus
                maxLength={2000}
                disabled={isSavingEdit}
                value={editDraft}
                onChange={(e) => onEditDraftChange(e.target.value)}
                onKeyDown={(e) => onEditKeyDown(e, comment.id)}
                aria-label="Edit comment text"
                className="h-8 min-w-0 flex-1 rounded-lg border border-border bg-input px-2.5 text-base text-foreground focus:border-primary focus:outline-none sm:text-[13px]"
              />
              <button
                type="button"
                disabled={isSavingEdit || editDraft.trim().length === 0}
                onClick={() => onSaveEdit(comment.id)}
                aria-label="Save comment edit"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-40"
              >
                {isSavingEdit ? (
                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                disabled={isSavingEdit}
                onClick={onCancelEdit}
                aria-label="Cancel comment edit"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-subtle hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <p className="mt-0.5 whitespace-pre-wrap [overflow-wrap:anywhere] text-[13px] leading-[1.45] text-foreground/90">
              {mentionAuthorName ? (
                <span className="mr-1 font-semibold text-primary">
                  @{getReplyFirstName(mentionAuthorName)}
                </span>
              ) : null}
              {comment.body}
            </p>
          )}
        </div>

        {!isEditing ? (
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 pl-2.5 text-[11px] text-muted-foreground">
            {isPending ? (
              <span>Sending…</span>
            ) : (
              <>
                <time dateTime={comment.created_at} title={timeTitle}>
                  {formatRelativeManilaTime(comment.created_at, nowMs)}
                </time>
                {comment.edited_at ? (
                  <span className="text-muted-foreground/80">Edited</span>
                ) : null}
                <button
                  type="button"
                  onClick={() => onReply(comment)}
                  className={cn(
                    "font-semibold transition-colors [touch-action:manipulation]",
                    isActiveReplyTarget
                      ? "text-primary"
                      : "hover:text-foreground",
                  )}
                >
                  Reply
                </button>
                {isCommentOwner ? (
                  <button
                    type="button"
                    onClick={() => onStartEdit(comment)}
                    className="font-medium transition-colors hover:text-foreground [touch-action:manipulation]"
                  >
                    Edit
                  </button>
                ) : null}
                {canDeleteComment ? (
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => onDelete(comment.id)}
                    className="inline-flex items-center gap-1 font-medium transition-colors hover:text-destructive disabled:opacity-50 [touch-action:manipulation]"
                  >
                    {isDeleting ? (
                      <Loader2
                        className="h-2.5 w-2.5 animate-spin"
                        aria-hidden="true"
                      />
                    ) : null}
                    Delete
                  </button>
                ) : null}
              </>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

interface FeedCommentComposerProps {
  inputRef: RefObject<HTMLInputElement | null>;
  currentUserId: string;
  currentUserName: string;
  currentUserAvatarUrl?: string | null;
  draft: string;
  isSubmitting: boolean;
  replyTargetName: string | null;
  placeholder?: string;
  onDraftChange: (value: string) => void;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  onCancelReply: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function FeedCommentComposer({
  inputRef,
  currentUserId,
  currentUserName,
  currentUserAvatarUrl,
  draft,
  isSubmitting,
  replyTargetName,
  placeholder,
  onDraftChange,
  onKeyDown,
  onCancelReply,
  onSubmit,
}: FeedCommentComposerProps) {
  return (
    <div className="space-y-1.5 pt-0.5">
      {replyTargetName ? (
        <div className="ml-8 flex items-center justify-between gap-2 rounded-lg border border-primary/25 bg-accent-soft/75 px-2.5 py-1 text-[11.5px] text-muted-foreground">
          <span className="truncate">
            Replying to{" "}
            <strong className="font-semibold text-primary">
              {replyTargetName}
            </strong>
          </span>
          <button
            type="button"
            onClick={onCancelReply}
            aria-label="Cancel reply"
            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <form onSubmit={onSubmit} className="flex items-center gap-2">
        <SettingsAvatar
          name={currentUserName}
          seed={currentUserId}
          avatarUrl={currentUserAvatarUrl}
          size="xs"
          className="h-7 w-7 text-[10px]"
        />
        <div
          className={cn(
            "flex flex-1 items-center gap-1 rounded-full border bg-subtle/45 py-1 pr-1 pl-3.5 transition-colors duration-150 focus-within:bg-canvas",
            replyTargetName
              ? "border-primary/45 focus-within:border-primary"
              : "border-border focus-within:border-foreground/25",
          )}
        >
          <input
            ref={inputRef}
            type="text"
            maxLength={2000}
            disabled={isSubmitting}
            value={draft}
            onChange={(e) => onDraftChange(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={
              replyTargetName
                ? `Reply to ${getReplyFirstName(replyTargetName)}…`
                : (placeholder ?? "Add a comment…")
            }
            aria-label={
              replyTargetName
                ? `Reply to ${replyTargetName}`
                : "Write a comment"
            }
            className="min-w-0 flex-1 bg-transparent text-base text-foreground placeholder:text-muted-foreground/75 focus:outline-none sm:text-[13px]"
          />
          <button
            type="submit"
            disabled={isSubmitting || draft.trim().length === 0}
            aria-label={replyTargetName ? "Send reply" : "Send comment"}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-[opacity,transform] duration-150 active:scale-90 disabled:opacity-35"
          >
            {isSubmitting ? (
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
