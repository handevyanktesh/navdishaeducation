import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";
import { SchoolsManager, type SchoolRow } from "@/components/admin/SchoolsManager";

export default async function AdminSchoolsPage() {
  const auth = await getAuthenticatedContext();
  if (!auth) redirect("/login");
  if (!auth.profile || auth.profile.role !== "admin" || auth.profile.status !== "active") {
    redirect(getRoleHomePath(auth.profile));
  }

  const supabase = await createSupabaseServerClient();
  const { data } = supabase
    ? await supabase
        .from("schools")
        .select("id, name, city, board, created_at")
        .order("created_at", { ascending: false })
    : { data: [] };

  return (
    <PortalShell profile={auth.profile} email={auth.user.email ?? ""} activePath="/admin/schools">
      <div className="max-w-5xl space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
            Admin · Schools
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0f1f4b]">
            Partner Schools
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create partner schools before inviting teachers and students.
          </p>
        </div>

        <SchoolsManager initialSchools={(data as SchoolRow[] | null) ?? []} />
      </div>
    </PortalShell>
  );
}
