import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";
import { EnquiriesManager, type EnquiryRow } from "@/components/admin/EnquiriesManager";

export default async function AdminEnquiriesPage() {
  const auth = await getAuthenticatedContext();
  if (!auth) redirect("/login");
  if (!auth.profile || auth.profile.role !== "admin" || auth.profile.status !== "active") {
    redirect(getRoleHomePath(auth.profile));
  }

  const supabase = await createSupabaseServerClient();
  const { data } = supabase
    ? await supabase
        .from("enquiries")
        .select(
          "id, name, role, school_name, city, email, phone, enquiry_type, grades, student_count, message, status, email_sent, created_at"
        )
        .order("created_at", { ascending: false })
    : { data: [] };

  return (
    <PortalShell profile={auth.profile} email={auth.user.email ?? ""} activePath="/admin/enquiries">
      <div className="max-w-5xl space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Admin · Enquiries
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0f1f4b]">
            School Enquiries
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track incoming school partnership and admission enquiries and update their status.
          </p>
        </div>

        <EnquiriesManager initialEnquiries={(data as EnquiryRow[] | null) ?? []} />
      </div>
    </PortalShell>
  );
}
