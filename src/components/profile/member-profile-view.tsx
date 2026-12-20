"use client";

import {
  ArrowLeft,
  CalendarDays,
  Camera,
  Globe2,
  MessageSquare,
  Pencil,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { HoursProgressBar } from "@/components/daily-log/hours-progress-bar";
import {
  FeedPhotoLightbox,
  type FeedLightboxState,
} from "@/components/feed/feed-photo-lightbox";
import { FeedPostCard } from "@/components/feed/feed-post-card";
import { useMemberPresence } from "@/components/presence/use-workspace-presence";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { Button } from "@/components/ui/button";
import { PhotoImage } from "@/components/ui/photo-image";
import { RoleBadge } from "@/components/ui/role-badge";
import { isOjtTrackedUser } from "@/lib/auth/modules";
import { removeCommentAndReplies } from "@/lib/feed/comment-threads";
import { formatPresenceStatusLabel } from "@/lib/presence/workspace-presence";
import type {
  FeedCommentItem,
  FeedMediaItem,
  FeedPostItem,
  FeedReactionSummary,
} from "@/lib/feed/feed-types";
import {
  getProfileBackTarget,
  type ProfileReturnSource,
} from "@/lib/profile/profile-links";
import type { MemberProfilePageData } from "@/lib/profile/profile-queries";
import { toManilaDateParts } from "@/lib/time";
import { formatDayHeading } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";

interface MemberProfileViewProps {
  data: MemberProfilePageData;
  currentUserId: string;
  currentUserName: string;
  isAdmin: boolean;
  viewerCanSeeTimeline?: boolean;
  viewerCanSeeFeed?: boolean;
  initialTab?: "posts" | "docs";
  returnSource?: ProfileReturnSource | null;
  serverNowIso: string;
}

export function MemberProfileView({
  data,
  currentUserId,
  currentUserName,
  isAdmin,
  viewerCanSeeTimeline = true,
  viewerCanSeeFeed = true,
  initialTab = "posts",
  returnSource = null,
  serverNowIso,
}: MemberProfileViewProps) {
  const router = useRouter();
  const { member } = data;
  const isSelf = member.id === currentUserId;
  const memberTracksOjt = isOjtTrackedUser(
    member.role,
    member.enabled_modules,
  );
  const showTimeline = viewerCanSeeTimeline && memberTracksOjt;
  const livePresence = useMemberPresence(isSelf ? null : member.id);
  const backTarget = getProfileBackTarget(returnSource);
  const [activeTab, setActiveTab] = useState<"posts" | "docs">(initialTab);
  const [posts, setPosts] = useState<FeedPostItem[]>(data.posts);
  const [lightboxState, setLightboxState] = useState<FeedLightboxState | null>(
    null,
  );
  const nowMs = Date.parse(serverNowIso);

  function handlePostUpdated(updated: FeedPostItem) {
    setPosts((prev) =>
      prev.map((post) => (post.id === updated.id ? updated : post)),
    );
  }

  function handlePostDeleted(postId: string) {
    setPosts((prev) => prev.filter((post) => post.id !== postId));
  }

  function handleReactionsUpdated(
    postId: string,
    reactions: FeedReactionSummary,
  ) {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId ? { ...post, reactions } : post,
      ),
    );
  }

  function handleCommentAdded(postId: string, comment: FeedCommentItem) {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? { ...post, comments: [...post.comments, comment] }
          : post,
      ),
    );
  }

  function handleCommentUpdated(postId: string, updated: FeedCommentItem) {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? {
              ...post,
              comments: post.comments.map((c) =>
                c.id === updated.id ? updated : c,
              ),
            }
          : post,
      ),
    );
  }

  function handleCommentDeleted(postId: string, commentId: string) {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? {
              ...post,
              comments: removeCommentAndReplies(post.comments, commentId),
            }
          : post,
      ),
    );
  }

  const timelineHref = isSelf
    ? "/?scope=mine"
    : `/?scope=team&member=${encodeURIComponent(member.id)}`;

  function handleHistoryBack() {
    if (
      typeof window !== "undefined" &&
      window.history.length > 1 &&
      (!document.referrer ||
        document.referrer.startsWith(window.location.origin))
    ) {
      router.back();
      return;
    }
    router.push(isSelf ? "/settings" : "/settings?tab=directory");
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5">
      {/* Top Back Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {backTarget ? (
          <Link
            href={backTarget.href}
            className="inline-flex h-9 items-center gap-1.5 rounded-md pr-2 text-xs font-medium text-muted-foreground transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground sm:h-8"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {backTarget.label}
          </Link>
        ) : (
          <button
            type="button"
            onClick={handleHistoryBack}
            className="inline-flex h-9 items-center gap-1.5 rounded-md pr-2 text-xs font-medium text-muted-foreground transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground sm:h-8"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back
          </button>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {livePresence?.area === "world" ? (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="border-emerald-500/35 bg-emerald-500/10 text-emerald-700 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-emerald-500/15 dark:text-emerald-300"
            >
              <Link href="/world">
                <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                Join World
              </Link>
            </Button>
          ) : null}
          {showTimeline ? (
            <Button asChild variant="outline" size="sm">
              <Link href={timelineHref}>
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                Timeline
              </Link>
            </Button>
          ) : null}
          {isSelf ? (
            <Button asChild size="sm">
              <Link href="/settings?tab=profile">
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit profile
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      {/* Profile Hero Card */}
      <section className="space-y-4 rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <SettingsAvatar
            name={member.full_name}
            seed={member.id}
            avatarUrl={member.avatar_url}
            size="xl"
            online={Boolean(livePresence)}
            onlineRingClassName="ring-surface"
          />

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-lg font-semibold tracking-[-0.02em] text-foreground sm:text-xl">
                {member.full_name}
              </h1>
              <RoleBadge role={member.role} />
              {livePresence ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10.5px] font-medium text-emerald-700 dark:text-emerald-300">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                  />
                  {formatPresenceStatusLabel(livePresence)}
                </span>
              ) : null}
              {isSelf ? (
                <span className="rounded-full bg-subtle px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground">
                  You
                </span>
              ) : null}
            </div>

            {member.headline?.trim() ? (
              <p className="text-[13px] font-medium text-foreground/85">
                {member.headline}
              </p>
            ) : null}

            {member.bio?.trim() ? (
              <p className="[overflow-wrap:anywhere] text-xs leading-relaxed text-muted-foreground">
                {member.bio}
              </p>
            ) : null}

            {showTimeline ? (
              <p className="pt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                {member.ojt_start_date
                  ? `Started ${member.ojt_start_date}`
                  : "Start date not set"}
                {data.currentOjtWeek ? ` · OJT Week ${data.currentOjtWeek}` : ""}
              </p>
            ) : null}
          </div>
        </div>

        {/* Compact Metrics */}
        {showTimeline || viewerCanSeeFeed ? (
          <div
            className={cn(
              "grid gap-2 border-t border-border/75 pt-4",
              showTimeline && viewerCanSeeFeed
                ? "grid-cols-3"
                : showTimeline
                  ? "grid-cols-2"
                  : "grid-cols-1",
            )}
          >
            {showTimeline ? (
              <>
                <div className="rounded-xl bg-subtle/55 px-3 py-2.5 text-center">
                  <p className="font-mono text-base font-semibold text-foreground tabular-nums">
                    {data.loggedDaysCount}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Logged days
                  </p>
                </div>
                <div className="rounded-xl bg-subtle/55 px-3 py-2.5 text-center">
                  <p className="font-mono text-base font-semibold text-foreground tabular-nums">
                    {data.approvedDocsCount}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Official docs
                  </p>
                </div>
              </>
            ) : null}
            {viewerCanSeeFeed ? (
              <div className="rounded-xl bg-subtle/55 px-3 py-2.5 text-center">
                <p className="font-mono text-base font-semibold text-foreground tabular-nums">
                  {data.feedPostsCount}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Feed posts
                </p>
              </div>
            ) : null}
          </div>
        ) : null}

        {showTimeline ? (
          <HoursProgressBar
            ownerName={member.full_name}
            progress={data.progress}
            currentOjtWeek={data.currentOjtWeek}
          />
        ) : null}
      </section>

      {/* Segmented Content Tabs */}
      {viewerCanSeeFeed && showTimeline ? (
        <div
          role="tablist"
          aria-label="Profile sections"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
              e.preventDefault();
              setActiveTab((prev) => (prev === "posts" ? "docs" : "posts"));
            }
          }}
          className="grid h-9 grid-cols-2 items-center rounded-xl bg-subtle/80 p-1 sm:inline-grid sm:w-auto sm:min-w-[280px]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "posts"}
            onClick={() => setActiveTab("posts")}
            className={cn(
              "inline-flex h-full items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-[transform,color,background-color] duration-150 active:scale-[0.98]",
              activeTab === "posts"
                ? "seg-active"
                : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
            )}
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            Feed Posts
            <span className="font-mono text-[11px] opacity-80 tabular-nums">
              ({posts.length})
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "docs"}
            onClick={() => setActiveTab("docs")}
            className={cn(
              "inline-flex h-full items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-[transform,color,background-color] duration-150 active:scale-[0.98]",
              activeTab === "docs"
                ? "seg-active"
                : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
            )}
          >
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            Official Docs
            <span className="font-mono text-[11px] opacity-80 tabular-nums">
              ({data.approvedDocsCount})
            </span>
          </button>
        </div>
      ) : null}

      {/* Tab Panel: Feed Posts */}
      {activeTab === "posts" ? (
        <div key="posts" role="tabpanel" className="module-enter">
          {posts.length > 0 ? (
            <div className="space-y-4">
              {posts.map((post) => (
                <FeedPostCard
                  key={post.id}
                  post={post}
                  currentUserId={currentUserId}
                  currentUserName={currentUserName}
                  isAdmin={isAdmin}
                  nowMs={nowMs}
                profileFrom={null}
                onOpenMedia={(media: FeedMediaItem[], index: number) =>
                  setLightboxState({
                    media,
                    index,
                    authorName: post.authorName,
                    createdAt: post.posted_at,
                  })
                }
                onPostUpdated={handlePostUpdated}
                onPostDeleted={handlePostDeleted}
                onReactionsUpdated={handleReactionsUpdated}
                onCommentAdded={handleCommentAdded}
                onCommentUpdated={handleCommentUpdated}
                onCommentDeleted={handleCommentDeleted}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface/50 px-6 py-10 text-center">
            <p className="text-sm font-medium text-foreground">
              No feed posts yet
            </p>
            {isSelf ? (
              <Button asChild size="sm" variant="outline" className="mt-3.5">
                <Link href="/feed">Go to Team Feed</Link>
              </Button>
            ) : null}
          </div>
        )}
        </div>
      ) : null}

      {/* Tab Panel: Official Docs */}
      {activeTab === "docs" ? (
        <div key="docs" role="tabpanel" className="module-enter">
          {data.recentDocs.length > 0 ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
              {data.recentDocs.map((doc) => {
                const { timeHHmm } = toManilaDateParts(doc.captured_at);
                const timeLabel = `${timeHHmm.slice(0, 2)}:${timeHHmm.slice(2, 4)}`;
                const dayHref = isSelf
                  ? `/day/${doc.log_date}`
                  : `/day/${doc.log_date}?scope=team&member=${encodeURIComponent(member.id)}`;

                return (
                  <Link
                    key={doc.id}
                    href={dayHref}
                    className="group flex min-w-0 flex-col text-left transition-transform duration-150 active:scale-[0.985]"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-border/75 bg-subtle transition-colors [@media(hover:hover)_and_(pointer:fine)]:group-hover:border-foreground/30">
                      <PhotoImage
                        photoId={doc.id}
                        src={doc.thumbUrl}
                        alt={doc.caption || `Documentation photo ${doc.log_date}`}
                        loading="lazy"
                        decoding="async"
                      />
                      <span className="pointer-events-none absolute bottom-1.5 left-1.5 rounded bg-zinc-950/78 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white tabular-nums">
                        {formatDayHeading(doc.log_date)} · {timeLabel}
                      </span>
                    </div>
                    {doc.caption ? (
                      <p className="mt-1.5 line-clamp-2 [overflow-wrap:anywhere] px-0.5 text-xs leading-snug text-foreground">
                        {doc.caption}
                      </p>
                    ) : null}
                  </Link>
                );
              })}
            </div>

            {data.approvedDocsCount > data.recentDocs.length ? (
              <div className="flex justify-center pt-1">
                <Button asChild variant="outline" size="sm">
                  <Link href={timelineHref}>
                    View all {data.approvedDocsCount} official docs in Timeline
                  </Link>
                </Button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface/50 px-6 py-10 text-center">
            <p className="text-sm font-medium text-foreground">
              No approved official docs yet
            </p>
          </div>
        )}
        </div>
      ) : null}

      <FeedPhotoLightbox
        state={lightboxState}
        onClose={() => setLightboxState(null)}
        onNavigate={(nextIndex) =>
          setLightboxState((prev) =>
            prev ? { ...prev, index: nextIndex } : null,
          )
        }
      />
    </div>
  );
}
