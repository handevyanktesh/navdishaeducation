import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";
import { ComingSoonCard } from "@/components/portal/ComingSoonCard";

export default async function TeacherLecturesPage() {
  const auth = await getAuthenticatedContext();
  if (!auth) redirect("/login");
  if (!auth.profile || auth.profile.role !== "teacher" || auth.profile.status !== "active") {
    redirect(getRoleHomePath(auth.profile));
  }

  return (
    <PortalShell profile={auth.profile} email={auth.user.email ?? ""} activePath="/teacher/lectures">
      <div className="max-w-5xl space-y-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#121f45] tracking-tight">
          Recorded lectures
        </h1>
        <ComingSoonCard
          title="Recorded lectures module coming soon"
          description="Upload, organize by course/subject/chapter, and manage recorded video lectures once video storage is enabled in a future phase."
          note="Kept as UI-only during closed testing — no new migrations added."
        />
      </div>
    </PortalShell>
  );
}
