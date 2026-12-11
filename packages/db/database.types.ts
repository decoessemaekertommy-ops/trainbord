// Generated from Supabase project trainbord. Do not edit by hand.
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
      athletes: {
        Row: {
          birth_date: string | null
          created_at: string
          created_by: string | null
          email: string
          equipment: string[]
          goal: string
          level: string
          limitations: string
          session_minutes: number | null
          sport: string
          training_days: number[]
          first_name: string
          height_cm: number | null
          id: string
          last_name: string
          phone: string
          photo_path: string | null
          sex: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          birth_date?: string | null
          created_at?: string
          created_by?: string | null
          email?: string
          equipment?: string[]
          goal?: string
          level?: string
          limitations?: string
          session_minutes?: number | null
          sport?: string
          training_days?: number[]
          first_name: string
          height_cm?: number | null
          id?: string
          last_name?: string
          phone?: string
          photo_path?: string | null
          sex?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          birth_date?: string | null
          created_at?: string
          created_by?: string | null
          email?: string
          equipment?: string[]
          goal?: string
          level?: string
          limitations?: string
          session_minutes?: number | null
          sport?: string
          training_days?: number[]
          first_name?: string
          height_cm?: number | null
          id?: string
          last_name?: string
          phone?: string
          photo_path?: string | null
          sex?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      body_metrics: {
        Row: {
          athlete_id: string
          body_fat_pct: number | null
          created_at: string
          created_by: string | null
          extra: Json
          hrv_ms: number | null
          id: string
          measured_on: string
          resting_hr: number | null
          sleep_h: number | null
          weight_kg: number | null
        }
        Insert: {
          athlete_id: string
          body_fat_pct?: number | null
          created_at?: string
          created_by?: string | null
          extra?: Json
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
          extra?: Json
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
          answers: Json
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
        Insert: {
          answers?: Json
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
          answers?: Json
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
          measures: Json
          notes: Json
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
        Insert: {
          birth_date?: string | null
          consent_at?: string | null
          created_at?: string
          email?: string
          first_name: string
          goals?: string[]
          id?: string
          last_name: string
          measures?: Json
          notes?: Json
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
          measures?: Json
          notes?: Json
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
      companies: {
        Row: { id: string; name: string; status: string; created_by: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; name: string; status?: string; created_by?: string | null; created_at?: string; updated_at?: string }
        Update: { id?: string; name?: string; status?: string; created_by?: string | null; created_at?: string; updated_at?: string }
        Relationships: []
      }
      company_members: {
        Row: { id: string; company_id: string; user_id: string; is_admin: boolean; is_coach: boolean; coach_code: string | null; status: string; joined_at: string; left_at: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; company_id: string; user_id: string; is_admin?: boolean; is_coach?: boolean; coach_code?: string | null; status?: string; joined_at?: string; left_at?: string | null; created_at?: string; updated_at?: string }
        Update: { id?: string; company_id?: string; user_id?: string; is_admin?: boolean; is_coach?: boolean; coach_code?: string | null; status?: string; joined_at?: string; left_at?: string | null; created_at?: string; updated_at?: string }
        Relationships: []
      }
      company_clients: {
        Row: { id: string; company_id: string; athlete_id: string; referred_by: string | null; status: string; started_on: string; ended_at: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; company_id: string; athlete_id: string; referred_by?: string | null; status?: string; started_on?: string; ended_at?: string | null; created_at?: string; updated_at?: string }
        Update: { id?: string; company_id?: string; athlete_id?: string; referred_by?: string | null; status?: string; started_on?: string; ended_at?: string | null; created_at?: string; updated_at?: string }
        Relationships: []
      }
      intake_templates: {
        Row: { id: string; company_id: string; name: string; intro: string; created_at: string; updated_at: string }
        Insert: { id?: string; company_id: string; name?: string; intro?: string; created_at?: string; updated_at?: string }
        Update: { id?: string; company_id?: string; name?: string; intro?: string; created_at?: string; updated_at?: string }
        Relationships: []
      }
      intake_questions: {
        Row: { id: string; template_id: string; company_id: string; coach_id: string | null; section: string; label: string; hint: string; kind: string; options: Json; required: boolean; sensitive: boolean; position: number; active: boolean; created_at: string; updated_at: string }
        Insert: { id?: string; template_id: string; company_id?: string; coach_id?: string | null; section?: string; label: string; hint?: string; kind: string; options?: Json; required?: boolean; sensitive?: boolean; position?: number; active?: boolean; created_at?: string; updated_at?: string }
        Update: { id?: string; template_id?: string; company_id?: string; coach_id?: string | null; section?: string; label?: string; hint?: string; kind?: string; options?: Json; required?: boolean; sensitive?: boolean; position?: number; active?: boolean; created_at?: string; updated_at?: string }
        Relationships: []
      }
      intake_responses: {
        Row: { id: string; company_id: string; athlete_id: string; question_id: string; value: Json; answered_by: string | null; answered_at: string }
        Insert: { id?: string; company_id: string; athlete_id: string; question_id: string; value: Json; answered_by?: string | null; answered_at?: string }
        Update: { id?: string; company_id?: string; athlete_id?: string; question_id?: string; value?: Json; answered_by?: string | null; answered_at?: string }
        Relationships: []
      }
      invite_codes: {
        Row: { id: string; company_id: string; coach_id: string; hint: string; label: string; max_uses: number | null; uses: number; expires_at: string | null; revoked_at: string | null; created_at: string }
        Insert: { id?: string; company_id: string; coach_id: string; hint?: string; label?: string; max_uses?: number | null; uses?: number; expires_at?: string | null; revoked_at?: string | null; created_at?: string }
        Update: { id?: string; company_id?: string; coach_id?: string; hint?: string; label?: string; max_uses?: number | null; uses?: number; expires_at?: string | null; revoked_at?: string | null; created_at?: string }
        Relationships: []
      }
      platform_admins: {
        Row: { user_id: string; created_at: string }
        Insert: { user_id: string; created_at?: string }
        Update: { user_id?: string; created_at?: string }
        Relationships: []
      }
      coach_assessments: {
        Row: { id: string; athlete_id: string; coach_id: string; kind: string; held_on: string; workout_id: string | null; answers: Json; next_review: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; athlete_id: string; coach_id?: string; kind: string; held_on?: string; workout_id?: string | null; answers?: Json; next_review?: string | null; created_at?: string; updated_at?: string }
        Update: { id?: string; athlete_id?: string; coach_id?: string; kind?: string; held_on?: string; workout_id?: string | null; answers?: Json; next_review?: string | null; created_at?: string; updated_at?: string }
        Relationships: []
      }
      coach_athletes: {
        Row: {
          company_id: string | null
          athlete_id: string
          coach_id: string
          created_at: string
          ended_at: string | null
          goals: string[]
          id: string
          shares_independent_training: boolean
          started_on: string
          status: Database["public"]["Enums"]["coach_link_status"]
          tags: string[]
          updated_at: string
        }
        Insert: {
          company_id?: string | null
          athlete_id: string
          coach_id?: string
          created_at?: string
          ended_at?: string | null
          goals?: string[]
          id?: string
          shares_independent_training?: boolean
          started_on?: string
          status?: Database["public"]["Enums"]["coach_link_status"]
          tags?: string[]
          updated_at?: string
        }
        Update: {
          company_id?: string | null
          athlete_id?: string
          coach_id?: string
          created_at?: string
          ended_at?: string | null
          goals?: string[]
          id?: string
          shares_independent_training?: boolean
          started_on?: string
          status?: Database["public"]["Enums"]["coach_link_status"]
          tags?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "coach_athletes_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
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
          company_id: string | null
          athlete_id: string
          body: string
          coach_id: string
          created_at: string
          id: string
          pinned: boolean
          updated_at: string
        }
        Insert: {
          company_id?: string | null
          athlete_id: string
          body: string
          coach_id?: string
          created_at?: string
          id?: string
          pinned?: boolean
          updated_at?: string
        }
        Update: {
          company_id?: string | null
          athlete_id?: string
          body?: string
          coach_id?: string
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
        ]
      }
      coach_profiles: {
        Row: {
          bio: string
          business: string
          city: string
          country: string
          created_at: string
          equipment: Json
          phone: string
          specialties: string[]
          updated_at: string
          user_id: string
          vat: string
        }
        Insert: {
          bio?: string
          business?: string
          city?: string
          country?: string
          created_at?: string
          equipment?: Json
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
          equipment?: Json
          phone?: string
          specialties?: string[]
          updated_at?: string
          user_id?: string
          vat?: string
        }
        Relationships: []
      }
      custom_exercises: {
        Row: {
          category: string
          id: string
          name: string
          trainer_id: string
        }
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
      exercises: {
        Row: {
          category: string
          created_at: string
          equipment: string[]
          id: string
          instructions: Json
          is_unilateral: boolean
          media: Json
          modality: string
          name: string
          names: Json
          owner_id: string | null
          primary_muscles: string[]
          secondary_muscles: string[]
          slug: string | null
          tracking: Database["public"]["Enums"]["tracking_type"]
          updated_at: string
          hidden: boolean
        }
        Insert: {
          category?: string
          created_at?: string
          equipment?: string[]
          id?: string
          instructions?: Json
          is_unilateral?: boolean
          media?: Json
          modality?: string
          name: string
          names?: Json
          owner_id?: string | null
          primary_muscles?: string[]
          secondary_muscles?: string[]
          slug?: string | null
          tracking?: Database["public"]["Enums"]["tracking_type"]
          updated_at?: string
          hidden?: boolean
        }
        Update: {
          category?: string
          created_at?: string
          equipment?: string[]
          id?: string
          instructions?: Json
          is_unilateral?: boolean
          media?: Json
          modality?: string
          name?: string
          names?: Json
          owner_id?: string | null
          primary_muscles?: string[]
          secondary_muscles?: string[]
          slug?: string | null
          tracking?: Database["public"]["Enums"]["tracking_type"]
          updated_at?: string
          hidden?: boolean
        }
        Relationships: []
      }
      favorite_foods: {
        Row: {
          athlete_id: string
          created_at: string
          food_id: string
        }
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
      food_diary: {
        Row: {
          athlete_id: string
          created_at: string
          day: string
          id: string
          notes: string
        }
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
          company_id: string | null
          booked: number
          capacity: number
          coach_id: string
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
        Insert: {
          company_id?: string | null
          booked?: number
          capacity: number
          coach_id?: string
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
          company_id?: string | null
          booked?: number
          capacity?: number
          coach_id?: string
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
        Relationships: []
      }
      class_bookings: {
        Row: {
          athlete_id: string
          class_id: string
          created_at: string
          id: string
          workout_id: string | null
        }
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
        ]
      }
      class_waitlist: {
        Row: { athlete_id: string; class_id: string; created_at: string; id: string }
        Insert: { athlete_id: string; class_id: string; created_at?: string; id?: string }
        Update: { athlete_id?: string; class_id?: string; created_at?: string; id?: string }
        Relationships: [
          { foreignKeyName: "class_waitlist_athlete_id_fkey"; columns: ["athlete_id"]; isOneToOne: false; referencedRelation: "athletes"; referencedColumns: ["id"] },
          { foreignKeyName: "class_waitlist_class_id_fkey"; columns: ["class_id"]; isOneToOne: false; referencedRelation: "group_classes"; referencedColumns: ["id"] },
        ]
      }
      notifications: {
        Row: { body: string; created_at: string; id: string; kind: string; pushed_at: string | null; read_at: string | null; title: string; url: string; user_id: string }
        Insert: { body?: string; created_at?: string; id?: string; kind: string; pushed_at?: string | null; read_at?: string | null; title: string; url?: string; user_id: string }
        Update: { body?: string; created_at?: string; id?: string; kind?: string; pushed_at?: string | null; read_at?: string | null; title?: string; url?: string; user_id?: string }
        Relationships: []
      }
      health_daily: {
        Row: { active_kcal: number | null; athlete_id: string; day: string; hrv_ms: number | null; provider: string; resting_hr: number | null; sleep_minutes: number | null; steps: number | null; updated_at: string }
        Insert: { active_kcal?: number | null; athlete_id: string; day: string; hrv_ms?: number | null; provider: string; resting_hr?: number | null; sleep_minutes?: number | null; steps?: number | null; updated_at?: string }
        Update: { active_kcal?: number | null; athlete_id?: string; day?: string; hrv_ms?: number | null; provider?: string; resting_hr?: number | null; sleep_minutes?: number | null; steps?: number | null; updated_at?: string }
        Relationships: []
      }
      health_screenings: {
        Row: {
          answers: Json
          any_yes: boolean
          athlete_id: string
          completed_at: string
          doctor_ok: boolean
          note: string
          updated_at: string
        }
        Insert: {
          answers: Json
          any_yes?: boolean
          athlete_id: string
          completed_at?: string
          doctor_ok?: boolean
          note?: string
          updated_at?: string
        }
        Update: {
          answers?: Json
          any_yes?: boolean
          athlete_id?: string
          completed_at?: string
          doctor_ok?: boolean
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
        Row: { athlete_id: string; avg_hr: number | null; created_at: string; distance_m: number | null; ended_at: string; external_id: string; id: string; kcal: number | null; matched: boolean; max_hr: number | null; provider: string; source_name: string; sport: string; started_at: string; workout_id: string | null }
        Insert: { athlete_id: string; avg_hr?: number | null; created_at?: string; distance_m?: number | null; ended_at: string; external_id: string; id?: string; kcal?: number | null; matched?: boolean; max_hr?: number | null; provider: string; source_name?: string; sport: string; started_at: string; workout_id?: string | null }
        Update: { athlete_id?: string; avg_hr?: number | null; created_at?: string; distance_m?: number | null; ended_at?: string; external_id?: string; id?: string; kcal?: number | null; matched?: boolean; max_hr?: number | null; provider?: string; source_name?: string; sport?: string; started_at?: string; workout_id?: string | null }
        Relationships: []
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
        Insert: {
          active?: boolean
          category: string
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
      messages: {
        Row: {
          attachments: Json
          body: string
          coach_athlete_id: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string | null
        }
        Insert: {
          attachments?: Json
          body: string
          coach_athlete_id: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string | null
        }
        Update: {
          attachments?: Json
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
      pass_uses: {
        Row: {
          created_by: string | null
          id: string
          note: string
          pass_id: string
          used_at: string
          workout_id: string | null
        }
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
        Relationships: []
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
      own_workouts: {
        Row: { id: string; owner_id: string; title: string | null; kind: string; minutes: number | null; data: Json | null; created_at: string; updated_at: string }
        Insert: { id?: string; owner_id?: string; title?: string | null; kind?: string; minutes?: number | null; data?: Json | null; created_at?: string; updated_at?: string }
        Update: { id?: string; owner_id?: string; title?: string | null; kind?: string; minutes?: number | null; data?: Json | null; created_at?: string; updated_at?: string }
        Relationships: []
      }
      plan_assignments: {
        Row: {
          company_id: string | null
          assigned_by: string | null
          athlete_id: string
          created_at: string
          id: string
          next_adjust: Json | null
          plan_id: string
          start_date: string
          status: string
          updated_at: string
        }
        Insert: {
          company_id?: string | null
          assigned_by?: string | null
          athlete_id: string
          created_at?: string
          id?: string
          next_adjust?: Json | null
          plan_id: string
          start_date?: string
          status?: string
          updated_at?: string
        }
        Update: {
          company_id?: string | null
          assigned_by?: string | null
          athlete_id?: string
          created_at?: string
          id?: string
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
        }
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
          created_at: string
          day: number | null
          est_minutes: number | null
          id: string
          kind: Database["public"]["Enums"]["workout_kind"]
          notes: string
          owner_id: string
          plan_id: string | null
          position: number
          title: string
          updated_at: string
          week: number | null
        }
        Insert: {
          created_at?: string
          day?: number | null
          est_minutes?: number | null
          id?: string
          kind?: Database["public"]["Enums"]["workout_kind"]
          notes?: string
          owner_id?: string
          plan_id?: string | null
          position?: number
          title: string
          updated_at?: string
          week?: number | null
        }
        Update: {
          created_at?: string
          day?: number | null
          est_minutes?: number | null
          id?: string
          kind?: Database["public"]["Enums"]["workout_kind"]
          notes?: string
          owner_id?: string
          plan_id?: string | null
          position?: number
          title?: string
          updated_at?: string
          week?: number | null
        }
        Relationships: [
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
          goal: string
          sessions_per_week: number
          archived_at: string | null
          created_at: string
          description: string
          duration_weeks: number | null
          id: string
          is_public: boolean
          kind: Database["public"]["Enums"]["workout_kind"]
          level: number | null
          owner_id: string
          title: string
          updated_at: string
        }
        Insert: {
          goal?: string
          sessions_per_week?: number
          archived_at?: string | null
          created_at?: string
          description?: string
          duration_weeks?: number | null
          id?: string
          is_public?: boolean
          kind?: Database["public"]["Enums"]["workout_kind"]
          level?: number | null
          owner_id?: string
          title: string
          updated_at?: string
        }
        Update: {
          goal?: string
          sessions_per_week?: number
          archived_at?: string | null
          created_at?: string
          description?: string
          duration_weeks?: number | null
          id?: string
          is_public?: boolean
          kind?: Database["public"]["Enums"]["workout_kind"]
          level?: number | null
          owner_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_path: string | null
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
        Insert: {
          avatar_path?: string | null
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
          avatar_path?: string | null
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
          workouts: Json
        }
        Insert: {
          created_at?: string
          description?: string
          id?: string
          name: string
          trainer_id?: string
          updated_at?: string
          workouts?: Json
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          name?: string
          trainer_id?: string
          updated_at?: string
          workouts?: Json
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
          splits: Json
          workout_id: string
        }
        Insert: {
          avg_cadence?: number | null
          avg_hr?: number | null
          avg_pace_s_per_km?: number | null
          calories?: number | null
          device?: string
          distance_m: number
          elapsed_time_s?: number | null
          elevation_gain_m?: number | null
          max_hr?: number | null
          moving_time_s: number
          route_polyline?: string | null
          splits?: Json
          workout_id: string
        }
        Update: {
          avg_cadence?: number | null
          avg_hr?: number | null
          avg_pace_s_per_km?: number | null
          calories?: number | null
          device?: string
          distance_m?: number
          elapsed_time_s?: number | null
          elevation_gain_m?: number | null
          max_hr?: number | null
          moving_time_s?: number
          route_polyline?: string | null
          splits?: Json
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
      saved_workouts: {
        Row: {
          id: string
          injall: boolean
          minutes: number | null
          mode: string
          name: string
          options: Json
          people: Json
          saved_at: string
          snapshot: string
          trainer_id: string
        }
        Insert: {
          id?: string
          injall?: boolean
          minutes?: number | null
          mode: string
          name: string
          options?: Json
          people?: Json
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
          options?: Json
          people?: Json
          saved_at?: string
          snapshot?: string
          trainer_id?: string
        }
        Relationships: []
      }
      session_passes: {
        Row: {
          company_id: string | null
          athlete_id: string
          coach_id: string
          created_at: string
          id: string
          kind: string
          note: string
          total: number
          used: number
          valid_until: string | null
        }
        Insert: {
          company_id?: string | null
          athlete_id: string
          coach_id?: string
          created_at?: string
          id?: string
          kind: string
          note?: string
          total: number
          used?: number
          valid_until?: string | null
        }
        Update: {
          company_id?: string | null
          athlete_id?: string
          coach_id?: string
          created_at?: string
          id?: string
          kind?: string
          note?: string
          total?: number
          used?: number
          valid_until?: string | null
        }
        Relationships: []
      }
      sessions: {
        Row: {
          client_ids: string[]
          created_at: string
          ended_at: string | null
          exercises: Json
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
        Insert: {
          client_ids: string[]
          created_at?: string
          ended_at?: string | null
          exercises?: Json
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
          exercises?: Json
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
          exercises: Json
          id: string
          name: string
          trainer_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string
          exercises?: Json
          id?: string
          name: string
          trainer_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          exercises?: Json
          id?: string
          name?: string
          trainer_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      trainer_profiles: {
        Row: {
          business: string
          city: string
          created_at: string
          first_name: string
          last_name: string
          mats: Json
          onboarded_at: string | null
          phone: string
          specialties: string[]
          trainer_id: string
          updated_at: string
          vat: string
          weights: Json
        }
        Insert: {
          business?: string
          city?: string
          created_at?: string
          first_name?: string
          last_name?: string
          mats?: Json
          onboarded_at?: string | null
          phone?: string
          specialties?: string[]
          trainer_id?: string
          updated_at?: string
          vat?: string
          weights?: Json
        }
        Update: {
          business?: string
          city?: string
          created_at?: string
          first_name?: string
          last_name?: string
          mats?: Json
          onboarded_at?: string | null
          phone?: string
          specialties?: string[]
          trainer_id?: string
          updated_at?: string
          vat?: string
          weights?: Json
        }
        Relationships: []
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
      test_results: {
        Row: {
          company_id: string | null
          athlete_id: string
          created_at: string
          created_by: string | null
          id: string
          measured_on: string
          note: string
          test: string
          value: number
          workout_id: string | null
        }
        Insert: {
          company_id?: string | null
          athlete_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          measured_on?: string
          note?: string
          test: string
          value: number
          workout_id?: string | null
        }
        Update: {
          company_id?: string | null
          athlete_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          measured_on?: string
          note?: string
          test?: string
          value?: number
          workout_id?: string | null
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
        Insert: {
          athlete_id: string
          exercise_name: string
          id?: string
          kg: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          athlete_id?: string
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
      workout_videos: {
        Row: {
          company_id: string | null
          athlete_id: string
          coach_comment: string
          commented_at: string | null
          created_at: string
          created_by: string | null
          exercise_name: string
          id: string
          note: string
          path: string
          workout_id: string
        }
        Insert: {
          company_id?: string | null
          athlete_id: string
          coach_comment?: string
          commented_at?: string | null
          created_at?: string
          created_by?: string | null
          exercise_name?: string
          id?: string
          note?: string
          path: string
          workout_id: string
        }
        Update: {
          company_id?: string | null
          athlete_id?: string
          coach_comment?: string
          commented_at?: string | null
          created_at?: string
          created_by?: string | null
          exercise_name?: string
          id?: string
          note?: string
          path?: string
          workout_id?: string
        }
        Relationships: []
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
          target: Json
          workout_id: string
        }
        Insert: {
          exercise_id?: string | null
          exercise_name: string
          group_label?: string | null
          id?: string
          notes?: string
          position?: number
          skipped?: boolean
          target?: Json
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
          target?: Json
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
        Insert: {
          completed?: boolean
          completed_at?: string | null
          distance_m?: number | null
          duration_s?: number | null
          e1rm_kg?: number | null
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
          e1rm_kg?: number | null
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
      workouts: {
        Row: {
          company_id: string | null
          assignment_id: string | null
          athlete_id: string
          coach_feedback: string
          coach_id: string | null
          created_at: string
          created_by: string | null
          ended_at: string | null
          format: string
          external_id: string | null
          group_id: string | null
          id: string
          kind: Database["public"]["Enums"]["workout_kind"]
          notes: string
          paused_s: number
          plan_workout_id: string | null
          purpose: string | null
          planned_minutes: number
          rpe: number | null
          scheduled_at: string | null
          source: string
          started_at: string | null
          status: Database["public"]["Enums"]["workout_status"]
          title: string
          updated_at: string
          feeling: number | null
          pain_area: string
          pain_level: number | null
        }
        Insert: {
          company_id?: string | null
          assignment_id?: string | null
          athlete_id: string
          coach_feedback?: string
          coach_id?: string | null
          created_at?: string
          created_by?: string | null
          ended_at?: string | null
          format?: string
          external_id?: string | null
          group_id?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["workout_kind"]
          notes?: string
          paused_s?: number
          plan_workout_id?: string | null
          purpose?: string | null
          planned_minutes?: number
          rpe?: number | null
          scheduled_at?: string | null
          source?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["workout_status"]
          title?: string
          updated_at?: string
          feeling?: number | null
          pain_area?: string
          pain_level?: number | null
        }
        Update: {
          company_id?: string | null
          assignment_id?: string | null
          athlete_id?: string
          coach_feedback?: string
          coach_id?: string | null
          created_at?: string
          created_by?: string | null
          ended_at?: string | null
          format?: string
          external_id?: string | null
          group_id?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["workout_kind"]
          notes?: string
          paused_s?: number
          plan_workout_id?: string | null
          purpose?: string | null
          planned_minutes?: number
          rpe?: number | null
          scheduled_at?: string | null
          source?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["workout_status"]
          title?: string
          updated_at?: string
          feeling?: number | null
          pain_area?: string
          pain_level?: number | null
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
      recipe_nutrition: {
        Row: {
          carbs_g: number | null
          fat_g: number | null
          fiber_g: number | null
          kcal: number | null
          protein_g: number | null
          recipe_id: string | null
        }
        Relationships: []
      }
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
        Relationships: []
      }
    }
    Functions: {
      accept_client_invite: { Args: { p_token: string }; Returns: Json }
      accept_coach_invite: { Args: { p_token: string }; Returns: string }
      use_pass_credit: {
        Args: { p_pass: string; p_note?: string }
        Returns: Json
      }
      return_pass_credit: {
        Args: { p_use: string }
        Returns: Json
      }
      lighten_next: { Args: { p_athlete: string; p_note?: string }; Returns: string }
      apply_next_adjust: { Args: { p_workout: string }; Returns: boolean }
      intake_status: { Args: { p_company: string; p_athlete?: string }; Returns: Json }
      redeem_code: { Args: { p_code: string }; Returns: Json }
      create_invite_code: { Args: { p_company: string; p_label?: string; p_days?: number | null; p_uses?: number | null }; Returns: Json }
      renew_coach_code: { Args: { p_company: string }; Returns: string }
      find_exercise: {
        Args: { p_name: string }
        Returns: string
      }
      book_class: { Args: { p_class: string }; Returns: Json }
      news_mix: {
        Args: { p_lang?: string; p_offset?: number; p_limit?: number }
        Returns: { id: string; url: string; title: string; summary: string; image_url: string | null; published_at: string; category: string; lang: string; source_name: string }[]
      }
      cancel_booking: { Args: { p_class: string; p_athlete?: string }; Returns: Json }
      join_waitlist: { Args: { p_class: string }; Returns: Json }
      locked_preview: { Args: { p_plan: string }; Returns: { week: number; day: number | null; position: number; title: string; kind: Database["public"]["Enums"]["workout_kind"]; est_minutes: number | null }[] }
      import_health: { Args: { p_provider: string; p_days?: Json; p_workouts?: Json; p_tz?: string }; Returns: Json }
      clear_health_data: { Args: never; Returns: undefined }
      leave_waitlist: { Args: { p_class: string }; Returns: undefined }
      my_waitlist: { Args: never; Returns: { class_id: string; place: number }[] }
      mark_notifications_read: { Args: { p_kind_prefix?: string }; Returns: undefined }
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
      create_client_invite: { Args: { p_client: string }; Returns: string }
      create_coach_invite: {
        Args: { p_email?: string; p_link: string }
        Returns: string
      }
      create_coached_athlete: {
        Args: {
          p_email?: string
          p_first_name: string
          p_goals?: string[]
          p_last_name?: string
        }
        Returns: string
      }
      delete_my_account: { Args: never; Returns: undefined }
      export_my_data: { Args: never; Returns: Json }
      portal_data: { Args: never; Returns: Json }
      portal_log_session: { Args: { p: Json }; Returns: string }
      portal_me: { Args: never; Returns: Json }
      reset_cal_feed: { Args: never; Returns: string }
      set_coach_sharing: {
        Args: { p_link: string; p_share: boolean }
        Returns: undefined
      }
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
