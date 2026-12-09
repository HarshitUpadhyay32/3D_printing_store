export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "customer" | "admin";

export type OrderStatus =
  | "pending"
  | "paid"
  | "printing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export type QuoteStatus =
  | "requested"
  | "reviewing"
  | "quoted"
  | "accepted"
  | "rejected"
  | "expired";

export type CouponDiscountType = "percentage" | "fixed_paise";

export interface HeroTheme {
  c: string;
  bg: string;
  c2: string;
}

export interface ProductDimensionsMm {
  x: number;
  y: number;
  z: number;
}

export interface OrderAddressSnapshot {
  full_name: string;
  phone: string;
  email: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

export interface Database {
  __InternalSupabase: {
    PostgrestVersion: "12";
  };
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          phone: string | null;
          role: UserRole;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          phone?: string | null;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          phone?: string | null;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          image_url: string | null;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string | null;
          image_url?: string | null;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          description?: string | null;
          image_url?: string | null;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          category_id: string | null;
          name: string;
          slug: string;
          description: string;
          price_paise: number;
          compare_at_price_paise: number | null;
          stock: number;
          sku: string | null;
          material: string | null;
          finish: string;
          is_customizable: boolean;
          processing_days: string;
          safety_note: string;
          print_time_hours: number;
          layer_height_mm: number;
          model_url: string | null;
          care_instructions: string;
          dimensions_mm: Json | null;
          weight_grams: number;
          images: string[];
          hero_image_url: string | null;
          hero_theme: Json | null;
          is_featured: boolean;
          is_hero: boolean;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          category_id?: string | null;
          name: string;
          slug: string;
          description?: string;
          price_paise: number;
          compare_at_price_paise?: number | null;
          stock?: number;
          sku?: string | null;
          material?: string | null;
          finish?: string;
          is_customizable?: boolean;
          processing_days?: string;
          safety_note?: string;
          print_time_hours?: number;
          layer_height_mm?: number;
          model_url?: string | null;
          care_instructions?: string;
          dimensions_mm?: Json | null;
          weight_grams?: number;
          images?: string[];
          hero_image_url?: string | null;
          hero_theme?: Json | null;
          is_featured?: boolean;
          is_hero?: boolean;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          category_id?: string | null;
          name?: string;
          slug?: string;
          description?: string;
          price_paise?: number;
          compare_at_price_paise?: number | null;
          stock?: number;
          sku?: string | null;
          material?: string | null;
          finish?: string;
          is_customizable?: boolean;
          processing_days?: string;
          safety_note?: string;
          print_time_hours?: number;
          layer_height_mm?: number;
          model_url?: string | null;
          care_instructions?: string;
          dimensions_mm?: Json | null;
          weight_grams?: number;
          images?: string[];
          hero_image_url?: string | null;
          hero_theme?: Json | null;
          is_featured?: boolean;
          is_hero?: boolean;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      variants: {
        Row: {
          id: string;
          product_id: string;
          name: string;
          color: string | null;
          material: string | null;
          size: string | null;
          sku: string | null;
          price_paise: number;
          stock: number;
          weight_grams: number | null;
          image_url: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          name: string;
          color?: string | null;
          material?: string | null;
          size?: string | null;
          sku?: string | null;
          price_paise: number;
          stock?: number;
          weight_grams?: number | null;
          image_url?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          name?: string;
          color?: string | null;
          material?: string | null;
          size?: string | null;
          sku?: string | null;
          price_paise?: number;
          stock?: number;
          weight_grams?: number | null;
          image_url?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "variants_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      addresses: {
        Row: {
          id: string;
          user_id: string;
          full_name: string;
          phone: string;
          line1: string;
          line2: string | null;
          city: string;
          state: string;
          postal_code: string;
          country: string;
          is_default: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          full_name: string;
          phone: string;
          line1: string;
          line2?: string | null;
          city: string;
          state: string;
          postal_code: string;
          country?: string;
          is_default?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          full_name?: string;
          phone?: string;
          line1?: string;
          line2?: string | null;
          city?: string;
          state?: string;
          postal_code?: string;
          country?: string;
          is_default?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "addresses_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      coupons: {
        Row: {
          id: string;
          code: string;
          discount_type: CouponDiscountType;
          discount_value: number;
          min_order_paise: number;
          max_discount_paise: number | null;
          usage_limit: number | null;
          used_count: number;
          starts_at: string | null;
          expires_at: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          discount_type: CouponDiscountType;
          discount_value: number;
          min_order_paise?: number;
          max_discount_paise?: number | null;
          usage_limit?: number | null;
          used_count?: number;
          starts_at?: string | null;
          expires_at?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          discount_type?: CouponDiscountType;
          discount_value?: number;
          min_order_paise?: number;
          max_discount_paise?: number | null;
          usage_limit?: number | null;
          used_count?: number;
          starts_at?: string | null;
          expires_at?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          order_number: string;
          user_id: string | null;
          guest_email: string | null;
          guest_token: string | null;
          status: OrderStatus;
          subtotal_paise: number;
          discount_paise: number;
          shipping_paise: number;
          total_paise: number;
          coupon_id: string | null;
          coupon_code: string | null;
          razorpay_order_id: string | null;
          razorpay_payment_id: string | null;
          payment_failure_reason: string | null;
          confirmation_email_sent_at: string | null;
          address_snapshot: Json;
          shipping_provider: string | null;
          shiprocket_order_id: string | null;
          shiprocket_shipment_id: string | null;
          tracking_number: string | null;
          tracking_url: string | null;
          notes: string | null;
          paid_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_number: string;
          user_id?: string | null;
          guest_email?: string | null;
          guest_token?: string | null;
          status?: OrderStatus;
          subtotal_paise: number;
          discount_paise?: number;
          shipping_paise?: number;
          total_paise: number;
          coupon_id?: string | null;
          coupon_code?: string | null;
          razorpay_order_id?: string | null;
          razorpay_payment_id?: string | null;
          payment_failure_reason?: string | null;
          confirmation_email_sent_at?: string | null;
          address_snapshot: Json;
          shipping_provider?: string | null;
          shiprocket_order_id?: string | null;
          shiprocket_shipment_id?: string | null;
          tracking_number?: string | null;
          tracking_url?: string | null;
          notes?: string | null;
          paid_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          order_number?: string;
          user_id?: string | null;
          guest_email?: string | null;
          guest_token?: string | null;
          status?: OrderStatus;
          subtotal_paise?: number;
          discount_paise?: number;
          shipping_paise?: number;
          total_paise?: number;
          coupon_id?: string | null;
          coupon_code?: string | null;
          razorpay_order_id?: string | null;
          razorpay_payment_id?: string | null;
          payment_failure_reason?: string | null;
          confirmation_email_sent_at?: string | null;
          address_snapshot?: Json;
          shipping_provider?: string | null;
          shiprocket_order_id?: string | null;
          shiprocket_shipment_id?: string | null;
          tracking_number?: string | null;
          tracking_url?: string | null;
          notes?: string | null;
          paid_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "orders_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_coupon_id_fkey";
            columns: ["coupon_id"];
            isOneToOne: false;
            referencedRelation: "coupons";
            referencedColumns: ["id"];
          },
        ];
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_id: string | null;
          variant_id: string | null;
          product_name: string;
          variant_name: string | null;
          sku: string | null;
          quantity: number;
          price_at_purchase: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          product_id?: string | null;
          variant_id?: string | null;
          product_name: string;
          variant_name?: string | null;
          sku?: string | null;
          quantity: number;
          price_at_purchase: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          product_id?: string | null;
          variant_id?: string | null;
          product_name?: string;
          variant_name?: string | null;
          sku?: string | null;
          quantity?: number;
          price_at_purchase?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "variants";
            referencedColumns: ["id"];
          },
        ];
      };
      quotes: {
        Row: {
          id: string;
          quote_number: string;
          user_id: string | null;
          guest_token: string | null;
          customer_name: string;
          customer_email: string;
          customer_phone: string;
          stl_file_path: string;
          original_filename: string;
          file_size_bytes: number;
          material: string;
          color: string | null;
          infill_percent: number;
          layer_height_mm: number;
          quantity: number;
          notes: string | null;
          estimated_price_paise: number | null;
          quoted_price_paise: number | null;
          razorpay_order_id: string | null;
          razorpay_payment_id: string | null;
          status: QuoteStatus;
          admin_notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          quote_number: string;
          user_id?: string | null;
          guest_token?: string | null;
          customer_name: string;
          customer_email: string;
          customer_phone: string;
          stl_file_path: string;
          original_filename: string;
          file_size_bytes: number;
          material: string;
          color?: string | null;
          infill_percent?: number;
          layer_height_mm?: number;
          quantity?: number;
          notes?: string | null;
          estimated_price_paise?: number | null;
          quoted_price_paise?: number | null;
          razorpay_order_id?: string | null;
          razorpay_payment_id?: string | null;
          status?: QuoteStatus;
          admin_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          quote_number?: string;
          user_id?: string | null;
          guest_token?: string | null;
          customer_name?: string;
          customer_email?: string;
          customer_phone?: string;
          stl_file_path?: string;
          original_filename?: string;
          file_size_bytes?: number;
          material?: string;
          color?: string | null;
          infill_percent?: number;
          layer_height_mm?: number;
          quantity?: number;
          notes?: string | null;
          estimated_price_paise?: number | null;
          quoted_price_paise?: number | null;
          razorpay_order_id?: string | null;
          razorpay_payment_id?: string | null;
          status?: QuoteStatus;
          admin_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "quotes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      reviews: {
        Row: {
          id: string;
          product_id: string;
          user_id: string;
          order_id: string | null;
          rating: number;
          title: string | null;
          body: string | null;
          is_verified_purchase: boolean;
          is_approved: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          user_id: string;
          order_id?: string | null;
          rating: number;
          title?: string | null;
          body?: string | null;
          is_verified_purchase?: boolean;
          is_approved?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          user_id?: string;
          order_id?: string | null;
          rating?: number;
          title?: string | null;
          body?: string | null;
          is_verified_purchase?: boolean;
          is_approved?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      wishlist: {
        Row: {
          id: string;
          user_id: string;
          product_id: string;
          variant_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          product_id: string;
          variant_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          product_id?: string;
          variant_id?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "wishlist_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wishlist_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wishlist_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "variants";
            referencedColumns: ["id"];
          },
        ];
      };
      newsletter_subscribers: {
        Row: {
          id: string;
          email: string;
          source: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          source?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          source?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      mark_order_paid_and_decrement_stock: {
        Args: {
          p_razorpay_order_id: string;
          p_razorpay_payment_id: string;
        };
        Returns: {
          order_id: string;
          already_processed: boolean;
        }[];
      };
    };
  };
}
