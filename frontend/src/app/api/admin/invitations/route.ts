import { NextResponse, type NextRequest } from "next/server";
import { Resend } from "resend";
import { requireAdminApi } from "@/lib/auth/requireAdmin";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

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

  // Verify target school exists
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

  // Best-effort invite email via Resend (never fail the invitation if email fails)
  let emailSent = false;
  let emailWarning: string | undefined;
  const apiKey = process.env.RESEND_API_KEY?.trim();

  if (apiKey) {
    try {
      const resend = new Resend(apiKey);
      const fromEmail =
        process.env.ENQUIRY_FROM_EMAIL?.trim() || "NavDisha Education <onboarding@resend.dev>";
      const origin = request.nextUrl.origin;
      const signupUrl = `${origin}/signup`;
      const loginUrl = `${origin}/login`;

      const { error: sendError } = await resend.emails.send({
        from: fromEmail,
        to: email,
        subject: `You are invited to NavDisha Education (${school.name})`,
        html: `
          <div style="font-family: Arial, Helvetica, sans-serif; max-width: 560px; margin: 0 auto; color: #0f1f4b; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
            <div style="background: #0f1f4b; color: #ffffff; padding: 20px 24px;">
              <p style="margin: 0; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; color: #86efac;">NavDisha Education Portal</p>
              <h2 style="margin: 6px 0 0; font-size: 20px;">You&apos;re Invited as a ${escapeHtml(role.toUpperCase())}</h2>
            </div>
            <div style="padding: 24px; background: #ffffff; font-size: 14px; line-height: 1.6;">
              <p>Hello,</p>
              <p>You have been invited to join <strong>${escapeHtml(school.name)}</strong> on the <strong>NavDisha Education</strong> platform as a <strong>${escapeHtml(role)}</strong>.</p>
              <p>To activate your account automatically:</p>
              <ul>
                <li>Sign up using this exact email (<strong>${escapeHtml(email)}</strong>) and verify the 6-digit OTP code at <a href="${escapeHtml(signupUrl)}">${escapeHtml(signupUrl)}</a>, <strong>or</strong></li>
                <li>Continue with Google using this email at <a href="${escapeHtml(loginUrl)}">${escapeHtml(loginUrl)}</a>.</li>
              </ul>
              <p style="color: #64748b; font-size: 12px; margin-top: 20px;">NavDisha Education · Empowering Schools. Enriching Students.</p>
            </div>
          </div>
        `,
      });

      if (sendError) {
        emailWarning = sendError.message;
      } else {
        emailSent = true;
      }
    } catch (err) {
      emailWarning = err instanceof Error ? err.message : "Failed to send invite email";
    }
  } else {
    emailWarning = "RESEND_API_KEY not configured";
  }

  return NextResponse.json({ invitation, emailSent, emailWarning }, { status: 201 });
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

  const { error } = await ctx.supabase
    .from("invitations")
    .delete()
    .eq("id", id)
    .is("accepted_at", null);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
