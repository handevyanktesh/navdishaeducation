import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Building2,
  ClipboardList,
  Image as ImageIcon,
  Mail,
  UserCheck,
  Users,
  Video,
} from "lucide-react";
import { createSupabaseServerClient, getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";

export default async function AdminPage() {
  const auth = await getAuthenticatedContext();
  if (!auth) {
    redirect("/login");
  }

  if (!auth.profile || auth.profile.role !== "admin" || auth.profile.status !== "active") {
    redirect(getRoleHomePath(auth.profile));
  }

  const supabase = await createSupabaseServerClient();
  let studentCount = 0;
  let teacherCount = 0;
  let courseCount = 0;
  let liveClassCount = 0;
  let schoolCount = 0;
  let enquiryCount = 0;
  let pendingCount = 0;
  let bannerCount = 0;

  if (supabase) {
    const [
      studentsRes,
      teachersRes,
      pendingRes,
      schoolsRes,
      enquiriesRes,
      coursesRes,
      liveRes,
      bannersRes,
    ] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "student"),
      supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "teacher"),
      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending")
        .neq("role", "admin"),
      supabase.from("schools").select("id", { count: "exact", head: true }),
      supabase.from("enquiries").select("id", { count: "exact", head: true }),
      supabase.from("courses").select("id", { count: "exact", head: true }),
      supabase.from("live_classes").select("id", { count: "exact", head: true }),
      supabase.from("banners").select("id", { count: "exact", head: true }),
    ]);

    studentCount = studentsRes.count ?? 0;
    teacherCount = teachersRes.count ?? 0;
    pendingCount = pendingRes.count ?? 0;
    schoolCount = schoolsRes.count ?? 0;
    enquiryCount = enquiriesRes.count ?? 0;
    courseCount = coursesRes.count ?? 0;
    liveClassCount = liveRes.count ?? 0;
    bannerCount = bannersRes.count ?? 0;
  }

  const todayLabel = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date());

  const stats = [
    { label: "Registered students", value: studentCount, href: "/admin/users" },
    { label: "Teachers", value: teacherCount, href: "/admin/users" },
    { label: "Courses", value: courseCount, href: "/admin/catalogue" },
    { label: "Live classes", value: liveClassCount, href: "/admin/live-classes" },
    { label: "Partner schools", value: schoolCount, href: "/admin/schools" },
    { label: "Pending approvals", value: pendingCount, href: "/admin/users" },
    { label: "School enquiries", value: enquiryCount, href: "/admin/enquiries" },
    { label: "App banners", value: bannerCount, href: "/admin/banners" },
  ];

  const modules = [
    {
      href: "/admin/users",
      title: "Users & Invitations",
      desc: "Manage students, teachers, pending approvals, and email invites.",
      icon: Users,
    },
    {
      href: "/admin/catalogue",
      title: "Course Management",
      desc: "Create boards, courses, subjects, and chapters.",
      icon: BookOpen,
    },
    {
      href: "/admin/enrolments",
      title: "Enrolments & Teachers",
      desc: "Enrol students into courses and assign teachers to subjects.",
      icon: UserCheck,
    },
    {
      href: "/admin/live-classes",
      title: "Live Classes",
      desc: "Schedule live sessions and manage gated meeting links.",
      icon: Video,
    },
    {
      href: "/admin/banners",
      title: "App Banners",
      desc: "Publish announcement banners and images for the mobile app.",
      icon: ImageIcon,
    },
    {
      href: "/admin/schools",
      title: "Partner Schools",
      desc: "Create and manage onboarded partner schools.",
      icon: Building2,
    },
    {
      href: "/admin/enquiries",
      title: "School Enquiries",
      desc: "Review incoming partnership enquiries from the website.",
      icon: Mail,
    },
    {
      href: "/admin/audit-logs",
      title: "Audit Logs",
      desc: "Track administrative changes across the platform.",
      icon: ClipboardList,
    },
  ];

  return (
    <PortalShell
      profile={auth.profile}
      email={auth.user.email ?? ""}
      activePath="/admin"
      pendingUsersCount={pendingCount}
    >
      <div className="max-w-6xl space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#121f45] tracking-tight">
              Dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Welcome, {auth.profile.full_name || "Admin"}
            </p>
          </div>
          <span className="inline-flex items-center self-start sm:self-auto rounded-full bg-[#eef2fb] text-[#22357A] px-4 py-1.5 text-xs font-semibold">
            {todayLabel}
          </span>
        </div>

        {/* Stat grid — PDF style */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat) => (
            <Link
              key={stat.label}
              href={stat.href}
              className="rounded-2xl bg-white border border-slate-200/80 p-5 hover:border-[#22357A]/40 hover:shadow-sm transition"
            >
              <p className="text-xs font-medium text-slate-500">{stat.label}</p>
              <p className="mt-2 text-3xl font-extrabold text-[#121f45] tabular-nums">
                {stat.value}
              </p>
            </Link>
          ))}
        </div>

        {/* Modules grid */}
        <div className="space-y-3">
          <h2 className="text-base font-bold text-[#121f45]">Management Modules</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {modules.map((mod) => {
              const Icon = mod.icon;
              return (
                <Link
                  key={mod.href}
                  href={mod.href}
                  className="group rounded-2xl bg-white border border-slate-200/80 p-5 hover:border-[#22357A]/40 hover:shadow-sm transition flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="w-10 h-10 rounded-xl bg-[#eef2fb] text-[#22357A] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-sm text-[#121f45]">{mod.title}</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">{mod.desc}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#22357A] group-hover:translate-x-0.5 transition">
                    Open <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
