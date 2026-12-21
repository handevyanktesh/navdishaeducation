import { NextResponse, type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth/requireAdmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type UserAction = "approve" | "reject" | "change_role";

export async function PATCH(request: NextRequest) {
  const ctx = await requireAdminApi();
  if ("error" in ctx) {
    return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  }

  const adminClient = createSupabaseAdminClient();
  if (!adminClient) {
    return NextResponse.json({ error: "Server admin client unavailable." }, { status: 503 });
  }

  const body = (await request.json()) as {
    id?: string;
    action?: UserAction;
    role?: string;
    schoolId?: string;
  };

  const targetId = body.id?.trim() ?? "";
  const action = body.action;
  const role = body.role?.trim().toLowerCase();
  const schoolId = body.schoolId?.trim() || null;

  if (!targetId) {
    return NextResponse.json({ error: "User ID is required." }, { status: 400 });
  }

  if (targetId === ctx.profile.id) {
    return NextResponse.json(
      { error: "You cannot modify or demote your own admin account." },
      { status: 400 }
    );
  }

  const { data: targetProfile, error: targetErr } = await ctx.supabase
    .from("profiles")
    .select("id, email, role, status, school_id")
    .eq("id", targetId)
    .maybeSingle();

  if (targetErr || !targetProfile) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  if (targetProfile.role === "admin") {
    return NextResponse.json(
      { error: "Cannot modify or demote an admin account." },
      { status: 403 }
    );
  }

  if (action === "reject") {
    const { data: updated, error: updateErr } = await adminClient
      .from("profiles")
      .update({
        role: "pending",
        status: "suspended",
        school_id: null,
      })
      .eq("id", targetId)
      .select("id, email, full_name, role, status, school_id, created_at, schools(name)")
      .single();

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    return NextResponse.json({ user: updated });
  }

  if (action === "approve" || action === "change_role") {
    if (role !== "teacher" && role !== "student") {
      return NextResponse.json(
        { error: "Role must be either teacher or student." },
        { status: 400 }
      );
    }

    const effectiveSchoolId = schoolId ?? targetProfile.school_id;
    if (!effectiveSchoolId) {
      return NextResponse.json(
        { error: "Please select a school for this user." },
        { status: 400 }
      );
    }

    const { data: school, error: schoolErr } = await ctx.supabase
      .from("schools")
      .select("id")
      .eq("id", effectiveSchoolId)
      .maybeSingle();

    if (schoolErr || !school) {
      return NextResponse.json({ error: "Selected school not found." }, { status: 404 });
    }

    const { data: updated, error: updateErr } = await adminClient
      .from("profiles")
      .update({
        role,
        status: "active",
        school_id: effectiveSchoolId,
      })
      .eq("id", targetId)
      .select("id, email, full_name, role, status, school_id, created_at, schools(name)")
      .single();

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    // If a pending invitation exists for this email, mark it accepted now that the user is active.
    await adminClient
      .from("invitations")
      .update({ accepted_at: new Date().toISOString() })
      .ilike("email", targetProfile.email)
      .is("accepted_at", null);

    return NextResponse.json({ user: updated });
  }

  return NextResponse.json({ error: "Invalid action." }, { status: 400 });
}

export async function DELETE(request: NextRequest) {
  const ctx = await requireAdminApi();
  if ("error" in ctx) {
    return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  }

  const adminClient = createSupabaseAdminClient();
  if (!adminClient) {
    return NextResponse.json({ error: "Server admin client unavailable." }, { status: 503 });
  }

  const targetId = request.nextUrl.searchParams.get("id")?.trim() ?? "";
  if (!targetId) {
    return NextResponse.json({ error: "User ID is required." }, { status: 400 });
  }

  if (targetId === ctx.profile.id) {
    return NextResponse.json(
      { error: "You cannot delete your own admin account." },
      { status: 400 }
    );
  }

  const { data: targetProfile, error: targetErr } = await ctx.supabase
    .from("profiles")
    .select("id, role")
    .eq("id", targetId)
    .maybeSingle();

  if (targetErr || !targetProfile) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  if (targetProfile.role === "admin") {
    return NextResponse.json(
      { error: "Cannot delete an admin account." },
      { status: 403 }
    );
  }

  const { error: deleteErr } = await adminClient.auth.admin.deleteUser(targetId);
  if (deleteErr) {
    return NextResponse.json({ error: deleteErr.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
