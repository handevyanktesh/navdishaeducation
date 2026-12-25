import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";
import { ComingSoonCard } from "@/components/portal/ComingSoonCard";

export default async function TeacherSchedulePage() {
  const auth = await getAuthenticatedContext();
  if (!auth) redirect("/login");
  if (!auth.profile || auth.profile.role !== "teacher" || auth.profile.status !== "active") {
    redirect(getRoleHomePath(auth.profile));
  }

  return (
    <PortalShell profile={auth.profile} email={auth.user.email ?? ""} activePath="/teacher/schedule">
      <div className="max-w-5xl space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#121f45] tracking-tight">
            Schedule Class
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Self-service teacher scheduling will be enabled once admin-controlled teacher permissions are configured.
          </p>
        </div>
        <ComingSoonCard
          title="Teacher class scheduling"
          description="Live classes are currently scheduled by the administrator from the Admin Panel and appear automatically in your Dashboard and Live Class Links."
          note="No database changes were made during this UI upgrade."
        />
      </div>
    </PortalShell>
  );
}
