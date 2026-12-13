import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";
import type { SchoolRow } from "@/components/admin/SchoolsManager";
import {
  UsersAndInvitesManager,
  type InvitationRow,
  type ProfileListRow,
} from "@/components/admin/UsersAndInvitesManager";

export default async function AdminUsersPage() {
  const auth = await getAuthenticatedContext();
  if (!auth) redirect("/login");
  if (!auth.profile || auth.profile.role !== "admin" || auth.profile.status !== "active") {
    redirect(getRoleHomePath(auth.profile));
  }

  const supabase = await createSupabaseServerClient();

  const [schoolsRes, invitationsRes, usersRes] = supabase
    ? await Promise.all([
        supabase
          .from("schools")
          .select("id, name, city, board, created_at")
          .order("created_at", { ascending: false }),
        supabase
          .from("invitations")
          .select("id, email, role, school_id, accepted_at, created_at, schools(name)")
          .order("created_at", { ascending: false }),
        supabase
          .from("profiles")
          .select("id, email, full_name, role, status, school_id, created_at, schools(name)")
          .order("created_at", { ascending: false }),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];

  return (
    <PortalShell profile={auth.profile} email={auth.user.email ?? ""} activePath="/admin/users">
      <div className="max-w-6xl space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Admin · Users &amp; Invitations
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0f1f4b]">
            Users &amp; Invitations
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Invite teachers and students by email. Roles activate automatically once their email is
            verified.
          </p>
        </div>

        <UsersAndInvitesManager
          schools={(schoolsRes.data as SchoolRow[] | null) ?? []}
          initialInvitations={(invitationsRes.data as InvitationRow[] | null) ?? []}
          initialUsers={(usersRes.data as ProfileListRow[] | null) ?? []}
        />
      </div>
    </PortalShell>
  );
}
