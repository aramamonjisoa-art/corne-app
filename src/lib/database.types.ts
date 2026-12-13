// Generated from the Supabase schema (supabase/migrations). Regenerate after each migration.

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
      editions: {
        Row: {
          cover_url: string | null
          created_at: string
          duration_minutes: number | null
          format: Database["public"]["Enums"]["edition_format"]
          id: string
          isbn_10: string | null
          isbn_13: string | null
          language: string | null
          page_count: number | null
          published_date: string | null
          publisher: string | null
          source: Database["public"]["Enums"]["book_source"]
          source_id: string | null
          updated_at: string
          user_id: string
          work_id: string
        }
        Insert: {
          cover_url?: string | null
          created_at?: string
          duration_minutes?: number | null
          format?: Database["public"]["Enums"]["edition_format"]
          id?: string
          isbn_10?: string | null
          isbn_13?: string | null
          language?: string | null
          page_count?: number | null
          published_date?: string | null
          publisher?: string | null
          source?: Database["public"]["Enums"]["book_source"]
          source_id?: string | null
          updated_at?: string
          user_id?: string
          work_id: string
        }
        Update: {
          cover_url?: string | null
          created_at?: string
          duration_minutes?: number | null
          format?: Database["public"]["Enums"]["edition_format"]
          id?: string
          isbn_10?: string | null
          isbn_13?: string | null
          language?: string | null
          page_count?: number | null
          published_date?: string | null
          publisher?: string | null
          source?: Database["public"]["Enums"]["book_source"]
          source_id?: string | null
          updated_at?: string
          user_id?: string
          work_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "editions_work_id_fkey"
            columns: ["work_id"]
            isOneToOne: false
            referencedRelation: "works"
            referencedColumns: ["id"]
          },
        ]
      }
      list_items: {
        Row: {
          added_at: string
          list_id: string
          user_id: string
          work_id: string
        }
        Insert: {
          added_at?: string
          list_id: string
          user_id?: string
          work_id: string
        }
        Update: {
          added_at?: string
          list_id?: string
          user_id?: string
          work_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "list_items_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "list_items_work_id_fkey"
            columns: ["work_id"]
            isOneToOne: false
            referencedRelation: "works"
            referencedColumns: ["id"]
          },
        ]
      }
      lists: {
        Row: {
          created_at: string
          id: string
          name: string
          position: number
          system_key: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          position?: number
          system_key?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          position?: number
          system_key?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reading_goals: {
        Row: {
          created_at: string
          id: string
          target_books: number
          updated_at: string
          user_id: string
          year: number
        }
        Insert: {
          created_at?: string
          id?: string
          target_books: number
          updated_at?: string
          user_id?: string
          year: number
        }
        Update: {
          created_at?: string
          id?: string
          target_books?: number
          updated_at?: string
          user_id?: string
          year?: number
        }
        Relationships: []
      }
      reading_sessions: {
        Row: {
          created_at: string
          duration_minutes: number | null
          id: string
          occurred_at: string
          page_reached: number | null
          pages_read: number | null
          percent_reached: number | null
          reading_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          duration_minutes?: number | null
          id?: string
          occurred_at?: string
          page_reached?: number | null
          pages_read?: number | null
          percent_reached?: number | null
          reading_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          duration_minutes?: number | null
          id?: string
          occurred_at?: string
          page_reached?: number | null
          pages_read?: number | null
          percent_reached?: number | null
          reading_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reading_sessions_reading_id_fkey"
            columns: ["reading_id"]
            isOneToOne: false
            referencedRelation: "readings"
            referencedColumns: ["id"]
          },
        ]
      }
      readings: {
        Row: {
          abandon_reason: string | null
          created_at: string
          edition_id: string
          finished_on: string | null
          id: string
          is_favorite: boolean
          rating: number | null
          rating_details: Json
          review: string | null
          review_spoiler: string | null
          started_on: string | null
          status: Database["public"]["Enums"]["reading_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          abandon_reason?: string | null
          created_at?: string
          edition_id: string
          finished_on?: string | null
          id?: string
          is_favorite?: boolean
          rating?: number | null
          rating_details?: Json
          review?: string | null
          review_spoiler?: string | null
          started_on?: string | null
          status?: Database["public"]["Enums"]["reading_status"]
          updated_at?: string
          user_id?: string
        }
        Update: {
          abandon_reason?: string | null
          created_at?: string
          edition_id?: string
          finished_on?: string | null
          id?: string
          is_favorite?: boolean
          rating?: number | null
          rating_details?: Json
          review?: string | null
          review_spoiler?: string | null
          started_on?: string | null
          status?: Database["public"]["Enums"]["reading_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "readings_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "editions"
            referencedColumns: ["id"]
          },
        ]
      }
      series: {
        Row: {
          created_at: string
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      works: {
        Row: {
          authors: string[]
          created_at: string
          description: string | null
          genres: string[]
          id: string
          series_id: string | null
          series_position: number | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          authors?: string[]
          created_at?: string
          description?: string | null
          genres?: string[]
          id?: string
          series_id?: string | null
          series_position?: number | null
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          authors?: string[]
          created_at?: string
          description?: string | null
          genres?: string[]
          id?: string
          series_id?: string | null
          series_position?: number | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "works_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "series"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      book_source: "google_books" | "open_library" | "manual" | "goodreads_import"
      edition_format: "paper" | "ebook" | "audio"
      reading_status: "to_start" | "reading" | "paused" | "abandoned" | "finished"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database["public"]

/** Row type of a table, e.g. Tables<'works'>. */
export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"]
/** Insert type of a table. */
export type TablesInsert<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Insert"]
/** Update type of a table. */
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Update"]
/** Enum type, e.g. Enums<'reading_status'>. */
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T]
