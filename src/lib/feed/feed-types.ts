import type {
  FeedPostVisibility,
  FeedReactionType,
  ProfileRole,
} from "@/types/database.types";

export interface FeedMediaItem {
  id: string;
  width: number | null;
  height: number | null;
  size_bytes: number;
  sort_order: number;
  thumbUrl?: string;
  fullUrl?: string;
}

export interface FeedCommentItem {
  id: string;
  post_id: string;
  user_id: string;
  parent_comment_id: string | null;
  reply_to_user_id: string | null;
  replyToAuthorName?: string | null;
  authorName: string;
  authorAvatarUrl?: string | null;
  body: string;
  created_at: string;
  edited_at: string | null;
}

export interface FeedReactorItem {
  user_id: string;
  authorName: string;
  reaction: FeedReactionType;
}

export interface FeedReactionSummary {
  counts: Record<FeedReactionType, number>;
  totalCount: number;
  viewerReaction: FeedReactionType | null;
  reactors: FeedReactorItem[];
}

export interface FeedPostItem {
  id: string;
  user_id: string;
  authorName: string;
  authorAvatarUrl?: string | null;
  authorRole: ProfileRole;
  body: string;
  visibility: FeedPostVisibility;
  posted_at: string;
  edited_at: string | null;
  is_pinned: boolean;
  created_at: string;
  media: FeedMediaItem[];
  reactions: FeedReactionSummary;
  comments: FeedCommentItem[];
}

export interface FeedContributorSummary {
  id: string;
  fullName: string;
  avatarUrl?: string | null;
  role: ProfileRole;
  postCount: number;
}

export interface FeedRecentPhotoItem {
  mediaId: string;
  postId: string;
  authorName: string;
  postedAt: string;
  thumbUrl?: string;
  fullUrl?: string;
}

export interface FeedSidebarData {
  totalPosts: number;
  privatePosts: number;
  totalPhotos: number;
  contributors: FeedContributorSummary[];
  recentPhotos: FeedRecentPhotoItem[];
}

export interface FeedPageData {
  posts: FeedPostItem[];
  nextCursor: string | null;
  sidebar?: FeedSidebarData;
}
