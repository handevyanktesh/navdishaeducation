import { NextResponse, type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth/requireAdmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { recordAuditLog } from "@/lib/admin/auditLog";
import {
  isValidUuid,
  mapPostgresError,
  parseIstDateTimeToUtcIso,
} from "@/lib/admin/contentValidation";

const ENROLMENT_SELECT =
  "id, student_id, course_id, is_active, starts_at, ends_at, created_at, updated_at, profiles!course_enrolments_student_id_fkey(id, full_name, email, school_id, schools(name)), courses(id, title, kind, grade)";

export async function GET() {
  const ctx = await requireAdminApi();
  if ("error" in ctx) {
    return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  }

  const { data, error } = await ctx.supabase
    .from("course_enrolments")
    .select(ENROLMENT_SELECT)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ enrolments: data ?? [] });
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
    studentIds?: unknown;
    startsAt?: unknown;
    endsAt?: unknown;
  };

  const courseId = body.courseId?.trim() ?? "";
  if (!isValidUuid(courseId)) {
    return NextResponse.json({ error: "Valid course ID is required." }, { status: 400 });
  }

  if (!Array.isArray(body.studentIds) || body.studentIds.length === 0) {
    return NextResponse.json({ error: "Select at least one active student." }, { status: 400 });
  }

  const studentIds = Array.from(
    new Set(
      body.studentIds
        .filter((item): item is string => typeof item === "string")
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );

  if (studentIds.length === 0 || studentIds.some((id) => !isValidUuid(id))) {
    return NextResponse.json({ error: "Invalid student ID in selection." }, { status: 400 });
  }

  const startsAt = parseIstDateTimeToUtcIso(body.startsAt);
  const endsAt = parseIstDateTimeToUtcIso(body.endsAt);

  if (startsAt === "invalid" || endsAt === "invalid") {
    return NextResponse.json({ error: "Invalid start or end date." }, { status: 400 });
  }

  if (startsAt && endsAt && new Date(endsAt) < new Date(startsAt)) {
    return NextResponse.json(
      { error: "End date must be on or after start date." },
      { status: 400 }
    );
  }

  // Verify all selected users are active students
  const { data: activeStudents, error: studentErr } = await ctx.supabase
    .from("profiles")
    .select("id")
    .in("id", studentIds)
    .eq("role", "student")
    .eq("status", "active");

  if (studentErr) {
    return NextResponse.json({ error: studentErr.message }, { status: 500 });
  }

  if ((activeStudents?.length ?? 0) !== studentIds.length) {
    return NextResponse.json(
      { error: "Only active student accounts can be enrolled." },
      { status: 400 }
    );
  }

  const { data: existingRows, error: existingErr } = await ctx.supabase
    .from("course_enrolments")
    .select("student_id")
    .eq("course_id", courseId)
    .in("student_id", studentIds);

  if (existingErr) {
    return NextResponse.json({ error: existingErr.message }, { status: 500 });
  }

  const alreadySet = new Set((existingRows ?? []).map((r) => r.student_id));
  const toInsert = studentIds.filter((id) => !alreadySet.has(id));
  const skippedCount = studentIds.length - toInsert.length;

  let insertedRows: unknown[] = [];
  if (toInsert.length > 0) {
    const payload = toInsert.map((studentId) => ({
      student_id: studentId,
      course_id: courseId,
      is_active: true,
      starts_at: startsAt,
      ends_at: endsAt,
      enrolled_by: ctx.profile.id,
    }));

    const { data: inserted, error: insertErr } = await adminClient
      .from("course_enrolments")
      .insert(payload)
      .select(ENROLMENT_SELECT);

    if (insertErr) {
      const mapped = mapPostgresError(insertErr, "Enrolment");
      return NextResponse.json({ error: mapped.error }, { status: mapped.status });
    }
    insertedRows = inserted ?? [];
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "enrolment.bulk_create",
    targetType: "enrolment",
    targetId: courseId,
    details: {
      course_id: courseId,
      enrolled_count: insertedRows.length,
      skipped_count: skippedCount,
      student_ids: toInsert,
    },
  });

  return NextResponse.json(
    {
      enrolledCount: insertedRows.length,
      skippedCount,
      enrolments: insertedRows,
      message: `${insertedRows.length} enrolled, ${skippedCount} already enrolled`,
      warning: audit.warning,
    },
    { status: insertedRows.length > 0 ? 201 : 200 }
  );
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
    isActive?: boolean;
    startsAt?: unknown;
    endsAt?: unknown;
  };

  const id = body.id?.trim() ?? "";
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Valid enrolment ID is required." }, { status: 400 });
  }

  const { data: existing, error: fetchErr } = await ctx.supabase
    .from("course_enrolments")
    .select("id, starts_at, ends_at")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr || !existing) {
    return NextResponse.json({ error: "Enrolment not found." }, { status: 404 });
  }

  const updates: Record<string, unknown> = {};
  const changedFields: string[] = [];

  if (typeof body.isActive === "boolean") {
    updates.is_active = body.isActive;
    changedFields.push("is_active");
  }

  let nextStartsAt = existing.starts_at as string | null;
  if (body.startsAt !== undefined) {
    const parsed = parseIstDateTimeToUtcIso(body.startsAt);
    if (parsed === "invalid") {
      return NextResponse.json({ error: "Invalid start date." }, { status: 400 });
    }
    nextStartsAt = parsed;
    updates.starts_at = parsed;
    changedFields.push("starts_at");
  }

  let nextEndsAt = existing.ends_at as string | null;
  if (body.endsAt !== undefined) {
    const parsed = parseIstDateTimeToUtcIso(body.endsAt);
    if (parsed === "invalid") {
      return NextResponse.json({ error: "Invalid end date." }, { status: 400 });
    }
    nextEndsAt = parsed;
    updates.ends_at = parsed;
    changedFields.push("ends_at");
  }

  if (nextStartsAt && nextEndsAt && new Date(nextEndsAt) < new Date(nextStartsAt)) {
    return NextResponse.json(
      { error: "End date must be on or after start date." },
      { status: 400 }
    );
  }

  if (changedFields.length === 0) {
    return NextResponse.json({ error: "No valid fields provided to update." }, { status: 400 });
  }

  const { data, error } = await adminClient
    .from("course_enrolments")
    .update(updates)
    .eq("id", id)
    .select(ENROLMENT_SELECT)
    .maybeSingle();

  if (error) {
    const mapped = mapPostgresError(error, "Enrolment");
    return NextResponse.json({ error: mapped.error }, { status: mapped.status });
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "enrolment.edit",
    targetType: "enrolment",
    targetId: id,
    details: { fields: changedFields },
  });

  return NextResponse.json({ enrolment: data, warning: audit.warning });
}
