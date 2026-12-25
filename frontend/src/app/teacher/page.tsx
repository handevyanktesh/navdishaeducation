import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarPlus, ExternalLink } from "lucide-react";
import { createSupabaseServerClient, getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";

interface LiveClassRow {
  id: string;
  title: string;
  scheduled_at: string;
  status: string;
  subject_id: string | null;
  subjects: { name: string } | { name: string }[] | null;
  live_class_links: { meeting_url: string | null } | { meeting_url: string | null }[] | null;
}

function getSubjectName(subjects: LiveClassRow["subjects"]): string {
  if (!subjects) return "General";
  if (Array.isArray(subjects)) return subjects[0]?.name ?? "General";
  return subjects.name ?? "General";
}

function hasMeetingLink(links: LiveClassRow["live_class_links"]): boolean {
  if (!links) return false;
  if (Array.isArray(links)) return Boolean(links[0]?.meeting_url);
  return Boolean(links.meeting_url);
}

function formatIST(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

export default async function TeacherPage() {
  const auth = await getAuthenticatedContext();
  if (!auth) redirect("/login");
  if (!auth.profile || auth.profile.role !== "teacher" || auth.profile.status !== "active") {
    redirect(getRoleHomePath(auth.profile));
  }

  const supabase = await createSupabaseServerClient();
  let assignedSubjectsCount = 0;
  let assignedCoursesCount = 0;
  let upcomingClasses: LiveClassRow[] = [];
  let assignedSubjectNames: string[] = [];

  if (supabase) {
    const [assignmentsRes, classesRes] = await Promise.all([
      supabase
        .from("subject_teachers")
        .select("subject_id, subjects(id, name, course_id)")
        .eq("teacher_id", auth.user.id),
      supabase
        .from("live_classes")
        .select("id, title, scheduled_at, status, subject_id, subjects(name), live_class_links(meeting_url)")
        .eq("teacher_id", auth.user.id)
        .gte("scheduled_at", new Date().toISOString())
        .order("scheduled_at", { ascending: true })
        .limit(8),
    ]);

    const assignments = assignmentsRes.data ?? [];
    assignedSubjectsCount = assignments.length;
    const courseIds = new Set<string>();
    const names: string[] = [];
    for (const row of assignments) {
      const subj = Array.isArray(row.subjects) ? row.subjects[0] : row.subjects;
      if (subj) {
        if (subj.course_id) courseIds.add(subj.course_id);
        if (subj.name) names.push(subj.name);
      }
    }
    assignedCoursesCount = courseIds.size;
    assignedSubjectNames = names;
    upcomingClasses = (classesRes.data as LiveClassRow[]) ?? [];
  }

  const firstName = (auth.profile.full_name || "Teacher").split(" ")[0];

  return (
    <PortalShell profile={auth.profile} email={auth.user.email ?? ""} activePath="/teacher">
      <div className="max-w-6xl space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#121f45] tracking-tight">
              Welcome, {firstName}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              View your assigned subjects, upcoming live classes, and meeting link status.
            </p>
          </div>
          <Link
            href="/teacher/schedule"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#b44306] hover:bg-[#9a3905] px-4 py-2.5 text-sm font-semibold text-white transition shadow-xs"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>Schedule class</span>
          </Link>
        </div>

        {/* Stat cards — PDF style */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white border border-slate-200/80 p-5">
            <p className="text-xs font-medium text-slate-500">Assigned courses</p>
            <p className="mt-2 text-3xl font-extrabold text-[#121f45] tabular-nums">
              {assignedCoursesCount}
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200/80 p-5">
            <p className="text-xs font-medium text-slate-500">Assigned subjects</p>
            <p className="mt-2 text-3xl font-extrabold text-[#121f45] tabular-nums">
              {assignedSubjectsCount}
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200/80 p-5">
            <p className="text-xs font-medium text-slate-500">Upcoming live classes</p>
            <p className="mt-2 text-3xl font-extrabold text-[#121f45] tabular-nums">
              {upcomingClasses.length}
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200/80 p-5">
            <p className="text-xs font-medium text-slate-500">Recorded lectures</p>
            <p className="mt-2 text-sm font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-3 py-1 inline-flex mt-3">
              Coming soon
            </p>
          </div>
        </div>

        {/* Upcoming and scheduled lectures table */}
        <div className="rounded-2xl bg-white border border-slate-200/80 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#121f45]">Upcoming and scheduled lectures</h2>
            <Link
              href="/teacher/live-classes"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#22357A] hover:underline"
            >
              View all <ExternalLink className="w-3 h-3" />
            </Link>
          </div>

          {upcomingClasses.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No upcoming live classes are assigned to you right now.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 text-xs font-semibold text-slate-500 border-b border-slate-100">
                    <th className="px-6 py-3">Class</th>
                    <th className="px-6 py-3">Subject</th>
                    <th className="px-6 py-3">Date and time</th>
                    <th className="px-6 py-3">Meeting link</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {upcomingClasses.map((cls) => {
                    const added = hasMeetingLink(cls.live_class_links);
                    return (
                      <tr key={cls.id} className="hover:bg-slate-50/60">
                        <td className="px-6 py-4 font-semibold text-[#121f45]">{cls.title}</td>
                        <td className="px-6 py-4 text-slate-600">{getSubjectName(cls.subjects)}</td>
                        <td className="px-6 py-4 text-slate-600 tabular-nums">
                          {formatIST(cls.scheduled_at)}
                        </td>
                        <td className="px-6 py-4">
                          {added ? (
                            <span className="inline-flex rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                              Added
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                              Missing
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Bottom 2-column cards */}
        <div className="grid md:grid-cols-2 gap-5">
          <div className="rounded-2xl bg-white border border-slate-200/80 p-6 space-y-3">
            <h2 className="text-base font-bold text-[#121f45]">My assigned subjects</h2>
            {assignedSubjectNames.length === 0 ? (
              <p className="text-sm text-slate-500">
                No subjects are assigned yet. Ask an administrator to assign you from the Enrolments &amp; Teachers panel.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {assignedSubjectNames.map((name) => (
                  <span
                    key={name}
                    className="inline-flex rounded-full bg-[#eef2fb] text-[#22357A] px-3 py-1 text-xs font-semibold"
                  >
                    {name}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white border border-slate-200/80 p-6 space-y-2">
            <h2 className="text-base font-bold text-[#121f45]">Quick links</h2>
            <div className="flex flex-col gap-2 pt-1 text-sm">
              <Link href="/teacher/live-classes" className="text-[#22357A] font-medium hover:underline">
                View live class links →
              </Link>
              <Link href="/teacher/lectures" className="text-slate-500 hover:text-[#121f45]">
                Recorded lectures (Coming soon)
              </Link>
              <Link href="/teacher/question-bank" className="text-slate-500 hover:text-[#121f45]">
                Question bank (Coming soon)
              </Link>
            </div>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
