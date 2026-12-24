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
  parseGrade,
} from "@/lib/admin/contentValidation";

export async function GET() {
  const ctx = await requireAdminApi();
  if ("error" in ctx) {
    return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  }

  const { data, error } = await ctx.supabase
    .from("courses")
    .select(
      "id, board_id, grade, kind, title, description, is_active, display_order, created_at, updated_at, boards(name)"
    )
    .order("display_order", { ascending: true })
    .order("title", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ courses: data ?? [] });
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
    title?: string;
    description?: string;
    kind?: string;
    boardId?: string | null;
    grade?: unknown;
    displayOrder?: unknown;
    isActive?: boolean;
  };

  const title = body.title?.trim() ?? "";
  if (!isValidTitle(title)) {
    return NextResponse.json(
      { error: "Course title must be between 1 and 200 characters." },
      { status: 400 }
    );
  }

  const description = (body.description ?? "").trim();
  if (!isValidDescription(description)) {
    return NextResponse.json(
      { error: "Course description must be 4000 characters or fewer." },
      { status: 400 }
    );
  }

  const kind = body.kind === "foundation" ? "foundation" : body.kind === "board" ? "board" : null;
  if (!kind) {
    return NextResponse.json({ error: "Course kind must be 'board' or 'foundation'." }, { status: 400 });
  }

  const boardId = body.boardId?.trim() || null;
  if (boardId !== null && !isValidUuid(boardId)) {
    return NextResponse.json({ error: "Invalid board ID." }, { status: 400 });
  }

  const grade = parseGrade(body.grade);
  if (grade === "invalid") {
    return NextResponse.json({ error: "Grade must be an integer between 5 and 12." }, { status: 400 });
  }

  if (kind === "board" && (!boardId || grade === null)) {
    return NextResponse.json(
      { error: "Board courses require both a board and a grade (5 to 12)." },
      { status: 400 }
    );
  }

  const displayOrder = parseDisplayOrder(body.displayOrder, 0);
  if (displayOrder === null) {
    return NextResponse.json({ error: "Display order must be a valid integer." }, { status: 400 });
  }

  const isActive = body.isActive ?? true;

  const { data, error } = await adminClient
    .from("courses")
    .insert({
      title,
      description,
      kind,
      board_id: boardId,
      grade,
      display_order: displayOrder,
      is_active: isActive,
    })
    .select(
      "id, board_id, grade, kind, title, description, is_active, display_order, created_at, updated_at, boards(name)"
    )
    .single();

  if (error) {
    const mapped = mapPostgresError(error, "Course");
    return NextResponse.json({ error: mapped.error }, { status: mapped.status });
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "course.create",
    targetType: "course",
    targetId: data.id,
    details: { fields: ["title", "description", "kind", "board_id", "grade", "display_order", "is_active"] },
  });

  return NextResponse.json({ course: data, warning: audit.warning }, { status: 201 });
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
    kind?: string;
    boardId?: string | null;
    grade?: unknown;
    displayOrder?: unknown;
    isActive?: boolean;
  };

  const id = body.id?.trim() ?? "";
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Valid course ID is required." }, { status: 400 });
  }

  const { data: existing, error: fetchErr } = await ctx.supabase
    .from("courses")
    .select("id, kind, board_id, grade")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr || !existing) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }

  const updates: Record<string, unknown> = {};
  const changedFields: string[] = [];

  if (body.title !== undefined) {
    const title = body.title.trim();
    if (!isValidTitle(title)) {
      return NextResponse.json(
        { error: "Course title must be between 1 and 200 characters." },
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
        { error: "Course description must be 4000 characters or fewer." },
        { status: 400 }
      );
    }
    updates.description = description;
    changedFields.push("description");
  }

  let nextKind = existing.kind as "board" | "foundation";
  if (body.kind !== undefined) {
    if (body.kind !== "board" && body.kind !== "foundation") {
      return NextResponse.json({ error: "Course kind must be 'board' or 'foundation'." }, { status: 400 });
    }
    nextKind = body.kind;
    updates.kind = nextKind;
    changedFields.push("kind");
  }

  let nextBoardId = existing.board_id as string | null;
  if (body.boardId !== undefined) {
    const boardId = body.boardId?.trim() || null;
    if (boardId !== null && !isValidUuid(boardId)) {
      return NextResponse.json({ error: "Invalid board ID." }, { status: 400 });
    }
    nextBoardId = boardId;
    updates.board_id = boardId;
    changedFields.push("board_id");
  }

  let nextGrade = existing.grade as number | null;
  if (body.grade !== undefined) {
    const grade = parseGrade(body.grade);
    if (grade === "invalid") {
      return NextResponse.json({ error: "Grade must be an integer between 5 and 12." }, { status: 400 });
    }
    nextGrade = grade;
    updates.grade = grade;
    changedFields.push("grade");
  }

  if (nextKind === "board" && (!nextBoardId || nextGrade === null)) {
    return NextResponse.json(
      { error: "Board courses require both a board and a grade (5 to 12)." },
      { status: 400 }
    );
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
    .from("courses")
    .update(updates)
    .eq("id", id)
    .select(
      "id, board_id, grade, kind, title, description, is_active, display_order, created_at, updated_at, boards(name)"
    )
    .maybeSingle();

  if (error) {
    const mapped = mapPostgresError(error, "Course");
    return NextResponse.json({ error: mapped.error }, { status: mapped.status });
  }

  if (!data) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "course.edit",
    targetType: "course",
    targetId: id,
    details: { fields: changedFields },
  });

  return NextResponse.json({ course: data, warning: audit.warning });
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
    return NextResponse.json({ error: "Valid course ID is required." }, { status: 400 });
  }

  const { error } = await adminClient.from("courses").delete().eq("id", id);

  if (error) {
    const mapped = mapPostgresError(error, "Course");
    return NextResponse.json({ error: mapped.error }, { status: mapped.status });
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "course.delete",
    targetType: "course",
    targetId: id,
  });

  return NextResponse.json({ success: true, warning: audit.warning });
}
