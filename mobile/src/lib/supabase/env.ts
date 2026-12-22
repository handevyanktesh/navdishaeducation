export type SupabaseEnvResult =
  | { ok: true; url: string; publishableKey: string }
  | { ok: false; missing: string[] };

export function getSupabaseEnv(): SupabaseEnvResult {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? "";

  const missing: string[] = [];
  if (!url) missing.push("EXPO_PUBLIC_SUPABASE_URL");
  if (!publishableKey) missing.push("EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY");

  if (missing.length > 0) {
    return { ok: false, missing };
  }

  return { ok: true, url, publishableKey };
}
