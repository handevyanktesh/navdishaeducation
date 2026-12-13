import type { UserProfile } from "@/lib/supabase/server";

export function getRoleHomePath(profile: Pick<UserProfile, "role" | "status"> | null): string {
  if (!profile || profile.status !== "active") {
    return "/pending";
  }

  switch (profile.role) {
    case "admin":
      return "/admin";
    case "teacher":
      return "/teacher";
    case "student":
      return "/student";
    default:
      return "/pending";
  }
}
