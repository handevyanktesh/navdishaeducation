import type { SupabaseClient } from "@supabase/supabase-js";
import { isApprovedMobileUser, type MobileAllowedRole, type UserProfile } from "@navdisha/contracts";

export const NOT_ACTIVE_MESSAGE =
  "Your account isn't active for the app yet. Please register or complete verification on navdishaeducation.com.";

export const VERIFY_ERROR_MESSAGE =
  "Could not verify your account right now. Please check your connection and try again.";

export interface MobileApprovedProfile {
  role: MobileAllowedRole;
  status: "active";
  school_id: string | null;
  full_name: string;
  schoolName: string | null;
}

export type AccessGateResult =
  | { allowed: true; profile: MobileApprovedProfile }
  | { allowed: false; reason: "unapproved" | "error"; message: string };

type MinimalProfileRow = Pick<UserProfile, "role" | "status" | "school_id" | "full_name">;

export async function verifyMobileAccess(
  supabase: SupabaseClient,
  userId: string
): Promise<AccessGateResult> {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role, status, school_id, full_name")
    .eq("id", userId)
    .maybeSingle<MinimalProfileRow>();

  if (error) {
    return {
      allowed: false,
      reason: "error",
      message: VERIFY_ERROR_MESSAGE,
    };
  }

  if (!isApprovedMobileUser(profile)) {
    await supabase.auth.signOut();
    return {
      allowed: false,
      reason: "unapproved",
      message: NOT_ACTIVE_MESSAGE,
    };
  }

  let schoolName: string | null = null;
  if (profile.school_id) {
    const { data: school } = await supabase
      .from("schools")
      .select("name")
      .eq("id", profile.school_id)
      .maybeSingle<{ name: string }>();
    schoolName = school?.name ?? null;
  }

  return {
    allowed: true,
    profile: {
      role: profile.role,
      status: "active",
      school_id: profile.school_id,
      full_name: profile.full_name,
      schoolName,
    },
  };
}
