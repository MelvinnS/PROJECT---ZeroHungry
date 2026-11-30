/**
 * Tipe Database Supabase untuk `apps/admin` (Sirkula).
 *
 * CATATAN:
 * File ini disusun secara manual dari `SKEMA-USER-REKONSTRUKSI.sql` dan
 * `MIGRASI-ADMIN-USULAN.sql` (agent tidak menjalankan `supabase gen types`
 * ke proyek jarak jauh). Setelah seluruh migrasi dijalankan di proyek Supabase,
 * Anda dapat mengganti file ini dengan hasil generate resmi:
 *   npx supabase gen types typescript --project-id <ref> --schema public > apps/admin/lib/supabase/database.types.ts
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          nama: string | null;
          email: string | null;
          role: "rumah_tangga" | "usaha" | "admin";
          nama_usaha: string | null;
          jenis_usaha: string | null;
          kota: string | null;
          created_at: string;
          display_name: string | null;
          telepon: string | null;
          avatar_url: string | null;
          bio: string | null;
          tanggal_lahir: string | null;
          jenis_kelamin: "Laki-laki" | "Perempuan" | "Tidak disebutkan" | null;
          province_code: string | null;
          regency_code: string | null;
          district_code: string | null;
          wilayah_label: string | null;
          alamat_lengkap: string | null;
          status_akun: "aktif" | "nonaktif" | "ditangguhkan" | "menunggu_verifikasi";
          wajib_ganti_sandi: boolean;
          pdp_status: "none" | "requested" | "anonymized";
          pdp_requested_at: string | null;
          anonymized_at: string | null;
          last_active_at: string | null;
          updated_at: string;
        };
        Insert: {
          id: string;
          nama?: string | null;
          email?: string | null;
          role?: "rumah_tangga" | "usaha" | "admin";
          nama_usaha?: string | null;
          jenis_usaha?: string | null;
          kota?: string | null;
          created_at?: string;
          display_name?: string | null;
          telepon?: string | null;
          avatar_url?: string | null;
          bio?: string | null;
          tanggal_lahir?: string | null;
          jenis_kelamin?: "Laki-laki" | "Perempuan" | "Tidak disebutkan" | null;
          province_code?: string | null;
          regency_code?: string | null;
          district_code?: string | null;
          wilayah_label?: string | null;
          alamat_lengkap?: string | null;
          status_akun?: "aktif" | "nonaktif" | "ditangguhkan" | "menunggu_verifikasi";
          wajib_ganti_sandi?: boolean;
          pdp_status?: "none" | "requested" | "anonymized";
          pdp_requested_at?: string | null;
          anonymized_at?: string | null;
          last_active_at?: string | null;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [];
      };
      riwayat_analisis: {
        Row: {
          id: string;
          user_id: string;
          bahan_input: string;
          hasil_json: Json;
          estimasi_berat_gram: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          bahan_input: string;
          hasil_json: Json;
          estimasi_berat_gram?: number | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["riwayat_analisis"]["Insert"]>;
        Relationships: [];
      };
      admin_users: {
        Row: {
          user_id: string;
          rbac_role:
            | "Super Admin"
            | "Kurator Resep"
            | "Verifikator Mitra"
            | "Editor Konten"
            | "Analis"
            | "Hanya-Lihat";
          unit: string;
          timezone: string;
          preferences: Json;
          is_active: boolean;
          require_2fa: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          rbac_role: Database["public"]["Tables"]["admin_users"]["Row"]["rbac_role"];
          unit?: string;
          timezone?: string;
          preferences?: Json;
          is_active?: boolean;
          require_2fa?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["admin_users"]["Insert"]>;
        Relationships: [];
      };
      admin_role_permissions: {
        Row: {
          rbac_role: Database["public"]["Tables"]["admin_users"]["Row"]["rbac_role"];
          permission: string;
        };
        Insert: {
          rbac_role: Database["public"]["Tables"]["admin_users"]["Row"]["rbac_role"];
          permission: string;
        };
        Update: Partial<Database["public"]["Tables"]["admin_role_permissions"]["Insert"]>;
        Relationships: [];
      };
      admin_recovery_codes: {
        Row: {
          id: string;
          user_id: string;
          salt: string;
          code_hash: string;
          used_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          salt: string;
          code_hash: string;
          used_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["admin_recovery_codes"]["Insert"]>;
        Relationships: [];
      };
      admin_security_settings: {
        Row: {
          id: number;
          require_2fa_for_all_admins: boolean;
          idle_timeout_minutes: number;
          step_up_ttl_seconds: number;
          updated_by: string | null;
          updated_at: string;
        };
        Insert: {
          id?: number;
          require_2fa_for_all_admins?: boolean;
          idle_timeout_minutes?: number;
          step_up_ttl_seconds?: number;
          updated_by?: string | null;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["admin_security_settings"]["Insert"]>;
        Relationships: [];
      };
      admin_audit_logs: {
        Row: {
          id: string;
          actor_id: string | null;
          actor_name: string;
          actor_role: string;
          action: string;
          target_type: string;
          target_id: string | null;
          target_label: string;
          before_snapshot: Json | null;
          after_snapshot: Json | null;
          ip_address: string | null;
          user_agent: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_id?: string | null;
          actor_name: string;
          actor_role: string;
          action: string;
          target_type: string;
          target_id?: string | null;
          target_label: string;
          before_snapshot?: Json | null;
          after_snapshot?: Json | null;
          ip_address?: string | null;
          user_agent?: string | null;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_admin_mfa_ok: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      has_admin_permission: {
        Args: { required_perm: string };
        Returns: boolean;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
