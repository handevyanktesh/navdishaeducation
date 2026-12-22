import { NextResponse, type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth/requireAdmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { recordAuditLog } from "@/lib/admin/auditLog";

const ALLOWED_STATUSES = new Set(["new", "contacted", "closed"]);

export async function GET() {
  const ctx = await requireAdminApi();
  if ("error" in ctx) {
    return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  }

  const { data, error } = await ctx.supabase
    .from("enquiries")
    .select(
      "id, name, role, school_name, city, email, phone, enquiry_type, grades, student_count, message, status, email_sent, created_at"
    )
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ enquiries: data ?? [] });
}

export async function PATCH(request: NextRequest) {
  const ctx = await requireAdminApi();
  if ("error" in ctx) {
    return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  }

  const adminClient = createSupabaseAdminClient();
  if (!adminClient) {
    return NextResponse.json({ error: "Server admin client unavailable." }, { status: 503 });
  }

  const body = (await request.json()) as { id?: string; status?: string };
  const id = body.id?.trim() ?? "";
  const status = body.status?.trim() ?? "";

  if (!id) {
    return NextResponse.json({ error: "Enquiry ID is required." }, { status: 400 });
  }

  if (!ALLOWED_STATUSES.has(status)) {
    return NextResponse.json(
      { error: "Status must be one of: new, contacted, closed." },
      { status: 400 }
    );
  }

  // Only update status — never allow editing any other field.
  const { data, error } = await adminClient
    .from("enquiries")
    .update({ status })
    .eq("id", id)
    .select("id, status")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "enquiry.status_change",
    targetType: "enquiry",
    targetId: id,
    details: { status },
  });

  return NextResponse.json({ enquiry: data, warning: audit.warning });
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

  let bodyId = "";
  try {
    const body = (await request.json()) as { id?: string };
    bodyId = body.id?.trim() ?? "";
  } catch {
    bodyId = "";
  }

  const id = (bodyId || request.nextUrl.searchParams.get("id") || "").trim();
  if (!id) {
    return NextResponse.json({ error: "Enquiry ID is required." }, { status: 400 });
  }

  const { data: enquiry, error: findErr } = await adminClient
    .from("enquiries")
    .select("id, school_name, email, status")
    .eq("id", id)
    .maybeSingle();

  if (findErr || !enquiry) {
    return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
  }

  const { error: delErr } = await adminClient.from("enquiries").delete().eq("id", id);
  if (delErr) {
    return NextResponse.json({ error: delErr.message }, { status: 500 });
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "enquiry.delete",
    targetType: "enquiry",
    targetId: id,
    details: {
      school_name: enquiry.school_name,
      email: enquiry.email,
      status: enquiry.status,
    },
  });

  return NextResponse.json({ success: true, warning: audit.warning });
}
