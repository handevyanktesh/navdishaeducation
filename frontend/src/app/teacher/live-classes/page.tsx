import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";

interface LiveClassLinkRow {
  id: string;
  title: string;
  scheduled_at: string;
  live_class_links: { meeting_url: string | null } | { meeting_url: string | null }[] | null;
}

function getMeetingUrl(links: LiveClassLinkRow["live_class_links"]): string | null {
  if (!links) return null;
  if (Array.isArray(links)) return links[0]?.meeting_url ?? null;
  return links.meeting_url ?? null;
}

function formatIST(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

export default async function TeacherLiveClassesPage() {
  const auth = await getAuthenticatedContext();
  if (!auth) redirect("/login");
  if (!auth.profile || auth.profile.role !== "teacher" || auth.profile.status !== "active") {
    redirect(getRoleHomePath(auth.profile));
  }

  const supabase = await createSupabaseServerClient();
  let classes: LiveClassLinkRow[] = [];

  if (supabase) {
    const { data } = await supabase
      .from("live_classes")
      .select("id, title, scheduled_at, live_class_links(meeting_url)")
      .eq("teacher_id", auth.user.id)
      .order("scheduled_at", { ascending: false })
      .limit(30);
    classes = (data as LiveClassLinkRow[]) ?? [];
  }

  return (
    <PortalShell profile={auth.profile} email={auth.user.email ?? ""} activePath="/teacher/live-classes">
      <div className="max-w-5xl space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#121f45] tracking-tight">
            Live class links
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Meeting links for your assigned live classes. Eligible students join these sessions from the mobile app or student portal.
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 overflow-hidden">
          {classes.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No live classes found for your account.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 text-xs font-semibold text-slate-500 border-b border-slate-100">
                    <th className="px-6 py-3">Class</th>
                    <th className="px-6 py-3">Date and time</th>
                    <th className="px-6 py-3">Meeting link</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {classes.map((cls) => {
                    const url = getMeetingUrl(cls.live_class_links);
                    return (
                      <tr key={cls.id} className="hover:bg-slate-50/60">
                        <td className="px-6 py-4 font-semibold text-[#121f45]">{cls.title}</td>
                        <td className="px-6 py-4 text-slate-600 tabular-nums">
                          {formatIST(cls.scheduled_at)}
                        </td>
                        <td className="px-6 py-4">
                          {url ? (
                            <span className="text-slate-600 truncate block max-w-xs">{url}</span>
                          ) : (
                            <span className="inline-flex rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                              No link yet
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          {url ? (
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-[#121f45] transition"
                            >
                              Open link
                            </a>
                          ) : (
                            <span className="text-xs text-slate-400">Admin managed</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </PortalShell>
  );
}
