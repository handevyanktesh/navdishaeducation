import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, Mail, Users } from "lucide-react";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";

export default async function AdminPage() {
  const auth = await getAuthenticatedContext();
  if (!auth) {
    redirect("/login");
  }

  if (!auth.profile || auth.profile.role !== "admin" || auth.profile.status !== "active") {
    redirect(getRoleHomePath(auth.profile));
  }

  return (
    <PortalShell profile={auth.profile} email={auth.user.email ?? ""} activePath="/admin">
      <div className="max-w-5xl space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Admin Portal
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0f1f4b]">
            Welcome, {auth.profile.full_name || "Admin"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage partner schools, teacher &amp; student invitations, and incoming school enquiries.
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-5">
          <Link
            href="/admin/schools"
            className="rounded-2xl bg-white border border-slate-200 p-6 hover:border-emerald-400 hover:shadow-md transition space-y-2"
          >
            <Building2 className="w-6 h-6 text-blue-700" />
            <h2 className="font-bold text-[#0f1f4b]">Partner Schools</h2>
            <p className="text-xs text-slate-600">Create and manage onboarded schools.</p>
          </Link>

          <Link
            href="/admin/users"
            className="rounded-2xl bg-white border border-slate-200 p-6 hover:border-emerald-400 hover:shadow-md transition space-y-2"
          >
            <Users className="w-6 h-6 text-emerald-600" />
            <h2 className="font-bold text-[#0f1f4b]">Users &amp; Invitations</h2>
            <p className="text-xs text-slate-600">
              Invite teachers and students by email and view active accounts.
            </p>
          </Link>

          <Link
            href="/admin/enquiries"
            className="rounded-2xl bg-white border border-slate-200 p-6 hover:border-emerald-400 hover:shadow-md transition space-y-2"
          >
            <Mail className="w-6 h-6 text-indigo-600" />
            <h2 className="font-bold text-[#0f1f4b]">School Enquiries</h2>
            <p className="text-xs text-slate-600">Review and track incoming partnership enquiries.</p>
          </Link>
        </div>
      </div>
    </PortalShell>
  );
}
