import { NextResponse, type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth/requireAdmin";
import { sendInvitationEmail } from "@/lib/admin/inviteEmail";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { recordAuditLog } from "@/lib/admin/auditLog";

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function GET() {
  const ctx = await requireAdminApi();
  if ("error" in ctx) {
    return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  }

  const [{ data: invitations, error: invErr }, { data: profiles, error: profErr }] =
    await Promise.all([
      ctx.supabase
        .from("invitations")
        .select("id, email, role, school_id, accepted_at, created_at, schools(name)")
        .order("created_at", { ascending: false }),
      ctx.supabase
        .from("profiles")
        .select("id, email, full_name, role, status, school_id, created_at, schools(name)")
        .order("created_at", { ascending: false }),
    ]);

  if (invErr || profErr) {
    return NextResponse.json(
      { error: invErr?.message || profErr?.message || "Failed to load users." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    invitations: invitations ?? [],
    users: profiles ?? [],
  });
}

export async function POST(request: NextRequest) {
  const ctx = await requireAdminApi();
  if ("error" in ctx) {
    return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  }

  const body = (await request.json()) as {
    email?: string;
    role?: string;
    schoolId?: string;
  };

  const email = body.email?.trim().toLowerCase() ?? "";
  const role = body.role?.trim().toLowerCase() ?? "";
  const schoolId = body.schoolId?.trim() ?? "";

  if (!email || !isValidEmail(email)) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }

  if (email === "navdishaeducation@gmail.com") {
    return NextResponse.json(
      { error: "Cannot invite the platform admin email (navdishaeducation@gmail.com)." },
      { status: 400 }
    );
  }

  if (role !== "teacher" && role !== "student") {
    return NextResponse.json(
      { error: "Role must be either teacher or student." },
      { status: 400 }
    );
  }

  if (!schoolId) {
    return NextResponse.json({ error: "Please select a school." }, { status: 400 });
  }

  const { data: school, error: schoolErr } = await ctx.supabase
    .from("schools")
    .select("id, name")
    .eq("id", schoolId)
    .maybeSingle();

  if (schoolErr || !school) {
    return NextResponse.json({ error: "Selected school was not found." }, { status: 404 });
  }

  const { data: invitation, error: insertErr } = await ctx.supabase
    .from("invitations")
    .insert({
      email,
      role,
      school_id: schoolId,
      invited_by: ctx.profile.id,
    })
    .select("id, email, role, school_id, accepted_at, created_at, schools(name)")
    .single();

  if (insertErr) {
    if (insertErr.code === "23505") {
      return NextResponse.json(
        { error: "A pending invitation already exists for this email." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: insertErr.message }, { status: 500 });
  }

  const { emailSent, emailWarning } = await sendInvitationEmail({
    email,
    role,
    schoolName: school.name,
    origin: request.nextUrl.origin,
  });

  const adminClient = createSupabaseAdminClient();
  let warning = emailWarning;
  if (adminClient) {
    const audit = await recordAuditLog(adminClient, {
      actorId: ctx.profile.id,
      action: "invitation.create",
      targetType: "invitation",
      targetId: invitation.id,
      details: { email, role, school_id: schoolId, school_name: school.name },
    });
    if (audit.warning) {
      warning = warning ? `${warning} ${audit.warning}` : audit.warning;
    }
  }

  return NextResponse.json(
    { invitation, emailSent, emailWarning: warning },
    { status: 201 }
  );
}

export async function PATCH(request: NextRequest) {
  const ctx = await requireAdminApi();
  if ("error" in ctx) {
    return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  }

  const body = (await request.json()) as {
    id?: string;
    action?: "resend" | "edit";
    role?: string;
    schoolId?: string;
  };
  const id = body.id?.trim() ?? "";
  const action = body.action ?? "resend";

  if (!id) {
    return NextResponse.json({ error: "Invitation ID is required." }, { status: 400 });
  }

  const { data: inv, error: invErr } = await ctx.supabase
    .from("invitations")
    .select("id, email, role, school_id, accepted_at, schools(name)")
    .eq("id", id)
    .maybeSingle();

  if (invErr || !inv) {
    return NextResponse.json({ error: "Invitation not found." }, { status: 404 });
  }

  const adminClient = createSupabaseAdminClient();

  if (action === "edit") {
    if (inv.accepted_at) {
      return NextResponse.json(
        { error: "Only pending invitations can be edited." },
        { status: 400 }
      );
    }

    const nextRole = body.role?.trim().toLowerCase() ?? "";
    const nextSchoolId = body.schoolId?.trim() ?? "";

    if (nextRole !== "teacher" && nextRole !== "student") {
      return NextResponse.json(
        { error: "Role must be either teacher or student." },
        { status: 400 }
      );
    }

    if (!nextSchoolId) {
      return NextResponse.json({ error: "Please select a school." }, { status: 400 });
    }

    const { data: school, error: schoolErr } = await ctx.supabase
      .from("schools")
      .select("id, name")
      .eq("id", nextSchoolId)
      .maybeSingle();

    if (schoolErr || !school) {
      return NextResponse.json({ error: "Selected school not found." }, { status: 404 });
    }

    const { data: updated, error: updateErr } = await ctx.supabase
      .from("invitations")
      .update({ role: nextRole, school_id: nextSchoolId })
      .eq("id", id)
      .select("id, email, role, school_id, accepted_at, created_at, schools(name)")
      .single();

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    let warning: string | undefined;
    if (adminClient) {
      const audit = await recordAuditLog(adminClient, {
        actorId: ctx.profile.id,
        action: "invitation.edit",
        targetType: "invitation",
        targetId: id,
        details: {
          email: inv.email,
          role: nextRole,
          school_id: nextSchoolId,
          school_name: school.name,
        },
      });
      warning = audit.warning;
    }

    return NextResponse.json({ invitation: updated, warning });
  }

  const { data: existingProfile } = await ctx.supabase
    .from("profiles")
    .select("id")
    .ilike("email", inv.email)
    .maybeSingle();

  if (inv.accepted_at && existingProfile) {
    return NextResponse.json(
      { error: "Cannot resend an invitation that has already been accepted." },
      { status: 400 }
    );
  }

  const schoolRel = inv.schools as { name: string } | { name: string }[] | null;
  const schoolName = Array.isArray(schoolRel)
    ? (schoolRel[0]?.name ?? "NavDisha Partner School")
    : (schoolRel?.name ?? "NavDisha Partner School");

  const { emailSent, emailWarning } = await sendInvitationEmail({
    email: inv.email,
    role: inv.role,
    schoolName,
    origin: request.nextUrl.origin,
  });

  let warning = emailWarning;
  if (adminClient) {
    const audit = await recordAuditLog(adminClient, {
      actorId: ctx.profile.id,
      action: "invitation.resend",
      targetType: "invitation",
      targetId: id,
      details: { email: inv.email, role: inv.role, email_sent: emailSent },
    });
    if (audit.warning) {
      warning = warning ? `${warning} ${audit.warning}` : audit.warning;
    }
  }

  return NextResponse.json({ success: true, emailSent, emailWarning: warning });
}

export async function DELETE(request: NextRequest) {
  const ctx = await requireAdminApi();
  if ("error" in ctx) {
    return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  }

  const id = request.nextUrl.searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "Invitation ID is required." }, { status: 400 });
  }

  const { data: inv, error: findErr } = await ctx.supabase
    .from("invitations")
    .select("id, email, role, school_id, accepted_at")
    .eq("id", id)
    .maybeSingle();

  if (findErr || !inv) {
    return NextResponse.json({ error: "Invitation not found." }, { status: 404 });
  }

  const { error } = await ctx.supabase.from("invitations").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const adminClient = createSupabaseAdminClient();
  let warning: string | undefined;
  if (adminClient) {
    const audit = await recordAuditLog(adminClient, {
      actorId: ctx.profile.id,
      action: "invitation.delete",
      targetType: "invitation",
      targetId: id,
      details: {
        email: inv.email,
        role: inv.role,
        school_id: inv.school_id,
        was_accepted: Boolean(inv.accepted_at),
      },
    });
    warning = audit.warning;
  }

  return NextResponse.json({ success: true, warning });
}
