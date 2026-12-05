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
      chat_image_deletions: {
        Row: {
          ministry_id: string
          path: string
          queued_at: string
        }
        Insert: {
          ministry_id: string
          path: string
          queued_at?: string
        }
        Update: {
          ministry_id?: string
          path?: string
          queued_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_image_deletions_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_logs: {
        Row: {
          contacted_at: string
          id: string
          leader_id: string | null
          method: Database["public"]["Enums"]["contact_method"] | null
          ministry_id: string
          note: string | null
          profile_id: string
        }
        Insert: {
          contacted_at?: string
          id?: string
          leader_id?: string | null
          method?: Database["public"]["Enums"]["contact_method"] | null
          ministry_id: string
          note?: string | null
          profile_id: string
        }
        Update: {
          contacted_at?: string
          id?: string
          leader_id?: string | null
          method?: Database["public"]["Enums"]["contact_method"] | null
          ministry_id?: string
          note?: string | null
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_logs_leader_id_fkey"
            columns: ["leader_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_logs_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_logs_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      content_reports: {
        Row: {
          created_at: string
          id: string
          ministry_id: string
          reason: string | null
          reporter_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["report_status"]
          target_id: string
          target_type: Database["public"]["Enums"]["report_target"]
        }
        Insert: {
          created_at?: string
          id?: string
          ministry_id: string
          reason?: string | null
          reporter_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          target_id: string
          target_type: Database["public"]["Enums"]["report_target"]
        }
        Update: {
          created_at?: string
          id?: string
          ministry_id?: string
          reason?: string | null
          reporter_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          target_id?: string
          target_type?: Database["public"]["Enums"]["report_target"]
        }
        Relationships: [
          {
            foreignKeyName: "content_reports_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_reviewed_by_fkey"
            columns: ["reviewed_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          description: string | null
          id: string
          is_published: boolean
          ministry_id: string
          sanity_id: string
          synced_at: string
          title: string
        }
        Insert: {
          description?: string | null
          id?: string
          is_published?: boolean
          ministry_id: string
          sanity_id: string
          synced_at?: string
          title: string
        }
        Update: {
          description?: string | null
          id?: string
          is_published?: boolean
          ministry_id?: string
          sanity_id?: string
          synced_at?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      gathering_checkins: {
        Row: {
          checked_in_at: string
          gathering_id: string
          id: string
          ministry_id: string
          profile_id: string
        }
        Insert: {
          checked_in_at?: string
          gathering_id: string
          id?: string
          ministry_id: string
          profile_id: string
        }
        Update: {
          checked_in_at?: string
          gathering_id?: string
          id?: string
          ministry_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gathering_checkins_gathering_id_fkey"
            columns: ["gathering_id"]
            referencedRelation: "gatherings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gathering_checkins_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gathering_checkins_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      gathering_content: {
        Row: {
          gathering_date: string
          id: string
          is_published: boolean
          ministry_id: string
          prework_questions: NonNullable<Json>
          recap: string | null
          sanity_id: string
          synced_at: string
          takehome_questions: NonNullable<Json>
          teacher: string | null
          topic: string | null
        }
        Insert: {
          gathering_date: string
          id?: string
          is_published?: boolean
          ministry_id: string
          prework_questions?: NonNullable<Json>
          recap?: string | null
          sanity_id: string
          synced_at?: string
          takehome_questions?: NonNullable<Json>
          teacher?: string | null
          topic?: string | null
        }
        Update: {
          gathering_date?: string
          id?: string
          is_published?: boolean
          ministry_id?: string
          prework_questions?: NonNullable<Json>
          recap?: string | null
          sanity_id?: string
          synced_at?: string
          takehome_questions?: NonNullable<Json>
          teacher?: string | null
          topic?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gathering_content_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      gatherings: {
        Row: {
          canceled: boolean
          church_center_url: string | null
          created_at: string
          ends_at: string | null
          gathering_at: string
          id: string
          location: string | null
          ministry_id: string
          pco_event_id: string | null
          pco_group_event_id: string | null
          synced_at: string | null
          title: string
        }
        Insert: {
          canceled?: boolean
          church_center_url?: string | null
          created_at?: string
          ends_at?: string | null
          gathering_at: string
          id?: string
          location?: string | null
          ministry_id: string
          pco_event_id?: string | null
          pco_group_event_id?: string | null
          synced_at?: string | null
          title: string
        }
        Update: {
          canceled?: boolean
          church_center_url?: string | null
          created_at?: string
          ends_at?: string | null
          gathering_at?: string
          id?: string
          location?: string | null
          ministry_id?: string
          pco_event_id?: string | null
          pco_group_event_id?: string | null
          synced_at?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "gatherings_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      group_members: {
        Row: {
          group_id: string
          id: string
          is_group_leader: boolean
          joined_at: string
          left_at: string | null
          ministry_id: string
          profile_id: string
        }
        Insert: {
          group_id: string
          id?: string
          is_group_leader?: boolean
          joined_at?: string
          left_at?: string | null
          ministry_id: string
          profile_id: string
        }
        Update: {
          group_id?: string
          id?: string
          is_group_leader?: boolean
          joined_at?: string
          left_at?: string | null
          ministry_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey"
            columns: ["group_id"]
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_members_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_members_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_message_reactions: {
        Row: {
          created_at: string
          group_id: string
          id: string
          message_id: string
          ministry_id: string
          profile_id: string
          reaction: Database["public"]["Enums"]["message_reaction"]
        }
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          message_id: string
          ministry_id: string
          profile_id: string
          reaction: Database["public"]["Enums"]["message_reaction"]
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          message_id?: string
          ministry_id?: string
          profile_id?: string
          reaction?: Database["public"]["Enums"]["message_reaction"]
        }
        Relationships: [
          {
            foreignKeyName: "group_message_reactions_group_id_fkey"
            columns: ["group_id"]
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_message_reactions_message_id_fkey"
            columns: ["message_id"]
            referencedRelation: "group_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_message_reactions_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_message_reactions_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_messages: {
        Row: {
          body: string
          created_at: string
          group_id: string
          id: string
          image_height: number | null
          image_path: string | null
          image_width: number | null
          ministry_id: string
          profile_id: string
        }
        Insert: {
          body: string
          created_at?: string
          group_id: string
          id?: string
          image_height?: number | null
          image_path?: string | null
          image_width?: number | null
          ministry_id: string
          profile_id: string
        }
        Update: {
          body?: string
          created_at?: string
          group_id?: string
          id?: string
          image_height?: number | null
          image_path?: string | null
          image_width?: number | null
          ministry_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_messages_group_id_fkey"
            columns: ["group_id"]
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_messages_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_messages_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_scores: {
        Row: {
          as_of: string
          band: string
          components: NonNullable<Json>
          group_id: string
          id: string
          ministry_id: string
          total: number
          triggers: NonNullable<Json>
        }
        Insert: {
          as_of: string
          band: string
          components: NonNullable<Json>
          group_id: string
          id?: string
          ministry_id: string
          total: number
          triggers?: NonNullable<Json>
        }
        Update: {
          as_of?: string
          band?: string
          components?: NonNullable<Json>
          group_id?: string
          id?: string
          ministry_id?: string
          total?: number
          triggers?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "group_scores_group_id_fkey"
            columns: ["group_id"]
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_scores_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      group_weekly_questions: {
        Row: {
          created_at: string
          group_id: string
          id: string
          ministry_id: string
          posted_by: string | null
          questions: NonNullable<Json>
          title: string | null
          updated_at: string
          week_of: string
        }
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          ministry_id: string
          posted_by?: string | null
          questions: NonNullable<Json>
          title?: string | null
          updated_at?: string
          week_of: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          ministry_id?: string
          posted_by?: string | null
          questions?: NonNullable<Json>
          title?: string | null
          updated_at?: string
          week_of?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_weekly_questions_group_id_fkey"
            columns: ["group_id"]
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_weekly_questions_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_weekly_questions_posted_by_fkey"
            columns: ["posted_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          created_at: string
          id: string
          meeting_day: string | null
          meeting_every_weeks: number
          meeting_start_date: string | null
          meeting_time: string | null
          ministry_id: string
          name: string
          status: Database["public"]["Enums"]["group_status"]
        }
        Insert: {
          created_at?: string
          id?: string
          meeting_day?: string | null
          meeting_every_weeks?: number
          meeting_start_date?: string | null
          meeting_time?: string | null
          ministry_id: string
          name: string
          status?: Database["public"]["Enums"]["group_status"]
        }
        Update: {
          created_at?: string
          id?: string
          meeting_day?: string | null
          meeting_every_weeks?: number
          meeting_start_date?: string | null
          meeting_time?: string | null
          ministry_id?: string
          name?: string
          status?: Database["public"]["Enums"]["group_status"]
        }
        Relationships: [
          {
            foreignKeyName: "groups_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      invite_codes: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          max_uses: number | null
          ministry_id: string
          revoked_at: string | null
          role_granted: Database["public"]["Enums"]["ministry_role"]
          uses: number
        }
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          max_uses?: number | null
          ministry_id: string
          revoked_at?: string | null
          role_granted?: Database["public"]["Enums"]["ministry_role"]
          uses?: number
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          max_uses?: number | null
          ministry_id?: string
          revoked_at?: string | null
          role_granted?: Database["public"]["Enums"]["ministry_role"]
          uses?: number
        }
        Relationships: [
          {
            foreignKeyName: "invite_codes_created_by_fkey"
            columns: ["created_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invite_codes_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      leader_message_reactions: {
        Row: {
          created_at: string
          id: string
          message_id: string
          ministry_id: string
          profile_id: string
          reaction: Database["public"]["Enums"]["message_reaction"]
        }
        Insert: {
          created_at?: string
          id?: string
          message_id: string
          ministry_id: string
          profile_id: string
          reaction: Database["public"]["Enums"]["message_reaction"]
        }
        Update: {
          created_at?: string
          id?: string
          message_id?: string
          ministry_id?: string
          profile_id?: string
          reaction?: Database["public"]["Enums"]["message_reaction"]
        }
        Relationships: [
          {
            foreignKeyName: "leader_message_reactions_message_id_fkey"
            columns: ["message_id"]
            referencedRelation: "leader_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leader_message_reactions_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leader_message_reactions_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      leader_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          image_height: number | null
          image_path: string | null
          image_width: number | null
          ministry_id: string
          profile_id: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          image_height?: number | null
          image_path?: string | null
          image_width?: number | null
          ministry_id: string
          profile_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          image_height?: number | null
          image_path?: string | null
          image_width?: number | null
          ministry_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "leader_messages_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leader_messages_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      leader_scores: {
        Row: {
          as_of: string
          components: NonNullable<Json>
          group_id: string | null
          id: string
          ministry_id: string
          profile_id: string
          tier: string | null
          total: number
        }
        Insert: {
          as_of: string
          components: NonNullable<Json>
          group_id?: string | null
          id?: string
          ministry_id: string
          profile_id: string
          tier?: string | null
          total: number
        }
        Update: {
          as_of?: string
          components?: NonNullable<Json>
          group_id?: string | null
          id?: string
          ministry_id?: string
          profile_id?: string
          tier?: string | null
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "leader_scores_group_id_fkey"
            columns: ["group_id"]
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leader_scores_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leader_scores_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_progress: {
        Row: {
          completed_at: string | null
          id: string
          lesson_id: string
          ministry_id: string
          profile_id: string
          reflection: string | null
        }
        Insert: {
          completed_at?: string | null
          id?: string
          lesson_id: string
          ministry_id: string
          profile_id: string
          reflection?: string | null
        }
        Update: {
          completed_at?: string | null
          id?: string
          lesson_id?: string
          ministry_id?: string
          profile_id?: string
          reflection?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_progress_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_progress_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          body: string | null
          course_id: string
          id: string
          is_published: boolean
          ministry_id: string
          reflection_questions: NonNullable<Json>
          sanity_id: string
          scripture_ref: string | null
          scripture_text: string | null
          sort_order: number
          synced_at: string
          title: string
          video_url: string | null
        }
        Insert: {
          body?: string | null
          course_id: string
          id?: string
          is_published?: boolean
          ministry_id: string
          reflection_questions?: NonNullable<Json>
          sanity_id: string
          scripture_ref?: string | null
          scripture_text?: string | null
          sort_order: number
          synced_at?: string
          title: string
          video_url?: string | null
        }
        Update: {
          body?: string | null
          course_id?: string
          id?: string
          is_published?: boolean
          ministry_id?: string
          reflection_questions?: NonNullable<Json>
          sanity_id?: string
          scripture_ref?: string | null
          scripture_text?: string | null
          sort_order?: number
          synced_at?: string
          title?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lessons_course_id_fkey"
            columns: ["course_id"]
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lessons_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_attendance: {
        Row: {
          id: string
          marked_at: string
          marked_by: string | null
          meeting_id: string
          ministry_id: string
          profile_id: string
          status: Database["public"]["Enums"]["attendance_status"]
        }
        Insert: {
          id?: string
          marked_at?: string
          marked_by?: string | null
          meeting_id: string
          ministry_id: string
          profile_id: string
          status: Database["public"]["Enums"]["attendance_status"]
        }
        Update: {
          id?: string
          marked_at?: string
          marked_by?: string | null
          meeting_id?: string
          ministry_id?: string
          profile_id?: string
          status?: Database["public"]["Enums"]["attendance_status"]
        }
        Relationships: [
          {
            foreignKeyName: "meeting_attendance_marked_by_fkey"
            columns: ["marked_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_attendance_meeting_id_fkey"
            columns: ["meeting_id"]
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_attendance_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_attendance_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      meetings: {
        Row: {
          attendance_marked_at: string | null
          created_at: string
          group_id: string
          id: string
          meeting_at: string
          ministry_id: string
        }
        Insert: {
          attendance_marked_at?: string | null
          created_at?: string
          group_id: string
          id?: string
          meeting_at: string
          ministry_id: string
        }
        Update: {
          attendance_marked_at?: string | null
          created_at?: string
          group_id?: string
          id?: string
          meeting_at?: string
          ministry_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meetings_group_id_fkey"
            columns: ["group_id"]
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meetings_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      member_scores: {
        Row: {
          as_of: string
          components: NonNullable<Json>
          id: string
          is_new: boolean
          ministry_id: string
          paused: boolean
          profile_id: string
          tier: string
          total: number
          trend: string | null
          velocity_alert: boolean
        }
        Insert: {
          as_of: string
          components: NonNullable<Json>
          id?: string
          is_new?: boolean
          ministry_id: string
          paused?: boolean
          profile_id: string
          tier: string
          total: number
          trend?: string | null
          velocity_alert?: boolean
        }
        Update: {
          as_of?: string
          components?: NonNullable<Json>
          id?: string
          is_new?: boolean
          ministry_id?: string
          paused?: boolean
          profile_id?: string
          tier?: string
          total?: number
          trend?: string | null
          velocity_alert?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "member_scores_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_scores_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ministries: {
        Row: {
          created_at: string
          id: string
          ministry_key: string
          name: string
          organization_id: string
          status: string
        }
        Insert: {
          created_at?: string
          id?: string
          ministry_key: string
          name: string
          organization_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          ministry_key?: string
          name?: string
          organization_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ministries_organization_id_fkey"
            columns: ["organization_id"]
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      ministry_config: {
        Row: {
          id: string
          key: string
          ministry_id: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        Insert: {
          id?: string
          key: string
          ministry_id: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          id?: string
          key?: string
          ministry_id?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "ministry_config_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      ministry_members: {
        Row: {
          id: string
          is_overseer: boolean
          joined_at: string
          left_at: string | null
          ministry_id: string
          overseer_granted_at: string | null
          overseer_granted_by: string | null
          profile_id: string
          role: Database["public"]["Enums"]["ministry_role"]
          role_since: string
        }
        Insert: {
          id?: string
          is_overseer?: boolean
          joined_at?: string
          left_at?: string | null
          ministry_id: string
          overseer_granted_at?: string | null
          overseer_granted_by?: string | null
          profile_id: string
          role?: Database["public"]["Enums"]["ministry_role"]
          role_since?: string
        }
        Update: {
          id?: string
          is_overseer?: boolean
          joined_at?: string
          left_at?: string | null
          ministry_id?: string
          overseer_granted_at?: string | null
          overseer_granted_by?: string | null
          profile_id?: string
          role?: Database["public"]["Enums"]["ministry_role"]
          role_since?: string
        }
        Relationships: [
          {
            foreignKeyName: "ministry_members_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ministry_members_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ministry_message_alerts: {
        Row: {
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["ministry_alert_kind"]
          message_id: string
          ministry_id: string
          profile_id: string
          sent_at: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          kind: Database["public"]["Enums"]["ministry_alert_kind"]
          message_id: string
          ministry_id: string
          profile_id: string
          sent_at?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["ministry_alert_kind"]
          message_id?: string
          ministry_id?: string
          profile_id?: string
          sent_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ministry_message_alerts_message_id_fkey"
            columns: ["message_id"]
            referencedRelation: "ministry_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ministry_message_alerts_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ministry_message_alerts_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ministry_message_reactions: {
        Row: {
          created_at: string
          id: string
          message_id: string
          ministry_id: string
          profile_id: string
          reaction: Database["public"]["Enums"]["message_reaction"]
        }
        Insert: {
          created_at?: string
          id?: string
          message_id: string
          ministry_id: string
          profile_id: string
          reaction: Database["public"]["Enums"]["message_reaction"]
        }
        Update: {
          created_at?: string
          id?: string
          message_id?: string
          ministry_id?: string
          profile_id?: string
          reaction?: Database["public"]["Enums"]["message_reaction"]
        }
        Relationships: [
          {
            foreignKeyName: "ministry_message_reactions_message_id_fkey"
            columns: ["message_id"]
            referencedRelation: "ministry_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ministry_message_reactions_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ministry_message_reactions_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ministry_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          image_height: number | null
          image_path: string | null
          image_width: number | null
          mentions: string[]
          ministry_id: string
          profile_id: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          image_height?: number | null
          image_path?: string | null
          image_width?: number | null
          mentions?: string[]
          ministry_id: string
          profile_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          image_height?: number | null
          image_path?: string | null
          image_width?: number | null
          mentions?: string[]
          ministry_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ministry_messages_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ministry_messages_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_settings: {
        Row: {
          checkin_prompts: boolean
          group_chat: boolean
          leaders_chat: boolean
          meeting_reminders: boolean
          ministry_chat: boolean
          ministry_id: string
          ministry_posts: boolean
          profile_id: string
          updated_at: string
          weekly_questions: boolean
        }
        Insert: {
          checkin_prompts?: boolean
          group_chat?: boolean
          leaders_chat?: boolean
          meeting_reminders?: boolean
          ministry_chat?: boolean
          ministry_id: string
          ministry_posts?: boolean
          profile_id: string
          updated_at?: string
          weekly_questions?: boolean
        }
        Update: {
          checkin_prompts?: boolean
          group_chat?: boolean
          leaders_chat?: boolean
          meeting_reminders?: boolean
          ministry_chat?: boolean
          ministry_id?: string
          ministry_posts?: boolean
          profile_id?: string
          updated_at?: string
          weekly_questions?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "notification_settings_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_settings_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      pco_gathering_attendance: {
        Row: {
          event_at: string
          id: string
          ministry_id: string
          pco_check_in_id: string | null
          pco_event_id: string
          pco_person_id: string
          synced_at: string
        }
        Insert: {
          event_at: string
          id?: string
          ministry_id: string
          pco_check_in_id?: string | null
          pco_event_id: string
          pco_person_id: string
          synced_at?: string
        }
        Update: {
          event_at?: string
          id?: string
          ministry_id?: string
          pco_check_in_id?: string | null
          pco_event_id?: string
          pco_person_id?: string
          synced_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pco_gathering_attendance_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      pco_match_log: {
        Row: {
          action: string
          id: string
          ministry_id: string
          pco_person_id: string | null
          performed_at: string
          performed_by: string | null
          profile_id: string
        }
        Insert: {
          action: string
          id?: string
          ministry_id: string
          pco_person_id?: string | null
          performed_at?: string
          performed_by?: string | null
          profile_id: string
        }
        Update: {
          action?: string
          id?: string
          ministry_id?: string
          pco_person_id?: string | null
          performed_at?: string
          performed_by?: string | null
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pco_match_log_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pco_match_log_performed_by_fkey"
            columns: ["performed_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pco_match_log_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pco_roster: {
        Row: {
          email: string | null
          full_name: string | null
          id: string
          ministry_id: string
          pco_person_id: string
          phone: string | null
          synced_at: string
        }
        Insert: {
          email?: string | null
          full_name?: string | null
          id?: string
          ministry_id: string
          pco_person_id: string
          phone?: string | null
          synced_at?: string
        }
        Update: {
          email?: string | null
          full_name?: string | null
          id?: string
          ministry_id?: string
          pco_person_id?: string
          phone?: string | null
          synced_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pco_roster_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      pco_sync_log: {
        Row: {
          error: string | null
          id: string
          ministry_id: string
          ran_at: string
          resource: string
          rows_upserted: number
          status: string
        }
        Insert: {
          error?: string | null
          id?: string
          ministry_id: string
          ran_at?: string
          resource: string
          rows_upserted?: number
          status: string
        }
        Update: {
          error?: string | null
          id?: string
          ministry_id?: string
          ran_at?: string
          resource?: string
          rows_upserted?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "pco_sync_log_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      prayer_interactions: {
        Row: {
          body: string | null
          created_at: string
          id: string
          kind: string
          ministry_id: string
          prayer_request_id: string
          profile_id: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          kind: string
          ministry_id: string
          prayer_request_id: string
          profile_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          ministry_id?: string
          prayer_request_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prayer_interactions_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prayer_interactions_prayer_request_id_fkey"
            columns: ["prayer_request_id"]
            referencedRelation: "prayer_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prayer_interactions_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      prayer_requests: {
        Row: {
          answered_note: string | null
          body: string
          created_at: string
          group_id: string | null
          id: string
          is_anonymous: boolean
          ministry_id: string
          profile_id: string
          status: Database["public"]["Enums"]["prayer_status"]
          visibility: Database["public"]["Enums"]["prayer_visibility"]
        }
        Insert: {
          answered_note?: string | null
          body: string
          created_at?: string
          group_id?: string | null
          id?: string
          is_anonymous?: boolean
          ministry_id: string
          profile_id: string
          status?: Database["public"]["Enums"]["prayer_status"]
          visibility?: Database["public"]["Enums"]["prayer_visibility"]
        }
        Update: {
          answered_note?: string | null
          body?: string
          created_at?: string
          group_id?: string | null
          id?: string
          is_anonymous?: boolean
          ministry_id?: string
          profile_id?: string
          status?: Database["public"]["Enums"]["prayer_status"]
          visibility?: Database["public"]["Enums"]["prayer_visibility"]
        }
        Relationships: [
          {
            foreignKeyName: "prayer_requests_group_id_fkey"
            columns: ["group_id"]
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prayer_requests_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prayer_requests_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string
          id: string
          organization_id: string
          pco_person_id: string | null
          phone: string | null
          photo_url: string | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name: string
          id: string
          organization_id: string
          pco_person_id?: string | null
          phone?: string | null
          photo_url?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          organization_id?: string
          pco_person_id?: string | null
          phone?: string | null
          photo_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_organization_id_fkey"
            columns: ["organization_id"]
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      push_outbox: {
        Row: {
          body: string | null
          created_at: string
          dedupe_key: string
          id: string
          kind: Database["public"]["Enums"]["push_kind"]
          ministry_id: string
          profile_id: string
          ref_id: string | null
          result: string | null
          sent_at: string | null
          title: string | null
        }
        Insert: {
          body?: string | null
          created_at?: string
          dedupe_key: string
          id?: string
          kind: Database["public"]["Enums"]["push_kind"]
          ministry_id: string
          profile_id: string
          ref_id?: string | null
          result?: string | null
          sent_at?: string | null
          title?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string
          dedupe_key?: string
          id?: string
          kind?: Database["public"]["Enums"]["push_kind"]
          ministry_id?: string
          profile_id?: string
          ref_id?: string | null
          result?: string | null
          sent_at?: string | null
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "push_outbox_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_outbox_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      push_tokens: {
        Row: {
          created_at: string
          expo_token: string
          id: string
          ministry_id: string
          profile_id: string
        }
        Insert: {
          created_at?: string
          expo_token: string
          id?: string
          ministry_id: string
          profile_id: string
        }
        Update: {
          created_at?: string
          expo_token?: string
          id?: string
          ministry_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_tokens_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_tokens_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sanity_sync_log: {
        Row: {
          action: string
          document_type: string
          id: string
          sanity_id: string
          synced_at: string
        }
        Insert: {
          action: string
          document_type: string
          id?: string
          sanity_id: string
          synced_at?: string
        }
        Update: {
          action?: string
          document_type?: string
          id?: string
          sanity_id?: string
          synced_at?: string
        }
        Relationships: []
      }
      score_config: {
        Row: {
          id: string
          key: string
          ministry_id: string
          updated_at: string
          updated_by: string | null
          value: number
        }
        Insert: {
          id?: string
          key: string
          ministry_id: string
          updated_at?: string
          updated_by?: string | null
          value: number
        }
        Update: {
          id?: string
          key?: string
          ministry_id?: string
          updated_at?: string
          updated_by?: string | null
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "score_config_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      score_config_changes: {
        Row: {
          changed_at: string
          changed_by: string | null
          id: string
          key: string
          ministry_id: string
          new_value: number
          old_value: number | null
          reason: string
        }
        Insert: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          key: string
          ministry_id: string
          new_value: number
          old_value?: number | null
          reason: string
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          key?: string
          ministry_id?: string
          new_value?: number
          old_value?: number | null
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "score_config_changes_changed_by_fkey"
            columns: ["changed_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "score_config_changes_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      season_flags: {
        Row: {
          created_at: string
          ends_on: string
          id: string
          ministry_id: string
          profile_id: string
          set_by: string | null
          starts_on: string
        }
        Insert: {
          created_at?: string
          ends_on: string
          id?: string
          ministry_id: string
          profile_id: string
          set_by?: string | null
          starts_on?: string
        }
        Update: {
          created_at?: string
          ends_on?: string
          id?: string
          ministry_id?: string
          profile_id?: string
          set_by?: string | null
          starts_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "season_flags_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "season_flags_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "season_flags_set_by_fkey"
            columns: ["set_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      serve_claim_optins: {
        Row: {
          claim_id: string
          created_at: string
          id: string
          ministry_id: string
          profile_id: string
        }
        Insert: {
          claim_id: string
          created_at?: string
          id?: string
          ministry_id: string
          profile_id: string
        }
        Update: {
          claim_id?: string
          created_at?: string
          id?: string
          ministry_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "serve_claim_optins_claim_id_fkey"
            columns: ["claim_id"]
            referencedRelation: "serve_claims"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "serve_claim_optins_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "serve_claim_optins_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      serve_claims: {
        Row: {
          claimed_by: string | null
          confirmed_at: string | null
          created_at: string
          group_id: string
          id: string
          ministry_id: string
          opportunity_id: string
        }
        Insert: {
          claimed_by?: string | null
          confirmed_at?: string | null
          created_at?: string
          group_id: string
          id?: string
          ministry_id: string
          opportunity_id: string
        }
        Update: {
          claimed_by?: string | null
          confirmed_at?: string | null
          created_at?: string
          group_id?: string
          id?: string
          ministry_id?: string
          opportunity_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "serve_claims_claimed_by_fkey"
            columns: ["claimed_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "serve_claims_group_id_fkey"
            columns: ["group_id"]
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "serve_claims_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "serve_claims_opportunity_id_fkey"
            columns: ["opportunity_id"]
            referencedRelation: "serve_opportunities"
            referencedColumns: ["id"]
          },
        ]
      }
      serve_logs: {
        Row: {
          created_at: string
          id: string
          logged_by: string | null
          ministry_id: string
          opportunity_id: string | null
          profile_id: string
          served_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          logged_by?: string | null
          ministry_id: string
          opportunity_id?: string | null
          profile_id: string
          served_at: string
        }
        Update: {
          created_at?: string
          id?: string
          logged_by?: string | null
          ministry_id?: string
          opportunity_id?: string | null
          profile_id?: string
          served_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "serve_logs_logged_by_fkey"
            columns: ["logged_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "serve_logs_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "serve_logs_opportunity_id_fkey"
            columns: ["opportunity_id"]
            referencedRelation: "serve_opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "serve_logs_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      serve_opportunities: {
        Row: {
          active: boolean
          church_center_url: string | null
          created_at: string
          description: string | null
          id: string
          ministry_id: string
          pco_signup_id: string | null
          registration_open: boolean
          serve_at: string | null
          synced_at: string | null
          title: string
          when_text: string | null
        }
        Insert: {
          active?: boolean
          church_center_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          ministry_id: string
          pco_signup_id?: string | null
          registration_open?: boolean
          serve_at?: string | null
          synced_at?: string | null
          title: string
          when_text?: string | null
        }
        Update: {
          active?: boolean
          church_center_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          ministry_id?: string
          pco_signup_id?: string | null
          registration_open?: boolean
          serve_at?: string | null
          synced_at?: string | null
          title?: string
          when_text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "serve_opportunities_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      user_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
          id: string
          ministry_id: string
        }
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
          id?: string
          ministry_id: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
          id?: string
          ministry_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_blocks_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_checkins: {
        Row: {
          created_at: string
          group_id: string
          id: string
          ministry_id: string
          note: string | null
          profile_id: string
          scale: number
          updated_at: string
          week_of: string
        }
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          ministry_id: string
          note?: string | null
          profile_id: string
          scale: number
          updated_at?: string
          week_of: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          ministry_id?: string
          note?: string | null
          profile_id?: string
          scale?: number
          updated_at?: string
          week_of?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_checkins_group_id_fkey"
            columns: ["group_id"]
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_checkins_ministry_id_fkey"
            columns: ["ministry_id"]
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_checkins_profile_id_fkey"
            columns: ["profile_id"]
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
      chat_images_to_remove: {
        Args: { p_limit?: number; p_ministry: string }
        Returns: {
          path: string
        }[]
      }
      check_invite: {
        Args: { p_code: string }
        Returns: {
          ministry_name: string
          role: Database["public"]["Enums"]["ministry_role"]
        }[]
      }
      clear_pco_match: { Args: { p_profile: string }; Returns: undefined }
      confirm_group_serve: {
        Args: { p_claim: string; p_served: string[]; p_served_on: string }
        Returns: number
      }
      confirm_pco_match: {
        Args: { p_pco_person_id: string; p_profile: string }
        Returns: undefined
      }
      delete_my_account: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      fn_can_read_profile: { Args: { p_profile: string }; Returns: boolean }
      fn_can_see_prayer: {
        Args: {
          p_group: string
          p_ministry: string
          p_visibility: Database["public"]["Enums"]["prayer_visibility"]
        }
        Returns: boolean
      }
      fn_can_upload_chat_image: { Args: { p_name: string }; Returns: boolean }
      fn_ensure_membership: {
        Args: {
          p_full_name: string
          p_ministry: string
          p_phone: string
          p_role: Database["public"]["Enums"]["ministry_role"]
        }
        Returns: boolean
      }
      fn_has_blocked: { Args: { p_profile: string }; Returns: boolean }
      fn_in_group: {
        Args: { p_group: string; p_ministry: string }
        Returns: boolean
      }
      fn_is_admin: { Args: { p_ministry: string }; Returns: boolean }
      fn_is_leader: { Args: { p_ministry: string }; Returns: boolean }
      fn_is_meeting_week: {
        Args: { p_day: string; p_every: number; p_start: string }
        Returns: boolean
      }
      fn_is_ministry_member: {
        Args: { p_ministry: string; p_profile: string }
        Returns: boolean
      }
      fn_leads_group: {
        Args: { p_group: string; p_ministry: string }
        Returns: boolean
      }
      fn_leads_member: {
        Args: { p_ministry: string; p_profile: string }
        Returns: boolean
      }
      fn_ministry_role: {
        Args: { p_ministry: string }
        Returns: Database["public"]["Enums"]["ministry_role"]
      }
      fn_ministry_timezone: { Args: { p_ministry: string }; Returns: string }
      fn_open_report: {
        Args: {
          p_target: string
          p_type: Database["public"]["Enums"]["report_target"]
        }
        Returns: boolean
      }
      fn_open_signup: { Args: { p_ministry: string }; Returns: boolean }
      fn_oversees: { Args: { p_ministry: string }; Returns: boolean }
      generate_meetings: {
        Args: { p_ministry: string; p_weeks?: number }
        Returns: number
      }
      group_contact_logs: {
        Args: { p_group: string }
        Returns: {
          contacted_at: string
          leader_id: string
          method: Database["public"]["Enums"]["contact_method"]
          profile_id: string
        }[]
      }
      group_prayer_wall: {
        Args: { p_group: string }
        Returns: {
          answered_note: string
          author_id: string
          author_name: string
          body: string
          comment_count: number
          created_at: string
          group_id: string
          i_prayed: boolean
          id: string
          is_anonymous: boolean
          is_mine: boolean
          prayed_count: number
          status: Database["public"]["Enums"]["prayer_status"]
          visibility: Database["public"]["Enums"]["prayer_visibility"]
        }[]
      }
      group_tiers: {
        Args: { p_group: string }
        Returns: {
          as_of: string
          is_new: boolean
          paused: boolean
          profile_id: string
          tier: string
          trend: string
          velocity_alert: boolean
        }[]
      }
      join_ministry: {
        Args: { p_full_name: string; p_ministry: string; p_phone?: string }
        Returns: string
      }
      list_open_ministries: {
        Args: Record<PropertyKey, never>
        Returns: {
          ministry_id: string
          ministry_name: string
          organization_name: string
        }[]
      }
      mark_attendance: {
        Args: { p_excused?: string[]; p_meeting: string; p_present: string[] }
        Returns: undefined
      }
      ministry_overseers: {
        Args: { p_ministry: string }
        Returns: {
          full_name: string
          profile_id: string
        }[]
      }
      ministry_people: {
        Args: { p_ministry: string }
        Returns: {
          full_name: string
          is_leader: boolean
          profile_id: string
        }[]
      }
      my_progress: {
        Args: { p_ministry: string }
        Returns: {
          as_of: string
          gatherings_attended_90d: number
          is_new: boolean
          lessons_completed: number
          meetings_attended_90d: number
          tier: string
          times_served: number
          trend: string
        }[]
      }
      place_member: {
        Args: { p_group: string; p_profile: string }
        Returns: undefined
      }
      post_ministry_message: {
        Args: {
          p_body: string
          p_image_height?: number
          p_image_path?: string
          p_image_width?: number
          p_mentions?: string[]
          p_ministry: string
        }
        Returns: {
          body: string
          created_at: string
          id: string
          image_height: number | null
          image_path: string | null
          image_width: number | null
          mentions: string[]
          ministry_id: string
          profile_id: string
        }
        SetofOptions: {
          from: "*"
          to: "ministry_messages"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      prayer_comments: {
        Args: { p_request: string }
        Returns: {
          author_id: string
          author_name: string
          body: string
          created_at: string
          id: string
          is_mine: boolean
        }[]
      }
      prayer_wall: {
        Args: { p_ministry: string }
        Returns: {
          answered_note: string
          author_id: string
          author_name: string
          body: string
          comment_count: number
          created_at: string
          group_id: string
          i_prayed: boolean
          id: string
          is_anonymous: boolean
          is_mine: boolean
          prayed_count: number
          status: Database["public"]["Enums"]["prayer_status"]
          visibility: Database["public"]["Enums"]["prayer_visibility"]
        }[]
      }
      redeem_invite: {
        Args: { p_code: string; p_full_name?: string; p_phone?: string }
        Returns: string
      }
      register_push_token: {
        Args: { p_ministry: string; p_token: string }
        Returns: undefined
      }
      resolve_report: {
        Args: { p_remove: boolean; p_report: string }
        Returns: undefined
      }
      set_group_leader: {
        Args: {
          p_group: string
          p_profile: string
          p_role: Database["public"]["Enums"]["ministry_role"]
        }
        Returns: undefined
      }
      set_score_config: {
        Args: {
          p_key: string
          p_ministry: string
          p_reason: string
          p_value: number
        }
        Returns: undefined
      }
      submit_checkin: {
        Args: { p_ministry: string; p_note?: string; p_scale: number }
        Returns: {
          created_at: string
          group_id: string
          id: string
          ministry_id: string
          note: string | null
          profile_id: string
          scale: number
          updated_at: string
          week_of: string
        }
        SetofOptions: {
          from: "*"
          to: "weekly_checkins"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      attendance_status: "present" | "absent" | "excused"
      contact_method: "call" | "text" | "in_person" | "other"
      group_status: "forming" | "active" | "archived"
      message_reaction: "heart" | "thumbs_up" | "pray" | "amen" | "laugh"
      ministry_alert_kind: "leader_post" | "mention"
      ministry_role: "member" | "co_leader" | "leader" | "admin"
      prayer_status: "open" | "answered" | "archived"
      prayer_visibility: "group" | "ministry"
      push_kind:
        | "group_message"
        | "ministry_mention"
        | "ministry_post"
        | "ministry_message"
        | "leader_message"
        | "meeting_reminder"
        | "attendance_prompt"
        | "weekly_questions"
        | "checkin_prompt"
        | "leader_digest"
      report_status: "open" | "reviewed" | "actioned"
      report_target:
        | "group_message"
        | "prayer_request"
        | "prayer_comment"
        | "ministry_message"
        | "leader_message"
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
      attendance_status: ["present", "absent", "excused"],
      contact_method: ["call", "text", "in_person", "other"],
      group_status: ["forming", "active", "archived"],
      message_reaction: ["heart", "thumbs_up", "pray", "amen", "laugh"],
      ministry_alert_kind: ["leader_post", "mention"],
      ministry_role: ["member", "co_leader", "leader", "admin"],
      prayer_status: ["open", "answered", "archived"],
      prayer_visibility: ["group", "ministry"],
      push_kind: [
        "group_message",
        "ministry_mention",
        "ministry_post",
        "ministry_message",
        "leader_message",
        "meeting_reminder",
        "attendance_prompt",
        "weekly_questions",
        "checkin_prompt",
        "leader_digest",
      ],
      report_status: ["open", "reviewed", "actioned"],
      report_target: [
        "group_message",
        "prayer_request",
        "prayer_comment",
        "ministry_message",
        "leader_message",
      ],
    },
  },
} as const
