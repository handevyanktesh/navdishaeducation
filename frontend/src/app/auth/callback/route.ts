import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient, type UserProfile } from "@/lib/supabase/server";
import { getRoleHomePath } from "@/lib/auth/redirects";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}/login`);
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
    }
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(`${origin}/login`);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, status, school_id")
    .eq("id", user.id)
    .maybeSingle<UserProfile>();

  const destination = getRoleHomePath(profile ?? null);
  return NextResponse.redirect(`${origin}${destination}`);
}
