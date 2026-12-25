import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";

export default async function StudentProfilePage() {
  const auth = await getAuthenticatedContext();
  if (!auth) redirect("/login");
  if (!auth.profile || auth.profile.role !== "student" || auth.profile.status !== "active") {
    redirect(getRoleHomePath(auth.profile));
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
    <PortalShell profile={auth.profile} email={auth.user.email ?? ""} activePath="/student/profile">
      <div className="max-w-2xl space-y-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#121f45] tracking-tight">
          My profile
        </h1>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-6 space-y-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#eef2fb] text-[#121f45] font-extrabold text-lg flex items-center justify-center">
              {initials || "ST"}
            </div>
            <div>
              <p className="text-lg font-bold text-[#121f45]">{fullName}</p>
              <p className="text-xs text-slate-500">Student account</p>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <div>
              <p className="text-xs font-semibold text-slate-500">Name</p>
              <p className="mt-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[#121f45] font-medium">
                {fullName}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Email address</p>
              <p className="mt-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[#121f45]">
                {auth.user.email ?? "—"}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Status</p>
              <span className="mt-1 inline-flex rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700 capitalize">
                {auth.profile.status}
              </span>
            </div>
          </div>

          <form action="/auth/signout" method="post" className="pt-2">
            <button
              type="submit"
              className="w-full rounded-xl border border-[#22357A] bg-white hover:bg-[#eef2fb] px-4 py-2.5 text-sm font-semibold text-[#22357A] transition cursor-pointer"
            >
              Log out
            </button>
          </form>
        </div>
      </div>
    </PortalShell>
  );
}
