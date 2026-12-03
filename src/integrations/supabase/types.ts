export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      profiles: {
        Row: {
          created_at: string
          id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          username: string
        }
        Update: {
          created_at?: string
          id?: string
          username?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          id: string
          reason: string
          resolved: boolean
          user_id: string
          video_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reason: string
          resolved?: boolean
          user_id: string
          video_id: string
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string
          resolved?: boolean
          user_id?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      video_analyses: {
        Row: {
          analyzed_by: string
          created_at: string
          model: string
          recommendation: string
          risk_level: string
          signals: NonNullable<Json>
          summary: string
          video_id: string
        }
        ComputedFields: never
        Insert: {
          analyzed_by: string
          created_at?: string
          model?: string
          recommendation?: string
          risk_level?: string
          signals?: NonNullable<Json>
          summary?: string
          video_id: string
        }
        Update: {
          analyzed_by?: string
          created_at?: string
          model?: string
          recommendation?: string
          risk_level?: string
          signals?: NonNullable<Json>
          summary?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_analyses_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: true
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      video_preparation_drafts: {
        Row: {
          attempt_token: string | null
          cloudfam_file_code: string | null
          cloudfam_file_id: number
          created_at: string
          error: string | null
          id: string
          last_attempt_at: string | null
          metadata: NonNullable<Json>
          original_filename: string
          playback_url: string | null
          prepared_by: string
          primary_language: string
          source_metadata: NonNullable<Json>
          status: string
          thumbnail_url: string | null
          updated_at: string
          verified_quality: string | null
          version: number
          video_id: string | null
        }
        ComputedFields: never
        Insert: {
          attempt_token?: string | null
          cloudfam_file_code?: string | null
          cloudfam_file_id: number
          created_at?: string
          error?: string | null
          id?: string
          last_attempt_at?: string | null
          metadata?: NonNullable<Json>
          original_filename: string
          playback_url?: string | null
          prepared_by: string
          primary_language?: string
          source_metadata?: NonNullable<Json>
          status?: string
          thumbnail_url?: string | null
          updated_at?: string
          verified_quality?: string | null
          version?: number
          video_id?: string | null
        }
        Update: {
          attempt_token?: string | null
          cloudfam_file_code?: string | null
          cloudfam_file_id?: number
          created_at?: string
          error?: string | null
          id?: string
          last_attempt_at?: string | null
          metadata?: NonNullable<Json>
          original_filename?: string
          playback_url?: string | null
          prepared_by?: string
          primary_language?: string
          source_metadata?: NonNullable<Json>
          status?: string
          thumbnail_url?: string | null
          updated_at?: string
          verified_quality?: string | null
          version?: number
          video_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "video_preparation_drafts_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: true
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      videos: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          category: string
          created_at: string
          description: string
          embed_url: string
          id: string
          quality: Database["public"]["Enums"]["video_quality"]
          rejection_reason: string | null
          status: Database["public"]["Enums"]["video_status"]
          tags: string[]
          thumbnail_url: string | null
          title: string
          updated_at: string
          user_id: string
          views: number
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          category: string
          created_at?: string
          description?: string
          embed_url: string
          id?: string
          quality?: Database["public"]["Enums"]["video_quality"]
          rejection_reason?: string | null
          status?: Database["public"]["Enums"]["video_status"]
          tags?: string[]
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          user_id: string
          views?: number
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          category?: string
          created_at?: string
          description?: string
          embed_url?: string
          id?: string
          quality?: Database["public"]["Enums"]["video_quality"]
          rejection_reason?: string | null
          status?: Database["public"]["Enums"]["video_status"]
          tags?: string[]
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          views?: number
        }
        Relationships: [
          {
            foreignKeyName: "videos_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      approve_videos: { Args: { _video_ids: string[] }; Returns: number }
      claim_video_preparation: { Args: { _payload: Json }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_views: { Args: { _video_id: string }; Returns: undefined }
      manage_video_preparation: {
        Args: { _action: string; _payload: Json }
        Returns: Json
      }
      preparation_valid_url: { Args: { _url: string }; Returns: boolean }
      preparation_validate_metadata: {
        Args: { _metadata: Json }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      video_quality: "1080p" | "2K" | "4K" | "Unknown"
      video_status: "pending" | "under_review" | "approved" | "rejected"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
      video_quality: ["1080p", "2K", "4K", "Unknown"],
      video_status: ["pending", "under_review", "approved", "rejected"],
    },
  },
} as const
