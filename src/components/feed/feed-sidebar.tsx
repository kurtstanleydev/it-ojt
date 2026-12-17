"use client";

import { ArrowUpRight, Globe2, Lock, Shield, Users, X } from "lucide-react";
import Link from "next/link";
import { VISIBILITY_OPTIONS } from "@/components/feed/feed-utils";
import { useWorkspacePresenceSnapshot } from "@/components/presence/use-workspace-presence";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { PhotoImage } from "@/components/ui/photo-image";
import type {
  FeedContributorSummary,
  FeedRecentPhotoItem,
} from "@/lib/feed/feed-types";
import { buildMemberProfileHref } from "@/lib/profile/profile-links";
import { cn } from "@/lib/utils";
import type { FeedPostVisibility } from "@/types/database.types";

interface FeedSidebarProps {
  totalPosts: number;
  privatePosts: number;
  totalPhotos: number;
  contributors: FeedContributorSummary[];
  recentPhotos: FeedRecentPhotoItem[];
  selectedAuthorId: string | null;
  onSelectAuthor: (authorId: string | null) => void;
  onOpenRecentPhoto: (photo: FeedRecentPhotoItem) => void;
}

function VisibilityGlyph({ visibility }: { visibility: FeedPostVisibility }) {
  if (visibility === "only_me") {
    return <Lock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />;
  }
  if (visibility === "admins") {
    return <Shield className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />;
  }
  return <Users className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />;
}

export function FeedSidebar({
  totalPosts,
  privatePosts,
  totalPhotos,
  contributors,
  recentPhotos,
  selectedAuthorId,
  onSelectAuthor,
  onOpenRecentPhoto,
}: FeedSidebarProps) {
  const { onlineById, peers } = useWorkspacePresenceSnapshot();
  return (
    <aside
      aria-label="Feed overview and filters"
      className="hidden space-y-4 lg:sticky lg:top-0 lg:block"
    >
      {/* Activity Snapshot */}
      <section className="rounded-xl border border-border bg-surface p-3.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
          Feed Snapshot
        </p>
        <div className="mt-2.5 grid grid-cols-3 divide-x divide-border">
          <div className="pr-2">
            <p className="font-mono text-base font-semibold tabular-nums text-foreground">
              {totalPosts}
            </p>
            <p className="text-[11px] text-muted-foreground">Posts</p>
          </div>
          <div className="px-2.5">
            <p className="font-mono text-base font-semibold tabular-nums text-foreground">
              {totalPhotos}
            </p>
            <p className="text-[11px] text-muted-foreground">Photos</p>
          </div>
          <div className="pl-2.5">
            <p className="font-mono text-base font-semibold tabular-nums text-foreground">
              {privatePosts}
            </p>
            <p className="text-[11px] text-muted-foreground">Private</p>
          </div>
        </div>
      </section>

      {/* Teammates / Contributors Filter */}
      <section className="rounded-xl border border-border bg-surface p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
              Teammates
            </p>
            {peers.length > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-emerald-700 tabular-nums dark:text-emerald-300">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                />
                {peers.length}
              </span>
            ) : null}
          </div>
          {selectedAuthorId ? (
            <button
              type="button"
              onClick={() => onSelectAuthor(null)}
              className="inline-flex items-center gap-0.5 text-[11px] font-medium text-primary hover:underline"
            >
              <X className="h-3 w-3" aria-hidden="true" />
              Clear
            </button>
          ) : null}
        </div>
        <div className="mt-2 max-h-60 space-y-0.5 overflow-y-auto">
          {contributors.map((member) => {
            const active = selectedAuthorId === member.id;
            const livePeer = onlineById.get(member.id);
            const isOnline = Boolean(livePeer);
            const inWorld = livePeer?.area === "world";
            return (
              <div
                key={member.id}
                className={cn(
                  "group flex items-center gap-1 rounded-lg transition-colors duration-120",
                  active
                    ? "bg-accent-soft text-primary"
                    : "text-foreground hover:bg-subtle",
                )}
              >
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectAuthor(active ? null : member.id)}
                  className="flex min-w-0 flex-1 items-center justify-between gap-2 px-2 py-1.5 text-left"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <SettingsAvatar
                      name={member.fullName}
                      seed={member.id}
                      avatarUrl={member.avatarUrl}
                      size="xs"
                      online={isOnline}
                      onlineRingClassName="ring-surface"
                    />
                    <span className="truncate text-xs font-medium">
                      {member.fullName}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                    {member.postCount}
                  </span>
                </button>
                {inWorld ? (
                  <Link
                    href="/world"
                    title={`${member.fullName} is in OJT World`}
                    aria-label={`Join ${member.fullName} in OJT World`}
                    className="inline-flex h-6 shrink-0 items-center gap-0.5 rounded-full bg-emerald-500/12 px-1.5 text-[10px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-500/20 dark:text-emerald-300"
                  >
                    <Globe2 className="h-2.5 w-2.5" aria-hidden="true" />
                    World
                  </Link>
                ) : null}
                <Link
                  href={buildMemberProfileHref(member.id, { from: "feed" })}
                  aria-label={`View ${member.fullName}'s profile`}
                  title={`View ${member.fullName}'s profile`}
                  className="mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Feed Photos Mosaic */}
      {recentPhotos.length > 0 ? (
        <section className="rounded-xl border border-border bg-surface p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
            Recent Photos
          </p>
          <div className="mt-2.5 grid grid-cols-3 gap-1.5">
            {recentPhotos.slice(0, 9).map((photo) => (
              <button
                key={photo.mediaId}
                type="button"
                onClick={() => onOpenRecentPhoto(photo)}
                title={`${photo.authorName}`}
                className="relative aspect-square overflow-hidden rounded-md bg-subtle ring-1 ring-inset ring-black/6 transition-opacity duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:ring-white/10"
              >
                <PhotoImage
                  photoId={photo.mediaId}
                  mediaSource="feed"
                  src={photo.thumbUrl ?? photo.fullUrl}
                  alt={`Recent feed photo by ${photo.authorName}`}
                  loading="lazy"
                  decoding="async"
                  fallbackLabel="Photo"
                />
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {/* Privacy Levels Guide */}
      <section className="rounded-xl border border-border bg-surface p-3.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
          Privacy Levels
        </p>
        <ul className="mt-2.5 space-y-2 text-xs">
          {VISIBILITY_OPTIONS.map((opt) => (
            <li key={opt.value} className="flex items-start gap-2">
              <span className="mt-0.5">
                <VisibilityGlyph visibility={opt.value} />
              </span>
              <div className="min-w-0">
                <p className="font-medium leading-tight text-foreground">
                  {opt.label}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                  {opt.description}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}
