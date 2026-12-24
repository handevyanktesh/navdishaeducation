export type * from "./content.ts";

export const USER_ROLES = ["admin", "teacher", "student", "pending"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ["active", "pending", "suspended", "rejected"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const MOBILE_ALLOWED_ROLES = ["student", "teacher"] as const;
export type MobileAllowedRole = (typeof MOBILE_ALLOWED_ROLES)[number];

export type MobileAccessOutcome =
  | "student"
  | "teacher"
  | "pending"
  | "rejected"
  | "suspended"
  | "admin"
  | "missing";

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
 * Admin, pending, suspended, rejected, unknown, and missing profiles are denied entry on mobile.
 */
export function isApprovedMobileUser(
  profile: Pick<UserProfile, "role" | "status"> | null | undefined
): profile is Pick<UserProfile, "status"> & { role: MobileAllowedRole } {
  const outcome = getMobileAccessOutcome(profile);
  return outcome === "student" || outcome === "teacher";
}

/**
 * Pure, fail-closed decision function for the mobile app entry gate.
 * Any null, malformed, or unknown role/status maps to "missing".
 */
export function getMobileAccessOutcome(
  profile: unknown
): MobileAccessOutcome {
  if (!profile || typeof profile !== "object") {
    return "missing";
  }

  const candidate = profile as { role?: unknown; status?: unknown };
  const role = candidate.role;
  const status = candidate.status;

  if (
    typeof role !== "string" ||
    typeof status !== "string" ||
    !(USER_ROLES as readonly string[]).includes(role) ||
    !(USER_STATUSES as readonly string[]).includes(status)
  ) {
    return "missing";
  }

  if (role === "admin") {
    return "admin";
  }

  if (status === "pending") {
    return "pending";
  }

  if (status === "rejected") {
    return "rejected";
  }

  if (status === "suspended") {
    return "suspended";
  }

  if (status === "active") {
    if (role === "student") return "student";
    if (role === "teacher") return "teacher";
  }

  return "missing";
}
