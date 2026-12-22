import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabasePublicEnv } from "./env";

export type UserRole = "admin" | "teacher" | "student" | "pending";
export type UserStatus = "active" | "pending" | "suspended" | "rejected";

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  status: UserStatus;
  school_id: string | null;
}

export async function createSupabaseServerClient() {
  const env = getSupabasePublicEnv();
  if (!env) return null;

  const cookieStore = await cookies();

  return createServerClient(env.url, env.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component where setting cookies is not allowed;
          // proxy.ts handles refreshing session cookies on requests.
        }
      },
    },
  });
}

export async function getAuthenticatedContext(): Promise<{
  user: User;
  profile: UserProfile | null;
} | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, status, school_id")
    .eq("id", user.id)
    .maybeSingle<UserProfile>();

  return { user, profile: profile ?? null };
}
