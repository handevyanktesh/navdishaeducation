import { redirect } from "next/navigation";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { AuthCardLayout, PortalOpeningSoon } from "@/components/auth/AuthCardLayout";
import { LoginClient } from "@/components/auth/LoginClient";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (!getSupabasePublicEnv()) {
    return <PortalOpeningSoon />;
  }

  const auth = await getAuthenticatedContext();
  if (auth) {
    redirect(getRoleHomePath(auth.profile));
  }

  const params = await searchParams;
  const initialError =
    params.error === "auth_callback_failed"
      ? "Authentication could not be completed. Please try again."
      : undefined;

  return (
    <AuthCardLayout
      title="Sign in to NavDisha"
      subtitle="Access your School, Teacher, or Student Portal"
    >
      <LoginClient initialError={initialError} />
    </AuthCardLayout>
  );
}
