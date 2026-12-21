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
      clients: {
        Row: {
          address: string | null
          company: string | null
          country: string | null
          created_at: string | null
          currency: string | null
          email: string | null
          id: string
          industry: string | null
          last_contact: string | null
          last_contact_manual: string | null
          name: string
          payment_terms_days: number | null
          phone: string | null
          status: string | null
          tax_treatment: string
          total_billed: number | null
          updated_at: string | null
          user_id: string
          vat_number: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          company?: string | null
          country?: string | null
          created_at?: string | null
          currency?: string | null
          email?: string | null
          id?: string
          industry?: string | null
          last_contact?: string | null
          last_contact_manual?: string | null
          name: string
          payment_terms_days?: number | null
          phone?: string | null
          status?: string | null
          tax_treatment?: string
          total_billed?: number | null
          updated_at?: string | null
          user_id: string
          vat_number?: string | null
          website?: string | null
        }
        Update: {
          address?: string | null
          company?: string | null
          country?: string | null
          created_at?: string | null
          currency?: string | null
          email?: string | null
          id?: string
          industry?: string | null
          last_contact?: string | null
          last_contact_manual?: string | null
          name?: string
          payment_terms_days?: number | null
          phone?: string | null
          status?: string | null
          tax_treatment?: string
          total_billed?: number | null
          updated_at?: string | null
          user_id?: string
          vat_number?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clients_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          client_id: string | null
          data: NonNullable<Json>
          id: string
          invoice_id: string | null
          kind: string
          note_id: string | null
          occurred_at: string
          payment_id: string | null
          project_id: string | null
          task_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          data?: NonNullable<Json>
          id?: string
          invoice_id?: string | null
          kind: string
          note_id?: string | null
          occurred_at?: string
          payment_id?: string | null
          project_id?: string | null
          task_id?: string | null
          user_id: string
        }
        Update: {
          client_id?: string | null
          data?: NonNullable<Json>
          id?: string
          invoice_id?: string | null
          kind?: string
          note_id?: string | null
          occurred_at?: string
          payment_id?: string | null
          project_id?: string | null
          task_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_note_id_fkey"
            columns: ["note_id"]
            isOneToOne: false
            referencedRelation: "notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          category: string | null
          created_at: string
          currency: string
          description: string
          id: string
          invoice_id: string | null
          project_id: string
          rebillable: boolean
          receipt_path: string | null
          spent_on: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string | null
          created_at?: string
          currency: string
          description: string
          id?: string
          invoice_id?: string | null
          project_id: string
          rebillable?: boolean
          receipt_path?: string | null
          spent_on: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          amount?: number
          category?: string | null
          created_at?: string
          currency?: string
          description?: string
          id?: string
          invoice_id?: string | null
          project_id?: string
          rebillable?: boolean
          receipt_path?: string | null
          spent_on?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount_paid: number
          client_id: string | null
          code: string
          created_at: string | null
          currency: string
          discount_amount: number | null
          discount_type: string
          discount_value: number
          due_date: string
          id: string
          issue_date: string | null
          last_reminded_at: string | null
          milestone_id: string | null
          notes: string | null
          paid_date: string | null
          payment_method: string | null
          pdf_url: string | null
          project_id: string | null
          reminder_count: number
          revised_at: string | null
          revision: number
          sent_at: string | null
          share_token: string | null
          status: string
          subtotal: number
          tax_amount: number
          tax_label: string | null
          tax_note: string | null
          tax_rate: number
          total: number
          transaction_id: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number
          client_id?: string | null
          code: string
          created_at?: string | null
          currency: string
          discount_amount?: number | null
          discount_type?: string
          discount_value?: number
          due_date: string
          id?: string
          issue_date?: string | null
          last_reminded_at?: string | null
          milestone_id?: string | null
          notes?: string | null
          paid_date?: string | null
          payment_method?: string | null
          pdf_url?: string | null
          project_id?: string | null
          reminder_count?: number
          revised_at?: string | null
          revision?: number
          sent_at?: string | null
          share_token?: string | null
          status: string
          subtotal: number
          tax_amount?: number
          tax_label?: string | null
          tax_note?: string | null
          tax_rate?: number
          total: number
          transaction_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          amount_paid?: number
          client_id?: string | null
          code?: string
          created_at?: string | null
          currency?: string
          discount_amount?: number | null
          discount_type?: string
          discount_value?: number
          due_date?: string
          id?: string
          issue_date?: string | null
          last_reminded_at?: string | null
          milestone_id?: string | null
          notes?: string | null
          paid_date?: string | null
          payment_method?: string | null
          pdf_url?: string | null
          project_id?: string | null
          reminder_count?: number
          revised_at?: string | null
          revision?: number
          sent_at?: string | null
          share_token?: string | null
          status?: string
          subtotal?: number
          tax_amount?: number
          tax_label?: string | null
          tax_note?: string | null
          tax_rate?: number
          total?: number
          transaction_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_milestone_id_fkey"
            columns: ["milestone_id"]
            isOneToOne: false
            referencedRelation: "milestones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      line_items: {
        Row: {
          created_at: string
          description: string | null
          id: string
          invoice_id: string
          position: number
          quantity: number
          tax_rate: number | null
          total: number
          unit: string | null
          unit_price: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          invoice_id: string
          position?: number
          quantity?: number
          tax_rate?: number | null
          total: number
          unit?: string | null
          unit_price: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          invoice_id?: string
          position?: number
          quantity?: number
          tax_rate?: number | null
          total?: number
          unit?: string | null
          unit_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "line_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      milestones: {
        Row: {
          amount: number | null
          created_at: string
          due_date: string | null
          id: string
          position: number
          project_id: string
          reached_on: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          created_at?: string
          due_date?: string | null
          id?: string
          position?: number
          project_id: string
          reached_on?: string | null
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          amount?: number | null
          created_at?: string
          due_date?: string | null
          id?: string
          position?: number
          project_id?: string
          reached_on?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "milestones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "milestones_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notes: {
        Row: {
          body: string
          client_id: string | null
          created_at: string
          happened_on: string
          id: string
          kind: string
          project_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          client_id?: string | null
          created_at?: string
          happened_on?: string
          id?: string
          kind?: string
          project_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          body?: string
          client_id?: string | null
          created_at?: string
          happened_on?: string
          id?: string
          kind?: string
          project_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          invoice_id: string
          method: string | null
          note: string | null
          paid_on: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          invoice_id: string
          method?: string | null
          note?: string | null
          paid_on: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          invoice_id?: string
          method?: string | null
          note?: string | null
          paid_on?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      portfolio_projects: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_public: boolean
          live_url: string | null
          slug: string | null
          thumbnail_url: string | null
          title: string
          user_id: string
          view_count: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_public?: boolean
          live_url?: string | null
          slug?: string | null
          thumbnail_url?: string | null
          title: string
          user_id: string
          view_count?: number | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_public?: boolean
          live_url?: string | null
          slug?: string | null
          thumbnail_url?: string | null
          title?: string
          user_id?: string
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "portfolio_projects_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address: string | null
          avatar_url: string | null
          bio: string | null
          company_name: string | null
          created_at: string | null
          currency: string | null
          full_name: string
          hourly_rate: number | null
          id: string
          is_demo: boolean
          language: string | null
          last_seen_at: string | null
          notification_preferences: Json | null
          onboarding_completed_at: string | null
          payment_details: string | null
          payment_terms_days: number | null
          previous_seen_at: string | null
          reverse_charge_note: string | null
          tax_id: string | null
          tax_label: string | null
          tax_rate: number | null
          timezone: string | null
          updated_at: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          avatar_url?: string | null
          bio?: string | null
          company_name?: string | null
          created_at?: string | null
          currency?: string | null
          full_name: string
          hourly_rate?: number | null
          id: string
          is_demo?: boolean
          language?: string | null
          last_seen_at?: string | null
          notification_preferences?: Json | null
          onboarding_completed_at?: string | null
          payment_details?: string | null
          payment_terms_days?: number | null
          previous_seen_at?: string | null
          reverse_charge_note?: string | null
          tax_id?: string | null
          tax_label?: string | null
          tax_rate?: number | null
          timezone?: string | null
          updated_at?: string | null
          username?: string | null
        }
        Update: {
          address?: string | null
          avatar_url?: string | null
          bio?: string | null
          company_name?: string | null
          created_at?: string | null
          currency?: string | null
          full_name?: string
          hourly_rate?: number | null
          id?: string
          is_demo?: boolean
          language?: string | null
          last_seen_at?: string | null
          notification_preferences?: Json | null
          onboarding_completed_at?: string | null
          payment_details?: string | null
          payment_terms_days?: number | null
          previous_seen_at?: string | null
          reverse_charge_note?: string | null
          tax_id?: string | null
          tax_label?: string | null
          tax_rate?: number | null
          timezone?: string | null
          updated_at?: string | null
          username?: string | null
        }
        Relationships: []
      }
      projects: {
        Row: {
          actual_hours: number
          billing_type: string
          budget: number | null
          category: string | null
          change_reason: string | null
          client_id: string | null
          color: string | null
          completed_date: string | null
          created_at: string | null
          currency: string | null
          description: string | null
          due_date: string | null
          estimated_hours: number | null
          featured: boolean | null
          hourly_rate: number | null
          id: string
          live_url: string | null
          out_of_scope: string | null
          priority: string | null
          profit_margin: number | null
          progress: number | null
          published_at: string | null
          seo_description: string | null
          seo_title: string | null
          slug: string | null
          start_date: string | null
          status: string
          tags: Json | null
          technologies: string[] | null
          thumbnail_url: string | null
          title: string
          updated_at: string | null
          user_id: string
          value: number | null
          view_count: number | null
          written_off: number
          written_off_reason: string | null
        }
        ComputedFields: never
        Insert: {
          actual_hours?: number
          billing_type?: string
          budget?: number | null
          category?: string | null
          change_reason?: string | null
          client_id?: string | null
          color?: string | null
          completed_date?: string | null
          created_at?: string | null
          currency?: string | null
          description?: string | null
          due_date?: string | null
          estimated_hours?: number | null
          featured?: boolean | null
          hourly_rate?: number | null
          id?: string
          live_url?: string | null
          out_of_scope?: string | null
          priority?: string | null
          profit_margin?: number | null
          progress?: number | null
          published_at?: string | null
          seo_description?: string | null
          seo_title?: string | null
          slug?: string | null
          start_date?: string | null
          status: string
          tags?: Json | null
          technologies?: string[] | null
          thumbnail_url?: string | null
          title: string
          updated_at?: string | null
          user_id: string
          value?: number | null
          view_count?: number | null
          written_off?: number
          written_off_reason?: string | null
        }
        Update: {
          actual_hours?: number
          billing_type?: string
          budget?: number | null
          category?: string | null
          change_reason?: string | null
          client_id?: string | null
          color?: string | null
          completed_date?: string | null
          created_at?: string | null
          currency?: string | null
          description?: string | null
          due_date?: string | null
          estimated_hours?: number | null
          featured?: boolean | null
          hourly_rate?: number | null
          id?: string
          live_url?: string | null
          out_of_scope?: string | null
          priority?: string | null
          profit_margin?: number | null
          progress?: number | null
          published_at?: string | null
          seo_description?: string | null
          seo_title?: string | null
          slug?: string | null
          start_date?: string | null
          status?: string
          tags?: Json | null
          technologies?: string[] | null
          thumbnail_url?: string | null
          title?: string
          updated_at?: string | null
          user_id?: string
          value?: number | null
          view_count?: number | null
          written_off?: number
          written_off_reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          actual_hours: number | null
          assignee_id: string | null
          blocked_by: string | null
          completed_date: string | null
          created_at: string | null
          description: string | null
          due_date: string | null
          estimated_hours: number | null
          id: string
          is_overdue: boolean | null
          milestone_id: string | null
          parent_task_id: string | null
          priority: string | null
          project_id: string
          status: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          actual_hours?: number | null
          assignee_id?: string | null
          blocked_by?: string | null
          completed_date?: string | null
          created_at?: string | null
          description?: string | null
          due_date?: string | null
          estimated_hours?: number | null
          id?: string
          is_overdue?: boolean | null
          milestone_id?: string | null
          parent_task_id?: string | null
          priority?: string | null
          project_id: string
          status?: string | null
          title: string
        }
        Update: {
          actual_hours?: number | null
          assignee_id?: string | null
          blocked_by?: string | null
          completed_date?: string | null
          created_at?: string | null
          description?: string | null
          due_date?: string | null
          estimated_hours?: number | null
          id?: string
          is_overdue?: boolean | null
          milestone_id?: string | null
          parent_task_id?: string | null
          priority?: string | null
          project_id?: string
          status?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_blocked_by_fkey"
            columns: ["blocked_by"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_milestone_id_fkey"
            columns: ["milestone_id"]
            isOneToOne: false
            referencedRelation: "milestones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      time_entries: {
        Row: {
          approved: boolean | null
          billable: boolean | null
          created_at: string | null
          description: string | null
          entry_date: string | null
          hours: number
          id: string
          invoice_id: string | null
          project_id: string | null
          rate: number | null
          task_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved?: boolean | null
          billable?: boolean | null
          created_at?: string | null
          description?: string | null
          entry_date?: string | null
          hours: number
          id?: string
          invoice_id?: string | null
          project_id?: string | null
          rate?: number | null
          task_id?: string | null
          user_id: string
        }
        Update: {
          approved?: boolean | null
          billable?: boolean | null
          created_at?: string | null
          description?: string | null
          entry_date?: string | null
          hours?: number
          id?: string
          invoice_id?: string | null
          project_id?: string | null
          rate?: number | null
          task_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_entries_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_user_id_fkey"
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
      backfill_user_events: { Args: { p_user: string }; Returns: undefined }
      close_project: {
        Args: {
          p_completed_on: string
          p_finish_open_tasks?: boolean
          p_project_id: string
          p_write_off?: number
          p_write_off_reason?: string
        }
        Returns: undefined
      }
      create_invoice: {
        Args: {
          p_expense_ids?: string[]
          p_invoice: Json
          p_line_items: Json
          p_time_entry_ids?: string[]
        }
        Returns: string
      }
      delete_expired_demo_users: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      end_demo_session: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      event_time: { Args: { p_day: string }; Returns: string }
      events_paused: { Args: Record<PropertyKey, never>; Returns: boolean }
      get_shared_invoice: { Args: { p_token: string }; Returns: Json }
      invoice_sync_payments: { Args: { p_invoice: string }; Returns: undefined }
      invoice_totals: {
        Args: {
          p_discount_type: string
          p_discount_value: number
          p_line_items: Json
          p_tax_rate?: number
        }
        Returns: {
          discount_amount: number
          subtotal: number
          tax_amount: number
          total: number
        }[]
      }
      project_progress_from_tasks: {
        Args: { p_project: string }
        Returns: undefined
      }
      record_dashboard_visit: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      record_payment: {
        Args: {
          p_amount: number
          p_invoice_id: string
          p_method?: string
          p_note?: string
          p_paid_on: string
        }
        Returns: string
      }
      refresh_client_contact: { Args: { p_client: string }; Returns: undefined }
      remove_payment: { Args: { p_payment_id: string }; Returns: undefined }
      replace_invoice_line_items: {
        Args: { p_invoice_id: string; p_line_items: Json }
        Returns: undefined
      }
      reset_demo_workspace: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      seed_demo_data: { Args: Record<PropertyKey, never>; Returns: undefined }
      seed_demo_workspace: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      update_invoice: {
        Args: {
          p_id: string
          p_invoice: Json
          p_line_items: Json
          p_revise?: boolean
        }
        Returns: undefined
      }
    }
    Enums: {
      client_status: "lead" | "active" | "archived"
      invoice_status: "draft" | "sent" | "paid" | "overdue" | "void"
      portfolio_project_status: "draft" | "published" | "archived"
      project_status:
        | "proposal"
        | "active"
        | "on_hold"
        | "review"
        | "completed"
        | "archived"
        | "draft"
      task_status: "todo" | "in_progress" | "done"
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
      client_status: ["lead", "active", "archived"],
      invoice_status: ["draft", "sent", "paid", "overdue", "void"],
      portfolio_project_status: ["draft", "published", "archived"],
      project_status: [
        "proposal",
        "active",
        "on_hold",
        "review",
        "completed",
        "archived",
        "draft",
      ],
      task_status: ["todo", "in_progress", "done"],
    },
  },
} as const
