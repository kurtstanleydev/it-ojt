export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ProfileRole = "admin" | "member";
export type ShareScopeType = "intern" | "team";
export type AccentPreset = "cobalt" | "slate" | "emerald" | "amber" | "violet";
export type PhotoApprovalStatus = "pending" | "approved" | "rejected";
export type FeedReactionType =
  | "like"
  | "heart"
  | "care"
  | "laugh"
  | "wow"
  | "sad"
  | "angry";
export type FeedPostVisibility = "team" | "admins" | "only_me";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          avatar_url: string | null;
          headline: string;
          bio: string;
          role: ProfileRole;
          ojt_start_date: string | null;
          required_hours: number;
          ui_preferences: Json;
          created_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          avatar_url?: string | null;
          headline?: string;
          bio?: string;
          role?: ProfileRole;
          ojt_start_date?: string | null;
          required_hours?: number;
          ui_preferences?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          avatar_url?: string | null;
          headline?: string;
          bio?: string;
          role?: ProfileRole;
          ojt_start_date?: string | null;
          required_hours?: number;
          ui_preferences?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      workspace_settings: {
        Row: {
          id: number;
          workspace_name: string;
          invite_code_hash: string;
          invite_code_ciphertext: string | null;
          invite_code_hint: string | null;
          invite_code_updated_at: string | null;
          invite_code_updated_by: string | null;
          timezone: string;
          default_required_hours: number;
          default_break_minutes: number;
          preset_tags: string[];
          organization_name: string;
          supervisor_name: string;
          accent_preset: AccentPreset;
          updated_at: string;
        };
        Insert: {
          id?: number;
          workspace_name?: string;
          invite_code_hash: string;
          invite_code_ciphertext?: string | null;
          invite_code_hint?: string | null;
          invite_code_updated_at?: string | null;
          invite_code_updated_by?: string | null;
          timezone?: string;
          default_required_hours?: number;
          default_break_minutes?: number;
          preset_tags?: string[];
          organization_name?: string;
          supervisor_name?: string;
          accent_preset?: AccentPreset;
          updated_at?: string;
        };
        Update: {
          id?: number;
          workspace_name?: string;
          invite_code_hash?: string;
          invite_code_ciphertext?: string | null;
          invite_code_hint?: string | null;
          invite_code_updated_at?: string | null;
          invite_code_updated_by?: string | null;
          timezone?: string;
          default_required_hours?: number;
          default_break_minutes?: number;
          preset_tags?: string[];
          organization_name?: string;
          supervisor_name?: string;
          accent_preset?: AccentPreset;
          updated_at?: string;
        };
        Relationships: [];
      };
      daily_logs: {
        Row: {
          id: string;
          user_id: string;
          log_date: string;
          time_in: string | null;
          time_out: string | null;
          break_minutes: number;
          rendered_hours: number;
          summary: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          log_date: string;
          time_in?: string | null;
          time_out?: string | null;
          break_minutes?: number;
          rendered_hours?: number;
          summary?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          log_date?: string;
          time_in?: string | null;
          time_out?: string | null;
          break_minutes?: number;
          rendered_hours?: number;
          summary?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "daily_logs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      photos: {
        Row: {
          id: string;
          user_id: string;
          r2_key: string;
          thumb_r2_key: string;
          captured_at: string;
          log_date: string;
          captured_hour: number;
          caption: string;
          tags: string[];
          width: number | null;
          height: number | null;
          size_bytes: number;
          mime_type: string;
          status: PhotoApprovalStatus;
          reviewed_by: string | null;
          reviewed_at: string | null;
          review_note: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          r2_key: string;
          thumb_r2_key: string;
          captured_at: string;
          log_date: string;
          captured_hour: number;
          caption?: string;
          tags?: string[];
          width?: number | null;
          height?: number | null;
          size_bytes: number;
          mime_type?: string;
          status?: PhotoApprovalStatus;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          review_note?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          r2_key?: string;
          thumb_r2_key?: string;
          captured_at?: string;
          log_date?: string;
          captured_hour?: number;
          caption?: string;
          tags?: string[];
          width?: number | null;
          height?: number | null;
          size_bytes?: number;
          mime_type?: string;
          status?: PhotoApprovalStatus;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          review_note?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "photos_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "photos_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      feed_posts: {
        Row: {
          id: string;
          user_id: string;
          body: string;
          visibility: FeedPostVisibility;
          posted_at: string;
          edited_at: string | null;
          is_pinned: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          body?: string;
          visibility?: FeedPostVisibility;
          posted_at?: string;
          edited_at?: string | null;
          is_pinned?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          body?: string;
          visibility?: FeedPostVisibility;
          posted_at?: string;
          edited_at?: string | null;
          is_pinned?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "feed_posts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      feed_post_media: {
        Row: {
          id: string;
          post_id: string;
          user_id: string;
          r2_key: string;
          thumb_r2_key: string;
          width: number | null;
          height: number | null;
          size_bytes: number;
          mime_type: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          post_id: string;
          user_id: string;
          r2_key: string;
          thumb_r2_key: string;
          width?: number | null;
          height?: number | null;
          size_bytes: number;
          mime_type?: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          post_id?: string;
          user_id?: string;
          r2_key?: string;
          thumb_r2_key?: string;
          width?: number | null;
          height?: number | null;
          size_bytes?: number;
          mime_type?: string;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "feed_post_media_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "feed_posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "feed_post_media_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      feed_reactions: {
        Row: {
          post_id: string;
          user_id: string;
          reaction: FeedReactionType;
          created_at: string;
        };
        Insert: {
          post_id: string;
          user_id: string;
          reaction?: FeedReactionType;
          created_at?: string;
        };
        Update: {
          post_id?: string;
          user_id?: string;
          reaction?: FeedReactionType;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "feed_reactions_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "feed_posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "feed_reactions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      feed_comments: {
        Row: {
          id: string;
          post_id: string;
          user_id: string;
          parent_comment_id: string | null;
          reply_to_user_id: string | null;
          body: string;
          edited_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          post_id: string;
          user_id: string;
          parent_comment_id?: string | null;
          reply_to_user_id?: string | null;
          body: string;
          edited_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          post_id?: string;
          user_id?: string;
          parent_comment_id?: string | null;
          reply_to_user_id?: string | null;
          body?: string;
          edited_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "feed_comments_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "feed_posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "feed_comments_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "feed_comments_parent_comment_id_fkey";
            columns: ["parent_comment_id"];
            isOneToOne: false;
            referencedRelation: "feed_comments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "feed_comments_reply_to_user_id_fkey";
            columns: ["reply_to_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      share_links: {
        Row: {
          id: string;
          token_hash: string;
          created_by: string;
          label: string;
          scope_type: ShareScopeType;
          target_user_id: string | null;
          date_from: string | null;
          date_to: string | null;
          expires_at: string | null;
          revoked_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          token_hash: string;
          created_by: string;
          label: string;
          scope_type: ShareScopeType;
          target_user_id?: string | null;
          date_from?: string | null;
          date_to?: string | null;
          expires_at?: string | null;
          revoked_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          token_hash?: string;
          created_by?: string;
          label?: string;
          scope_type?: ShareScopeType;
          target_user_id?: string | null;
          date_from?: string | null;
          date_to?: string | null;
          expires_at?: string | null;
          revoked_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "share_links_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "share_links_target_user_id_fkey";
            columns: ["target_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
