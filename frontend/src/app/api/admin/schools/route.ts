import { NextResponse, type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth/requireAdmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { recordAuditLog } from "@/lib/admin/auditLog";

export async function GET() {
  const ctx = await requireAdminApi();
  if ("error" in ctx) {
    return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  }

  const { data, error } = await ctx.supabase
    .from("schools")
    .select("id, name, city, board, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ schools: data ?? [] });
}

export async function POST(request: NextRequest) {
  const ctx = await requireAdminApi();
  if ("error" in ctx) {
    return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  }

  const adminClient = createSupabaseAdminClient();
  if (!adminClient) {
    return NextResponse.json({ error: "Server admin client unavailable." }, { status: 503 });
  }

  const body = (await request.json()) as {
    name?: string;
    city?: string;
    board?: string;
  };

  const name = body.name?.trim() ?? "";
  const city = body.city?.trim() || null;
  const board = body.board?.trim() || null;

  if (!name) {
    return NextResponse.json({ error: "School name is required." }, { status: 400 });
  }

  const { data, error } = await adminClient
    .from("schools")
    .insert({ name, city, board })
    .select("id, name, city, board, created_at")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "school.create",
    targetType: "school",
    targetId: data.id,
    details: { name, city, board },
  });

  return NextResponse.json({ school: data, warning: audit.warning }, { status: 201 });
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

  const body = (await request.json()) as {
    id?: string;
    name?: string;
    city?: string;
    board?: string;
  };

  const id = body.id?.trim() ?? "";
  const name = body.name?.trim() ?? "";
  const city = body.city?.trim() || null;
  const board = body.board?.trim() || null;

  if (!id) {
    return NextResponse.json({ error: "School ID is required." }, { status: 400 });
  }

  if (!name) {
    return NextResponse.json({ error: "School name is required." }, { status: 400 });
  }

  const { data, error } = await adminClient
    .from("schools")
    .update({ name, city, board })
    .eq("id", id)
    .select("id, name, city, board, created_at")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ error: "School not found." }, { status: 404 });
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "school.edit",
    targetType: "school",
    targetId: id,
    details: { name, city, board },
  });

  return NextResponse.json({ school: data, warning: audit.warning });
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
    return NextResponse.json({ error: "School ID is required." }, { status: 400 });
  }

  const { data: school, error: schoolErr } = await adminClient
    .from("schools")
    .select("id, name, city, board")
    .eq("id", id)
    .maybeSingle();

  if (schoolErr || !school) {
    return NextResponse.json({ error: "School not found." }, { status: 404 });
  }

  const [profilesCountRes, invitesCountRes] = await Promise.all([
    adminClient
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("school_id", id),
    adminClient
      .from("invitations")
      .select("id", { count: "exact", head: true })
      .eq("school_id", id),
  ]);

  const userCount = profilesCountRes.count ?? 0;
  const inviteCount = invitesCountRes.count ?? 0;

  if (userCount > 0 || inviteCount > 0) {
    const blockers: string[] = [];
    if (userCount > 0) blockers.push(`${userCount} user(s)`);
    if (inviteCount > 0) blockers.push(`${inviteCount} invitation(s)`);
    return NextResponse.json(
      {
        error: `Cannot delete "${school.name}" because ${blockers.join(" and ")} still reference it.`,
      },
      { status: 409 }
    );
  }

  const { error: delErr } = await adminClient.from("schools").delete().eq("id", id);
  if (delErr) {
    return NextResponse.json({ error: delErr.message }, { status: 409 });
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "school.delete",
    targetType: "school",
    targetId: id,
    details: { name: school.name, city: school.city, board: school.board },
  });

  return NextResponse.json({ success: true, warning: audit.warning });
}
