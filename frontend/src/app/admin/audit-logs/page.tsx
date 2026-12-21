import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";

interface AuditLogRow {
  id: string;
  actor_id: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export default async function AdminAuditLogsPage() {
  const auth = await getAuthenticatedContext();
  if (!auth) redirect("/login");
  if (!auth.profile || auth.profile.role !== "admin" || auth.profile.status !== "active") {
    redirect(getRoleHomePath(auth.profile));
  }

  const supabase = await createSupabaseServerClient();
  const { data } = supabase
    ? await supabase
        .from("audit_logs")
        .select("id, actor_id, action, target_type, target_id, details, created_at")
        .order("created_at", { ascending: false })
        .limit(100)
    : { data: [] };

  const logs = (data as AuditLogRow[] | null) ?? [];

  return (
    <PortalShell profile={auth.profile} email={auth.user.email ?? ""} activePath="/admin/audit-logs">
      <div className="max-w-6xl space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Admin · Audit Logs
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0f1f4b]">
            Recent Admin Activity
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Showing the latest {logs.length} recorded administrative actions.
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
          {logs.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No audit logs recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Time</th>
                    <th className="px-5 py-3">Action</th>
                    <th className="px-5 py-3">Target</th>
                    <th className="px-5 py-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3 text-slate-500 whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString("en-IN")}
                      </td>
                      <td className="px-5 py-3 font-semibold text-[#0f1f4b]">{log.action}</td>
                      <td className="px-5 py-3 text-slate-600">
                        <span className="capitalize">{log.target_type}</span>
                        {log.target_id ? ` (${log.target_id.slice(0, 8)}…)` : ""}
                      </td>
                      <td className="px-5 py-3 text-slate-600 font-mono text-xs break-all">
                        {JSON.stringify(log.details)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </PortalShell>
  );
}
