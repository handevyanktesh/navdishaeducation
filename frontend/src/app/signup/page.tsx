import { redirect } from "next/navigation";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { getAuthenticatedContext } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";
import { AuthCardLayout, PortalOpeningSoon } from "@/components/auth/AuthCardLayout";
import { SignupClient } from "@/components/auth/SignupClient";

export default async function SignupPage() {
  if (!getSupabasePublicEnv()) {
    return <PortalOpeningSoon />;
  }

  const auth = await getAuthenticatedContext();
  if (auth) {
    redirect(getRoleHomePath(auth.profile));
  }

  return (
    <AuthCardLayout
      title="Create your NavDisha account"
      subtitle="Verify your invited email with a 6-digit OTP code"
    >
      <SignupClient />
    </AuthCardLayout>
  );
}
