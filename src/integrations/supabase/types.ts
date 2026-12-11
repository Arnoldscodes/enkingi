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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      analytics_events: {
        Row: {
          anon_id: string
          category: string | null
          created_at: string
          event_type: string
          id: string
          path: string | null
          product_id: string | null
          quantity: number | null
          search_term: string | null
          session_id: string
          source: string | null
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
          value: number | null
        }
        ComputedFields: never
        Insert: {
          anon_id: string
          category?: string | null
          created_at?: string
          event_type: string
          id?: string
          path?: string | null
          product_id?: string | null
          quantity?: number | null
          search_term?: string | null
          session_id: string
          source?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          value?: number | null
        }
        Update: {
          anon_id?: string
          category?: string | null
          created_at?: string
          event_type?: string
          id?: string
          path?: string | null
          product_id?: string | null
          quantity?: number | null
          search_term?: string | null
          session_id?: string
          source?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          value?: number | null
        }
        Relationships: []
      }
      applications: {
        Row: {
          applicant_id: string | null
          applicant_name: string
          created_at: string
          cv_url: string | null
          date_of_birth: string
          email: string
          experience: string | null
          gender: string
          has_experience: boolean
          id: string
          interview_at: string | null
          interview_note: string | null
          job_id: string
          location: string
          motivation: string
          phone: string
          seller_id: string
          start_date: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          applicant_id?: string | null
          applicant_name: string
          created_at?: string
          cv_url?: string | null
          date_of_birth: string
          email: string
          experience?: string | null
          gender: string
          has_experience?: boolean
          id?: string
          interview_at?: string | null
          interview_note?: string | null
          job_id: string
          location: string
          motivation: string
          phone: string
          seller_id: string
          start_date?: string | null
          status?: string
        }
        Update: {
          applicant_id?: string | null
          applicant_name?: string
          created_at?: string
          cv_url?: string | null
          date_of_birth?: string
          email?: string
          experience?: string | null
          gender?: string
          has_experience?: boolean
          id?: string
          interview_at?: string | null
          interview_note?: string | null
          job_id?: string
          location?: string
          motivation?: string
          phone?: string
          seller_id?: string
          start_date?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "applications_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
        ]
      }
      cart_items: {
        Row: {
          created_at: string
          id: string
          product_id: string
          quantity: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          quantity?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          quantity?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cart_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          icon: string | null
          id: string
          is_public: boolean
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          icon?: string | null
          id?: string
          is_public?: boolean
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          icon?: string | null
          id?: string
          is_public?: boolean
          name?: string
          slug?: string
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          subject: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          subject?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          subject?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      credit_customers: {
        Row: {
          created_at: string
          id: string
          name: string
          phone: string | null
          seller_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          phone?: string | null
          seller_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          phone?: string | null
          seller_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_customers_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_entries: {
        Row: {
          amount: number
          created_at: string
          customer_id: string
          id: string
          kind: string
          note: string | null
          sale_id: string | null
          seller_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          customer_id: string
          id?: string
          kind: string
          note?: string | null
          sale_id?: string | null
          seller_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          customer_id?: string
          id?: string
          kind?: string
          note?: string | null
          sale_id?: string | null
          seller_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_entries_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "credit_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_entries_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "shop_sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_entries_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
        ]
      }
      hero_slides: {
        Row: {
          button_link: string
          button_text: string
          created_at: string
          display_order: number
          headline: string
          id: string
          image_url: string | null
          is_active: boolean
          subtitle: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          button_link?: string
          button_text?: string
          created_at?: string
          display_order?: number
          headline?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          subtitle?: string
          updated_at?: string
        }
        Update: {
          button_link?: string
          button_text?: string
          created_at?: string
          display_order?: number
          headline?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          subtitle?: string
          updated_at?: string
        }
        Relationships: []
      }
      homepage_settings: {
        Row: {
          created_at: string
          headline: string
          hero_image: string | null
          id: string
          primary_button_text: string
          secondary_button_text: string
          status: string
          subtitle: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          headline?: string
          hero_image?: string | null
          id?: string
          primary_button_text?: string
          secondary_button_text?: string
          status: string
          subtitle?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          headline?: string
          hero_image?: string | null
          id?: string
          primary_button_text?: string
          secondary_button_text?: string
          status?: string
          subtitle?: string
          updated_at?: string
        }
        Relationships: []
      }
      jobs: {
        Row: {
          created_at: string
          deadline: string | null
          description: string | null
          employment_type: string
          id: string
          is_filled: boolean
          location: string
          openings: number
          salary: string | null
          seller_id: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deadline?: string | null
          description?: string | null
          employment_type?: string
          id?: string
          is_filled?: boolean
          location?: string
          openings?: number
          salary?: string | null
          seller_id: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          deadline?: string | null
          description?: string | null
          employment_type?: string
          id?: string
          is_filled?: boolean
          location?: string
          openings?: number
          salary?: string | null
          seller_id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "jobs_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          image_url: string | null
          order_id: string
          product_id: string | null
          quantity: number
          title: string
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_url?: string | null
          order_id: string
          product_id?: string | null
          quantity: number
          title: string
          unit_price: number
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string | null
          order_id?: string
          product_id?: string | null
          quantity?: number
          title?: string
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          area: string | null
          created_at: string
          customer_id: string
          delivery_address: string
          delivery_fee: number
          id: string
          landmark: string | null
          notes: string | null
          order_number: string
          payment_method: string
          payment_reference: string | null
          payment_status: string
          phone: string
          seller_id: string
          status: string
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          created_at?: string
          customer_id: string
          delivery_address: string
          delivery_fee?: number
          id?: string
          landmark?: string | null
          notes?: string | null
          order_number: string
          payment_method?: string
          payment_reference?: string | null
          payment_status?: string
          phone: string
          seller_id: string
          status?: string
          total?: number
          updated_at?: string
        }
        Update: {
          area?: string | null
          created_at?: string
          customer_id?: string
          delivery_address?: string
          delivery_fee?: number
          id?: string
          landmark?: string | null
          notes?: string | null
          order_number?: string
          payment_method?: string
          payment_reference?: string | null
          payment_status?: string
          phone?: string
          seller_id?: string
          status?: string
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          months: number
          payment_method: string
          payment_reference: string
          reviewed_at: string | null
          seller_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          months: number
          payment_method: string
          payment_reference: string
          reviewed_at?: string | null
          seller_id: string
          status?: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          months?: number
          payment_method?: string
          payment_reference?: string
          reviewed_at?: string | null
          seller_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_payments_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_settings: {
        Row: {
          airtel_merchant_code: string
          id: number
          momo_merchant_code: string
          pro_monthly_price: number
          return_terms_en: string
          return_terms_rw: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          airtel_merchant_code?: string
          id?: number
          momo_merchant_code?: string
          pro_monthly_price?: number
          return_terms_en?: string
          return_terms_rw?: string
          updated_at?: string
        }
        Update: {
          airtel_merchant_code?: string
          id?: number
          momo_merchant_code?: string
          pro_monthly_price?: number
          return_terms_en?: string
          return_terms_rw?: string
          updated_at?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          brand: string | null
          category_id: string | null
          created_at: string
          description: string | null
          id: string
          images: string[]
          is_active: boolean
          is_featured: boolean
          low_stock_threshold: number
          price: number
          seller_id: string
          sku: string | null
          slug: string
          stock: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          category_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          images?: string[]
          is_active?: boolean
          is_featured?: boolean
          low_stock_threshold?: number
          price: number
          seller_id: string
          sku?: string | null
          slug: string
          stock?: number
          title: string
          updated_at?: string
        }
        Update: {
          brand?: string | null
          category_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          images?: string[]
          is_active?: boolean
          is_featured?: boolean
          low_stock_threshold?: number
          price?: number
          seller_id?: string
          sku?: string | null
          slug?: string
          stock?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address: string | null
          avatar_url: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          author_name: string | null
          comment: string | null
          created_at: string
          id: string
          product_id: string
          rating: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          product_id: string
          rating: number
          user_id: string
        }
        Update: {
          author_name?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          product_id?: string
          rating?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      sellers: {
        Row: {
          business_name: string
          cover_url: string | null
          created_at: string
          description: string | null
          email: string | null
          id: string
          location: string
          logo_url: string | null
          owner_id: string | null
          owner_name: string
          phone: string
          slug: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_name: string
          cover_url?: string | null
          created_at?: string
          description?: string | null
          email?: string | null
          id?: string
          location?: string
          logo_url?: string | null
          owner_id?: string | null
          owner_name: string
          phone: string
          slug: string
          status?: string
          updated_at?: string
        }
        Update: {
          business_name?: string
          cover_url?: string | null
          created_at?: string
          description?: string | null
          email?: string | null
          id?: string
          location?: string
          logo_url?: string | null
          owner_id?: string | null
          owner_name?: string
          phone?: string
          slug?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      shop_plans: {
        Row: {
          pro_until: string | null
          seller_id: string
          trial_used: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          pro_until?: string | null
          seller_id: string
          trial_used?: boolean
          updated_at?: string
        }
        Update: {
          pro_until?: string | null
          seller_id?: string
          trial_used?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_plans_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: true
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_sale_items: {
        Row: {
          id: string
          product_id: string | null
          quantity: number
          sale_id: string
          title: string
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          product_id?: string | null
          quantity: number
          sale_id: string
          title: string
          unit_price: number
        }
        Update: {
          id?: string
          product_id?: string | null
          quantity?: number
          sale_id?: string
          title?: string
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "shop_sale_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_sale_items_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "shop_sales"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_sales: {
        Row: {
          created_at: string
          credit_customer_id: string | null
          id: string
          payment_method: string
          seller_id: string
          total: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credit_customer_id?: string | null
          id?: string
          payment_method: string
          seller_id: string
          total: number
        }
        Update: {
          created_at?: string
          credit_customer_id?: string | null
          id?: string
          payment_method?: string
          seller_id?: string
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "shop_sales_credit_customer_id_fkey"
            columns: ["credit_customer_id"]
            isOneToOne: false
            referencedRelation: "credit_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_sales_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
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
      analytics_summary: { Args: { _days?: number }; Returns: Json }
      app_file_reference_matches: {
        Args: { _bucket: string; _path: string; _reference: string }
        Returns: boolean
      }
      can_read_app_file: {
        Args: { _bucket: string; _path: string }
        Returns: boolean
      }
      can_see_order: { Args: { _order_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      owns_seller: { Args: { _seller_id: string }; Returns: boolean }
      place_marketplace_order: {
        Args: {
          _area: string
          _landmark: string
          _notes?: string
          _payment_method: string
          _payment_reference: string
          _phone: string
        }
        Returns: string[]
      }
      record_shop_sale: {
        Args: {
          _credit_customer_id?: string
          _items: Json
          _payment_method: string
          _seller_id: string
        }
        Returns: string
      }
      review_plan_payment: {
        Args: { _approve: boolean; _payment_id: string }
        Returns: undefined
      }
      seller_has_pro: { Args: { _seller_id: string }; Returns: boolean }
      start_pro_trial: { Args: { _seller_id: string }; Returns: string }
      submit_plan_payment: {
        Args: {
          _months: number
          _payment_method: string
          _payment_reference: string
          _seller_id: string
        }
        Returns: string
      }
    }
    Enums: {
      app_role: "customer" | "seller" | "admin"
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
      app_role: ["customer", "seller", "admin"],
    },
  },
} as const
