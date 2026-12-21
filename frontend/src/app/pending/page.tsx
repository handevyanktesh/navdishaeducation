import { redirect } from "next/navigation";
import { Ban, Clock } from "lucide-react";
import { createSupabaseServerClient, getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";
import { CompleteProfileForm } from "@/components/portal/CompleteProfileForm";

export default async function PendingPage() {
  const auth = await getAuthenticatedContext();
  if (!auth) {
    redirect("/login");
  }

  const target = getRoleHomePath(auth.profile);
  if (target !== "/pending") {
    redirect(target);
  }

  const status = auth.profile?.status ?? "pending";
  const isRejected = status === "rejected";
  const isSuspended = status === "suspended";

  let hasGender = false;
  if (!isRejected && auth.profile?.role !== "admin") {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data: details } = await supabase
        .from("user_private_details")
        .select("gender")
        .eq("user_id", auth.user.id)
        .maybeSingle<{ gender: string | null }>();
      hasGender = Boolean(details?.gender);
    }
  }

  const fallbackName =
    auth.profile?.full_name?.trim() ||
    (typeof auth.user.user_metadata?.full_name === "string"
      ? auth.user.user_metadata.full_name.trim()
      : "") ||
    (typeof auth.user.user_metadata?.name === "string"
      ? auth.user.user_metadata.name.trim()
      : "");

  return (
    <PortalShell profile={auth.profile} email={auth.user.email ?? ""} activePath="/pending">
      <div className="max-w-xl space-y-6">
        {isRejected ? (
          <div className="rounded-2xl bg-white border border-rose-200 p-6 sm:p-8 space-y-4 shadow-xs">
            <div className="flex items-center gap-3 text-rose-700">
              <Ban className="w-6 h-6 shrink-0" />
              <h1 className="text-xl font-extrabold text-[#0f1f4b]">Access Not Approved</h1>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Your access was not approved. Please contact NavDisha Education for assistance.
            </p>
            <p className="text-sm font-medium text-[#0f1f4b]">
              Contact:{" "}
              <a
                href="mailto:navdishaeducation@gmail.com"
                className="text-blue-700 hover:underline font-semibold"
              >
                navdishaeducation@gmail.com
              </a>
            </p>
          </div>
        ) : isSuspended ? (
          <div className="rounded-2xl bg-white border border-amber-200 p-6 sm:p-8 space-y-4 shadow-xs">
            <div className="flex items-center gap-3 text-amber-700">
              <Ban className="w-6 h-6 shrink-0" />
              <h1 className="text-xl font-extrabold text-[#0f1f4b]">Account Suspended</h1>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Your account is currently suspended. Please contact NavDisha Education for assistance.
            </p>
            <p className="text-sm font-medium text-[#0f1f4b]">
              Contact:{" "}
              <a
                href="mailto:navdishaeducation@gmail.com"
                className="text-blue-700 hover:underline font-semibold"
              >
                navdishaeducation@gmail.com
              </a>
            </p>
          </div>
        ) : (
          <div className="rounded-2xl bg-white border border-amber-200 p-6 sm:p-8 space-y-4 shadow-xs">
            <div className="flex items-center gap-3 text-amber-700">
              <Clock className="w-6 h-6 shrink-0" />
              <h1 className="text-xl font-extrabold text-[#0f1f4b]">Account Awaiting Approval</h1>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Your account has been created and is awaiting administrator approval. Teacher and
              student accounts are activated by school administration or invitation.
            </p>
            <p className="text-sm font-medium text-[#0f1f4b]">
              Please contact{" "}
              <a
                href="mailto:navdishaeducation@gmail.com"
                className="text-blue-700 hover:underline font-semibold"
              >
                navdishaeducation@gmail.com
              </a>{" "}
              if you need assistance.
            </p>
          </div>
        )}

        {!isRejected && !isSuspended && !hasGender && auth.profile?.role !== "admin" && (
          <CompleteProfileForm userId={auth.user.id} initialFullName={fallbackName} />
        )}
      </div>
    </PortalShell>
  );
}
