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

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          avatar_url: string | null;
          role: ProfileRole;
          ojt_start_date: string | null;
          required_hours: number;
          created_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          avatar_url?: string | null;
          role?: ProfileRole;
          ojt_start_date?: string | null;
          required_hours?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          avatar_url?: string | null;
          role?: ProfileRole;
          ojt_start_date?: string | null;
          required_hours?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      workspace_settings: {
        Row: {
          id: number;
          workspace_name: string;
          invite_code_hash: string;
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
