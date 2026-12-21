export const USER_ROLES = ["admin", "teacher", "student", "pending"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ["active", "pending", "suspended"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const MOBILE_ALLOWED_ROLES = ["student", "teacher"] as const;
export type MobileAllowedRole = (typeof MOBILE_ALLOWED_ROLES)[number];

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  status: UserStatus;
  school_id: string | null;
}

/**
 * Returns true only when the profile belongs to an active, invited student or teacher.
 * Admin, pending, suspended, and missing profiles are denied entry on mobile.
 */
export function isApprovedMobileUser(
  profile: Pick<UserProfile, "role" | "status"> | null | undefined
): profile is Pick<UserProfile, "status"> & { role: MobileAllowedRole } {
  if (!profile || profile.status !== "active") {
    return false;
  }

  return (MOBILE_ALLOWED_ROLES as readonly string[]).includes(profile.role);
}
