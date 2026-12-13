import { createSupabaseServerClient, getAuthenticatedContext } from "@/lib/supabase/server";

export async function requireAdminApi() {
  const auth = await getAuthenticatedContext();
  if (!auth) {
    return { error: "Unauthorized" as const, status: 401 as const };
  }

  if (!auth.profile || auth.profile.role !== "admin" || auth.profile.status !== "active") {
    return { error: "Forbidden" as const, status: 403 as const };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { error: "Supabase not configured" as const, status: 503 as const };
  }

  return { supabase, user: auth.user, profile: auth.profile };
}
