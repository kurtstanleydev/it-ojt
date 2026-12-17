"use client";

import { Check, Copy, Loader2, Lock, MoreHorizontal, Pencil, Pin, PinOff, Shield, Trash2, Users } from "lucide-react";
import type { RefObject } from "react";
import { getVisibilityMeta, VISIBILITY_OPTIONS } from "@/components/feed/feed-utils";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { FeedPostVisibility } from "@/types/database.types";

export function PrivacyBadge({ visibility }: { visibility: FeedPostVisibility }) {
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
        Mentors &amp; Admins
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

interface FeedPostActionsMenuProps {
  menuRef: RefObject<HTMLDivElement | null>;
  menuOpen: boolean;
  confirmDelete: boolean;
  isEditing: boolean;
  isDeleting: boolean;
  isPinning: boolean;
  isChangingPrivacy: boolean;
  copied: boolean;
  isOwner: boolean;
  canPinPost: boolean;
  canDeletePost: boolean;
  hasBody: boolean;
  isPinned: boolean;
  visibility: FeedPostVisibility;
  onToggleMenu: () => void;
  onStartEdit: () => void;
  onTogglePin: () => void;
  onCopyText: () => void;
  onQuickPrivacy: (nextVisibility: FeedPostVisibility) => void;
  onRequestDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
}

export function FeedPostActionsMenu({
  menuRef,
  menuOpen,
  confirmDelete,
  isEditing,
  isDeleting,
  isPinning,
  isChangingPrivacy,
  copied,
  isOwner,
  canPinPost,
  canDeletePost,
  hasBody,
  isPinned,
  visibility,
  onToggleMenu,
  onStartEdit,
  onTogglePin,
  onCopyText,
  onQuickPrivacy,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
}: FeedPostActionsMenuProps) {
  const hasMenuActions = isOwner || canPinPost || canDeletePost || hasBody;

  if (confirmDelete) {
    return (
      <div className="flex shrink-0 items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isDeleting}
          onClick={onCancelDelete}
          className="h-7 rounded-full px-2.5 text-xs"
        >
          Cancel
        </Button>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          disabled={isDeleting}
          onClick={onConfirmDelete}
          className="h-7 rounded-full px-3 text-xs"
        >
          {isDeleting ? (
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
          ) : null}
          Delete
        </Button>
      </div>
    );
  }

  if (!hasMenuActions || isEditing) {
    return null;
  }

  return (
    <div ref={menuRef} className="relative shrink-0">
      <button
        type="button"
        onClick={onToggleMenu}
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
              onClick={onStartEdit}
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
              onClick={onTogglePin}
              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-foreground hover:bg-subtle"
            >
              {isPinned ? (
                <PinOff className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              ) : (
                <Pin className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              )}
              {isPinned ? "Unpin post" : "Pin to top"}
            </button>
          ) : null}

          {hasBody ? (
            <button
              type="button"
              role="menuitem"
              onClick={onCopyText}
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
                  onClick={() => onQuickPrivacy(opt.value)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left hover:bg-subtle",
                    visibility === opt.value
                      ? "font-medium text-primary"
                      : "text-foreground",
                  )}
                >
                  <span>{opt.label}</span>
                  {visibility === opt.value ? (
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
                onClick={onRequestDelete}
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
  );
}
