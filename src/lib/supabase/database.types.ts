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
      banners: {
        Row: {
          alt_ar: string
          alt_en: string
          created_at: string
          display_order: number
          ends_at: string | null
          id: string
          image_url: string
          is_active: boolean
          redirect_url: string | null
          starts_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alt_ar?: string
          alt_en?: string
          created_at?: string
          display_order?: number
          ends_at?: string | null
          id?: string
          image_url: string
          is_active?: boolean
          redirect_url?: string | null
          starts_at?: string | null
          updated_at?: string
        }
        Update: {
          alt_ar?: string
          alt_en?: string
          created_at?: string
          display_order?: number
          ends_at?: string | null
          id?: string
          image_url?: string
          is_active?: boolean
          redirect_url?: string | null
          starts_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          display_order: number
          id: string
          image_url: string | null
          is_active: boolean
          name_ar: string
          name_en: string
          products_count: number
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          name_ar: string
          name_en: string
          products_count?: number
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          name_ar?: string
          name_en?: string
          products_count?: number
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      favorites: {
        Row: {
          created_at: string
          id: string
          product_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      offers: {
        Row: {
          banner_url: string | null
          category_id: string | null
          created_at: string
          description_ar: string | null
          description_en: string | null
          discount_amount: number | null
          discount_percent: number | null
          ends_at: string
          id: string
          is_active: boolean
          product_id: string | null
          starts_at: string
          title_ar: string
          title_en: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          banner_url?: string | null
          category_id?: string | null
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          discount_amount?: number | null
          discount_percent?: number | null
          ends_at: string
          id?: string
          is_active?: boolean
          product_id?: string | null
          starts_at?: string
          title_ar: string
          title_en: string
          updated_at?: string
        }
        Update: {
          banner_url?: string | null
          category_id?: string | null
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          discount_amount?: number | null
          discount_percent?: number | null
          ends_at?: string
          id?: string
          is_active?: boolean
          product_id?: string | null
          starts_at?: string
          title_ar?: string
          title_en?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "offers_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offers_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          id: string
          line_total_egp: number
          order_id: string
          product_id: string | null
          product_image_snapshot: string | null
          product_name_ar_snapshot: string | null
          product_name_snapshot: string
          quantity: number
          unit_label_snapshot: string | null
          unit_price_egp: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          line_total_egp: number
          order_id: string
          product_id?: string | null
          product_image_snapshot?: string | null
          product_name_ar_snapshot?: string | null
          product_name_snapshot: string
          quantity: number
          unit_label_snapshot?: string | null
          unit_price_egp: number
        }
        Update: {
          id?: string
          line_total_egp?: number
          order_id?: string
          product_id?: string | null
          product_image_snapshot?: string | null
          product_name_ar_snapshot?: string | null
          product_name_snapshot?: string
          quantity?: number
          unit_label_snapshot?: string | null
          unit_price_egp?: number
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
          card_brand: string | null
          card_last4: string | null
          created_at: string
          delivery_address_text: string
          delivery_city: string
          delivery_fee_egp: number
          delivery_governorate: string
          delivery_notes: string | null
          delivery_phone: string
          discount_egp: number
          id: string
          order_number: string
          payment_method: string
          payment_reference: string | null
          payment_status: string
          payment_wallet_last4: string | null
          status: string
          subtotal_egp: number
          total_egp: number
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          card_brand?: string | null
          card_last4?: string | null
          created_at?: string
          delivery_address_text: string
          delivery_city: string
          delivery_fee_egp?: number
          delivery_governorate: string
          delivery_notes?: string | null
          delivery_phone: string
          discount_egp?: number
          id?: string
          order_number: string
          payment_method: string
          payment_reference?: string | null
          payment_status?: string
          payment_wallet_last4?: string | null
          status?: string
          subtotal_egp: number
          total_egp: number
          updated_at?: string
          user_id: string
        }
        Update: {
          card_brand?: string | null
          card_last4?: string | null
          created_at?: string
          delivery_address_text?: string
          delivery_city?: string
          delivery_fee_egp?: number
          delivery_governorate?: string
          delivery_notes?: string | null
          delivery_phone?: string
          discount_egp?: number
          id?: string
          order_number?: string
          payment_method?: string
          payment_reference?: string | null
          payment_status?: string
          payment_wallet_last4?: string | null
          status?: string
          subtotal_egp?: number
          total_egp?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      product_reviews: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          product_id: string
          rating: number
          reviewer_name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          product_id: string
          rating: number
          reviewer_name?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          product_id?: string
          rating?: number
          reviewer_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          brand: string
          category_id: string
          created_at: string
          description_ar: string | null
          description_en: string | null
          id: string
          image_url: string
          is_available: boolean
          is_visible: boolean
          name_ar: string
          name_en: string
          price_egp: number
          rating_avg: number
          reviews_count: number
          sale_price_egp: number | null
          slug: string
          stock_quantity: number
          unit_label: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brand: string
          category_id: string
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          id?: string
          image_url: string
          is_available?: boolean
          is_visible?: boolean
          name_ar: string
          name_en: string
          price_egp: number
          rating_avg?: number
          reviews_count?: number
          sale_price_egp?: number | null
          slug: string
          stock_quantity?: number
          unit_label: string
          updated_at?: string
        }
        Update: {
          brand?: string
          category_id?: string
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          id?: string
          image_url?: string
          is_available?: boolean
          is_visible?: boolean
          name_ar?: string
          name_en?: string
          price_egp?: number
          rating_avg?: number
          reviews_count?: number
          sale_price_egp?: number | null
          slug?: string
          stock_quantity?: number
          unit_label?: string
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
        ]
      }
      users: {
        Row: {
          created_at: string
          delivery_address_text: string | null
          delivery_city: string | null
          delivery_governorate: string
          delivery_notes: string | null
          email: string
          full_name: string
          id: string
          location_lat: number | null
          location_lng: number | null
          phone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delivery_address_text?: string | null
          delivery_city?: string | null
          delivery_governorate?: string
          delivery_notes?: string | null
          email: string
          full_name: string
          id: string
          location_lat?: number | null
          location_lng?: number | null
          phone: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          delivery_address_text?: string | null
          delivery_city?: string | null
          delivery_governorate?: string
          delivery_notes?: string | null
          email?: string
          full_name?: string
          id?: string
          location_lat?: number | null
          location_lng?: number | null
          phone?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      attach_payment_reference: {
        Args: { p_order_id: string; p_payment_reference: string }
        Returns: {
          card_brand: string | null
          card_last4: string | null
          created_at: string
          delivery_address_text: string
          delivery_city: string
          delivery_fee_egp: number
          delivery_governorate: string
          delivery_notes: string | null
          delivery_phone: string
          discount_egp: number
          id: string
          order_number: string
          payment_method: string
          payment_reference: string | null
          payment_status: string
          payment_wallet_last4: string | null
          status: string
          subtotal_egp: number
          total_egp: number
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_order: {
        Args: {
          p_card_brand?: string
          p_card_last4?: string
          p_delivery_address_text: string
          p_delivery_city: string
          p_delivery_governorate: string
          p_delivery_notes?: string
          p_delivery_phone: string
          p_items: Json
          p_payment_method: string
          p_payment_wallet_last4?: string
        }
        Returns: Json
      }
      login_customer: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          delivery_address_text: string | null
          delivery_city: string | null
          delivery_governorate: string
          delivery_notes: string | null
          email: string
          full_name: string
          id: string
          location_lat: number | null
          location_lng: number | null
          phone: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "users"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      sign_in_customer: {
        Args: {
          p_delivery_address_text?: string | null
          p_delivery_city?: string | null
          p_delivery_governorate?: string
          p_delivery_notes?: string | null
          p_email: string
          p_full_name: string
          p_id: string
          p_location_lat?: number | null
          p_location_lng?: number | null
          p_phone: string
        }
        Returns: {
          created_at: string
          delivery_address_text: string | null
          delivery_city: string | null
          delivery_governorate: string
          delivery_notes: string | null
          email: string
          full_name: string
          id: string
          location_lat: number | null
          location_lng: number | null
          phone: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "users"
          isOneToOne: false
          isSetofReturn: true
        }
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
