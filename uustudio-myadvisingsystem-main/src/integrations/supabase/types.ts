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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      admin_audit_logs: {
        Row: {
          action_type: string
          admin_id: string
          created_at: string
          description: string | null
          id: string
          new_value: Json | null
          old_value: Json | null
          target_user_id: string
        }
        Insert: {
          action_type: string
          admin_id: string
          created_at?: string
          description?: string | null
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          target_user_id: string
        }
        Update: {
          action_type?: string
          admin_id?: string
          created_at?: string
          description?: string | null
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          target_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_audit_logs_admin_id_fkey"
            columns: ["admin_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_audit_logs_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      advisor_availability: {
        Row: {
          advisor_id: string
          created_at: string | null
          end_time: string
          id: string
          is_active: boolean | null
          start_time: string
          weekday: number | null
        }
        Insert: {
          advisor_id: string
          created_at?: string | null
          end_time: string
          id?: string
          is_active?: boolean | null
          start_time: string
          weekday?: number | null
        }
        Update: {
          advisor_id?: string
          created_at?: string | null
          end_time?: string
          id?: string
          is_active?: boolean | null
          start_time?: string
          weekday?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "advisor_availability_advisor_id_fkey"
            columns: ["advisor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      advisor_blocks: {
        Row: {
          advisor_id: string
          created_at: string | null
          date: string
          id: string
          reason: string | null
        }
        Insert: {
          advisor_id: string
          created_at?: string | null
          date: string
          id?: string
          reason?: string | null
        }
        Update: {
          advisor_id?: string
          created_at?: string | null
          date?: string
          id?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "advisor_blocks_advisor_id_fkey"
            columns: ["advisor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_events: {
        Row: {
          actor_id: string
          booking_id: string
          created_at: string | null
          event_type: string
          id: string
          metadata: Json | null
        }
        Insert: {
          actor_id: string
          booking_id: string
          created_at?: string | null
          event_type: string
          id?: string
          metadata?: Json | null
        }
        Update: {
          actor_id?: string
          booking_id?: string
          created_at?: string | null
          event_type?: string
          id?: string
          metadata?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "booking_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_events_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          advisor_id: string
          advisor_response_reason: string | null
          created_at: string | null
          date: string
          end_time: string
          id: string
          mode: Database["public"]["Enums"]["booking_mode"]
          notes: string | null
          reschedule_date: string | null
          reschedule_end_time: string | null
          reschedule_start_time: string | null
          start_time: string
          status: Database["public"]["Enums"]["booking_status"]
          student_id: string
          topic: string
          updated_at: string | null
        }
        Insert: {
          advisor_id: string
          advisor_response_reason?: string | null
          created_at?: string | null
          date: string
          end_time: string
          id?: string
          mode?: Database["public"]["Enums"]["booking_mode"]
          notes?: string | null
          reschedule_date?: string | null
          reschedule_end_time?: string | null
          reschedule_start_time?: string | null
          start_time: string
          status?: Database["public"]["Enums"]["booking_status"]
          student_id: string
          topic: string
          updated_at?: string | null
        }
        Update: {
          advisor_id?: string
          advisor_response_reason?: string | null
          created_at?: string | null
          date?: string
          end_time?: string
          id?: string
          mode?: Database["public"]["Enums"]["booking_mode"]
          notes?: string | null
          reschedule_date?: string | null
          reschedule_end_time?: string | null
          reschedule_start_time?: string | null
          start_time?: string
          status?: Database["public"]["Enums"]["booking_status"]
          student_id?: string
          topic?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_advisor_id_fkey"
            columns: ["advisor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          booking_id: string
          created_at: string | null
          id: string
        }
        Insert: {
          booking_id: string
          created_at?: string | null
          id?: string
        }
        Update: {
          booking_id?: string
          created_at?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          name: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          body: string
          booking_id: string
          conversation_id: string
          created_at: string | null
          id: string
          sender_id: string
        }
        Insert: {
          body: string
          booking_id: string
          conversation_id: string
          created_at?: string | null
          id?: string
          sender_id: string
        }
        Update: {
          body?: string
          booking_id?: string
          conversation_id?: string
          created_at?: string | null
          id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string | null
          id: string
          is_read: boolean | null
          link: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Insert: {
          body: string
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          link?: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          link?: string | null
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      phase_scores: {
        Row: {
          criterion_id: string
          id: string
          phase_id: string
          score: number
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          criterion_id: string
          id?: string
          phase_id: string
          score?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          criterion_id?: string
          id?: string
          phase_id?: string
          score?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "phase_scores_criterion_id_fkey"
            columns: ["criterion_id"]
            isOneToOne: false
            referencedRelation: "phase_scoring_criteria"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "phase_scores_phase_id_fkey"
            columns: ["phase_id"]
            isOneToOne: false
            referencedRelation: "project_phases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "phase_scores_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      phase_scoring_criteria: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_default: boolean
          is_deleted: boolean
          max_score: number
          min_score: number
          name_th: string
          phase_id: string
          sort_order: number
          template_id: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_default?: boolean
          is_deleted?: boolean
          max_score?: number
          min_score?: number
          name_th: string
          phase_id: string
          sort_order?: number
          template_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_default?: boolean
          is_deleted?: boolean
          max_score?: number
          min_score?: number
          name_th?: string
          phase_id?: string
          sort_order?: number
          template_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "phase_scoring_criteria_phase_id_fkey"
            columns: ["phase_id"]
            isOneToOne: false
            referencedRelation: "project_phases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "phase_scoring_criteria_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "scoring_criteria_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          advisor_status: string | null
          advisor_title: string | null
          created_at: string | null
          department: string | null
          email: string | null
          force_password_reset: boolean | null
          full_name: string | null
          id: string
          is_suspended: boolean | null
          office_location: string | null
          phone: string | null
          role: Database["public"]["Enums"]["app_role"] | null
          student_id: string | null
          updated_at: string | null
        }
        Insert: {
          advisor_status?: string | null
          advisor_title?: string | null
          created_at?: string | null
          department?: string | null
          email?: string | null
          force_password_reset?: boolean | null
          full_name?: string | null
          id: string
          is_suspended?: boolean | null
          office_location?: string | null
          phone?: string | null
          role?: Database["public"]["Enums"]["app_role"] | null
          student_id?: string | null
          updated_at?: string | null
        }
        Update: {
          advisor_status?: string | null
          advisor_title?: string | null
          created_at?: string | null
          department?: string | null
          email?: string | null
          force_password_reset?: boolean | null
          full_name?: string | null
          id?: string
          is_suspended?: boolean | null
          office_location?: string | null
          phone?: string | null
          role?: Database["public"]["Enums"]["app_role"] | null
          student_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      project_files: {
        Row: {
          created_at: string | null
          file_type: Database["public"]["Enums"]["project_file_type"]
          id: string
          mime_type: string
          note: string | null
          original_name: string
          phase_id: string
          project_id: string
          size_bytes: number
          storage_path: string
          uploader_id: string
        }
        Insert: {
          created_at?: string | null
          file_type: Database["public"]["Enums"]["project_file_type"]
          id?: string
          mime_type: string
          note?: string | null
          original_name: string
          phase_id: string
          project_id: string
          size_bytes: number
          storage_path: string
          uploader_id: string
        }
        Update: {
          created_at?: string | null
          file_type?: Database["public"]["Enums"]["project_file_type"]
          id?: string
          mime_type?: string
          note?: string | null
          original_name?: string
          phase_id?: string
          project_id?: string
          size_bytes?: number
          storage_path?: string
          uploader_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_files_phase_id_fkey"
            columns: ["phase_id"]
            isOneToOne: false
            referencedRelation: "project_phases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_files_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_files_uploader_id_fkey"
            columns: ["uploader_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      project_phase_actions: {
        Row: {
          action_type: string
          actor_id: string
          created_at: string | null
          id: string
          message: string | null
          phase_id: string | null
          project_id: string
        }
        Insert: {
          action_type: string
          actor_id: string
          created_at?: string | null
          id?: string
          message?: string | null
          phase_id?: string | null
          project_id: string
        }
        Update: {
          action_type?: string
          actor_id?: string
          created_at?: string | null
          id?: string
          message?: string | null
          phase_id?: string | null
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_phase_actions_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_phase_actions_phase_id_fkey"
            columns: ["phase_id"]
            isOneToOne: false
            referencedRelation: "project_phases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_phase_actions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_phases: {
        Row: {
          advisor_note: string | null
          id: string
          is_default: boolean
          last_submission_at: string | null
          phase_number: number
          phase_title: string
          project_id: string
          project_score: number | null
          report_score: number | null
          status: Database["public"]["Enums"]["phase_status"]
          student_note: string | null
          updated_at: string | null
        }
        Insert: {
          advisor_note?: string | null
          id?: string
          is_default?: boolean
          last_submission_at?: string | null
          phase_number: number
          phase_title: string
          project_id: string
          project_score?: number | null
          report_score?: number | null
          status?: Database["public"]["Enums"]["phase_status"]
          student_note?: string | null
          updated_at?: string | null
        }
        Update: {
          advisor_note?: string | null
          id?: string
          is_default?: boolean
          last_submission_at?: string | null
          phase_number?: number
          phase_title?: string
          project_id?: string
          project_score?: number | null
          report_score?: number | null
          status?: Database["public"]["Enums"]["phase_status"]
          student_note?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_phases_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          advisor_id: string
          approval_status: string
          created_at: string | null
          description: string | null
          id: string
          rejection_reason: string | null
          status: Database["public"]["Enums"]["project_status"]
          student_id: string
          title: string
          topic: string
          updated_at: string | null
        }
        Insert: {
          advisor_id: string
          approval_status?: string
          created_at?: string | null
          description?: string | null
          id?: string
          rejection_reason?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          student_id: string
          title: string
          topic: string
          updated_at?: string | null
        }
        Update: {
          advisor_id?: string
          approval_status?: string
          created_at?: string | null
          description?: string | null
          id?: string
          rejection_reason?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          student_id?: string
          title?: string
          topic?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_advisor_id_fkey"
            columns: ["advisor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      scoring_criteria_templates: {
        Row: {
          created_at: string
          created_by: string | null
          default_max: number
          default_min: number
          description: string | null
          id: string
          is_system_default: boolean
          name_en: string | null
          name_th: string
          sort_order: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          default_max?: number
          default_min?: number
          description?: string | null
          id?: string
          is_system_default?: boolean
          name_en?: string | null
          name_th: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          default_max?: number
          default_min?: number
          description?: string | null
          id?: string
          is_system_default?: boolean
          name_en?: string | null
          name_th?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "scoring_criteria_templates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      is_booking_participant: {
        Args: { _booking_id: string; _user_id: string }
        Returns: boolean
      }
      is_project_participant: {
        Args: { _project_id: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "student" | "advisor" | "admin"
      booking_mode: "online" | "onsite"
      booking_status:
        | "pending"
        | "approved"
        | "rejected"
        | "reschedule_proposed"
        | "cancelled"
        | "completed"
      notification_type:
        | "booking_created"
        | "booking_approved"
        | "booking_rejected"
        | "booking_reschedule"
        | "booking_cancelled"
        | "new_message"
        | "project_approved"
        | "project_rejected"
        | "phase_approved"
        | "phase_needs_revision"
      phase_status: "pending" | "submitted" | "approved" | "needs_revision"
      project_file_type: "project_doc" | "supporting_doc" | "feedback_file"
      project_status:
        | "pending"
        | "in_review"
        | "needs_revision"
        | "approved"
        | "completed"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["student", "advisor", "admin"],
      booking_mode: ["online", "onsite"],
      booking_status: [
        "pending",
        "approved",
        "rejected",
        "reschedule_proposed",
        "cancelled",
        "completed",
      ],
      notification_type: [
        "booking_created",
        "booking_approved",
        "booking_rejected",
        "booking_reschedule",
        "booking_cancelled",
        "new_message",
        "project_approved",
        "project_rejected",
        "phase_approved",
        "phase_needs_revision",
      ],
      phase_status: ["pending", "submitted", "approved", "needs_revision"],
      project_file_type: ["project_doc", "supporting_doc", "feedback_file"],
      project_status: [
        "pending",
        "in_review",
        "needs_revision",
        "approved",
        "completed",
      ],
    },
  },
} as const
