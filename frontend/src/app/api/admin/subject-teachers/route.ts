import { NextResponse, type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth/requireAdmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { recordAuditLog } from "@/lib/admin/auditLog";
import { isValidUuid, mapPostgresError } from "@/lib/admin/contentValidation";

const ASSIGNMENT_SELECT =
  "id, teacher_id, subject_id, created_at, profiles!subject_teachers_teacher_id_fkey(id, full_name, email), subjects(id, title, course_id, courses(id, title, kind, grade))";

export async function GET() {
  const ctx = await requireAdminApi();
  if ("error" in ctx) {
    return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  }

  const { data, error } = await ctx.supabase
    .from("subject_teachers")
    .select(ASSIGNMENT_SELECT)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ assignments: data ?? [] });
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
    teacherId?: string;
    subjectId?: string;
  };

  const teacherId = body.teacherId?.trim() ?? "";
  const subjectId = body.subjectId?.trim() ?? "";

  if (!isValidUuid(teacherId) || !isValidUuid(subjectId)) {
    return NextResponse.json(
      { error: "Valid teacher ID and subject ID are required." },
      { status: 400 }
    );
  }

  // Verify target user is an active teacher
  const { data: teacher, error: teacherErr } = await ctx.supabase
    .from("profiles")
    .select("id")
    .eq("id", teacherId)
    .eq("role", "teacher")
    .eq("status", "active")
    .maybeSingle();

  if (teacherErr || !teacher) {
    return NextResponse.json(
      { error: "Only active teacher accounts can be assigned to subjects." },
      { status: 400 }
    );
  }

  const { data, error } = await adminClient
    .from("subject_teachers")
    .insert({
      teacher_id: teacherId,
      subject_id: subjectId,
      assigned_by: ctx.profile.id,
    })
    .select(ASSIGNMENT_SELECT)
    .single();

  if (error) {
    const mapped = mapPostgresError(error, "Teacher assignment");
    return NextResponse.json({ error: mapped.error }, { status: mapped.status });
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "subject_teacher.assign",
    targetType: "subject_teacher",
    targetId: data.id,
    details: { teacher_id: teacherId, subject_id: subjectId },
  });

  return NextResponse.json({ assignment: data, warning: audit.warning }, { status: 201 });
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
    return NextResponse.json({ error: "Valid assignment ID is required." }, { status: 400 });
  }

  const { error } = await adminClient.from("subject_teachers").delete().eq("id", id);

  if (error) {
    const mapped = mapPostgresError(error, "Teacher assignment");
    return NextResponse.json({ error: mapped.error }, { status: mapped.status });
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "subject_teacher.remove",
    targetType: "subject_teacher",
    targetId: id,
  });

  return NextResponse.json({ success: true, warning: audit.warning });
}
