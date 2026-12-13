import { redirect } from "next/navigation";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { AuthCardLayout, PortalOpeningSoon } from "@/components/auth/AuthCardLayout";
import { ForgotPasswordClient } from "@/components/auth/ForgotPasswordClient";

export default async function ForgotPasswordPage() {
  if (!getSupabasePublicEnv()) {
    return <PortalOpeningSoon />;
  }

  const auth = await getAuthenticatedContext();
  if (auth) {
    redirect(getRoleHomePath(auth.profile));
  }

  return (
    <AuthCardLayout
      title="Reset your password"
      subtitle="Verify your email with a 6-digit OTP code to set a new password"
    >
      <ForgotPasswordClient />
    </AuthCardLayout>
  );
}
