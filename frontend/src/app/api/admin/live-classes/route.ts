import { NextResponse, type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth/requireAdmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { recordAuditLog } from "@/lib/admin/auditLog";
import {
  isValidDescription,
  isValidHttpsUrl,
  isValidTitle,
  isValidUuid,
  mapPostgresError,
  parseIstDateTimeToUtcIso,
} from "@/lib/admin/contentValidation";

const LIVE_CLASS_SELECT =
  "id, course_id, subject_id, chapter_id, teacher_id, teacher_name, title, description, starts_at, duration_minutes, status, created_at, updated_at, courses(id, title), subjects(id, title), chapters(id, title), live_class_links(live_class_id, meeting_url)";

const ALLOWED_STATUSES = new Set(["scheduled", "completed", "cancelled"]);

function parseDuration(value: unknown): number | null {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(num) || num < 5 || num > 480) {
    return null;
  }
  return num;
}

export async function GET() {
  const ctx = await requireAdminApi();
  if ("error" in ctx) {
    return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  }

  const { data, error } = await ctx.supabase
    .from("live_classes")
    .select(LIVE_CLASS_SELECT)
    .order("starts_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ liveClasses: data ?? [] });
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
    subjectId?: string;
    chapterId?: string | null;
    teacherId?: string;
    title?: string;
    description?: string;
    startsAt?: unknown;
    durationMinutes?: unknown;
    meetingUrl?: string;
  };

  const courseId = body.courseId?.trim() ?? "";
  const subjectId = body.subjectId?.trim() ?? "";
  const chapterId = body.chapterId?.trim() || null;
  const teacherId = body.teacherId?.trim() ?? "";
  const title = body.title?.trim() ?? "";
  const description = (body.description ?? "").trim();
  const startsAt = parseIstDateTimeToUtcIso(body.startsAt);
  const durationMinutes = parseDuration(body.durationMinutes);
  const meetingUrl = body.meetingUrl?.trim() ?? "";

  if (!isValidUuid(courseId) || !isValidUuid(subjectId) || !isValidUuid(teacherId)) {
    return NextResponse.json(
      { error: "Valid course, subject, and teacher are required." },
      { status: 400 }
    );
  }

  if (chapterId !== null && !isValidUuid(chapterId)) {
    return NextResponse.json({ error: "Invalid chapter ID." }, { status: 400 });
  }

  if (!isValidTitle(title)) {
    return NextResponse.json(
      { error: "Class title must be between 1 and 200 characters." },
      { status: 400 }
    );
  }

  if (!isValidDescription(description)) {
    return NextResponse.json(
      { error: "Class description must be 4000 characters or fewer." },
      { status: 400 }
    );
  }

  if (!startsAt || startsAt === "invalid") {
    return NextResponse.json({ error: "Valid start date and time (IST) is required." }, { status: 400 });
  }

  if (durationMinutes === null) {
    return NextResponse.json(
      { error: "Duration must be an integer between 5 and 480 minutes." },
      { status: 400 }
    );
  }

  if (!isValidHttpsUrl(meetingUrl)) {
    return NextResponse.json(
      { error: "Meeting link must be a valid https:// URL (2048 characters or fewer)." },
      { status: 400 }
    );
  }

  const { data: createdClass, error: classErr } = await adminClient
    .from("live_classes")
    .insert({
      course_id: courseId,
      subject_id: subjectId,
      chapter_id: chapterId,
      teacher_id: teacherId,
      teacher_name: "",
      title,
      description,
      starts_at: startsAt,
      duration_minutes: durationMinutes,
      status: "scheduled",
    })
    .select("id")
    .single();

  if (classErr || !createdClass) {
    const mapped = mapPostgresError(classErr ?? {}, "Live class");
    return NextResponse.json({ error: mapped.error }, { status: mapped.status });
  }

  const { error: linkErr } = await adminClient.from("live_class_links").insert({
    live_class_id: createdClass.id,
    meeting_url: meetingUrl,
    updated_by: ctx.profile.id,
  });

  if (linkErr) {
    // Compensate so no half-saved class without a link remains
    await adminClient.from("live_classes").delete().eq("id", createdClass.id);
    const mapped = mapPostgresError(linkErr, "Meeting link");
    return NextResponse.json({ error: mapped.error }, { status: mapped.status });
  }

  const { data: hydrated, error: fetchErr } = await ctx.supabase
    .from("live_classes")
    .select(LIVE_CLASS_SELECT)
    .eq("id", createdClass.id)
    .single();

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "live_class.create",
    targetType: "live_class",
    targetId: createdClass.id,
    details: {
      course_id: courseId,
      subject_id: subjectId,
      teacher_id: teacherId,
      fields: [
        "course_id",
        "subject_id",
        "chapter_id",
        "teacher_id",
        "title",
        "description",
        "starts_at",
        "duration_minutes",
        "meeting_url",
      ],
    },
  });

  if (fetchErr || !hydrated) {
    return NextResponse.json({ id: createdClass.id, warning: audit.warning }, { status: 201 });
  }

  return NextResponse.json({ liveClass: hydrated, warning: audit.warning }, { status: 201 });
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
    courseId?: string;
    subjectId?: string;
    chapterId?: string | null;
    teacherId?: string;
    title?: string;
    description?: string;
    startsAt?: unknown;
    durationMinutes?: unknown;
    status?: string;
    meetingUrl?: string;
  };

  const id = body.id?.trim() ?? "";
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Valid live class ID is required." }, { status: 400 });
  }

  const classUpdates: Record<string, unknown> = {};
  const changedFields: string[] = [];

  if (body.courseId !== undefined) {
    const courseId = body.courseId.trim();
    if (!isValidUuid(courseId)) {
      return NextResponse.json({ error: "Invalid course ID." }, { status: 400 });
    }
    classUpdates.course_id = courseId;
    changedFields.push("course_id");
  }

  if (body.subjectId !== undefined) {
    const subjectId = body.subjectId.trim();
    if (!isValidUuid(subjectId)) {
      return NextResponse.json({ error: "Invalid subject ID." }, { status: 400 });
    }
    classUpdates.subject_id = subjectId;
    changedFields.push("subject_id");
  }

  if (body.chapterId !== undefined) {
    const chapterId = body.chapterId?.trim() || null;
    if (chapterId !== null && !isValidUuid(chapterId)) {
      return NextResponse.json({ error: "Invalid chapter ID." }, { status: 400 });
    }
    classUpdates.chapter_id = chapterId;
    changedFields.push("chapter_id");
  }

  if (body.teacherId !== undefined) {
    const teacherId = body.teacherId.trim();
    if (!isValidUuid(teacherId)) {
      return NextResponse.json({ error: "Invalid teacher ID." }, { status: 400 });
    }
    classUpdates.teacher_id = teacherId;
    changedFields.push("teacher_id");
  }

  if (body.title !== undefined) {
    const title = body.title.trim();
    if (!isValidTitle(title)) {
      return NextResponse.json(
        { error: "Class title must be between 1 and 200 characters." },
        { status: 400 }
      );
    }
    classUpdates.title = title;
    changedFields.push("title");
  }

  if (body.description !== undefined) {
    const description = body.description.trim();
    if (!isValidDescription(description)) {
      return NextResponse.json(
        { error: "Class description must be 4000 characters or fewer." },
        { status: 400 }
      );
    }
    classUpdates.description = description;
    changedFields.push("description");
  }

  if (body.startsAt !== undefined) {
    const startsAt = parseIstDateTimeToUtcIso(body.startsAt);
    if (!startsAt || startsAt === "invalid") {
      return NextResponse.json({ error: "Valid start date and time (IST) is required." }, { status: 400 });
    }
    classUpdates.starts_at = startsAt;
    changedFields.push("starts_at");
  }

  if (body.durationMinutes !== undefined) {
    const durationMinutes = parseDuration(body.durationMinutes);
    if (durationMinutes === null) {
      return NextResponse.json(
        { error: "Duration must be an integer between 5 and 480 minutes." },
        { status: 400 }
      );
    }
    classUpdates.duration_minutes = durationMinutes;
    changedFields.push("duration_minutes");
  }

  if (body.status !== undefined) {
    if (!ALLOWED_STATUSES.has(body.status)) {
      return NextResponse.json(
        { error: "Status must be scheduled, completed, or cancelled." },
        { status: 400 }
      );
    }
    classUpdates.status = body.status;
    changedFields.push("status");
  }

  let nextMeetingUrl: string | undefined;
  if (body.meetingUrl !== undefined) {
    const trimmed = body.meetingUrl.trim();
    if (!isValidHttpsUrl(trimmed)) {
      return NextResponse.json(
        { error: "Meeting link must be a valid https:// URL (2048 characters or fewer)." },
        { status: 400 }
      );
    }
    nextMeetingUrl = trimmed;
    changedFields.push("meeting_url");
  }

  if (changedFields.length === 0) {
    return NextResponse.json({ error: "No valid fields provided to update." }, { status: 400 });
  }

  if (Object.keys(classUpdates).length > 0) {
    const { data: updatedRow, error: updateErr } = await adminClient
      .from("live_classes")
      .update(classUpdates)
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (updateErr) {
      const mapped = mapPostgresError(updateErr, "Live class");
      return NextResponse.json({ error: mapped.error }, { status: mapped.status });
    }

    if (!updatedRow) {
      return NextResponse.json({ error: "Live class not found." }, { status: 404 });
    }
  }

  if (nextMeetingUrl !== undefined) {
    const { error: linkErr } = await adminClient.from("live_class_links").upsert(
      {
        live_class_id: id,
        meeting_url: nextMeetingUrl,
        updated_by: ctx.profile.id,
      },
      { onConflict: "live_class_id" }
    );

    if (linkErr) {
      const mapped = mapPostgresError(linkErr, "Meeting link");
      return NextResponse.json({ error: mapped.error }, { status: mapped.status });
    }
  }

  const { data: hydrated, error: fetchErr } = await ctx.supabase
    .from("live_classes")
    .select(LIVE_CLASS_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (fetchErr || !hydrated) {
    return NextResponse.json({ error: "Live class not found." }, { status: 404 });
  }

  const auditAction =
    body.status === "cancelled"
      ? "live_class.cancel"
      : body.status === "completed"
        ? "live_class.complete"
        : "live_class.edit";

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: auditAction,
    targetType: "live_class",
    targetId: id,
    details: { fields: changedFields },
  });

  return NextResponse.json({ liveClass: hydrated, warning: audit.warning });
}
