import Link from "next/link";
import type { ReactNode } from "react";
import {
  BookOpen,
  Building2,
  ClipboardList,
  GraduationCap,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Mail,
  ShieldCheck,
  UserCheck,
  Users,
  Video,
} from "lucide-react";
import { createSupabaseServerClient, type UserProfile } from "@/lib/supabase/server";

interface NavItem {
  href: string;
  label: string;
  icon:
    | "dashboard"
    | "schools"
    | "users"
    | "catalogue"
    | "enrolments"
    | "liveClasses"
    | "banners"
    | "enquiries"
    | "audit";
}

function getNavItems(role: UserProfile["role"]): NavItem[] {
  if (role === "admin") {
    return [
      { href: "/admin", label: "Overview", icon: "dashboard" },
      { href: "/admin/schools", label: "Schools", icon: "schools" },
      { href: "/admin/users", label: "Users & Invites", icon: "users" },
      { href: "/admin/catalogue", label: "Catalogue", icon: "catalogue" },
      { href: "/admin/enrolments", label: "Enrolments", icon: "enrolments" },
      { href: "/admin/live-classes", label: "Live Classes", icon: "liveClasses" },
      { href: "/admin/banners", label: "Banners", icon: "banners" },
      { href: "/admin/enquiries", label: "Enquiries", icon: "enquiries" },
      { href: "/admin/audit-logs", label: "Audit Logs", icon: "audit" },
    ];
  }
  if (role === "teacher") {
    return [{ href: "/teacher", label: "Teacher Dashboard", icon: "dashboard" }];
  }
  if (role === "student") {
    return [{ href: "/student", label: "Student Dashboard", icon: "dashboard" }];
  }
  return [];
}

function NavIcon({ icon }: { icon: NavItem["icon"] }) {
  switch (icon) {
    case "schools":
      return <Building2 className="w-4 h-4" />;
    case "users":
      return <Users className="w-4 h-4" />;
    case "catalogue":
      return <BookOpen className="w-4 h-4" />;
    case "enrolments":
      return <UserCheck className="w-4 h-4" />;
    case "liveClasses":
      return <Video className="w-4 h-4" />;
    case "banners":
      return <ImageIcon className="w-4 h-4" />;
    case "enquiries":
      return <Mail className="w-4 h-4" />;
    case "audit":
      return <ClipboardList className="w-4 h-4" />;
    default:
      return <LayoutDashboard className="w-4 h-4" />;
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
    <div className="min-h-screen bg-[#f3f7fc] flex flex-col md:flex-row">
      {/* Left Rail (fixed full height on desktop) */}
      <aside className="w-full md:w-64 md:fixed md:inset-y-0 md:left-0 md:h-screen md:overflow-y-auto shrink-0 bg-[#0f1f4b] text-white flex flex-col justify-between z-30">
        <div>
          <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="rounded-lg bg-white p-1">
                <img
                  src="/img/logo.jpg"
                  alt="NavDisha Education"
                  className="h-8 w-auto object-contain"
                />
              </div>
              <div>
                <p className="text-xs font-extrabold tracking-wider uppercase">NavDisha</p>
                <p className="text-[10px] text-emerald-300 font-semibold">Learning Portal</p>
              </div>
            </Link>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const active = activePath === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <NavIcon icon={item.icon} />
                  <span className="flex-1">{item.label}</span>
                  {item.href === "/admin/users" && resolvedPendingCount > 0 && (
                    <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-amber-400 text-[#0f1f4b] text-[11px] font-extrabold">
                      {resolvedPendingCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Signed-in State in Left Rail */}
        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="rounded-xl bg-white/10 p-3 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                {role === "admin" ? (
                  <ShieldCheck className="w-3 h-3" />
                ) : (
                  <GraduationCap className="w-3 h-3" />
                )}
                {role}
              </span>
              <span className="text-[10px] text-slate-300 uppercase">
                {profile?.status ?? "pending"}
              </span>
            </div>
            <p className="text-xs font-semibold text-white truncate">
              {profile?.full_name || "NavDisha User"}
            </p>
            <p className="text-[11px] text-slate-300 truncate">{email}</p>
          </div>

          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 hover:bg-white/15 px-3.5 py-2 text-xs font-semibold text-white transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 md:ml-64 p-6 sm:p-8 lg:p-10">{children}</main>
    </div>
  );
}
