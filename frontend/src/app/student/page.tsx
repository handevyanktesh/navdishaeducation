import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BookOpen,
  CreditCard,
  FileQuestion,
  HelpCircle,
  PlaySquare,
  Video,
} from "lucide-react";
import { createSupabaseServerClient, getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";

interface BannerRow {
  id: string;
  title: string;
  body: string | null;
}

interface LiveClassRow {
  id: string;
  title: string;
  scheduled_at: string;
  subjects: { name: string } | { name: string }[] | null;
  live_class_links: { meeting_url: string | null } | { meeting_url: string | null }[] | null;
}

interface EnrolmentRow {
  id: string;
  course_id: string;
  courses: { id: string; title: string; description: string | null } | { id: string; title: string; description: string | null }[] | null;
}

function getSubjectName(subjects: LiveClassRow["subjects"]): string {
  if (!subjects) return "Live Class";
  if (Array.isArray(subjects)) return subjects[0]?.name ?? "Live Class";
  return subjects.name ?? "Live Class";
}

function getMeetingUrl(links: LiveClassRow["live_class_links"]): string | null {
  if (!links) return null;
  if (Array.isArray(links)) return links[0]?.meeting_url ?? null;
  return links.meeting_url ?? null;
}

function getCourse(courses: EnrolmentRow["courses"]) {
  if (!courses) return null;
  return Array.isArray(courses) ? courses[0] ?? null : courses;
}

function formatDayBadge(iso: string) {
  const d = new Date(iso);
  return {
    day: new Intl.DateTimeFormat("en-IN", { day: "2-digit", timeZone: "Asia/Kolkata" }).format(d),
    month: new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: "Asia/Kolkata" })
      .format(d)
      .toUpperCase(),
    time: new Intl.DateTimeFormat("en-IN", {
      weekday: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    }).format(d),
  };
}

