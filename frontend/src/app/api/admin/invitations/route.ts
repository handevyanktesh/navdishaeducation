import { NextResponse, type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth/requireAdmin";
import { sendInvitationEmail } from "@/lib/admin/inviteEmail";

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

  return NextResponse.json({ invitation, emailSent, emailWarning }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const ctx = await requireAdminApi();
  if ("error" in ctx) {
    return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  }

  const body = (await request.json()) as { id?: string };
  const id = body.id?.trim() ?? "";
  if (!id) {
    return NextResponse.json({ error: "Invitation ID is required." }, { status: 400 });
  }

  const { data: inv, error: invErr } = await ctx.supabase
    .from("invitations")
    .select("id, email, role, accepted_at, schools(name)")
    .eq("id", id)
    .maybeSingle();

  if (invErr || !inv) {
    return NextResponse.json({ error: "Invitation not found." }, { status: 404 });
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

  return NextResponse.json({ success: true, emailSent, emailWarning });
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
    .select("id, email, accepted_at")
    .eq("id", id)
    .maybeSingle();

  if (findErr || !inv) {
    return NextResponse.json({ error: "Invitation not found." }, { status: 404 });
  }

  if (inv.accepted_at) {
    const { data: matchingProfile } = await ctx.supabase
      .from("profiles")
      .select("id")
      .ilike("email", inv.email)
      .maybeSingle();

    if (matchingProfile) {
      return NextResponse.json(
        { error: "Cannot revoke an invitation that has already been accepted by a user." },
        { status: 400 }
      );
    }
  }

  const { error } = await ctx.supabase.from("invitations").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
