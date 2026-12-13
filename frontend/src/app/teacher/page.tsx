import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";

export default async function TeacherPage() {
  const auth = await getAuthenticatedContext();
  if (!auth) {
    redirect("/login");
  }

  if (!auth.profile || auth.profile.role !== "teacher" || auth.profile.status !== "active") {
    redirect(getRoleHomePath(auth.profile));
  }

  return (
    <PortalShell profile={auth.profile} email={auth.user.email ?? ""} activePath="/teacher">
      <div className="max-w-4xl space-y-4">
        <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
          Teacher Portal
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0f1f4b]">
          Welcome, {auth.profile.full_name || "Teacher"}
        </h1>
        <div className="rounded-2xl bg-white border border-slate-200 p-6">
          <p className="text-sm text-slate-600">
            Your teacher account is active. Course modules, lesson resources, and assessments will
            appear here in the next phase.
          </p>
        </div>
      </div>
    </PortalShell>
  );
}