export default async function StudentPage() {
  const auth = await getAuthenticatedContext();
  if (!auth) redirect("/login");
  if (!auth.profile || auth.profile.role !== "student" || auth.profile.status !== "active") {
    redirect(getRoleHomePath(auth.profile));
  }

  const supabase = await createSupabaseServerClient();
  let banner: BannerRow | null = null;
  let nextClass: LiveClassRow | null = null;
  let enrolments: EnrolmentRow[] = [];

  if (supabase) {
    const [bannerRes, liveRes, enrolRes] = await Promise.all([
      supabase
        .from("banners")
        .select("id, title, body")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .limit(1),
      supabase
        .from("live_classes")
        .select("id, title, scheduled_at, subjects(name), live_class_links(meeting_url)")
        .gte("scheduled_at", new Date().toISOString())
        .order("scheduled_at", { ascending: true })
        .limit(1),
      supabase
        .from("course_enrolments")
        .select("id, course_id, courses(id, title, description)")
        .eq("student_id", auth.user.id)
        .eq("status", "active")
        .limit(3),
    ]);

    banner = (bannerRes.data?.[0] as BannerRow | undefined) ?? null;
    nextClass = (liveRes.data?.[0] as LiveClassRow | undefined) ?? null;
    enrolments = (enrolRes.data as EnrolmentRow[]) ?? [];
  }

  const fullName = auth.profile.full_name || "Student";
  const initials = fullName
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <PortalShell profile={auth.profile} email={auth.user.email ?? ""} activePath="/student">
      <div className="max-w-4xl space-y-6">
        {/* Greeting Header */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#eef2fb] text-[#121f45] font-extrabold text-sm flex items-center justify-center shrink-0">
              {initials || "ST"}
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Welcome back</p>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#121f45] leading-tight">
                {fullName}
              </h1>
            </div>
          </div>
          <Link
            href="/student/live"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-white border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#121f45] hover:bg-slate-50 transition"
          >
            <Video className="w-4 h-4 text-[#22357A]" />
            <span>Live classes</span>
          </Link>
        </div>

        {/* Announcement Banner — burnt orange PDF hero card */}
        <div className="rounded-2xl bg-[#b44306] text-white p-6 shadow-sm space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-orange-100">
            Announcement
          </p>
          <h2 className="text-lg sm:text-xl font-extrabold leading-snug">
            {banner?.title ?? "Welcome to NavDisha Education"}
          </h2>
          <p className="text-sm text-orange-50/95">
            {banner?.body ?? "Your enrolled courses and live classes appear below."}
          </p>
        </div>

        {/* Next live class */}
        <section className="space-y-2.5">
          <h2 className="text-sm font-bold text-[#121f45]">Next live class</h2>
          {nextClass ? (
            (() => {
              const badge = formatDayBadge(nextClass.scheduled_at);
              const url = getMeetingUrl(nextClass.live_class_links);
              return (
                <div className="rounded-2xl bg-white border border-slate-200/80 p-4 sm:p-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-[#eef2fb] text-[#22357A] flex flex-col items-center justify-center shrink-0">
                      <span className="text-sm font-extrabold leading-none">{badge.day}</span>
                      <span className="text-[10px] font-bold mt-0.5">{badge.month}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm sm:text-base text-[#121f45] truncate">
                        {nextClass.title}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {getSubjectName(nextClass.subjects)} · {badge.time}
                      </p>
                    </div>
                  </div>
                  {url ? (
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl bg-[#b44306] hover:bg-[#9a3905] px-4 py-2 text-xs font-bold text-white shrink-0 transition"
                    >
                      Join
                    </a>
                  ) : (
                    <Link
                      href="/student/live"
                      className="rounded-xl bg-slate-100 hover:bg-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 shrink-0 transition"
                    >
                      Details
                    </Link>
                  )}
                </div>
              );
            })()
          ) : (
            <div className="rounded-2xl bg-white border border-slate-200/80 p-5 text-sm text-slate-500">
              No upcoming live classes scheduled yet.
            </div>
          )}
        </section>

        {/* Continue learning */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#121f45]">Continue learning</h2>
            <Link href="/student/courses" className="text-xs font-semibold text-[#22357A] hover:underline">
              All courses
            </Link>
          </div>
          {enrolments.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200/80 p-5 text-sm text-slate-500">
              You are not enrolled in any courses yet.
            </div>
          ) : (
            <div className="space-y-3">
              {enrolments.map((enr) => {
                const course = getCourse(enr.courses);
                if (!course) return null;
                return (
                  <Link
                    key={enr.id}
                    href="/student/courses"
                    className="block rounded-2xl bg-white border border-slate-200/80 p-5 hover:border-[#22357A]/40 hover:shadow-xs transition"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#eef2fb] text-[#22357A] flex items-center justify-center shrink-0">
                          <BookOpen className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-[#121f45] truncate">{course.title}</p>
                          <p className="text-xs text-slate-500 truncate mt-0.5">
                            {course.description || "Enrolled course"}
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 shrink-0">
                        Enrolled
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Quick tiles — matches PDF 2x2 grid */}
        <section className="grid grid-cols-2 gap-3 sm:gap-4">
          <Link
            href="/student/practice"
            className="rounded-2xl bg-white border border-slate-200/80 p-4 sm:p-5 hover:border-[#22357A]/30 transition space-y-1"
          >
            <PlaySquare className="w-5 h-5 text-[#22357A] mb-1.5" />
            <p className="font-bold text-sm text-[#121f45]">Recorded lectures</p>
            <p className="text-xs text-slate-500">Coming soon</p>
          </Link>
          <Link
            href="/student/practice"
            className="rounded-2xl bg-white border border-slate-200/80 p-4 sm:p-5 hover:border-[#22357A]/30 transition space-y-1"
          >
            <FileQuestion className="w-5 h-5 text-[#22357A] mb-1.5" />
            <p className="font-bold text-sm text-[#121f45]">Question bank</p>
            <p className="text-xs text-slate-500">Coming soon</p>
          </Link>
          <div className="rounded-2xl bg-white border border-slate-200/80 p-4 sm:p-5 space-y-1 opacity-80">
            <CreditCard className="w-5 h-5 text-slate-400 mb-1.5" />
            <p className="font-bold text-sm text-[#121f45]">Payments</p>
            <p className="text-xs text-slate-500">Not enabled</p>
          </div>
          <Link
            href="/student/profile"
            className="rounded-2xl bg-white border border-slate-200/80 p-4 sm:p-5 hover:border-[#22357A]/30 transition space-y-1"
          >
            <HelpCircle className="w-5 h-5 text-[#22357A] mb-1.5" />
            <p className="font-bold text-sm text-[#121f45]">Student support</p>
            <p className="text-xs text-slate-500">Coming soon</p>
          </Link>
        </section>
      </div>
    </PortalShell>
  );
}
