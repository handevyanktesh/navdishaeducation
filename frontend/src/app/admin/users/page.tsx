import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAuthenticatedContext } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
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
  const adminClient = createSupabaseAdminClient();

  const [schoolsRes, invitationsRes, usersRes, privateDetailsRes, authUsersRes] = await Promise.all([
    supabase
      ? supabase
          .from("schools")
          .select("id, name, city, board, created_at")
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    supabase
      ? supabase
          .from("invitations")
          .select("id, email, role, school_id, accepted_at, created_at, schools(name)")
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    supabase
      ? supabase
          .from("profiles")
          .select("id, email, full_name, role, status, school_id, created_at, schools(name)")
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    supabase
      ? supabase.from("user_private_details").select("user_id, gender")
      : Promise.resolve({ data: [] }),
    adminClient
      ? adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 })
      : Promise.resolve({ data: { users: [] } }),
  ]);

  const genderById = new Map<string, string | null>();
  for (const row of (privateDetailsRes.data as { user_id: string; gender: string | null }[] | null) ??
    []) {
    genderById.set(row.user_id, row.gender);
  }

  const authNameById = new Map<string, string>();
  for (const au of authUsersRes.data?.users ?? []) {
    const meta = (au.user_metadata ?? {}) as Record<string, unknown>;
    const metaName =
      (typeof meta.full_name === "string" && meta.full_name.trim()) ||
      (typeof meta.name === "string" && meta.name.trim()) ||
      "";
    if (metaName) {
      authNameById.set(au.id, metaName);
    }
  }

  const enrichedUsers: ProfileListRow[] = (
    (usersRes.data as Omit<ProfileListRow, "auth_name" | "gender">[] | null) ?? []
  ).map((u) => ({
    ...u,
    auth_name: authNameById.get(u.id) ?? "",
    gender: genderById.get(u.id) ?? null,
  }));

  const pendingUsersCount = enrichedUsers.filter(
    (u) => u.status === "pending" && u.role !== "admin"
  ).length;

  return (
    <PortalShell
      profile={auth.profile}
      email={auth.user.email ?? ""}
      activePath="/admin/users"
      pendingUsersCount={pendingUsersCount}
    >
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
          currentAdminId={auth.profile.id}
          schools={(schoolsRes.data as SchoolRow[] | null) ?? []}
          initialInvitations={(invitationsRes.data as InvitationRow[] | null) ?? []}
          initialUsers={enrichedUsers}
        />
      </div>
    </PortalShell>
  );
}
