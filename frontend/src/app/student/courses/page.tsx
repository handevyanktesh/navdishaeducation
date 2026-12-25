import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";

interface CourseRow {
  id: string;
  title: string;
  description: string | null;
}

interface EnrolmentRow {
  course_id: string;
  courses: CourseRow | CourseRow[] | null;
}

function getInitials(title: string): string {
  return title
    .split(" ")
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default async function StudentCoursesPage() {
  const auth = await getAuthenticatedContext();
  if (!auth) redirect("/login");
  if (!auth.profile || auth.profile.role !== "student" || auth.profile.status !== "active") {
    redirect(getRoleHomePath(auth.profile));
  }

  const supabase = await createSupabaseServerClient();
  let enrolments: EnrolmentRow[] = [];

  if (supabase) {
    const { data } = await supabase
      .from("course_enrolments")
      .select("course_id, courses(id, title, description)")
      .eq("student_id", auth.user.id)
      .eq("status", "active");
    enrolments = (data as EnrolmentRow[]) ?? [];
  }

  return (
    <PortalShell profile={auth.profile} email={auth.user.email ?? ""} activePath="/student/courses">
      <div className="max-w-4xl space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#121f45] tracking-tight">
            Courses
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Your enrolled courses from NavDisha Education.
          </p>
        </div>

        {enrolments.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200/80 p-8 text-center text-sm text-slate-500">
            You are not enrolled in any courses yet. Please contact your administrator for enrolment.
          </div>
        ) : (
          <div className="space-y-4">
            {enrolments.map((row) => {
              const course = Array.isArray(row.courses) ? row.courses[0] : row.courses;
              if (!course) return null;
              return (
                <div
                  key={row.course_id}
                  className="rounded-2xl bg-white border border-slate-200/80 p-5 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-[#eef2fb] text-[#121f45] font-extrabold text-sm flex items-center justify-center shrink-0">
                      {getInitials(course.title)}
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-bold text-base text-[#121f45] truncate">{course.title}</h2>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                        {course.description || "Active enrolled course"}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700 shrink-0">
                    Enrolled
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </PortalShell>
  );
}
