import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { PortalShell } from "@/components/portal/PortalShell";
import { BannersManager, type BannerRow } from "@/components/admin/BannersManager";

export default async function AdminBannersPage() {
  const auth = await getAuthenticatedContext();
  if (!auth) redirect("/login");
  if (!auth.profile || auth.profile.role !== "admin" || auth.profile.status !== "active") {
    redirect(getRoleHomePath(auth.profile));
  }

  const supabase = await createSupabaseServerClient();
  const { data } = supabase
    ? await supabase
        .from("banners")
        .select(
          "id, title, description, image_path, link_url, audience, status, display_order, starts_at, ends_at, created_at, updated_at"
        )
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: false })
    : { data: [] };

  return (
    <PortalShell
      profile={auth.profile}
      email={auth.user.email ?? ""}
      activePath="/admin/banners"
    >
      <div className="max-w-6xl space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-purple-700">
            Admin · App Banners
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0f1f4b]">
            Announcement Banners
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Configure banners shown to active students and teachers in the mobile app.
          </p>
        </div>

        <BannersManager initialBanners={(data as BannerRow[] | null) ?? []} />
      </div>
    </PortalShell>
  );
}
