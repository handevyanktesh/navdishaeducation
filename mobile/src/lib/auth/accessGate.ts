import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getMobileAccessOutcome,
  type MobileAccessOutcome,
  type UserProfile,
} from "@navdisha/contracts";

export const VERIFY_ERROR_MESSAGE =
  "Could not verify your account right now. Please check your connection and try again.";

export interface MobileProfileSummary {
  id: string;
  full_name: string;
  role: UserProfile["role"];
  status: UserProfile["status"];
  school_id: string | null;
  schoolName: string | null;
}

export type AccessGateResult =
  | {
      ok: true;
      outcome: Exclude<MobileAccessOutcome, "missing">;
      profile: MobileProfileSummary;
    }
  | {
      ok: false;
      outcome: "missing";
      message: string;
    };

type MinimalProfileRow = Pick<UserProfile, "id" | "full_name" | "role" | "status" | "school_id">;

export async function verifyMobileAccess(
  supabase: SupabaseClient,
  userId: string
): Promise<AccessGateResult> {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, full_name, role, status, school_id")
    .eq("id", userId)
    .maybeSingle<MinimalProfileRow>();

  if (error) {
    return {
      ok: false,
      outcome: "missing",
      message: VERIFY_ERROR_MESSAGE,
    };
  }

  const outcome = getMobileAccessOutcome(profile);
  if (outcome === "missing" || !profile) {
    return {
      ok: false,
      outcome: "missing",
      message: VERIFY_ERROR_MESSAGE,
    };
  }

  let schoolName: string | null = null;
  if ((outcome === "student" || outcome === "teacher") && profile.school_id) {
    const { data: school } = await supabase
      .from("schools")
      .select("name")
      .eq("id", profile.school_id)
      .maybeSingle<{ name: string }>();
    schoolName = school?.name ?? null;
  }

  return {
    ok: true,
    outcome,
    profile: {
      id: profile.id,
      full_name: profile.full_name,
      role: profile.role,
      status: profile.status,
      school_id: profile.school_id,
      schoolName,
    },
  };
}
