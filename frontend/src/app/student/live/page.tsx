import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";

interface LiveClassRow {
  id: string;
  title: string;
  scheduled_at: string;
  subjects: { name: string } | { name: string }[] | null;
  live_class_links: { meeting_url: string | null } | { meeting_url: string | null }[] | null;
}

function getSubjectName(subjects: LiveClassRow["subjects"]): string {
  if (!subjects) return "Live Class";
  if (Array.isArray(subjects)) return subjects[0]?.name ?? "Live Class";
  return subjects.name ?? "Live Class";
}

function getMeetingUrl(links: LiveClassRow["live_class_links"]): string | null {
  if (!links) return null;
  if (Array.isArray(links)) return links[0]?.meeting_url ?? null;
  return links.meeting_url ?? null;
}

function formatIST(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

export default async function StudentLivePage() {
  const auth = await getAuthenticatedContext();
  if (!auth) redirect("/login");
  if (!auth.profile || auth.profile.role !== "student" || auth.profile.status !== "active") {
    redirect(getRoleHomePath(auth.profile));
  }

  const supabase = await createSupabaseServerClient();
  let upcoming: LiveClassRow[] = [];

  if (supabase) {
    const { data } = await supabase
      .from("live_classes")
      .select("id, title, scheduled_at, subjects(name), live_class_links(meeting_url)")
      .gte("scheduled_at", new Date().toISOString())
      .order("scheduled_at", { ascending: true })
      .limit(20);
    upcoming = (data as LiveClassRow[]) ?? [];
  }

  return (
    <PortalShell profile={auth.profile} email={auth.user.email ?? ""} activePath="/student/live">
      <div className="max-w-4xl space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#121f45] tracking-tight">
            Live classes
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Join upcoming live classes for your enrolled courses.
          </p>
        </div>

        {upcoming.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200/80 p-8 text-center text-sm text-slate-500">
            No upcoming live classes scheduled right now.
          </div>
        ) : (
          <div className="space-y-4">
            {upcoming.map((cls) => {
              const url = getMeetingUrl(cls.live_class_links);
              return (
                <div
                  key={cls.id}
                  className="rounded-2xl bg-white border border-slate-200/80 p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex rounded-full bg-[#eef2fb] text-[#22357A] px-3 py-1 text-xs font-semibold">
                      {formatIST(cls.scheduled_at)}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      {getSubjectName(cls.subjects)}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-[#121f45]">{cls.title}</h2>
                  {url ? (
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full sm:w-auto items-center justify-center rounded-xl bg-[#b44306] hover:bg-[#9a3905] px-5 py-2.5 text-sm font-bold text-white transition"
                    >
                      Join class
                    </a>
                  ) : (
                    <p className="text-xs text-slate-500">Join link opens at class time.</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </PortalShell>
  );
}
