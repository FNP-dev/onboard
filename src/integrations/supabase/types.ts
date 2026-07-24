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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      company_info: {
        Row: {
          culture_en: string | null
          culture_pl: string | null
          history_en: string | null
          history_pl: string | null
          id: number
          mission_en: string | null
          mission_pl: string | null
          products_en: string | null
          products_pl: string | null
          structure_en: string | null
          structure_pl: string | null
          updated_at: string
          values_en: string | null
          values_pl: string | null
          vision_en: string | null
          vision_pl: string | null
        }
        Insert: {
          culture_en?: string | null
          culture_pl?: string | null
          history_en?: string | null
          history_pl?: string | null
          id?: number
          mission_en?: string | null
          mission_pl?: string | null
          products_en?: string | null
          products_pl?: string | null
          structure_en?: string | null
          structure_pl?: string | null
          updated_at?: string
          values_en?: string | null
          values_pl?: string | null
          vision_en?: string | null
          vision_pl?: string | null
        }
        Update: {
          culture_en?: string | null
          culture_pl?: string | null
          history_en?: string | null
          history_pl?: string | null
          id?: number
          mission_en?: string | null
          mission_pl?: string | null
          products_en?: string | null
          products_pl?: string | null
          structure_en?: string | null
          structure_pl?: string | null
          updated_at?: string
          values_en?: string | null
          values_pl?: string | null
          vision_en?: string | null
          vision_pl?: string | null
        }
        Relationships: []
      }
      courses: {
        Row: {
          created_at: string
          default_deadline_days: number
          description_en: string | null
          description_pl: string | null
          external_url: string | null
          icon: string | null
          id: string
          pass_threshold: number
          published: boolean
          questions_per_exam: number
          slug: string
          sort_order: number
          title_en: string
          title_pl: string
        }
        Insert: {
          created_at?: string
          default_deadline_days?: number
          description_en?: string | null
          description_pl?: string | null
          external_url?: string | null
          icon?: string | null
          id?: string
          pass_threshold?: number
          published?: boolean
          questions_per_exam?: number
          slug: string
          sort_order?: number
          title_en: string
          title_pl: string
        }
        Update: {
          created_at?: string
          default_deadline_days?: number
          description_en?: string | null
          description_pl?: string | null
          external_url?: string | null
          icon?: string | null
          id?: string
          pass_threshold?: number
          published?: boolean
          questions_per_exam?: number
          slug?: string
          sort_order?: number
          title_en?: string
          title_pl?: string
        }
        Relationships: []
      }
      enrollments: {
        Row: {
          attempts: number
          best_score: number | null
          course_id: string
          created_at: string
          current_question_ids: string[] | null
          deadline: string
          id: string
          last_attempt_at: string | null
          status: string
          user_id: string
        }
        Insert: {
          attempts?: number
          best_score?: number | null
          course_id: string
          created_at?: string
          current_question_ids?: string[] | null
          deadline: string
          id?: string
          last_attempt_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          attempts?: number
          best_score?: number | null
          course_id?: string
          created_at?: string
          current_question_ids?: string[] | null
          deadline?: string
          id?: string
          last_attempt_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      goals: {
        Row: {
          completed: boolean
          created_at: string
          description: string | null
          id: string
          period: number
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          completed?: boolean
          created_at?: string
          description?: string | null
          id?: string
          period: number
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed?: boolean
          created_at?: string
          description?: string | null
          id?: string
          period?: number
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      lessons: {
        Row: {
          body_en: string
          body_pl: string
          course_id: string
          id: string
          sort_order: number
          title_en: string
          title_pl: string
        }
        Insert: {
          body_en: string
          body_pl: string
          course_id: string
          id?: string
          sort_order?: number
          title_en: string
          title_pl: string
        }
        Update: {
          body_en?: string
          body_pl?: string
          course_id?: string
          id?: string
          sort_order?: number
          title_en?: string
          title_pl?: string
        }
        Relationships: [
          {
            foreignKeyName: "lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_completions: {
        Row: {
          completed_at: string
          template_id: string
          user_id: string
        }
        Insert: {
          completed_at?: string
          template_id: string
          user_id: string
        }
        Update: {
          completed_at?: string
          template_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_completions_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "onboarding_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_templates: {
        Row: {
          created_at: string
          day_bucket: number
          description_en: string | null
          description_pl: string | null
          id: string
          sort_order: number
          title_en: string
          title_pl: string
        }
        Insert: {
          created_at?: string
          day_bucket: number
          description_en?: string | null
          description_pl?: string | null
          id?: string
          sort_order?: number
          title_en: string
          title_pl: string
        }
        Update: {
          created_at?: string
          day_bucket?: number
          description_en?: string | null
          description_pl?: string | null
          id?: string
          sort_order?: number
          title_en?: string
          title_pl?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string | null
          id: string
          language: string
        }
        Insert: {
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          language?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          language?: string
        }
        Relationships: []
      }
      questions: {
        Row: {
          correct_index: number
          course_id: string
          id: string
          options_en: Json
          options_pl: Json
          question_en: string
          question_pl: string
          sort_order: number
        }
        Insert: {
          correct_index: number
          course_id: string
          id?: string
          options_en: Json
          options_pl: Json
          question_en: string
          question_pl: string
          sort_order?: number
        }
        Update: {
          correct_index?: number
          course_id?: string
          id?: string
          options_en?: Json
          options_pl?: Json
          question_en?: string
          question_pl?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "questions_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      roster: {
        Row: {
          active: boolean
          created_at: string
          email: string
          full_name: string
          id: string
          role_title: string | null
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          email: string
          full_name: string
          id?: string
          role_title?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          role_title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      structured_surveys: {
        Row: {
          answers: Json
          created_at: string
          id: string
          survey_key: string
          updated_at: string
          user_id: string
        }
        Insert: {
          answers?: Json
          created_at?: string
          id?: string
          survey_key: string
          updated_at?: string
          user_id: string
        }
        Update: {
          answers?: Json
          created_at?: string
          id?: string
          survey_key?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      suggestions: {
        Row: {
          created_at: string
          id: string
          text: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          text: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          text?: string
          user_id?: string
        }
        Relationships: []
      }
      survey_responses: {
        Row: {
          clarity: number | null
          comment: string | null
          created_at: string
          id: string
          period: string
          rating: number
          support: number | null
          user_id: string
        }
        Insert: {
          clarity?: number | null
          comment?: string | null
          created_at?: string
          id?: string
          period: string
          rating: number
          support?: number | null
          user_id: string
        }
        Update: {
          clarity?: number | null
          comment?: string | null
          created_at?: string
          id?: string
          period?: string
          rating?: number
          support?: number | null
          user_id?: string
        }
        Relationships: []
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
      enroll_all_users_in_course: {
        Args: { _course_id: string }
        Returns: undefined
      }
      enroll_user_in_all_courses: {
        Args: { _user_id: string }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "employee"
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
      app_role: ["admin", "employee"],
    },
  },
} as const
