import { redirect } from "next/navigation";
import { Clock } from "lucide-react";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";

export default async function PendingPage() {
  const auth = await getAuthenticatedContext();
  if (!auth) {
    redirect("/login");
  }

  const target = getRoleHomePath(auth.profile);
  if (target !== "/pending") {
    redirect(target);
  }

  return (
    <PortalShell profile={auth.profile} email={auth.user.email ?? ""} activePath="/pending">
      <div className="max-w-xl rounded-2xl bg-white border border-amber-200 p-6 sm:p-8 space-y-4 shadow-xs">
        <div className="flex items-center gap-3 text-amber-700">
          <Clock className="w-6 h-6 shrink-0" />
          <h1 className="text-xl font-extrabold text-[#0f1f4b]">Account Pending Activation</h1>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          Your account has been created, but it is not activated yet. Teacher and student accounts
          are activated by school invitation only.
        </p>
        <p className="text-sm font-medium text-[#0f1f4b]">
          Please contact{" "}
          <a
            href="mailto:navdishaeducation@gmail.com"
            className="text-blue-700 hover:underline font-semibold"
          >
            navdishaeducation@gmail.com
          </a>{" "}
          to activate your account.
        </p>
      </div>
    </PortalShell>
  );
}
