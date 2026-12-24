import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";
import {
  CatalogueManager,
  type BoardRow,
  type ChapterRow,
  type CourseRow,
  type SubjectRow,
} from "@/components/admin/CatalogueManager";

export default async function AdminCataloguePage() {
  const auth = await getAuthenticatedContext();
  if (!auth) redirect("/login");
  if (!auth.profile || auth.profile.role !== "admin" || auth.profile.status !== "active") {
    redirect(getRoleHomePath(auth.profile));
  }

  const supabase = await createSupabaseServerClient();
  const [boardsRes, coursesRes, subjectsRes, chaptersRes] = await Promise.all([
    supabase
      ? supabase
          .from("boards")
          .select("id, name, slug, display_order, is_active, created_at, updated_at")
          .order("display_order", { ascending: true })
          .order("name", { ascending: true })
      : Promise.resolve({ data: [] }),
    supabase
      ? supabase
          .from("courses")
          .select(
            "id, board_id, grade, kind, title, description, is_active, display_order, created_at, updated_at, boards(name)"
          )
          .order("display_order", { ascending: true })
          .order("title", { ascending: true })
      : Promise.resolve({ data: [] }),
    supabase
      ? supabase
          .from("subjects")
          .select("id, course_id, title, display_order, is_active, created_at, updated_at")
          .order("display_order", { ascending: true })
          .order("title", { ascending: true })
      : Promise.resolve({ data: [] }),
    supabase
      ? supabase
          .from("chapters")
          .select(
            "id, subject_id, title, description, display_order, is_active, created_at, updated_at"
          )
          .order("display_order", { ascending: true })
          .order("title", { ascending: true })
      : Promise.resolve({ data: [] }),
  ]);

  return (
    <PortalShell
      profile={auth.profile}
      email={auth.user.email ?? ""}
      activePath="/admin/catalogue"
    >
      <div className="max-w-6xl space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
            Admin · Catalogue
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0f1f4b]">
            Content Catalogue
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage curriculum boards, global courses, subjects, and chapters. Archive items instead
            of deleting when they are in use.
          </p>
        </div>

        <CatalogueManager
          initialBoards={(boardsRes.data as BoardRow[] | null) ?? []}
          initialCourses={(coursesRes.data as CourseRow[] | null) ?? []}
          initialSubjects={(subjectsRes.data as SubjectRow[] | null) ?? []}
          initialChapters={(chaptersRes.data as ChapterRow[] | null) ?? []}
        />
      </div>
    </PortalShell>
  );
}
