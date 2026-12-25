import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";

export default async function TeacherProfilePage() {
  const auth = await getAuthenticatedContext();
  if (!auth) redirect("/login");
  if (!auth.profile || auth.profile.role !== "teacher" || auth.profile.status !== "active") {
    redirect(getRoleHomePath(auth.profile));
  }

  return (
    <PortalShell profile={auth.profile} email={auth.user.email ?? ""} activePath="/teacher/profile">
      <div className="max-w-4xl space-y-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#121f45] tracking-tight">
          My profile
        </h1>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-white border border-slate-200/80 p-6 space-y-4">
            <h2 className="text-base font-bold text-[#121f45]">Personal information</h2>
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-xs font-semibold text-slate-500">Full name</p>
                <p className="mt-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[#121f45] font-medium">
                  {auth.profile.full_name || "Teacher"}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Email address</p>
                <p className="mt-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[#121f45]">
                  {auth.user.email ?? "—"}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Account status</p>
                <span className="mt-1 inline-flex rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700 capitalize">
                  {auth.profile.status}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200/80 p-6 space-y-3">
            <h2 className="text-base font-bold text-[#121f45]">Security</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              To reset your password, sign out and use the &ldquo;Forgot password&rdquo; link on the login page.
            </p>
            <form action="/auth/signout" method="post" className="pt-2">
              <button
                type="submit"
                className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2 text-sm font-semibold text-[#121f45] transition cursor-pointer"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
