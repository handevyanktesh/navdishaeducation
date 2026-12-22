import { NextResponse, type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth/requireAdmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { recordAuditLog } from "@/lib/admin/auditLog";

type UserAction =
  | "approve"
  | "reject"
  | "edit"
  | "suspend"
  | "reactivate"
  | "change_role";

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
    fullName?: string;
    role?: string;
    schoolId?: string;
  };

  const targetId = body.id?.trim() ?? "";
  const action = body.action;
  const fullName = body.fullName?.trim();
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
    .select("id, email, full_name, role, status, school_id")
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
        status: "rejected",
        school_id: null,
      })
      .eq("id", targetId)
      .select("id, email, full_name, role, status, school_id, created_at, schools(name)")
      .single();

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    const audit = await recordAuditLog(adminClient, {
      actorId: ctx.profile.id,
      action: "user.reject",
      targetType: "user",
      targetId,
      details: {
        email: targetProfile.email,
        previous_role: targetProfile.role,
        previous_status: targetProfile.status,
      },
    });

    return NextResponse.json({ user: updated, warning: audit.warning });
  }

  if (action === "suspend") {
    const { data: updated, error: updateErr } = await adminClient
      .from("profiles")
      .update({ status: "suspended" })
      .eq("id", targetId)
      .select("id, email, full_name, role, status, school_id, created_at, schools(name)")
      .single();

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    const audit = await recordAuditLog(adminClient, {
      actorId: ctx.profile.id,
      action: "user.suspend",
      targetType: "user",
      targetId,
      details: {
        email: targetProfile.email,
        role: targetProfile.role,
        previous_status: targetProfile.status,
      },
    });

    return NextResponse.json({ user: updated, warning: audit.warning });
  }

  if (action === "reactivate") {
    if (targetProfile.role !== "teacher" && targetProfile.role !== "student") {
      return NextResponse.json(
        { error: "Assign a role (teacher or student) and school via Edit or Approve first." },
        { status: 400 }
      );
    }

    if (!targetProfile.school_id) {
      return NextResponse.json(
        { error: "User must be assigned to a school before reactivation." },
        { status: 400 }
      );
    }

    const { data: updated, error: updateErr } = await adminClient
      .from("profiles")
      .update({ status: "active" })
      .eq("id", targetId)
      .select("id, email, full_name, role, status, school_id, created_at, schools(name)")
      .single();

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    const audit = await recordAuditLog(adminClient, {
      actorId: ctx.profile.id,
      action: "user.reactivate",
      targetType: "user",
      targetId,
      details: {
        email: targetProfile.email,
        role: targetProfile.role,
        previous_status: targetProfile.status,
      },
    });

    return NextResponse.json({ user: updated, warning: audit.warning });
  }

  if (action === "edit") {
    if (!fullName) {
      return NextResponse.json({ error: "Full name is required." }, { status: 400 });
    }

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
      .select("id, name")
      .eq("id", effectiveSchoolId)
      .maybeSingle();

    if (schoolErr || !school) {
      return NextResponse.json({ error: "Selected school not found." }, { status: 404 });
    }

    const { data: updated, error: updateErr } = await adminClient
      .from("profiles")
      .update({
        full_name: fullName,
        role,
        school_id: effectiveSchoolId,
      })
      .eq("id", targetId)
      .select("id, email, full_name, role, status, school_id, created_at, schools(name)")
      .single();

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    const audit = await recordAuditLog(adminClient, {
      actorId: ctx.profile.id,
      action: "user.edit",
      targetType: "user",
      targetId,
      details: {
        email: targetProfile.email,
        full_name: fullName,
        role,
        school_id: effectiveSchoolId,
        school_name: school.name,
      },
    });

    return NextResponse.json({ user: updated, warning: audit.warning });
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
      .select("id, name")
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

    const audit = await recordAuditLog(adminClient, {
      actorId: ctx.profile.id,
      action: action === "approve" ? "user.approve" : "user.change_role",
      targetType: "user",
      targetId,
      details: {
        email: targetProfile.email,
        role,
        school_id: effectiveSchoolId,
        school_name: school.name,
      },
    });

    return NextResponse.json({ user: updated, warning: audit.warning });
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

  let body: { id?: string; confirmEmail?: string } = {};
  try {
    body = (await request.json()) as { id?: string; confirmEmail?: string };
  } catch {
    body = {};
  }

  const targetId = (body.id ?? request.nextUrl.searchParams.get("id") ?? "").trim();
  const confirmEmail = (body.confirmEmail ?? "").trim().toLowerCase();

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
    .select("id, email, full_name, role, status, school_id")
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

  if (!confirmEmail || confirmEmail !== targetProfile.email.trim().toLowerCase()) {
    return NextResponse.json(
      { error: "Confirmation email does not match the target user's email." },
      { status: 400 }
    );
  }

  const deletedSnapshot = {
    email: targetProfile.email,
    full_name: targetProfile.full_name,
    role: targetProfile.role,
    status: targetProfile.status,
    school_id: targetProfile.school_id,
  };

  const { error: deleteErr } = await adminClient.auth.admin.deleteUser(targetId);
  if (deleteErr) {
    return NextResponse.json({ error: deleteErr.message }, { status: 500 });
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "user.delete",
    targetType: "user",
    targetId,
    details: deletedSnapshot,
  });

  return NextResponse.json({ success: true, warning: audit.warning });
}
