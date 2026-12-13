import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

export type CryptoSupabaseClient = SupabaseClient<Database>;

let browserClient: CryptoSupabaseClient | null = null;

/**
 * Creează clientul Supabase. Fără argumente citește
 * NEXT_PUBLIC_SUPABASE_URL și NEXT_PUBLIC_SUPABASE_ANON_KEY (din .env.local).
 */
export function createSupabaseClient(
  url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
): CryptoSupabaseClient {
  if (!url || !anonKey) {
    throw new Error(
      "Lipsesc NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY (vezi .env.example).",
    );
  }
  return createClient<Database>(url, anonKey);
}

/** Client unic (singleton) pentru frontend. */
export function getSupabaseClient(): CryptoSupabaseClient {
  browserClient ??= createSupabaseClient();
  return browserClient;
}
