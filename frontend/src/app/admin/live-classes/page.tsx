import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";
import {
  LiveClassesManager,
  type ChapterOption,
  type CourseOption,
  type LiveClassRow,
  type SubjectOption,
  type SubjectTeacherOption,
} from "@/components/admin/LiveClassesManager";

export default async function AdminLiveClassesPage() {
  const auth = await getAuthenticatedContext();
  if (!auth) redirect("/login");
  if (!auth.profile || auth.profile.role !== "admin" || auth.profile.status !== "active") {
    redirect(getRoleHomePath(auth.profile));
  }

  const supabase = await createSupabaseServerClient();
  const [classesRes, coursesRes, subjectsRes, chaptersRes, assignmentsRes] = await Promise.all([
    supabase
      ? supabase
          .from("live_classes")
          .select(
            "id, course_id, subject_id, chapter_id, teacher_id, teacher_name, title, description, starts_at, duration_minutes, status, created_at, updated_at, courses(id, title), subjects(id, title), chapters(id, title), live_class_links(live_class_id, meeting_url)"
          )
          .order("starts_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    supabase
      ? supabase
          .from("courses")
          .select("id, title, is_active")
          .order("display_order", { ascending: true })
          .order("title", { ascending: true })
      : Promise.resolve({ data: [] }),
    supabase
      ? supabase
          .from("subjects")
          .select("id, course_id, title, is_active")
          .order("display_order", { ascending: true })
          .order("title", { ascending: true })
      : Promise.resolve({ data: [] }),
    supabase
      ? supabase
          .from("chapters")
          .select("id, subject_id, title, is_active")
          .order("display_order", { ascending: true })
          .order("title", { ascending: true })
      : Promise.resolve({ data: [] }),
    supabase
      ? supabase
          .from("subject_teachers")
          .select(
            "teacher_id, subject_id, profiles!subject_teachers_teacher_id_fkey(id, full_name, role, status)"
          )
      : Promise.resolve({ data: [] }),
  ]);

  return (
    <PortalShell
      profile={auth.profile}
      email={auth.user.email ?? ""}
      activePath="/admin/live-classes"
    >
      <div className="max-w-6xl space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-rose-700">
            Admin · Live Classes
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0f1f4b]">
            Live Classes &amp; Join Links
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Schedule live classes (IST) and manage HTTPS meeting links. Enrolled students can only
            access the join link from 15 minutes before start until the end time.
          </p>
        </div>

        <LiveClassesManager
          initialClasses={(classesRes.data as LiveClassRow[] | null) ?? []}
          courses={(coursesRes.data as CourseOption[] | null) ?? []}
          subjects={(subjectsRes.data as SubjectOption[] | null) ?? []}
          chapters={(chaptersRes.data as ChapterOption[] | null) ?? []}
          subjectTeachers={(assignmentsRes.data as SubjectTeacherOption[] | null) ?? []}
        />
      </div>
    </PortalShell>
  );
}
