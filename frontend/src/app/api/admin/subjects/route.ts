import { NextResponse, type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth/requireAdmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { recordAuditLog } from "@/lib/admin/auditLog";
import {
  isValidTitle,
  isValidUuid,
  mapPostgresError,
  parseDisplayOrder,
} from "@/lib/admin/contentValidation";

export async function GET(request: NextRequest) {
  const ctx = await requireAdminApi();
  if ("error" in ctx) {
    return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  }

  const courseId = request.nextUrl.searchParams.get("courseId")?.trim() ?? "";
  let query = ctx.supabase
    .from("subjects")
    .select("id, course_id, title, display_order, is_active, created_at, updated_at")
    .order("display_order", { ascending: true })
    .order("title", { ascending: true });

  if (courseId) {
    if (!isValidUuid(courseId)) {
      return NextResponse.json({ error: "Invalid course ID filter." }, { status: 400 });
    }
    query = query.eq("course_id", courseId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ subjects: data ?? [] });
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
    courseId?: string;
    title?: string;
    displayOrder?: unknown;
    isActive?: boolean;
  };

  const courseId = body.courseId?.trim() ?? "";
  if (!isValidUuid(courseId)) {
    return NextResponse.json({ error: "Valid course ID is required." }, { status: 400 });
  }

  const title = body.title?.trim() ?? "";
  if (!isValidTitle(title)) {
    return NextResponse.json(
      { error: "Subject title must be between 1 and 200 characters." },
      { status: 400 }
    );
  }

  const displayOrder = parseDisplayOrder(body.displayOrder, 0);
  if (displayOrder === null) {
    return NextResponse.json({ error: "Display order must be a valid integer." }, { status: 400 });
  }

  const isActive = body.isActive ?? true;

  const { data, error } = await adminClient
    .from("subjects")
    .insert({ course_id: courseId, title, display_order: displayOrder, is_active: isActive })
    .select("id, course_id, title, display_order, is_active, created_at, updated_at")
    .single();

  if (error) {
    const mapped = mapPostgresError(error, "Subject");
    return NextResponse.json({ error: mapped.error }, { status: mapped.status });
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "subject.create",
    targetType: "subject",
    targetId: data.id,
    details: { course_id: courseId, fields: ["course_id", "title", "display_order", "is_active"] },
  });

  return NextResponse.json({ subject: data, warning: audit.warning }, { status: 201 });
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
    title?: string;
    displayOrder?: unknown;
    isActive?: boolean;
  };

  const id = body.id?.trim() ?? "";
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Valid subject ID is required." }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  const changedFields: string[] = [];

  if (body.title !== undefined) {
    const title = body.title.trim();
    if (!isValidTitle(title)) {
      return NextResponse.json(
        { error: "Subject title must be between 1 and 200 characters." },
        { status: 400 }
      );
    }
    updates.title = title;
    changedFields.push("title");
  }

  if (body.displayOrder !== undefined) {
    const displayOrder = parseDisplayOrder(body.displayOrder);
    if (displayOrder === null) {
      return NextResponse.json({ error: "Display order must be a valid integer." }, { status: 400 });
    }
    updates.display_order = displayOrder;
    changedFields.push("display_order");
  }

  if (typeof body.isActive === "boolean") {
    updates.is_active = body.isActive;
    changedFields.push("is_active");
  }

  if (changedFields.length === 0) {
    return NextResponse.json({ error: "No valid fields provided to update." }, { status: 400 });
  }

  const { data, error } = await adminClient
    .from("subjects")
    .update(updates)
    .eq("id", id)
    .select("id, course_id, title, display_order, is_active, created_at, updated_at")
    .maybeSingle();

  if (error) {
    const mapped = mapPostgresError(error, "Subject");
    return NextResponse.json({ error: mapped.error }, { status: mapped.status });
  }

  if (!data) {
    return NextResponse.json({ error: "Subject not found." }, { status: 404 });
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "subject.edit",
    targetType: "subject",
    targetId: id,
    details: { fields: changedFields },
  });

  return NextResponse.json({ subject: data, warning: audit.warning });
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

  const body = (await request.json()) as { id?: string };
  const id = body.id?.trim() ?? "";
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Valid subject ID is required." }, { status: 400 });
  }

  const { error } = await adminClient.from("subjects").delete().eq("id", id);

  if (error) {
    const mapped = mapPostgresError(error, "Subject");
    return NextResponse.json({ error: mapped.error }, { status: mapped.status });
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "subject.delete",
    targetType: "subject",
    targetId: id,
  });

  return NextResponse.json({ success: true, warning: audit.warning });
}
