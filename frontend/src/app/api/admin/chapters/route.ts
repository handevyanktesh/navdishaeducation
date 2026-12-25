import { NextResponse, type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth/requireAdmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { recordAuditLog } from "@/lib/admin/auditLog";
import {
  isValidDescription,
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

  const subjectId = request.nextUrl.searchParams.get("subjectId")?.trim() ?? "";
  let query = ctx.supabase
    .from("chapters")
    .select("id, subject_id, title, description, display_order, is_active, created_at, updated_at")
    .order("display_order", { ascending: true })
    .order("title", { ascending: true });

  if (subjectId) {
    if (!isValidUuid(subjectId)) {
      return NextResponse.json({ error: "Invalid subject ID filter." }, { status: 400 });
    }
    query = query.eq("subject_id", subjectId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ chapters: data ?? [] });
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
    subjectId?: string;
    title?: string;
    description?: string;
    displayOrder?: unknown;
    isActive?: boolean;
  };

  const subjectId = body.subjectId?.trim() ?? "";
  if (!isValidUuid(subjectId)) {
    return NextResponse.json({ error: "Valid subject ID is required." }, { status: 400 });
  }

  const title = body.title?.trim() ?? "";
  if (!isValidTitle(title)) {
    return NextResponse.json(
      { error: "Chapter title must be between 1 and 200 characters." },
      { status: 400 }
    );
  }

  const description = (body.description ?? "").trim();
  if (!isValidDescription(description)) {
    return NextResponse.json(
      { error: "Chapter description must be 4000 characters or fewer." },
      { status: 400 }
    );
  }

  const displayOrder = parseDisplayOrder(body.displayOrder, 0);
  if (displayOrder === null) {
    return NextResponse.json({ error: "Display order must be a valid integer." }, { status: 400 });
  }

  const isActive = body.isActive ?? true;

  const { data, error } = await adminClient
    .from("chapters")
    .insert({
      subject_id: subjectId,
      title,
      description,
      display_order: displayOrder,
      is_active: isActive,
    })
    .select("id, subject_id, title, description, display_order, is_active, created_at, updated_at")
    .single();

  if (error) {
    const mapped = mapPostgresError(error, "Chapter");
    return NextResponse.json({ error: mapped.error }, { status: mapped.status });
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "chapter.create",
    targetType: "chapter",
    targetId: data.id,
    details: {
      subject_id: subjectId,
      fields: ["subject_id", "title", "description", "display_order", "is_active"],
    },
  });

  return NextResponse.json({ chapter: data, warning: audit.warning }, { status: 201 });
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
    description?: string;
    displayOrder?: unknown;
    isActive?: boolean;
  };

  const id = body.id?.trim() ?? "";
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Valid chapter ID is required." }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  const changedFields: string[] = [];

  if (body.title !== undefined) {
    const title = body.title.trim();
    if (!isValidTitle(title)) {
      return NextResponse.json(
        { error: "Chapter title must be between 1 and 200 characters." },
        { status: 400 }
      );
    }
    updates.title = title;
    changedFields.push("title");
  }

  if (body.description !== undefined) {
    const description = body.description.trim();
    if (!isValidDescription(description)) {
      return NextResponse.json(
        { error: "Chapter description must be 4000 characters or fewer." },
        { status: 400 }
      );
    }
    updates.description = description;
    changedFields.push("description");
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
    .from("chapters")
    .update(updates)
    .eq("id", id)
    .select("id, subject_id, title, description, display_order, is_active, created_at, updated_at")
    .maybeSingle();

  if (error) {
    const mapped = mapPostgresError(error, "Chapter");
    return NextResponse.json({ error: mapped.error }, { status: mapped.status });
  }

  if (!data) {
    return NextResponse.json({ error: "Chapter not found." }, { status: 404 });
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "chapter.edit",
    targetType: "chapter",
    targetId: id,
    details: { fields: changedFields },
  });

  return NextResponse.json({ chapter: data, warning: audit.warning });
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
    return NextResponse.json({ error: "Valid chapter ID is required." }, { status: 400 });
  }

  const { error } = await adminClient.from("chapters").delete().eq("id", id);

  if (error) {
    const mapped = mapPostgresError(error, "Chapter");
    return NextResponse.json({ error: mapped.error }, { status: mapped.status });
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "chapter.delete",
    targetType: "chapter",
    targetId: id,
  });

  return NextResponse.json({ success: true, warning: audit.warning });
}
