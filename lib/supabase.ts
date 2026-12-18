import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { CLINIC_CONFIG } from "@/lib/data";

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(CLINIC_CONFIG.supabaseUrl.trim() && CLINIC_CONFIG.supabaseAnonKey.trim());
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(
      CLINIC_CONFIG.supabaseUrl.trim(),
      CLINIC_CONFIG.supabaseAnonKey.trim(),
    );
  }
  return cachedClient;
}
