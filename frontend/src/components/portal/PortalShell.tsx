import Link from "next/link";
import type { ReactNode } from "react";
import {
  Bell,
  BookOpen,
  Building2,
  CalendarPlus,
  ClipboardList,
  CreditCard,
  FileQuestion,
  GraduationCap,
  HelpCircle,
  Image as ImageIcon,
  Languages,
  LayoutDashboard,
  Link2,
  LogOut,
  Mail,
  PlaySquare,
  ShieldCheck,
  User,
  UserCheck,
  Users,
  Video,
} from "lucide-react";
import { createSupabaseServerClient, type UserProfile } from "@/lib/supabase/server";

interface NavItem {
  href: string;
  label: string;
  soon?: boolean;
  icon:
    | "dashboard"
    | "schools"
    | "users"
    | "catalogue"
    | "enrolments"
    | "liveClasses"
    | "banners"
    | "enquiries"
    | "audit"
    | "schedule"
    | "links"
    | "lectures"
    | "questions"
    | "profile"
    | "payments"
    | "notifications"
    | "support"
    | "languages";
}

function getNavItems(role: UserProfile["role"]): NavItem[] {
  if (role === "admin") {
    return [
      { href: "/admin", label: "Dashboard", icon: "dashboard" },
      { href: "/admin/users", label: "Users & Invites", icon: "users" },
      { href: "/admin/schools", label: "Schools", icon: "schools" },
      { href: "/admin/catalogue", label: "Courses", icon: "catalogue" },
      { href: "/admin/enrolments", label: "Enrolments", icon: "enrolments" },
      { href: "/admin/live-classes", label: "Live Classes", icon: "liveClasses" },
      { href: "/admin/banners", label: "Banners", icon: "banners" },
      { href: "/admin/enquiries", label: "Enquiries", icon: "enquiries" },
      { href: "/admin/audit-logs", label: "Audit Logs", icon: "audit" },
    ];
  }
  if (role === "teacher") {
    return [
      { href: "/teacher", label: "Dashboard", icon: "dashboard" },
      { href: "/teacher/schedule", label: "Schedule Class", icon: "schedule" },
      { href: "/teacher/live-classes", label: "Live Class Links", icon: "links" },
      { href: "/teacher/lectures", label: "Recorded Lectures", icon: "lectures", soon: true },
      { href: "/teacher/question-bank", label: "Question Bank", icon: "questions", soon: true },
      { href: "/teacher/profile", label: "My Profile", icon: "profile" },
    ];
  }
  if (role === "student") {
    return [
      { href: "/student", label: "Home", icon: "dashboard" },
      { href: "/student/courses", label: "Courses", icon: "catalogue" },
      { href: "/student/live", label: "Live Classes", icon: "liveClasses" },
      { href: "/student/practice", label: "Practice", icon: "questions", soon: true },
      { href: "/student/profile", label: "Profile", icon: "profile" },
    ];
  }
  return [];
}

function getPanelSubtitle(role: UserProfile["role"]): string {
  if (role === "admin") return "Admin Panel";
  if (role === "teacher") return "Teacher Panel";
  if (role === "student") return "Student Portal";
  return "Learning Portal";
}

function NavIcon({ icon }: { icon: NavItem["icon"] }) {
  const cls = "w-4 h-4 shrink-0";
  switch (icon) {
    case "schools":
      return <Building2 className={cls} />;
    case "users":
      return <Users className={cls} />;
    case "catalogue":
      return <BookOpen className={cls} />;
    case "enrolments":
      return <UserCheck className={cls} />;
    case "liveClasses":
      return <Video className={cls} />;
    case "banners":
      return <ImageIcon className={cls} />;
    case "enquiries":
      return <Mail className={cls} />;
    case "audit":
      return <ClipboardList className={cls} />;
    case "schedule":
      return <CalendarPlus className={cls} />;
    case "links":
      return <Link2 className={cls} />;
    case "lectures":
      return <PlaySquare className={cls} />;
    case "questions":
      return <FileQuestion className={cls} />;
    case "profile":
      return <User className={cls} />;
    case "payments":
      return <CreditCard className={cls} />;
    case "notifications":
      return <Bell className={cls} />;
    case "support":
      return <HelpCircle className={cls} />;
    case "languages":
      return <Languages className={cls} />;
    default:
      return <LayoutDashboard className={cls} />;
  }
}

export async function PortalShell({
  profile,
  email,
  activePath,
  pendingUsersCount,
  children,
}: {
  profile: UserProfile | null;
  email: string;
  activePath: string;
  pendingUsersCount?: number;
  children: ReactNode;
}) {
  const role = profile?.role ?? "pending";
  const navItems = getNavItems(role);

  let resolvedPendingCount = pendingUsersCount ?? 0;
  if (role === "admin" && pendingUsersCount === undefined) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { count } = await supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending")
        .neq("role", "admin");
      resolvedPendingCount = count ?? 0;
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f8fc] flex flex-col md:flex-row">
      {/* Left Rail — matches PDF dark-navy sidebar with white active pill */}
      <aside className="w-full md:w-64 md:fixed md:inset-y-0 md:left-0 md:h-screen md:overflow-y-auto shrink-0 bg-[#121f45] text-white flex flex-col justify-between z-30">
        <div>
          <div className="px-6 pt-6 pb-5 border-b border-white/10">
            <Link href="/" className="block group">
              <p className="text-lg font-extrabold tracking-tight text-white leading-tight">
                NavDisha
              </p>
              <p className="text-xs text-slate-300 font-medium mt-0.5">
                {getPanelSubtitle(role)}
              </p>
            </Link>
          </div>

          <nav className="px-3 py-4 space-y-1">
            {navItems.map((item) => {
              const active =
                activePath === item.href ||
                (item.href !== "/admin" &&
                  item.href !== "/teacher" &&
                  item.href !== "/student" &&
                  activePath.startsWith(`${item.href}/`));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-white text-[#121f45] font-semibold shadow-sm"
                      : "text-slate-200/90 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <NavIcon icon={item.icon} />
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.href === "/admin/users" && resolvedPendingCount > 0 && (
                    <span
                      className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-extrabold ${
                        active
                          ? "bg-[#c2410c] text-white"
                          : "bg-amber-400 text-[#121f45]"
                      }`}
                    >
                      {resolvedPendingCount}
                    </span>
                  )}
                  {item.soon && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        active
                          ? "bg-slate-100 text-slate-600"
                          : "bg-white/10 text-slate-300"
                      }`}
                    >
                      Soon
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Signed-in state + Log out */}
        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="rounded-xl bg-white/[0.06] px-3.5 py-2.5 space-y-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                {role === "admin" ? (
                  <ShieldCheck className="w-3 h-3" />
                ) : (
                  <GraduationCap className="w-3 h-3" />
                )}
                {role}
              </span>
              <span className="text-[10px] text-emerald-300 uppercase font-semibold">
                {profile?.status ?? "pending"}
              </span>
            </div>
            <p className="text-xs font-semibold text-white truncate">
              {profile?.full_name || "NavDisha User"}
            </p>
            <p className="text-[11px] text-slate-300/80 truncate">{email}</p>
          </div>

          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-start gap-2.5 rounded-xl px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Log out</span>
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 md:ml-64 p-5 sm:p-8 lg:p-10">{children}</main>
    </div>
  );
}
