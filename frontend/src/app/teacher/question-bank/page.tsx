import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";
import { ComingSoonCard } from "@/components/portal/ComingSoonCard";

export default async function TeacherQuestionBankPage() {
  const auth = await getAuthenticatedContext();
  if (!auth) redirect("/login");
  if (!auth.profile || auth.profile.role !== "teacher" || auth.profile.status !== "active") {
    redirect(getRoleHomePath(auth.profile));
  }

  return (
    <PortalShell profile={auth.profile} email={auth.user.email ?? ""} activePath="/teacher/question-bank">
      <div className="max-w-5xl space-y-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#121f45] tracking-tight">
          Question bank
        </h1>
        <ComingSoonCard
          title="MCQ question bank coming soon"
          description="Create, edit, and organize MCQ questions with options and explanations by subject and chapter in a future release."
          note="Kept as UI-only during closed testing — no new migrations added."
        />
      </div>
    </PortalShell>
  );
}
