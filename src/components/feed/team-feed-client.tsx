"use client";

import { Loader2, MessageSquareText, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { FeedComposer } from "@/components/feed/feed-composer";
import {
  FeedPhotoLightbox,
  type FeedLightboxState,
} from "@/components/feed/feed-photo-lightbox";
import { FeedPostCard } from "@/components/feed/feed-post-card";
import { FeedSidebar } from "@/components/feed/feed-sidebar";
import {
  computeDerivedFeedSidebar,
  sortFeedPosts,
} from "@/components/feed/feed-utils";
import { Button } from "@/components/ui/button";
import type {
  FeedCommentItem,
  FeedPostItem,
  FeedReactionSummary,
  FeedRecentPhotoItem,
  FeedSidebarData,
} from "@/lib/feed/feed-types";
import { cn } from "@/lib/utils";

type FeedFilterTab = "all" | "mine" | "only_me" | "admins" | "photos";

interface TeamFeedClientProps {
  initialPosts: FeedPostItem[];
  initialNextCursor: string | null;
  initialSidebar?: FeedSidebarData;
  currentUserId: string;
  currentUserName: string;
  isAdmin: boolean;
  serverNowIso: string;
}

export function TeamFeedClient({
  initialPosts,
  initialNextCursor,
  initialSidebar,
  currentUserId,
  currentUserName,
  isAdmin,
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
  const [nowMs, setNowMs] = useState<number>(() => Date.parse(serverNowIso));

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const filterTabs: ReadonlyArray<{ id: FeedFilterTab; label: string }> = [
    { id: "all", label: "All" },
    { id: "mine", label: "My posts" },
    { id: "only_me", label: "Only me" },
    ...(isAdmin ? [{ id: "admins" as const, label: "Admins only" }] : []),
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
    () => computeDerivedFeedSidebar(posts, initialPosts, initialSidebar),
    [posts, initialPosts, initialSidebar],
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
      if (!response.ok) return;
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
    } finally {
      setIsLoadingMore(false);
    }
  }

  function handlePostCreated(post: FeedPostItem) {
    setNowMs(Date.now());
    setPosts((prev) => sortFeedPosts([post, ...prev]));
  }

  function handlePostUpdated(updated: FeedPostItem) {
    setNowMs(Date.now());
    setPosts((prev) =>
      sortFeedPosts(prev.map((p) => (p.id === updated.id ? updated : p))),
    );
  }

  function handlePostDeleted(postId: string) {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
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
          ? { ...p, comments: p.comments.filter((c) => c.id !== commentId) }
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
      {/* Top Bar: Clean compact mobile header + full desktop bar with search */}
      <header className="space-y-2.5 sm:flex sm:items-center sm:justify-between sm:gap-3 sm:space-y-0 sm:border-b sm:border-border sm:pb-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-3">
            <h1 className="text-[20px] font-semibold tracking-[-0.025em] text-foreground">
              Team Feed
            </h1>
            <span className="hidden text-xs text-muted-foreground sm:inline">
              Casual wall · excluded from official reports
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setMobileSearchOpen((prev) => {
                if (prev) setSearchQuery("");
                return !prev;
              });
            }}
            aria-label={mobileSearchOpen ? "Close search" : "Search feed"}
            aria-expanded={mobileSearchOpen}
            className={cn(
              "inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors active:scale-95 sm:hidden",
              mobileSearchOpen || searchQuery
                ? "bg-subtle text-foreground"
                : "text-muted-foreground hover:bg-subtle hover:text-foreground",
            )}
          >
            {mobileSearchOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Search className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <div
          className={cn(
            "relative w-full sm:block sm:w-64 lg:w-72",
            mobileSearchOpen || searchQuery ? "block" : "hidden",
          )}
        >
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            autoFocus={mobileSearchOpen}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search posts & comments…"
            aria-label="Search feed posts"
            className="h-9 w-full rounded-full border border-border bg-subtle/50 pr-8 pl-8.5 text-base text-foreground placeholder:text-muted-foreground/75 transition-colors focus:border-foreground/25 focus:bg-canvas focus:outline-none sm:h-8 sm:text-xs"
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
        <div className="min-w-0 space-y-3.5 sm:space-y-4">
          <FeedComposer
            currentUserId={currentUserId}
            currentUserName={currentUserName}
            serverNowIso={serverNowIso}
            onPostCreated={handlePostCreated}
          />

          {/* Horizontal Scroll Filter Rail on Mobile / Wrapping Row on Desktop */}
          <div className="flex items-center justify-between gap-2">
            <div className="no-scrollbar -mx-4 flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto px-4 py-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
              {filterTabs.map((tab) => {
                const active = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActiveFilter(tab.id)}
                    className={cn(
                      "h-8 shrink-0 rounded-full px-3 text-xs font-medium transition-colors duration-150 active:scale-[0.97] sm:h-7",
                      active
                        ? "bg-foreground text-background"
                        : "bg-subtle/70 text-muted-foreground hover:bg-subtle hover:text-foreground",
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}

              {derivedSidebar.contributors.length > 1 ? (
                <select
                  aria-label="Filter by teammate"
                  value={selectedAuthorId ?? ""}
                  onChange={(e) =>
                    setSelectedAuthorId(e.target.value || null)
                  }
                  className="h-8 shrink-0 rounded-full border border-border bg-surface px-2.5 text-xs font-medium text-foreground focus:border-primary focus:outline-none sm:h-7 lg:hidden"
                >
                  <option value="">All teammates</option>
                  {derivedSidebar.contributors.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.fullName} ({member.postCount})
                    </option>
                  ))}
                </select>
              ) : null}

              {selectedAuthorName ? (
                <button
                  type="button"
                  onClick={() => setSelectedAuthorId(null)}
                  className="hidden h-7 shrink-0 items-center gap-1 rounded-full bg-accent-soft px-2.5 text-xs font-medium text-primary lg:inline-flex"
                >
                  {selectedAuthorName}
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}

              {hasActiveFilter ? (
                <button
                  type="button"
                  onClick={() => {
                    setActiveFilter("all");
                    setSelectedAuthorId(null);
                    setSearchQuery("");
                    setMobileSearchOpen(false);
                  }}
                  className="shrink-0 px-2 text-xs font-medium text-muted-foreground hover:text-foreground sm:ml-auto sm:px-0"
                >
                  Reset
                </button>
              ) : null}
            </div>
          </div>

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
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                {hasActiveFilter
                  ? "Try clearing your active filters or search query."
                  : "Drop an update, meme, or behind-the-scenes photo above to kick things off."}
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {visiblePosts.map((post) => (
                <FeedPostCard
                  key={post.id}
                  post={post}
                  currentUserId={currentUserId}
                  currentUserName={currentUserName}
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
