"use client";

import { Loader2, MessageSquareText, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { FeedComposer } from "@/components/feed/feed-composer";
import {
  FeedFilterBar,
  type FeedFilterTab,
} from "@/components/feed/feed-filter-bar";
import { FeedMobileComposerBar } from "@/components/feed/feed-mobile-composer-bar";
import { FeedOnlineStrip } from "@/components/feed/feed-online-strip";
import {
  FeedPhotoLightbox,
  type FeedLightboxState,
} from "@/components/feed/feed-photo-lightbox";
import { FeedPostCard } from "@/components/feed/feed-post-card";
import { FeedSidebar } from "@/components/feed/feed-sidebar";
import {
  applyPostCreatedDelta,
  applyPostDeletedDelta,
  applyPostUpdatedDelta,
  computeDerivedFeedSidebar,
  createEmptySidebarDeltas,
  sortFeedPosts,
  type FeedSidebarMutationDeltas,
} from "@/components/feed/feed-utils";
import { Button } from "@/components/ui/button";
import { removeCommentAndReplies } from "@/lib/feed/comment-threads";
import { toast } from "@/lib/ui/toast";
import type {
  FeedCommentItem,
  FeedPostItem,
  FeedReactionSummary,
  FeedRecentPhotoItem,
  FeedSidebarData,
} from "@/lib/feed/feed-types";

interface TeamFeedClientProps {
  initialPosts: FeedPostItem[];
  initialNextCursor: string | null;
  initialSidebar?: FeedSidebarData;
  currentUserId: string;
  currentUserName: string;
  currentUserAvatarUrl?: string | null;
  isAdmin: boolean;
  canViewStaffPosts?: boolean;
  serverNowIso: string;
}

export function TeamFeedClient({
  initialPosts,
  initialNextCursor,
  initialSidebar,
  currentUserId,
  currentUserName,
  currentUserAvatarUrl,
  isAdmin,
  canViewStaffPosts = isAdmin,
  serverNowIso,
}: TeamFeedClientProps) {
  const [posts, setPosts] = useState<FeedPostItem[]>(() =>
    sortFeedPosts(initialPosts),
  );
  const [nextCursor, setNextCursor] = useState<string | null>(
    initialNextCursor,
  );
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FeedFilterTab>("all");
  const [selectedAuthorId, setSelectedAuthorId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [lightboxState, setLightboxState] =
    useState<FeedLightboxState | null>(null);
  const [sidebarDeltas, setSidebarDeltas] = useState<FeedSidebarMutationDeltas>(
    createEmptySidebarDeltas,
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.parse(serverNowIso));

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) setNowMs(Date.now());
    }, 60_000);
    function handleVisibility() {
      if (!document.hidden) setNowMs(Date.now());
    }
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const filterTabs: ReadonlyArray<{ id: FeedFilterTab; label: string }> = [
    { id: "all", label: "All" },
    { id: "mine", label: "My posts" },
    { id: "only_me", label: "Only me" },
    ...(canViewStaffPosts
      ? [{ id: "admins" as const, label: "Mentors & Admins" }]
      : []),
    { id: "photos", label: "Photos" },
  ];

  const visiblePosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (activeFilter === "mine" && post.user_id !== currentUserId) return false;
      if (activeFilter === "only_me" && post.visibility !== "only_me") return false;
      if (activeFilter === "admins" && post.visibility !== "admins") return false;
      if (activeFilter === "photos" && post.media.length === 0) return false;
      if (selectedAuthorId && post.user_id !== selectedAuthorId) return false;
      if (q) {
        const hay = [
          post.authorName,
          post.body,
          ...post.comments.map((c) => `${c.authorName} ${c.body}`),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [posts, activeFilter, selectedAuthorId, searchQuery, currentUserId]);

  const derivedSidebar = useMemo(
    () =>
      computeDerivedFeedSidebar(
        posts,
        initialPosts,
        initialSidebar,
        sidebarDeltas,
      ),
    [posts, initialPosts, initialSidebar, sidebarDeltas],
  );

  const selectedAuthorName = selectedAuthorId
    ? (derivedSidebar.contributors.find((c) => c.id === selectedAuthorId)
        ?.fullName ?? "Teammate")
    : null;

  async function handleLoadMore() {
    if (!nextCursor || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const response = await fetch(
        `/api/feed?cursor=${encodeURIComponent(nextCursor)}`,
      );
      if (!response.ok) {
        toast.error("Unable to load older posts. Please try again.", {
          id: "feed-load-more",
        });
        return;
      }
      const payload = (await response.json()) as {
        posts?: FeedPostItem[];
        nextCursor?: string | null;
      };
      if (payload.posts && payload.posts.length > 0) {
        setPosts((prev) => {
          const existing = new Set(prev.map((p) => p.id));
          const merged = payload.posts!.filter((p) => !existing.has(p.id));
          return sortFeedPosts([...prev, ...merged]);
        });
      }
      setNextCursor(payload.nextCursor ?? null);
    } catch {
      toast.error("Network error while loading older posts.", {
        id: "feed-load-more",
      });
    } finally {
      setIsLoadingMore(false);
    }
  }

  function handlePostCreated(post: FeedPostItem) {
    setNowMs(Date.now());
    const withAvatar: FeedPostItem =
      post.authorAvatarUrl !== undefined
        ? post
        : { ...post, authorAvatarUrl: currentUserAvatarUrl ?? null };
    setPosts((prev) => sortFeedPosts([withAvatar, ...prev]));
    setSidebarDeltas((prev) => applyPostCreatedDelta(prev, withAvatar));
  }

  function handlePostUpdated(updated: FeedPostItem) {
    setNowMs(Date.now());
    const previous = posts.find((p) => p.id === updated.id);
    setPosts((prev) =>
      sortFeedPosts(prev.map((p) => (p.id === updated.id ? updated : p))),
    );
    if (previous) {
      setSidebarDeltas((prev) => applyPostUpdatedDelta(prev, previous, updated));
    }
  }

  function handlePostDeleted(postId: string) {
    const target = posts.find((p) => p.id === postId);
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    if (target) {
      setSidebarDeltas((prev) => applyPostDeletedDelta(prev, target));
    }
  }

  function handleReactionsUpdated(
    postId: string,
    reactions: FeedReactionSummary,
  ) {
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, reactions } : p)),
    );
  }

  function handleCommentAdded(postId: string, comment: FeedCommentItem) {
    setNowMs(Date.now());
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, comments: [...p.comments, comment] } : p,
      ),
    );
  }

  function handleCommentUpdated(postId: string, updated: FeedCommentItem) {
    setNowMs(Date.now());
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: p.comments.map((c) =>
                c.id === updated.id ? updated : c,
              ),
            }
          : p,
      ),
    );
  }

  function handleCommentDeleted(postId: string, commentId: string) {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, comments: removeCommentAndReplies(p.comments, commentId) }
          : p,
      ),
    );
  }

  function handleOpenRecentPhoto(photo: FeedRecentPhotoItem) {
    const parentPost = posts.find((p) => p.id === photo.postId);
    if (parentPost && parentPost.media.length > 0) {
      const idx = Math.max(
        0,
        parentPost.media.findIndex((m) => m.id === photo.mediaId),
      );
      setLightboxState({
        media: parentPost.media,
        index: idx,
        authorName: parentPost.authorName,
        createdAt: parentPost.posted_at,
      });
      return;
    }
    setLightboxState({
      media: [
        {
          id: photo.mediaId,
          width: null,
          height: null,
          size_bytes: 0,
          sort_order: 0,
          thumbUrl: photo.thumbUrl,
          fullUrl: photo.fullUrl,
        },
      ],
      index: 0,
      authorName: photo.authorName,
      createdAt: photo.postedAt,
    });
  }

  const hasActiveFilter =
    activeFilter !== "all" ||
    selectedAuthorId !== null ||
    searchQuery.trim().length > 0;

  return (
    <div className="w-full space-y-3 sm:space-y-4">
      {/* Desktop Header Bar (mobile skips redundant page title so feed starts immediately) */}
      <header className="hidden items-center justify-between gap-3 border-b border-border pb-3.5 sm:flex">
        <h1 className="text-[20px] font-semibold tracking-[-0.025em] text-foreground">
          Team Feed
        </h1>

        <div className="relative w-64 lg:w-72">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search posts & comments…"
            aria-label="Search feed posts"
            className="h-8 w-full rounded-full border border-border bg-subtle/50 pr-8 pl-8.5 text-xs text-foreground placeholder:text-muted-foreground/75 transition-colors focus:border-foreground/25 focus:bg-canvas focus:outline-none"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </header>

      {/* Full-Width Desktop 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-6 xl:grid-cols-[minmax(0,1fr)_360px] xl:gap-8">
        {/* Main Feed Column */}
        <div className="min-w-0 space-y-3 sm:space-y-4">
          <FeedOnlineStrip />

          {/* Mobile Slim Composer Trigger Bar (opens composer bottom sheet) */}
          <FeedMobileComposerBar
            currentUserId={currentUserId}
            currentUserName={currentUserName}
            currentUserAvatarUrl={currentUserAvatarUrl}
            serverNowIso={serverNowIso}
            onPostCreated={handlePostCreated}
          />

          {/* Desktop Inline Composer */}
          <div data-tour="feed-composer" className="hidden sm:block">
            <FeedComposer
              currentUserId={currentUserId}
              currentUserName={currentUserName}
              currentUserAvatarUrl={currentUserAvatarUrl}
              serverNowIso={serverNowIso}
              onPostCreated={handlePostCreated}
            />
          </div>

          {/* Horizontal Scroll Filter Rail + Mobile Search Trigger */}
          <FeedFilterBar
            tabs={filterTabs}
            activeFilter={activeFilter}
            onSelectFilter={setActiveFilter}
            contributors={derivedSidebar.contributors}
            selectedAuthorId={selectedAuthorId}
            selectedAuthorName={selectedAuthorName}
            onSelectAuthor={setSelectedAuthorId}
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            mobileSearchOpen={mobileSearchOpen}
            onToggleMobileSearch={() => {
              if (mobileSearchOpen) {
                setSearchQuery("");
                setMobileSearchOpen(false);
              } else {
                setMobileSearchOpen(true);
              }
            }}
            hasActiveFilter={hasActiveFilter}
            onReset={() => {
              setActiveFilter("all");
              setSelectedAuthorId(null);
              setSearchQuery("");
              setMobileSearchOpen(false);
            }}
          />

          {visiblePosts.length === 0 ? (
            <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-surface/50 px-5 py-10 text-center sm:py-14">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-subtle text-muted-foreground"
              >
                <MessageSquareText className="h-4.5 w-4.5" />
              </span>
              <p className="mt-3 text-sm font-medium text-foreground">
                {hasActiveFilter ? "No matching posts" : "No posts yet"}
              </p>
              {hasActiveFilter ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setActiveFilter("all");
                    setSelectedAuthorId(null);
                    setSearchQuery("");
                    setMobileSearchOpen(false);
                  }}
                  className="mt-3.5 h-8"
                >
                  Clear filters
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="space-y-3.5">
              {visiblePosts.map((post) => (
                <FeedPostCard
                  key={post.id}
                  post={post}
                  currentUserId={currentUserId}
                  currentUserName={currentUserName}
                  currentUserAvatarUrl={currentUserAvatarUrl}
                  isAdmin={isAdmin}
                  nowMs={nowMs}
                  onOpenMedia={(media, index) =>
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
          )}

          {nextCursor ? (
            <div className="flex justify-center pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isLoadingMore}
                onClick={() => void handleLoadMore()}
                className="rounded-full px-4"
              >
                {isLoadingMore ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : null}
                Load older posts
              </Button>
            </div>
          ) : null}
        </div>

        {/* Desktop Context Rail */}
        <FeedSidebar
          totalPosts={derivedSidebar.totalPosts}
          privatePosts={derivedSidebar.privatePosts}
          totalPhotos={derivedSidebar.totalPhotos}
          contributors={derivedSidebar.contributors}
          recentPhotos={derivedSidebar.recentPhotos}
          selectedAuthorId={selectedAuthorId}
          onSelectAuthor={setSelectedAuthorId}
          onOpenRecentPhoto={handleOpenRecentPhoto}
        />
      </div>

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
