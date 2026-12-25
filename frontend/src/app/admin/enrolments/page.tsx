import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";
import {
  EnrolmentsManager,
  type AssignmentRow,
  type CourseOption,
  type EnrolmentRow,
  type PersonOption,
  type SchoolOption,
  type SubjectOption,
} from "@/components/admin/EnrolmentsManager";

export default async function AdminEnrolmentsPage() {
  const auth = await getAuthenticatedContext();
  if (!auth) redirect("/login");
  if (!auth.profile || auth.profile.role !== "admin" || auth.profile.status !== "active") {
    redirect(getRoleHomePath(auth.profile));
  }

  const supabase = await createSupabaseServerClient();
  const [enrolmentsRes, assignmentsRes, coursesRes, subjectsRes, schoolsRes, profilesRes] =
    await Promise.all([
      supabase
        ? supabase
            .from("course_enrolments")
            .select(
              "id, student_id, course_id, is_active, starts_at, ends_at, created_at, updated_at, profiles!course_enrolments_student_id_fkey(id, full_name, email, school_id, schools(name)), courses(id, title, kind, grade)"
            )
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [] }),
      supabase
        ? supabase
            .from("subject_teachers")
            .select(
              "id, teacher_id, subject_id, created_at, profiles!subject_teachers_teacher_id_fkey(id, full_name, email), subjects(id, title, course_id, courses(id, title, kind, grade))"
            )
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [] }),
      supabase
        ? supabase
            .from("courses")
            .select("id, title, kind, grade, is_active")
            .order("display_order", { ascending: true })
            .order("title", { ascending: true })
        : Promise.resolve({ data: [] }),
      supabase
        ? supabase
            .from("subjects")
            .select("id, course_id, title, is_active, courses(id, title)")
            .order("display_order", { ascending: true })
            .order("title", { ascending: true })
        : Promise.resolve({ data: [] }),
      supabase
        ? supabase.from("schools").select("id, name").order("name", { ascending: true })
        : Promise.resolve({ data: [] }),
      supabase
        ? supabase
            .from("profiles")
            .select("id, full_name, email, role, status, school_id, schools(name)")
            .eq("status", "active")
            .in("role", ["student", "teacher"])
            .order("full_name", { ascending: true })
        : Promise.resolve({ data: [] }),
    ]);

  const activePeople = (profilesRes.data as (PersonOption & { role: string })[] | null) ?? [];
  const activeStudents = activePeople.filter((p) => p.role === "student");
  const activeTeachers = activePeople.filter((p) => p.role === "teacher");

  return (
    <PortalShell
      profile={auth.profile}
      email={auth.user.email ?? ""}
      activePath="/admin/enrolments"
    >
      <div className="max-w-6xl space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
            Admin · Enrolments &amp; Teachers
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0f1f4b]">
            Student Enrolments &amp; Teacher Assignments
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Enrol active students into courses (dates in IST) and assign active teachers to
            subjects.
          </p>
        </div>

        <EnrolmentsManager
          initialEnrolments={(enrolmentsRes.data as EnrolmentRow[] | null) ?? []}
          initialAssignments={(assignmentsRes.data as AssignmentRow[] | null) ?? []}
          courses={(coursesRes.data as CourseOption[] | null) ?? []}
          subjects={(subjectsRes.data as SubjectOption[] | null) ?? []}
          schools={(schoolsRes.data as SchoolOption[] | null) ?? []}
          activeStudents={activeStudents}
          activeTeachers={activeTeachers}
        />
      </div>
    </PortalShell>
  );
}
