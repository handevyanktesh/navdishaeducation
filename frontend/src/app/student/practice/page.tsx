import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";
import { ComingSoonCard } from "@/components/portal/ComingSoonCard";

export default async function StudentPracticePage() {
  const auth = await getAuthenticatedContext();
  if (!auth) redirect("/login");
  if (!auth.profile || auth.profile.role !== "student" || auth.profile.status !== "active") {
    redirect(getRoleHomePath(auth.profile));
  }

  return (
    <PortalShell profile={auth.profile} email={auth.user.email ?? ""} activePath="/student/practice">
      <div className="max-w-4xl space-y-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#121f45] tracking-tight">
          Practice &amp; Recordings
        </h1>
        <ComingSoonCard
          title="MCQ practice & recorded lectures coming soon"
          description="Practise chapter-wise MCQs with instant explanations and watch recorded lectures anytime in a future release."
          note="UI-only during closed testing — no new migrations added."
        />
      </div>
    </PortalShell>
  );
}
