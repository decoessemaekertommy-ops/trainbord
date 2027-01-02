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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      app_errors: {
        Row: {
          at: string
          device: string
          id: string
          message: string
          page: string
          place: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          at?: string
          device?: string
          id?: string
          message: string
          page?: string
          place?: string
          user_id?: string | null
        }
        Update: {
          at?: string
          device?: string
          id?: string
          message?: string
          page?: string
          place?: string
          user_id?: string | null
        }
        Relationships: []
      }
      athlete_pauses: {
        Row: { id: string; athlete_id: string; from_day: string; back_on: string; weeks: number; ended_at: string | null; created_at: string }
        ComputedFields: never
        Insert: { athlete_id: string; back_on: string; weeks: number }
        Update: { back_on?: string }
        Relationships: []
      }
      athletes: {
        Row: {
          birth_date: string | null
          created_at: string
          created_by: string | null
          email: string
          equipment: string[]
          first_name: string
          goal: string
          height_cm: number | null
          id: string
          last_name: string
          level: string
          limitations: string
          phone: string
          photo_path: string | null
          session_minutes: number | null
          sex: string
          sport: string
          sports: string[]
          training_days: number[]
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          created_at?: string
          created_by?: string | null
          email?: string
          equipment?: string[]
          first_name: string
          goal?: string
          height_cm?: number | null
          id?: string
          last_name?: string
          level?: string
          limitations?: string
          phone?: string
          photo_path?: string | null
          session_minutes?: number | null
          sex?: string
          sport?: string
          sports?: string[]
          training_days?: number[]
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          birth_date?: string | null
          created_at?: string
          created_by?: string | null
          email?: string
          equipment?: string[]
          first_name?: string
          goal?: string
          height_cm?: number | null
          id?: string
          last_name?: string
          level?: string
          limitations?: string
          phone?: string
          photo_path?: string | null
          session_minutes?: number | null
          sex?: string
          sport?: string
          sports?: string[]
          training_days?: number[]
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      bella_questions: {
        Row: {
          answer: string | null
          day: string
          id: string
          lang: string
          question: string
          times: number
          who: string
        }
        ComputedFields: never
        Insert: {
          answer?: string | null
          day?: string
          id?: string
          lang: string
          question: string
          times?: number
          who: string
        }
        Update: {
          answer?: string | null
          day?: string
          id?: string
          lang?: string
          question?: string
          times?: number
          who?: string
        }
        Relationships: []
      }
      body_metrics: {
        Row: {
          athlete_id: string
          body_fat_pct: number | null
          created_at: string
          created_by: string | null
          extra: NonNullable<Json>
          hrv_ms: number | null
          id: string
          measured_on: string
          resting_hr: number | null
          sleep_h: number | null
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          body_fat_pct?: number | null
          created_at?: string
          created_by?: string | null
          extra?: NonNullable<Json>
          hrv_ms?: number | null
          id?: string
          measured_on?: string
          resting_hr?: number | null
          sleep_h?: number | null
          weight_kg?: number | null
        }
        Update: {
          athlete_id?: string
          body_fat_pct?: number | null
          created_at?: string
          created_by?: string | null
          extra?: NonNullable<Json>
          hrv_ms?: number | null
          id?: string
          measured_on?: string
          resting_hr?: number | null
          sleep_h?: number | null
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "body_metrics_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      cal_feeds: {
        Row: {
          created_at: string
          duration_min: number
          token: string
          trainer_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_min?: number
          token: string
          trainer_id: string
        }
        Update: {
          created_at?: string
          duration_min?: number
          token?: string
          trainer_id?: string
        }
        Relationships: []
      }
      check_ins: {
        Row: {
          answers: NonNullable<Json>
          athlete_id: string
          bodyweight_kg: number | null
          coach_athlete_id: string
          coach_response: string
          created_at: string
          energy: number | null
          id: string
          motivation: number | null
          nutrition_adherence: number | null
          questions: string
          reviewed_at: string | null
          sleep_quality: number | null
          soreness: number | null
          stress: number | null
          struggles: string
          submitted_at: string | null
          training_adherence: number | null
          updated_at: string
          week_start: string
          wins: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          athlete_id: string
          bodyweight_kg?: number | null
          coach_athlete_id: string
          coach_response?: string
          created_at?: string
          energy?: number | null
          id?: string
          motivation?: number | null
          nutrition_adherence?: number | null
          questions?: string
          reviewed_at?: string | null
          sleep_quality?: number | null
          soreness?: number | null
          stress?: number | null
          struggles?: string
          submitted_at?: string | null
          training_adherence?: number | null
          updated_at?: string
          week_start: string
          wins?: string
        }
        Update: {
          answers?: NonNullable<Json>
          athlete_id?: string
          bodyweight_kg?: number | null
          coach_athlete_id?: string
          coach_response?: string
          created_at?: string
          energy?: number | null
          id?: string
          motivation?: number | null
          nutrition_adherence?: number | null
          questions?: string
          reviewed_at?: string | null
          sleep_quality?: number | null
          soreness?: number | null
          stress?: number | null
          struggles?: string
          submitted_at?: string | null
          training_adherence?: number | null
          updated_at?: string
          week_start?: string
          wins?: string
        }
        Relationships: [
          {
            foreignKeyName: "check_ins_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "check_ins_coach_athlete_id_fkey"
            columns: ["coach_athlete_id"]
            isOneToOne: false
            referencedRelation: "coach_athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      class_bookings: {
        Row: {
          athlete_id: string
          class_id: string
          created_at: string
          id: string
          workout_id: string | null
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          class_id: string
          created_at?: string
          id?: string
          workout_id?: string | null
        }
        Update: {
          athlete_id?: string
          class_id?: string
          created_at?: string
          id?: string
          workout_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "class_bookings_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_bookings_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "group_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_bookings_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "exercise_history"
            referencedColumns: ["workout_id"]
          },
          {
            foreignKeyName: "class_bookings_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      class_waitlist: {
        Row: {
          athlete_id: string
          class_id: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          class_id: string
          created_at?: string
          id?: string
        }
        Update: {
          athlete_id?: string
          class_id?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_waitlist_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_waitlist_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "group_classes"
            referencedColumns: ["id"]
          },
        ]
      }
      client_goals: {
        Row: {
          athlete_id: string
          created_at: string
          created_by: string | null
          distance_m: number | null
          due: string
          exercise_name: string
          id: string
          kind: string
          reached_on: string | null
          start_date: string
          start_value: number | null
          target: number
          title: string
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          created_at?: string
          created_by?: string | null
          distance_m?: number | null
          due: string
          exercise_name?: string
          id?: string
          kind: string
          reached_on?: string | null
          start_date?: string
          start_value?: number | null
          target?: number
          title?: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          created_by?: string | null
          distance_m?: number | null
          due?: string
          exercise_name?: string
          id?: string
          kind?: string
          reached_on?: string | null
          start_date?: string
          start_value?: number | null
          target?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_goals_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      client_invites: {
        Row: {
          client_id: string
          created_at: string
          expires_at: string
          token: string
          trainer_id: string
          used_at: string | null
          used_by: string | null
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          expires_at?: string
          token: string
          trainer_id: string
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          client_id?: string
          created_at?: string
          expires_at?: string
          token?: string
          trainer_id?: string
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_invites_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_links: {
        Row: {
          client_id: string
          email: string
          linked_at: string
          trainer_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          email?: string
          linked_at?: string
          trainer_id: string
          user_id: string
        }
        Update: {
          client_id?: string
          email?: string
          linked_at?: string
          trainer_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_links_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_task_days: {
        Row: {
          athlete_id: string
          created_at: string
          day: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          created_at?: string
          day: string
          task_id: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          day?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_task_days_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_task_days_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "client_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      client_tasks: {
        Row: {
          athlete_id: string
          coach_id: string | null
          company_id: string
          created_at: string
          ended_at: string | null
          id: string
          items: NonNullable<Json>
          note: string
          per_week: number
          title: string
          until: string | null
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          coach_id?: string | null
          company_id?: string
          created_at?: string
          ended_at?: string | null
          id?: string
          items?: NonNullable<Json>
          note?: string
          per_week?: number
          title: string
          until?: string | null
        }
        Update: {
          athlete_id?: string
          coach_id?: string | null
          company_id?: string
          created_at?: string
          ended_at?: string | null
          id?: string
          items?: NonNullable<Json>
          note?: string
          per_week?: number
          title?: string
          until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_tasks_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_tasks_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          birth_date: string | null
          consent_at: string | null
          created_at: string
          email: string
          first_name: string
          goals: string[]
          id: string
          last_name: string
          measures: NonNullable<Json>
          notes: NonNullable<Json>
          phone: string
          photo: string
          program_id: string | null
          sex: string
          start_date: string
          status: string
          template_ids: string[]
          trainer_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          consent_at?: string | null
          created_at?: string
          email?: string
          first_name: string
          goals?: string[]
          id?: string
          last_name: string
          measures?: NonNullable<Json>
          notes?: NonNullable<Json>
          phone?: string
          photo?: string
          program_id?: string | null
          sex?: string
          start_date?: string
          status?: string
          template_ids?: string[]
          trainer_id?: string
          updated_at?: string
        }
        Update: {
          birth_date?: string | null
          consent_at?: string | null
          created_at?: string
          email?: string
          first_name?: string
          goals?: string[]
          id?: string
          last_name?: string
          measures?: NonNullable<Json>
          notes?: NonNullable<Json>
          phone?: string
          photo?: string
          program_id?: string | null
          sex?: string
          start_date?: string
          status?: string
          template_ids?: string[]
          trainer_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clients_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_assessments: {
        Row: {
          answers: NonNullable<Json>
          athlete_id: string
          coach_id: string
          company_id: string | null
          created_at: string
          held_on: string
          id: string
          kind: string
          next_review: string | null
          photos: string[]
          updated_at: string
          workout_id: string | null
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          athlete_id: string
          coach_id?: string
          company_id?: string | null
          created_at?: string
          held_on?: string
          id?: string
          kind: string
          next_review?: string | null
          photos?: string[]
          updated_at?: string
          workout_id?: string | null
        }
        Update: {
          answers?: NonNullable<Json>
          athlete_id?: string
          coach_id?: string
          company_id?: string | null
          created_at?: string
          held_on?: string
          id?: string
          kind?: string
          next_review?: string | null
          photos?: string[]
          updated_at?: string
          workout_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "coach_assessments_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coach_assessments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coach_assessments_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "exercise_history"
            referencedColumns: ["workout_id"]
          },
          {
            foreignKeyName: "coach_assessments_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_athletes: {
        Row: {
          athlete_id: string
          coach_id: string
          company_id: string | null
          created_at: string
          ended_at: string | null
          goals: string[]
          id: string
          shares_independent_training: boolean
          started_on: string
          status: Database["public"]["Enums"]["coach_link_status"]
          tags: string[]
          updated_at: string
          welcomed_at: string | null
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          coach_id?: string
          company_id?: string | null
          created_at?: string
          ended_at?: string | null
          goals?: string[]
          id?: string
          shares_independent_training?: boolean
          started_on?: string
          status?: Database["public"]["Enums"]["coach_link_status"]
          tags?: string[]
          updated_at?: string
          welcomed_at?: string | null
        }
        Update: {
          athlete_id?: string
          coach_id?: string
          company_id?: string | null
          created_at?: string
          ended_at?: string | null
          goals?: string[]
          id?: string
          shares_independent_training?: boolean
          started_on?: string
          status?: Database["public"]["Enums"]["coach_link_status"]
          tags?: string[]
          updated_at?: string
          welcomed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "coach_athletes_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coach_athletes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_invites: {
        Row: {
          coach_athlete_id: string
          coach_id: string
          created_at: string
          email: string
          expires_at: string
          id: string
          token_hash: string
          used_at: string | null
          used_by: string | null
        }
        ComputedFields: never
        Insert: {
          coach_athlete_id: string
          coach_id: string
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          token_hash: string
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          coach_athlete_id?: string
          coach_id?: string
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          token_hash?: string
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "coach_invites_coach_athlete_id_fkey"
            columns: ["coach_athlete_id"]
            isOneToOne: false
            referencedRelation: "coach_athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_notes: {
        Row: {
          athlete_id: string
          body: string
          coach_id: string
          company_id: string | null
          created_at: string
          id: string
          pinned: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          body: string
          coach_id?: string
          company_id?: string | null
          created_at?: string
          id?: string
          pinned?: boolean
          updated_at?: string
        }
        Update: {
          athlete_id?: string
          body?: string
          coach_id?: string
          company_id?: string | null
          created_at?: string
          id?: string
          pinned?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "coach_notes_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coach_notes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_profiles: {
        Row: {
          bio: string
          business: string
          city: string
          country: string
          created_at: string
          equipment: NonNullable<Json>
          phone: string
          specialties: string[]
          updated_at: string
          user_id: string
          vat: string
        }
        ComputedFields: never
        Insert: {
          bio?: string
          business?: string
          city?: string
          country?: string
          created_at?: string
          equipment?: NonNullable<Json>
          phone?: string
          specialties?: string[]
          updated_at?: string
          user_id?: string
          vat?: string
        }
        Update: {
          bio?: string
          business?: string
          city?: string
          country?: string
          created_at?: string
          equipment?: NonNullable<Json>
          phone?: string
          specialties?: string[]
          updated_at?: string
          user_id?: string
          vat?: string
        }
        Relationships: []
      }
      code_redemptions: {
        Row: {
          coach_id: string | null
          company_id: string | null
          created_at: string
          id: string
          invite_id: string | null
          ok: boolean
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coach_id?: string | null
          company_id?: string | null
          created_at?: string
          id?: string
          invite_id?: string | null
          ok: boolean
          reason?: string
          user_id: string
        }
        Update: {
          coach_id?: string | null
          company_id?: string | null
          created_at?: string
          id?: string
          invite_id?: string | null
          ok?: boolean
          reason?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "code_redemptions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "code_redemptions_invite_id_fkey"
            columns: ["invite_id"]
            isOneToOne: false
            referencedRelation: "invite_codes"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          accent: string | null
          bella_on: boolean
          only_own: boolean
          created_at: string
          created_by: string | null
          deactivated_at: string | null
          id: string
          logo: string | null
          name: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accent?: string | null
          bella_on?: boolean
          only_own?: boolean
          created_at?: string
          created_by?: string | null
          deactivated_at?: string | null
          id?: string
          logo?: string | null
          name: string
          status?: string
          updated_at?: string
        }
        Update: {
          accent?: string | null
          bella_on?: boolean
          only_own?: boolean
          created_at?: string
          created_by?: string | null
          deactivated_at?: string | null
          id?: string
          logo?: string | null
          name?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      company_clients: {
        Row: {
          athlete_id: string
          company_id: string
          created_at: string
          ended_at: string | null
          id: string
          referred_by: string | null
          show_program: boolean
          started_on: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          company_id: string
          created_at?: string
          ended_at?: string | null
          id?: string
          referred_by?: string | null
          show_program?: boolean
          started_on?: string
          status?: string
          updated_at?: string
        }
        Update: {
          athlete_id?: string
          company_id?: string
          created_at?: string
          ended_at?: string | null
          id?: string
          referred_by?: string | null
          show_program?: boolean
          started_on?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_clients_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_clients_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      company_members: {
        Row: {
          coach_code: string | null
          company_id: string
          created_at: string
          id: string
          is_admin: boolean
          is_coach: boolean
          joined_at: string
          left_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coach_code?: string | null
          company_id: string
          created_at?: string
          id?: string
          is_admin?: boolean
          is_coach?: boolean
          joined_at?: string
          left_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          coach_code?: string | null
          company_id?: string
          created_at?: string
          id?: string
          is_admin?: boolean
          is_coach?: boolean
          joined_at?: string
          left_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_members_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_exercises: {
        Row: {
          category: string
          id: string
          name: string
          trainer_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          id?: string
          name: string
          trainer_id?: string
        }
        Update: {
          category?: string
          id?: string
          name?: string
          trainer_id?: string
        }
        Relationships: []
      }
      daily_nutrition_goals: {
        Row: {
          athlete_id: string
          carbs_g: number | null
          created_at: string
          fat_g: number | null
          kcal: number | null
          protein_g: number | null
          valid_from: string
          water_ml: number | null
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          carbs_g?: number | null
          created_at?: string
          fat_g?: number | null
          kcal?: number | null
          protein_g?: number | null
          valid_from?: string
          water_ml?: number | null
        }
        Update: {
          athlete_id?: string
          carbs_g?: number | null
          created_at?: string
          fat_g?: number | null
          kcal?: number | null
          protein_g?: number | null
          valid_from?: string
          water_ml?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "daily_nutrition_goals_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_aliases: {
        Row: {
          alias: string
          exercise_id: string
        }
        ComputedFields: never
        Insert: {
          alias: string
          exercise_id: string
        }
        Update: {
          alias?: string
          exercise_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercise_aliases_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      exercises: {
        Row: {
          category: string
          created_at: string
          equipment: string[]
          hidden: boolean
          id: string
          instructions: NonNullable<Json>
          is_unilateral: boolean
          media: NonNullable<Json>
          modality: string
          name: string
          names: NonNullable<Json>
          owner_id: string | null
          primary_muscles: string[]
          secondary_muscles: string[]
          slug: string | null
          tracking: Database["public"]["Enums"]["tracking_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          equipment?: string[]
          hidden?: boolean
          id?: string
          instructions?: NonNullable<Json>
          is_unilateral?: boolean
          media?: NonNullable<Json>
          modality?: string
          name: string
          names?: NonNullable<Json>
          owner_id?: string | null
          primary_muscles?: string[]
          secondary_muscles?: string[]
          slug?: string | null
          tracking?: Database["public"]["Enums"]["tracking_type"]
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          equipment?: string[]
          hidden?: boolean
          id?: string
          instructions?: NonNullable<Json>
          is_unilateral?: boolean
          media?: NonNullable<Json>
          modality?: string
          name?: string
          names?: NonNullable<Json>
          owner_id?: string | null
          primary_muscles?: string[]
          secondary_muscles?: string[]
          slug?: string | null
          tracking?: Database["public"]["Enums"]["tracking_type"]
          updated_at?: string
        }
        Relationships: []
      }
      favorite_foods: {
        Row: {
          athlete_id: string
          created_at: string
          food_id: string
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          created_at?: string
          food_id: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          food_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorite_foods_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorite_foods_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
        ]
      }
      faq_counts: {
        Row: { key: string; times: number }
        ComputedFields: never
        Insert: { key: string; times?: number }
        Update: { key?: string; times?: number }
        Relationships: []
      }
      food_diary: {
        Row: {
          athlete_id: string
          created_at: string
          day: string
          id: string
          notes: string
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          created_at?: string
          day: string
          id?: string
          notes?: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          day?: string
          id?: string
          notes?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_diary_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      food_diary_items: {
        Row: {
          amount: number
          carbs_g: number | null
          created_at: string
          diary_id: string
          fat_g: number | null
          fiber_g: number | null
          food_id: string
          id: string
          kcal: number | null
          meal: Database["public"]["Enums"]["meal"]
          protein_g: number | null
          salt_g: number | null
          sat_fat_g: number | null
          sugars_g: number | null
          unit: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          carbs_g?: number | null
          created_at?: string
          diary_id: string
          fat_g?: number | null
          fiber_g?: number | null
          food_id: string
          id?: string
          kcal?: number | null
          meal: Database["public"]["Enums"]["meal"]
          protein_g?: number | null
          salt_g?: number | null
          sat_fat_g?: number | null
          sugars_g?: number | null
          unit: string
        }
        Update: {
          amount?: number
          carbs_g?: number | null
          created_at?: string
          diary_id?: string
          fat_g?: number | null
          fiber_g?: number | null
          food_id?: string
          id?: string
          kcal?: number | null
          meal?: Database["public"]["Enums"]["meal"]
          protein_g?: number | null
          salt_g?: number | null
          sat_fat_g?: number | null
          sugars_g?: number | null
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_diary_items_diary_id_fkey"
            columns: ["diary_id"]
            isOneToOne: false
            referencedRelation: "food_diary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_diary_items_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
        ]
      }
      food_nutrients: {
        Row: {
          amount: number
          food_id: string
          nutrient: string
          unit: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          food_id: string
          nutrient: string
          unit: string
        }
        Update: {
          amount?: number
          food_id?: string
          nutrient?: string
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_nutrients_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
        ]
      }
      food_portions: {
        Row: {
          amount: number
          food_id: string
          id: string
          label: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          food_id: string
          id?: string
          label: string
        }
        Update: {
          amount?: number
          food_id?: string
          id?: string
          label?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_portions_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
        ]
      }
      foods: {
        Row: {
          barcode: string | null
          basis: string
          brand: string | null
          carbs_g: number | null
          created_at: string
          created_by: string | null
          fat_g: number | null
          fetched_at: string | null
          fiber_g: number | null
          id: string
          kcal: number | null
          name: string
          protein_g: number | null
          salt_g: number | null
          sat_fat_g: number | null
          serving_label: string | null
          serving_size: number | null
          source: Database["public"]["Enums"]["food_source"]
          source_id: string | null
          sugars_g: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          barcode?: string | null
          basis?: string
          brand?: string | null
          carbs_g?: number | null
          created_at?: string
          created_by?: string | null
          fat_g?: number | null
          fetched_at?: string | null
          fiber_g?: number | null
          id?: string
          kcal?: number | null
          name: string
          protein_g?: number | null
          salt_g?: number | null
          sat_fat_g?: number | null
          serving_label?: string | null
          serving_size?: number | null
          source: Database["public"]["Enums"]["food_source"]
          source_id?: string | null
          sugars_g?: number | null
          updated_at?: string
        }
        Update: {
          barcode?: string | null
          basis?: string
          brand?: string | null
          carbs_g?: number | null
          created_at?: string
          created_by?: string | null
          fat_g?: number | null
          fetched_at?: string | null
          fiber_g?: number | null
          id?: string
          kcal?: number | null
          name?: string
          protein_g?: number | null
          salt_g?: number | null
          sat_fat_g?: number | null
          serving_label?: string | null
          serving_size?: number | null
          source?: Database["public"]["Enums"]["food_source"]
          source_id?: string | null
          sugars_g?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      group_classes: {
        Row: {
          booked: number
          capacity: number
          coach_id: string
          company_id: string | null
          created_at: string
          ends_at: string
          format: string
          id: string
          info: string
          location: string
          starts_at: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booked?: number
          capacity: number
          coach_id?: string
          company_id?: string | null
          created_at?: string
          ends_at: string
          format: string
          id?: string
          info?: string
          location?: string
          starts_at: string
          title?: string
          updated_at?: string
        }
        Update: {
          booked?: number
          capacity?: number
          coach_id?: string
          company_id?: string | null
          created_at?: string
          ends_at?: string
          format?: string
          id?: string
          info?: string
          location?: string
          starts_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_classes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      guardian_consents: {
        Row: {
          expires_at: string
          granted_at: string | null
          guardian_name: string | null
          health: boolean
          hint: string
          id: string
          relation: string | null
          requested_at: string
          token_hash: string
          user_id: string
          withdrawn_at: string | null
        }
        ComputedFields: never
        Insert: {
          expires_at?: string
          granted_at?: string | null
          guardian_name?: string | null
          health?: boolean
          hint: string
          id?: string
          relation?: string | null
          requested_at?: string
          token_hash: string
          user_id: string
          withdrawn_at?: string | null
        }
        Update: {
          expires_at?: string
          granted_at?: string | null
          guardian_name?: string | null
          health?: boolean
          hint?: string
          id?: string
          relation?: string | null
          requested_at?: string
          token_hash?: string
          user_id?: string
          withdrawn_at?: string | null
        }
        Relationships: []
      }
      health_daily: {
        Row: {
          active_kcal: number | null
          athlete_id: string
          day: string
          hrv_ms: number | null
          provider: string
          resting_hr: number | null
          sleep_minutes: number | null
          steps: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active_kcal?: number | null
          athlete_id: string
          day: string
          hrv_ms?: number | null
          provider: string
          resting_hr?: number | null
          sleep_minutes?: number | null
          steps?: number | null
          updated_at?: string
        }
        Update: {
          active_kcal?: number | null
          athlete_id?: string
          day?: string
          hrv_ms?: number | null
          provider?: string
          resting_hr?: number | null
          sleep_minutes?: number | null
          steps?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "health_daily_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      health_screenings: {
        Row: {
          answers: NonNullable<Json>
          any_yes: boolean
          athlete_id: string
          client_agreed: boolean
          completed_at: string
          doctor_ok: boolean
          entered_by: string
          note: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answers: NonNullable<Json>
          any_yes?: boolean
          athlete_id: string
          client_agreed?: boolean
          completed_at?: string
          doctor_ok?: boolean
          entered_by?: string
          note?: string
          updated_at?: string
        }
        Update: {
          answers?: NonNullable<Json>
          any_yes?: boolean
          athlete_id?: string
          client_agreed?: boolean
          completed_at?: string
          doctor_ok?: boolean
          entered_by?: string
          note?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "health_screenings_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: true
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      health_workouts: {
        Row: {
          athlete_id: string
          avg_hr: number | null
          created_at: string
          distance_m: number | null
          ended_at: string
          external_id: string
          id: string
          kcal: number | null
          matched: boolean
          max_hr: number | null
          provider: string
          source_name: string
          sport: string
          started_at: string
          workout_id: string | null
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          avg_hr?: number | null
          created_at?: string
          distance_m?: number | null
          ended_at: string
          external_id: string
          id?: string
          kcal?: number | null
          matched?: boolean
          max_hr?: number | null
          provider: string
          source_name?: string
          sport: string
          started_at: string
          workout_id?: string | null
        }
        Update: {
          athlete_id?: string
          avg_hr?: number | null
          created_at?: string
          distance_m?: number | null
          ended_at?: string
          external_id?: string
          id?: string
          kcal?: number | null
          matched?: boolean
          max_hr?: number | null
          provider?: string
          source_name?: string
          sport?: string
          started_at?: string
          workout_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "health_workouts_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "health_workouts_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "exercise_history"
            referencedColumns: ["workout_id"]
          },
          {
            foreignKeyName: "health_workouts_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      intake_questions: {
        Row: {
          active: boolean
          coach_id: string | null
          company_id: string
          created_at: string
          hint: string
          id: string
          kind: string
          label: string
          options: NonNullable<Json>
          position: number
          required: boolean
          section: string
          sensitive: boolean
          template_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          coach_id?: string | null
          company_id: string
          created_at?: string
          hint?: string
          id?: string
          kind: string
          label: string
          options?: NonNullable<Json>
          position?: number
          required?: boolean
          section?: string
          sensitive?: boolean
          template_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          coach_id?: string | null
          company_id?: string
          created_at?: string
          hint?: string
          id?: string
          kind?: string
          label?: string
          options?: NonNullable<Json>
          position?: number
          required?: boolean
          section?: string
          sensitive?: boolean
          template_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "intake_questions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intake_questions_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "intake_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      intake_responses: {
        Row: {
          answered_at: string
          answered_by: string | null
          athlete_id: string
          company_id: string
          id: string
          question_id: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          answered_at?: string
          answered_by?: string | null
          athlete_id: string
          company_id: string
          id?: string
          question_id: string
          value: NonNullable<Json>
        }
        Update: {
          answered_at?: string
          answered_by?: string | null
          athlete_id?: string
          company_id?: string
          id?: string
          question_id?: string
          value?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "intake_responses_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intake_responses_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intake_responses_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "intake_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      intake_templates: {
        Row: {
          company_id: string
          created_at: string
          id: string
          intro: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          intro?: string
          name?: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          intro?: string
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "intake_templates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      invite_codes: {
        Row: {
          coach_id: string
          code_hash: string
          company_id: string
          created_at: string
          expires_at: string | null
          hint: string
          id: string
          label: string
          max_uses: number | null
          revoked_at: string | null
          role: string
          uses: number
        }
        ComputedFields: never
        Insert: {
          coach_id: string
          code_hash: string
          company_id: string
          created_at?: string
          expires_at?: string | null
          hint?: string
          id?: string
          label?: string
          max_uses?: number | null
          revoked_at?: string | null
          role?: string
          uses?: number
        }
        Update: {
          coach_id?: string
          code_hash?: string
          company_id?: string
          created_at?: string
          expires_at?: string | null
          hint?: string
          id?: string
          label?: string
          max_uses?: number | null
          revoked_at?: string | null
          role?: string
          uses?: number
        }
        Relationships: [
          {
            foreignKeyName: "invite_codes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          attachments: NonNullable<Json>
          body: string
          coach_athlete_id: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string | null
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          body: string
          coach_athlete_id: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string | null
        }
        Update: {
          attachments?: NonNullable<Json>
          body?: string
          coach_athlete_id?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_coach_athlete_id_fkey"
            columns: ["coach_athlete_id"]
            isOneToOne: false
            referencedRelation: "coach_athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      news_items: {
        Row: {
          category: string
          created_at: string
          id: string
          image_url: string | null
          lang: string
          published_at: string
          source_id: string
          summary: string
          title: string
          url: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          id?: string
          image_url?: string | null
          lang: string
          published_at: string
          source_id: string
          summary?: string
          title: string
          url: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          image_url?: string | null
          lang?: string
          published_at?: string
          source_id?: string
          summary?: string
          title?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_items_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "news_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      news_sources: {
        Row: {
          active: boolean
          category: string
          exclude: string | null
          feed_url: string
          id: string
          lang: string
          last_error: string | null
          last_ok_at: string | null
          name: string
          site_url: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category: string
          exclude?: string | null
          feed_url: string
          id: string
          lang: string
          last_error?: string | null
          last_ok_at?: string | null
          name: string
          site_url: string
        }
        Update: {
          active?: boolean
          category?: string
          exclude?: string | null
          feed_url?: string
          id?: string
          lang?: string
          last_error?: string | null
          last_ok_at?: string | null
          name?: string
          site_url?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          kind: string
          pushed_at: string | null
          read_at: string | null
          title: string
          url: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          kind: string
          pushed_at?: string | null
          read_at?: string | null
          title: string
          url?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          pushed_at?: string | null
          read_at?: string | null
          title?: string
          url?: string
          user_id?: string
        }
        Relationships: []
      }
      own_workouts: {
        Row: {
          company_id: string | null
          created_at: string
          data: NonNullable<Json>
          id: string
          kind: string
          minutes: number | null
          owner_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          data: NonNullable<Json>
          id?: string
          kind?: string
          minutes?: number | null
          owner_id?: string
          title: string
          updated_at?: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          kind?: string
          minutes?: number | null
          owner_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "own_workouts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      pass_uses: {
        Row: {
          created_by: string | null
          id: string
          note: string
          pass_id: string
          used_at: string
          workout_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_by?: string | null
          id?: string
          note?: string
          pass_id: string
          used_at?: string
          workout_id?: string | null
        }
        Update: {
          created_by?: string | null
          id?: string
          note?: string
          pass_id?: string
          used_at?: string
          workout_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pass_uses_pass_id_fkey"
            columns: ["pass_id"]
            isOneToOne: false
            referencedRelation: "session_passes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pass_uses_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: true
            referencedRelation: "exercise_history"
            referencedColumns: ["workout_id"]
          },
          {
            foreignKeyName: "pass_uses_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: true
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      personal_records: {
        Row: {
          achieved_at: string
          athlete_id: string
          created_at: string
          distance_m: number | null
          exercise_id: string | null
          exercise_name: string
          id: string
          metric: string
          value: number
          workout_id: string
          workout_set_id: string | null
        }
        ComputedFields: never
        Insert: {
          achieved_at: string
          athlete_id: string
          created_at?: string
          distance_m?: number | null
          exercise_id?: string | null
          exercise_name: string
          id?: string
          metric: string
          value: number
          workout_id: string
          workout_set_id?: string | null
        }
        Update: {
          achieved_at?: string
          athlete_id?: string
          created_at?: string
          distance_m?: number | null
          exercise_id?: string | null
          exercise_name?: string
          id?: string
          metric?: string
          value?: number
          workout_id?: string
          workout_set_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "personal_records_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personal_records_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personal_records_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "exercise_history"
            referencedColumns: ["workout_id"]
          },
          {
            foreignKeyName: "personal_records_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personal_records_workout_set_id_fkey"
            columns: ["workout_set_id"]
            isOneToOne: false
            referencedRelation: "exercise_history"
            referencedColumns: ["set_id"]
          },
          {
            foreignKeyName: "personal_records_workout_set_id_fkey"
            columns: ["workout_set_id"]
            isOneToOne: false
            referencedRelation: "workout_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_assignments: {
        Row: {
          assigned_by: string | null
          athlete_id: string
          block_adjust: Json | null
          company_id: string | null
          created_at: string
          days: number[] | null
          id: string
          minutes: number | null
          next_adjust: Json | null
          plan_id: string
          start_date: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_by?: string | null
          athlete_id: string
          block_adjust?: Json | null
          company_id?: string | null
          created_at?: string
          days?: number[] | null
          id?: string
          minutes?: number | null
          next_adjust?: Json | null
          plan_id: string
          start_date?: string
          status?: string
          updated_at?: string
        }
        Update: {
          assigned_by?: string | null
          athlete_id?: string
          block_adjust?: Json | null
          company_id?: string | null
          created_at?: string
          days?: number[] | null
          id?: string
          minutes?: number | null
          next_adjust?: Json | null
          plan_id?: string
          start_date?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_assignments_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_assignments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_assignments_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_items: {
        Row: {
          distance_m: number | null
          duration_s: number | null
          exercise_id: string | null
          exercise_name: string
          group_label: string | null
          id: string
          load_kg: number | null
          load_pct_1rm: number | null
          notes: string
          pace_s_per_km: number | null
          plan_workout_id: string
          position: number
          reps_max: number | null
          reps_min: number | null
          rest_s: number | null
          rpe: number | null
          sets: number | null
          tempo: string | null
        }
        ComputedFields: never
        Insert: {
          distance_m?: number | null
          duration_s?: number | null
          exercise_id?: string | null
          exercise_name: string
          group_label?: string | null
          id?: string
          load_kg?: number | null
          load_pct_1rm?: number | null
          notes?: string
          pace_s_per_km?: number | null
          plan_workout_id: string
          position?: number
          reps_max?: number | null
          reps_min?: number | null
          rest_s?: number | null
          rpe?: number | null
          sets?: number | null
          tempo?: string | null
        }
        Update: {
          distance_m?: number | null
          duration_s?: number | null
          exercise_id?: string | null
          exercise_name?: string
          group_label?: string | null
          id?: string
          load_kg?: number | null
          load_pct_1rm?: number | null
          notes?: string
          pace_s_per_km?: number | null
          plan_workout_id?: string
          position?: number
          reps_max?: number | null
          reps_min?: number | null
          rest_s?: number | null
          rpe?: number | null
          sets?: number | null
          tempo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "plan_items_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_items_plan_workout_id_fkey"
            columns: ["plan_workout_id"]
            isOneToOne: false
            referencedRelation: "plan_workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_workouts: {
        Row: {
          company_id: string | null
          created_at: string
          day: number | null
          est_minutes: number | null
          id: string
          kind: Database["public"]["Enums"]["workout_kind"]
          notes: string
          owner_id: string
          phase: number | null
          plan_id: string | null
          position: number
          saved: boolean
          title: string
          updated_at: string
          week: number | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          day?: number | null
          est_minutes?: number | null
          id?: string
          kind?: Database["public"]["Enums"]["workout_kind"]
          notes?: string
          owner_id?: string
          phase?: number | null
          plan_id?: string | null
          position?: number
          saved?: boolean
          title: string
          updated_at?: string
          week?: number | null
        }
        Update: {
          company_id?: string | null
          created_at?: string
          day?: number | null
          est_minutes?: number | null
          id?: string
          kind?: Database["public"]["Enums"]["workout_kind"]
          notes?: string
          owner_id?: string
          phase?: number | null
          plan_id?: string | null
          position?: number
          saved?: boolean
          title?: string
          updated_at?: string
          week?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "plan_workouts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_workouts_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          archived_at: string | null
          company_id: string | null
          created_at: string
          description: string
          duration_weeks: number | null
          goal: string
          id: string
          is_public: boolean
          kind: Database["public"]["Enums"]["workout_kind"]
          level: number | null
          owner_id: string
          sessions_per_week: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          company_id?: string | null
          created_at?: string
          description?: string
          duration_weeks?: number | null
          goal?: string
          id?: string
          is_public?: boolean
          kind?: Database["public"]["Enums"]["workout_kind"]
          level?: number | null
          owner_id?: string
          sessions_per_week?: number
          title: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          company_id?: string | null
          created_at?: string
          description?: string
          duration_weeks?: number | null
          goal?: string
          id?: string
          is_public?: boolean
          kind?: Database["public"]["Enums"]["workout_kind"]
          level?: number | null
          owner_id?: string
          sessions_per_week?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "plans_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_admins: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      premium_interest: {
        Row: { created_at: string; user_id: string }
        ComputedFields: never
        Insert: { created_at?: string; user_id?: string }
        Update: { created_at?: string; user_id?: string }
        Relationships: []
      }
      program_evaluations: {
        Row: { assignment_id: string; athlete_id: string; created_at: string; feel: string; id: string; week: number }
        ComputedFields: never
        Insert: { assignment_id: string; athlete_id: string; created_at?: string; feel: string; id?: string; week: number }
        Update: { assignment_id?: string; athlete_id?: string; created_at?: string; feel?: string; id?: string; week?: number }
        Relationships: []
      }
      training_places: {
        Row: { athlete_id: string; created_at: string; gear: string[]; id: string; name: string; used_at: string }
        ComputedFields: never
        Insert: { athlete_id: string; created_at?: string; gear?: string[]; id?: string; name: string; used_at?: string }
        Update: { athlete_id?: string; created_at?: string; gear?: string[]; id?: string; name?: string; used_at?: string }
        Relationships: []
      }
      profiles: {
        Row: {
          bella: Json | null
          avatar_path: string | null
          birth_date: string | null
          created_at: string
          first_name: string
          health_consent_at: string | null
          id: string
          is_coach: boolean
          last_name: string
          locale: string
          onboarded_at: string | null
          premium_until: string | null
          privacy_accepted_at: string | null
          privacy_version: string | null
          timezone: string
          units: Database["public"]["Enums"]["unit_system"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bella?: Json | null
          avatar_path?: string | null
          birth_date?: string | null
          created_at?: string
          first_name?: string
          health_consent_at?: string | null
          id: string
          is_coach?: boolean
          last_name?: string
          locale?: string
          onboarded_at?: string | null
          premium_until?: string | null
          privacy_accepted_at?: string | null
          privacy_version?: string | null
          timezone?: string
          units?: Database["public"]["Enums"]["unit_system"]
          updated_at?: string
        }
        Update: {
          bella?: Json | null
          avatar_path?: string | null
          birth_date?: string | null
          created_at?: string
          first_name?: string
          health_consent_at?: string | null
          id?: string
          is_coach?: boolean
          last_name?: string
          locale?: string
          onboarded_at?: string | null
          premium_until?: string | null
          privacy_accepted_at?: string | null
          privacy_version?: string | null
          timezone?: string
          units?: Database["public"]["Enums"]["unit_system"]
          updated_at?: string
        }
        Relationships: []
      }
      programs: {
        Row: {
          created_at: string
          description: string
          id: string
          name: string
          trainer_id: string
          updated_at: string
          workouts: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          name: string
          trainer_id?: string
          updated_at?: string
          workouts?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          name?: string
          trainer_id?: string
          updated_at?: string
          workouts?: NonNullable<Json>
        }
        Relationships: []
      }
      progress_photos: {
        Row: {
          athlete_id: string
          created_at: string
          id: string
          path: string
          pose: string
          shared: boolean
          taken_on: string
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          created_at?: string
          id?: string
          path: string
          pose: string
          shared?: boolean
          taken_on?: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          id?: string
          path?: string
          pose?: string
          shared?: boolean
          taken_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "progress_photos_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          device: string
          endpoint: string
          id: string
          p256dh: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          device?: string
          endpoint: string
          id?: string
          p256dh: string
          user_id?: string
        }
        Update: {
          auth?: string
          created_at?: string
          device?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_id?: string
        }
        Relationships: []
      }
      readiness: {
        Row: {
          athlete_id: string
          created_at: string
          day: string
          energy: number | null
          id: string
          note: string
          sleep_hours: number | null
          sleep_quality: number | null
          soreness: number | null
          stress: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          created_at?: string
          day: string
          energy?: number | null
          id?: string
          note?: string
          sleep_hours?: number | null
          sleep_quality?: number | null
          soreness?: number | null
          stress?: number | null
          updated_at?: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          day?: string
          energy?: number | null
          id?: string
          note?: string
          sleep_hours?: number | null
          sleep_quality?: number | null
          soreness?: number | null
          stress?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "readiness_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_ingredients: {
        Row: {
          amount: number | null
          food_id: string | null
          label: string
          position: number
          recipe_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          food_id?: string | null
          label: string
          position: number
          recipe_id: string
        }
        Update: {
          amount?: number | null
          food_id?: string | null
          label?: string
          position?: number
          recipe_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipe_ingredients_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipe_ingredients_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipe_nutrition"
            referencedColumns: ["recipe_id"]
          },
          {
            foreignKeyName: "recipe_ingredients_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipes: {
        Row: {
          id: string
          intro: string
          meal: string
          minutes: number
          position: number
          servings: number
          steps: string[]
          tags: string[]
          tip: string
          title: string
        }
        ComputedFields: never
        Insert: {
          id: string
          intro?: string
          meal: string
          minutes: number
          position?: number
          servings: number
          steps: string[]
          tags?: string[]
          tip?: string
          title: string
        }
        Update: {
          id?: string
          intro?: string
          meal?: string
          minutes?: number
          position?: number
          servings?: number
          steps?: string[]
          tags?: string[]
          tip?: string
          title?: string
        }
        Relationships: []
      }
      reminder_log: {
        Row: {
          kind: string
          on_date: string
          sent_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          kind: string
          on_date: string
          sent_at?: string
          user_id: string
        }
        Update: {
          kind?: string
          on_date?: string
          sent_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reminder_settings: {
        Row: {
          checkin_dow: number
          checkin_hour: number
          checkin_on: boolean
          tz: string
          updated_at: string
          user_id: string
          workout_hour: number
          workout_on: boolean
        }
        ComputedFields: never
        Insert: {
          checkin_dow?: number
          checkin_hour?: number
          checkin_on?: boolean
          tz?: string
          updated_at?: string
          user_id?: string
          workout_hour?: number
          workout_on?: boolean
        }
        Update: {
          checkin_dow?: number
          checkin_hour?: number
          checkin_on?: boolean
          tz?: string
          updated_at?: string
          user_id?: string
          workout_hour?: number
          workout_on?: boolean
        }
        Relationships: []
      }
      run_metrics: {
        Row: {
          avg_cadence: number | null
          avg_hr: number | null
          avg_pace_s_per_km: number | null
          calories: number | null
          device: string
          distance_m: number
          elapsed_time_s: number | null
          elevation_gain_m: number | null
          max_hr: number | null
          moving_time_s: number
          route_polyline: string | null
          splits: NonNullable<Json>
          workout_id: string
        }
        ComputedFields: never
        Insert: {
          avg_cadence?: number | null
          avg_hr?: number | null
          avg_pace_s_per_km?: never
          calories?: number | null
          device?: string
          distance_m: number
          elapsed_time_s?: number | null
          elevation_gain_m?: number | null
          max_hr?: number | null
          moving_time_s: number
          route_polyline?: string | null
          splits?: NonNullable<Json>
          workout_id: string
        }
        Update: {
          avg_cadence?: number | null
          avg_hr?: number | null
          avg_pace_s_per_km?: never
          calories?: number | null
          device?: string
          distance_m?: number
          elapsed_time_s?: number | null
          elevation_gain_m?: number | null
          max_hr?: number | null
          moving_time_s?: number
          route_polyline?: string | null
          splits?: NonNullable<Json>
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "run_metrics_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: true
            referencedRelation: "exercise_history"
            referencedColumns: ["workout_id"]
          },
          {
            foreignKeyName: "run_metrics_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: true
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_plans: {
        Row: {
          created_at: string
          plan_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          plan_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          plan_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_plans_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_workouts: {
        Row: {
          id: string
          injall: boolean
          minutes: number | null
          mode: string
          name: string
          options: NonNullable<Json>
          people: NonNullable<Json>
          saved_at: string
          snapshot: string
          trainer_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          injall?: boolean
          minutes?: number | null
          mode: string
          name: string
          options?: NonNullable<Json>
          people?: NonNullable<Json>
          saved_at?: string
          snapshot: string
          trainer_id?: string
        }
        Update: {
          id?: string
          injall?: boolean
          minutes?: number | null
          mode?: string
          name?: string
          options?: NonNullable<Json>
          people?: NonNullable<Json>
          saved_at?: string
          snapshot?: string
          trainer_id?: string
        }
        Relationships: []
      }
      session_passes: {
        Row: {
          athlete_id: string
          coach_id: string
          company_id: string | null
          created_at: string
          id: string
          kind: string
          note: string
          total: number
          used: number
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          coach_id?: string
          company_id?: string | null
          created_at?: string
          id?: string
          kind: string
          note?: string
          total: number
          used?: number
          valid_until?: string | null
        }
        Update: {
          athlete_id?: string
          coach_id?: string
          company_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          note?: string
          total?: number
          used?: number
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "session_passes_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_passes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      sessions: {
        Row: {
          client_ids: string[]
          created_at: string
          ended_at: string | null
          exercises: NonNullable<Json>
          id: string
          logged_by: string
          name: string
          pause_at: string | null
          paused_ms: number
          planned_at: string | null
          program_id: string | null
          started_at: string | null
          status: string
          template_id: string | null
          trainer_id: string
          updated_at: string
          workout_index: number | null
        }
        ComputedFields: never
        Insert: {
          client_ids: string[]
          created_at?: string
          ended_at?: string | null
          exercises?: NonNullable<Json>
          id?: string
          logged_by?: string
          name?: string
          pause_at?: string | null
          paused_ms?: number
          planned_at?: string | null
          program_id?: string | null
          started_at?: string | null
          status: string
          template_id?: string | null
          trainer_id?: string
          updated_at?: string
          workout_index?: number | null
        }
        Update: {
          client_ids?: string[]
          created_at?: string
          ended_at?: string | null
          exercises?: NonNullable<Json>
          id?: string
          logged_by?: string
          name?: string
          pause_at?: string | null
          paused_ms?: number
          planned_at?: string | null
          program_id?: string | null
          started_at?: string | null
          status?: string
          template_id?: string | null
          trainer_id?: string
          updated_at?: string
          workout_index?: number | null
        }
        Relationships: []
      }
      set_logs: {
        Row: {
          client_id: string
          exercise_name: string
          exercise_pos: number
          id: number
          kg: number
          performed_at: string
          reps: number
          rpe: number | null
          session_id: string
          set_no: number
          set_type: string
          trainer_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          exercise_name: string
          exercise_pos: number
          id?: never
          kg: number
          performed_at: string
          reps: number
          rpe?: number | null
          session_id: string
          set_no: number
          set_type?: string
          trainer_id: string
        }
        Update: {
          client_id?: string
          exercise_name?: string
          exercise_pos?: number
          id?: never
          kg?: number
          performed_at?: string
          reps?: number
          rpe?: number | null
          session_id?: string
          set_no?: number
          set_type?: string
          trainer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "set_logs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "set_logs_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      templates: {
        Row: {
          created_at: string
          description: string
          exercises: NonNullable<Json>
          id: string
          name: string
          trainer_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          exercises?: NonNullable<Json>
          id?: string
          name: string
          trainer_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          exercises?: NonNullable<Json>
          id?: string
          name?: string
          trainer_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      test_results: {
        Row: {
          athlete_id: string
          company_id: string | null
          created_at: string
          created_by: string | null
          id: string
          measured_on: string
          note: string
          photos: string[]
          test: string
          value: number
          workout_id: string | null
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          measured_on?: string
          note?: string
          photos?: string[]
          test: string
          value: number
          workout_id?: string | null
        }
        Update: {
          athlete_id?: string
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          measured_on?: string
          note?: string
          photos?: string[]
          test?: string
          value?: number
          workout_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "test_results_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "test_results_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "test_results_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "exercise_history"
            referencedColumns: ["workout_id"]
          },
          {
            foreignKeyName: "test_results_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      trainer_profiles: {
        Row: {
          business: string
          city: string
          created_at: string
          first_name: string
          last_name: string
          mats: NonNullable<Json>
          onboarded_at: string | null
          phone: string
          specialties: string[]
          trainer_id: string
          updated_at: string
          vat: string
          weights: NonNullable<Json>
          welcome_message: string
        }
        ComputedFields: never
        Insert: {
          business?: string
          city?: string
          created_at?: string
          first_name?: string
          last_name?: string
          mats?: NonNullable<Json>
          onboarded_at?: string | null
          phone?: string
          specialties?: string[]
          trainer_id?: string
          updated_at?: string
          vat?: string
          weights?: NonNullable<Json>
          welcome_message?: string
        }
        Update: {
          business?: string
          city?: string
          created_at?: string
          first_name?: string
          last_name?: string
          mats?: NonNullable<Json>
          onboarded_at?: string | null
          phone?: string
          specialties?: string[]
          trainer_id?: string
          updated_at?: string
          vat?: string
          weights?: NonNullable<Json>
          welcome_message?: string
        }
        Relationships: []
      }
      training_maxes: {
        Row: {
          athlete_id: string
          exercise_key: string | null
          exercise_name: string
          id: string
          kg: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          exercise_key?: never
          exercise_name: string
          id?: string
          kg: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          athlete_id?: string
          exercise_key?: never
          exercise_name?: string
          id?: string
          kg?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "training_maxes_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      water_tracking: {
        Row: {
          athlete_id: string
          day: string
          id: string
          logged_at: string
          ml: number
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          day: string
          id?: string
          logged_at?: string
          ml: number
        }
        Update: {
          athlete_id?: string
          day?: string
          id?: string
          logged_at?: string
          ml?: number
        }
        Relationships: [
          {
            foreignKeyName: "water_tracking_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_exercises: {
        Row: {
          exercise_id: string | null
          exercise_name: string
          group_label: string | null
          id: string
          notes: string
          position: number
          skipped: boolean
          target: NonNullable<Json>
          workout_id: string
        }
        ComputedFields: never
        Insert: {
          exercise_id?: string | null
          exercise_name: string
          group_label?: string | null
          id?: string
          notes?: string
          position?: number
          skipped?: boolean
          target?: NonNullable<Json>
          workout_id: string
        }
        Update: {
          exercise_id?: string | null
          exercise_name?: string
          group_label?: string | null
          id?: string
          notes?: string
          position?: number
          skipped?: boolean
          target?: NonNullable<Json>
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_exercises_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_exercises_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "exercise_history"
            referencedColumns: ["workout_id"]
          },
          {
            foreignKeyName: "workout_exercises_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_sets: {
        Row: {
          completed: boolean
          completed_at: string | null
          distance_m: number | null
          duration_s: number | null
          e1rm_kg: number | null
          id: string
          kind: Database["public"]["Enums"]["set_kind"]
          load_kg: number | null
          position: number
          reps: number | null
          rir: number | null
          rpe: number | null
          workout_exercise_id: string
          workout_id: string
        }
        ComputedFields: never
        Insert: {
          completed?: boolean
          completed_at?: string | null
          distance_m?: number | null
          duration_s?: number | null
          e1rm_kg?: never
          id?: string
          kind?: Database["public"]["Enums"]["set_kind"]
          load_kg?: number | null
          position?: number
          reps?: number | null
          rir?: number | null
          rpe?: number | null
          workout_exercise_id: string
          workout_id: string
        }
        Update: {
          completed?: boolean
          completed_at?: string | null
          distance_m?: number | null
          duration_s?: number | null
          e1rm_kg?: never
          id?: string
          kind?: Database["public"]["Enums"]["set_kind"]
          load_kg?: number | null
          position?: number
          reps?: number | null
          rir?: number | null
          rpe?: number | null
          workout_exercise_id?: string
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_sets_workout_exercise_id_fkey"
            columns: ["workout_exercise_id"]
            isOneToOne: false
            referencedRelation: "workout_exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_sets_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "exercise_history"
            referencedColumns: ["workout_id"]
          },
          {
            foreignKeyName: "workout_sets_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_videos: {
        Row: {
          athlete_id: string
          coach_comment: string
          commented_at: string | null
          company_id: string | null
          created_at: string
          created_by: string | null
          exercise_name: string
          id: string
          note: string
          path: string
          workout_id: string
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          coach_comment?: string
          commented_at?: string | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          exercise_name?: string
          id?: string
          note?: string
          path: string
          workout_id: string
        }
        Update: {
          athlete_id?: string
          coach_comment?: string
          commented_at?: string | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          exercise_name?: string
          id?: string
          note?: string
          path?: string
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_videos_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_videos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_videos_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "exercise_history"
            referencedColumns: ["workout_id"]
          },
          {
            foreignKeyName: "workout_videos_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workouts: {
        Row: {
          assignment_id: string | null
          athlete_id: string
          coach_feedback: string
          coach_id: string | null
          coach_message: string
          company_id: string | null
          created_at: string
          created_by: string | null
          ended_at: string | null
          external_id: string | null
          feeling: number | null
          format: string
          group_id: string | null
          id: string
          kind: Database["public"]["Enums"]["workout_kind"]
          notes: string
          pain_area: string
          pain_level: number | null
          paused_s: number
          plan_workout_id: string | null
          planned_minutes: number
          purpose: string | null
          rpe: number | null
          scheduled_at: string | null
          source: string
          started_at: string | null
          status: Database["public"]["Enums"]["workout_status"]
          title: string
          updated_at: string
          hidden_content: boolean | null
        }
        ComputedFields: "hidden_content"
        Insert: {
          assignment_id?: string | null
          athlete_id: string
          coach_feedback?: string
          coach_id?: string | null
          coach_message?: string
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          ended_at?: string | null
          external_id?: string | null
          feeling?: number | null
          format?: string
          group_id?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["workout_kind"]
          notes?: string
          pain_area?: string
          pain_level?: number | null
          paused_s?: number
          plan_workout_id?: string | null
          planned_minutes?: number
          purpose?: string | null
          rpe?: number | null
          scheduled_at?: string | null
          source?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["workout_status"]
          title?: string
          updated_at?: string
        }
        Update: {
          assignment_id?: string | null
          athlete_id?: string
          coach_feedback?: string
          coach_id?: string | null
          coach_message?: string
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          ended_at?: string | null
          external_id?: string | null
          feeling?: number | null
          format?: string
          group_id?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["workout_kind"]
          notes?: string
          pain_area?: string
          pain_level?: number | null
          paused_s?: number
          plan_workout_id?: string | null
          planned_minutes?: number
          purpose?: string | null
          rpe?: number | null
          scheduled_at?: string | null
          source?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["workout_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workouts_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "plan_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workouts_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workouts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workouts_plan_workout_id_fkey"
            columns: ["plan_workout_id"]
            isOneToOne: false
            referencedRelation: "plan_workouts"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      exercise_history: {
        Row: {
          athlete_id: string | null
          distance_m: number | null
          duration_s: number | null
          e1rm_kg: number | null
          exercise_id: string | null
          exercise_name: string | null
          kind: Database["public"]["Enums"]["set_kind"] | null
          load_kg: number | null
          performed_at: string | null
          reps: number | null
          rpe: number | null
          set_id: string | null
          set_position: number | null
          volume_kg: number | null
          workout_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "workout_exercises_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workouts_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      nutrition_daily: {
        Row: {
          athlete_id: string | null
          carbs_g: number | null
          day: string | null
          fat_g: number | null
          fiber_g: number | null
          items: number | null
          items_without_kcal: number | null
          kcal: number | null
          protein_g: number | null
          salt_g: number | null
          sat_fat_g: number | null
          sugars_g: number | null
          water_ml: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      recipe_nutrition: {
        Row: {
          carbs_g: number | null
          fat_g: number | null
          fiber_g: number | null
          kcal: number | null
          protein_g: number | null
          recipe_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      accept_client_invite: { Args: { p_token: string }; Returns: Json }
      accept_coach_invite: { Args: { p_token: string }; Returns: string }
      add_diary_item: {
        Args: {
          p_amount: number
          p_day: string
          p_food: string
          p_meal: Database["public"]["Enums"]["meal"]
          p_unit: string
        }
        Returns: string
      }
      admin_app_errors: {
        Args: Record<PropertyKey, never>
        Returns: {
          device: string
          last_at: string
          message: string
          page: string
          people: number
          place: string
          times: number
        }[]
      }
      admin_bella_questions: {
        Args: Record<PropertyKey, never>
        Returns: {
          answer: string
          lang: string
          last_day: string
          question: string
          times: number
          who: string
        }[]
      }
      admin_premium_interest: { Args: Record<PropertyKey, never>; Returns: number }
      report_problem: { Args: { p_message: string; p_page: string; p_device: string }; Returns: undefined }
      admin_problem_reports: { Args: Record<PropertyKey, never>; Returns: { id: string; at: string; who: string; email: string; message: string; page: string; device: string; done_at: string | null }[] }
      admin_problem_done: { Args: { p_id: string; p_done: boolean }; Returns: undefined }
      admin_set_exercise_video: { Args: { p_exercise: string; p_video: string | null; p_poster: string | null }; Returns: undefined }
      admin_video_exercises: { Args: { p_q?: string }; Returns: { id: string; name: string; media: Json; plans: number }[] }
      start_pause: { Args: { p_back: string }; Returns: Json }
      end_pause: { Args: Record<PropertyKey, never>; Returns: number }
      create_buddy_invite: { Args: { p_plan?: string }; Returns: string }
      buddy_invite_info: { Args: { p_token: string }; Returns: Json }
      accept_buddy_invite: { Args: { p_token: string }; Returns: Json }
      my_buddies: { Args: Record<PropertyKey, never>; Returns: Json }
      clap_buddy: { Args: { p_id: string }; Returns: undefined }
      remove_buddy: { Args: { p_id: string }; Returns: undefined }
      admin_companies: {
        Args: Record<PropertyKey, never>
        Returns: {
          admins: string[]
          clients: number
          coaches: number
          created_at: string
          id: string
          name: string
          open_invites: number
          status: string
        }[]
      }
      admin_create_company: { Args: { p_name: string }; Returns: Json }
      admin_platform_admins: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          name: string
          since: string
          user_id: string
        }[]
      }
      admin_set_company_status: {
        Args: { p_company: string; p_status: string }
        Returns: undefined
      }
      admin_set_platform_admin: {
        Args: { p_email: string; p_on: boolean }
        Returns: undefined
      }
      apply_next_adjust: { Args: { p_workout: string }; Returns: boolean }
      assign_client: {
        Args: { p_athlete: string; p_coach?: string; p_company: string }
        Returns: string
      }
      faq_opened: { Args: { p_key: string }; Returns: undefined }
      bella_missed: {
        Args: {
          p_answer?: string
          p_lang: string
          p_question: string
          p_who: string
        }
        Returns: undefined
      }
      book_class: { Args: { p_class: string }; Returns: Json }
      broadcast_message: {
        Args: { p_body: string; p_links: string[] }
        Returns: string[]
      }
      cancel_booking: {
        Args: { p_athlete?: string; p_class: string }
        Returns: Json
      }
      clear_health_data: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      client_guardian_status: { Args: { p_athlete: string }; Returns: Json }
      company_client_list: {
        Args: { p_company: string }
        Returns: {
          athlete_id: string
          coaches: Json
          name: string
          started_on: string
          status: string
        }[]
      }
      company_team: {
        Args: { p_company: string }
        Returns: {
          clients: number
          coach_code: string
          email: string
          is_admin: boolean
          is_coach: boolean
          joined_at: string
          name: string
          status: string
          user_id: string
        }[]
      }
      copy_week: {
        Args: {
          p_first: number
          p_from: number
          p_last: number
          p_plan: string
        }
        Returns: number[]
      }
      create_client_invite: { Args: { p_client: string }; Returns: string }
      create_coach_invite: {
        Args: { p_email?: string; p_link: string }
        Returns: string
      }
      create_coached_athlete: {
        Args: {
          p_company?: string
          p_email?: string
          p_first_name: string
          p_goals?: string[]
          p_last_name?: string
        }
        Returns: string
      }
      create_invite_code: {
        Args: {
          p_company: string
          p_days?: number
          p_label?: string
          p_uses?: number
        }
        Returns: Json
      }
      create_program: { Args: { p: Json }; Returns: string }
      create_team_invite: {
        Args: {
          p_company: string
          p_days?: number
          p_label?: string
          p_role?: string
        }
        Returns: Json
      }
      delete_own_program: { Args: { p_plan: string }; Returns: string };
      delete_my_account: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      due_notifications: {
        Args: Record<PropertyKey, never>
        Returns: {
          body: string
          kind: string
          title: string
          url: string
          user_id: string
        }[]
      }
      due_reminders: {
        Args: { p_now?: string }
        Returns: {
          body: string
          kind: string
          title: string
          url: string
          user_id: string
        }[]
      }
      duplicate_plan: {
        Args: { p_plan: string; p_title?: string }
        Returns: string
      }
      export_my_data: { Args: Record<PropertyKey, never>; Returns: Json }
      stalled_lifts: { Args: { p_athletes: string[] }; Returns: { athlete_id: string; exercise_name: string; best_kg: number; best_reps: number; since: string; workouts: number; rpe: number | null }[] }
      find_exercise: { Args: { p_name: string }; Returns: string }
      give_guardian_consent: {
        Args: {
          p_health: boolean
          p_name: string
          p_relation: string
          p_token: string
        }
        Returns: Json
      }
      guardian_request_info: { Args: { p_token: string }; Returns: Json }
      hidden_content: {
        Args: {
          w: Omit<
            Database["public"]["Tables"]["workouts"]["Row"],
            Database["public"]["Tables"]["workouts"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      import_health: {
        Args: {
          p_days?: Json
          p_provider: string
          p_tz?: string
          p_workouts?: Json
        }
        Returns: Json
      }
      intake_status: {
        Args: { p_athlete?: string; p_company: string }
        Returns: Json
      }
      join_waitlist: { Args: { p_class: string }; Returns: Json }
      leave_waitlist: { Args: { p_class: string }; Returns: undefined }
      lighten_next: {
        Args: { p_athlete: string; p_note?: string }
        Returns: string
      }
      locked_preview: {
        Args: { p_plan: string }
        Returns: {
          day: number
          est_minutes: number
          kind: Database["public"]["Enums"]["workout_kind"]
          position: number
          title: string
          week: number
        }[]
      }
      log_app_error: {
        Args: {
          p_device: string
          p_message: string
          p_page: string
          p_place: string
        }
        Returns: undefined
      }
      mark_notification_read: { Args: { p_id: string }; Returns: undefined }
      mark_notifications_read: {
        Args: { p_kind_prefix?: string }
        Returns: undefined
      }
      my_badge_sessions: { Args: Record<PropertyKey, never>; Returns: Json }
      my_coached_programs: { Args: Record<PropertyKey, never>; Returns: Json }
      my_guardian_status: { Args: Record<PropertyKey, never>; Returns: Json }
      my_recovery_flag: {
        Args: Record<PropertyKey, never>
        Returns: {
          held_on: string
          reasons: string[]
          tired: boolean
        }[]
      }
      my_waitlist: {
        Args: Record<PropertyKey, never>
        Returns: {
          class_id: string
          place: number
        }[]
      }
      my_year: { Args: { p_year: number }; Returns: Json }
      news_mix: {
        Args: { p_lang?: string; p_limit?: number; p_offset?: number }
        Returns: {
          category: string
          id: string
          image_url: string
          lang: string
          published_at: string
          source_name: string
          summary: string
          title: string
          url: string
        }[]
      }
      people_names: {
        Args: { p_ids: string[] }
        Returns: {
          first_name: string
          id: string
          last_name: string
        }[]
      }
      plan_phases: {
        Args: { p_plan: string }
        Returns: {
          phase: number
          week: number
        }[]
      }
      portal_data: { Args: Record<PropertyKey, never>; Returns: Json }
      portal_log_session: { Args: { p: Json }; Returns: string }
      portal_me: { Args: Record<PropertyKey, never>; Returns: Json }
      push_config: { Args: Record<PropertyKey, never>; Returns: Json }
      rate_ok: {
        Args: {
          p_max: number
          p_minutes: number
          p_user: string
          p_what: string
        }
        Returns: boolean
      }
      redeem_code: { Args: { p_code: string }; Returns: Json }
      renew_coach_code: { Args: { p_company: string }; Returns: string }
      request_guardian_consent: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      reset_cal_feed: { Args: Record<PropertyKey, never>; Returns: string }
      return_pass_credit: { Args: { p_use: string }; Returns: Json }
      save_client_profile: {
        Args: { p: Json; p_athlete: string }
        Returns: undefined
      }
      saved_workouts: {
        Args: Record<PropertyKey, never>
        Returns: {
          company_id: string
          id: string
          items: number
          kind: string
          mine: boolean
          minutes: number
          owner_id: string
          owner_name: string
          source: string
          title: string
          updated_at: string
        }[]
      }
      set_coach_sharing: {
        Args: { p_link: string; p_share: boolean }
        Returns: undefined
      }
      set_member: {
        Args: {
          p_active: boolean
          p_admin: boolean
          p_coach: boolean
          p_company: string
          p_user: string
        }
        Returns: number
      }
      unassign_client: { Args: { p_link: string }; Returns: undefined }
      use_pass_credit: {
        Args: { p_note?: string; p_pass: string }
        Returns: Json
      }
      withdraw_guardian_consent: { Args: { p_token: string }; Returns: Json }
    }
    Enums: {
      coach_link_status: "invited" | "active" | "paused" | "ended"
      food_source: "off" | "usda" | "custom" | "nevo"
      meal:
        | "breakfast"
        | "morning_snack"
        | "lunch"
        | "afternoon_snack"
        | "dinner"
        | "evening_snack"
      set_kind: "warmup" | "working" | "drop" | "failure" | "amrap"
      tracking_type:
        | "weight_reps"
        | "reps"
        | "time"
        | "distance"
        | "distance_time"
        | "weight_time"
        | "weight_distance"
      unit_system: "metric" | "imperial"
      workout_kind:
        | "strength"
        | "run"
        | "hybrid"
        | "conditioning"
        | "mobility"
        | "other"
      workout_status: "planned" | "in_progress" | "completed" | "skipped"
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
      coach_link_status: ["invited", "active", "paused", "ended"],
      food_source: ["off", "usda", "custom", "nevo"],
      meal: [
        "breakfast",
        "morning_snack",
        "lunch",
        "afternoon_snack",
        "dinner",
        "evening_snack",
      ],
      set_kind: ["warmup", "working", "drop", "failure", "amrap"],
      tracking_type: [
        "weight_reps",
        "reps",
        "time",
        "distance",
        "distance_time",
        "weight_time",
        "weight_distance",
      ],
      unit_system: ["metric", "imperial"],
      workout_kind: [
        "strength",
        "run",
        "hybrid",
        "conditioning",
        "mobility",
        "other",
      ],
      workout_status: ["planned", "in_progress", "completed", "skipped"],
    },
  },
} as const
