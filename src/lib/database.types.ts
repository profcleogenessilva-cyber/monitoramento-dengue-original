export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      companies: {
        Row: {
          id: string
          name: string
          logo_url: string | null
          latitude: number
          longitude: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          logo_url?: string | null
          latitude: number
          longitude: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          logo_url?: string | null
          latitude?: number
          longitude?: number
          created_at?: string
          updated_at?: string
        }
      }
      users: {
        Row: {
          id: string
          auth_id: string | null
          company_id: string | null
          role: string
          full_name: string | null
          phone: string | null
          cpf: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          auth_id?: string | null
          company_id?: string | null
          role: string
          full_name?: string | null
          phone?: string | null
          cpf?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          auth_id?: string | null
          company_id?: string | null
          role?: string
          full_name?: string | null
          phone?: string | null
          cpf?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      dengue_reports: {
        Row: {
          id: string
          user_id: string | null
          company_id: string | null
          photo_url: string
          latitude: number
          longitude: number
          status: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string | null
          company_id?: string | null
          photo_url: string
          latitude: number
          longitude: number
          status?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string | null
          company_id?: string | null
          photo_url?: string
          latitude?: number
          longitude?: number
          status?: string
          created_at?: string
          updated_at?: string
        }
      }
      report_actions: {
        Row: {
          id: string
          report_id: string | null
          actor_id: string | null
          action: string
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          report_id?: string | null
          actor_id?: string | null
          action: string
          notes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          report_id?: string | null
          actor_id?: string | null
          action?: string
          notes?: string | null
          created_at?: string
        }
      }
    }
  }
}