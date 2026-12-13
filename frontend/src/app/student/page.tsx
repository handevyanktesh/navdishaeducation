import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";

export default async function StudentPage() {
  const auth = await getAuthenticatedContext();
  if (!auth) {
    redirect("/login");
  }

  if (!auth.profile || auth.profile.role !== "student" || auth.profile.status !== "active") {
    redirect(getRoleHomePath(auth.profile));
  }

  return (
    <PortalShell profile={auth.profile} email={auth.user.email ?? ""} activePath="/student">
      <div className="max-w-4xl space-y-4">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
          Student Portal
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0f1f4b]">
          Welcome, {auth.profile.full_name || "Student"}
        </h1>
        <div className="rounded-2xl bg-white border border-slate-200 p-6">
          <p className="text-sm text-slate-600">
            Your student account is active. Study materials, lessons, and practice tests will appear
            here in the next phase.
          </p>
        </div>
      </div>
    </PortalShell>
  );
}
