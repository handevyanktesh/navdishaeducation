import "react-native-url-polyfill/auto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "./env";
import { SecureStoreChunkedStorage } from "./storage";

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (client) return client;

  const env = getSupabaseEnv();
  if (!env.ok) return null;

  client = createClient(env.url, env.publishableKey, {
    auth: {
      storage: SecureStoreChunkedStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });

  return client;
}
