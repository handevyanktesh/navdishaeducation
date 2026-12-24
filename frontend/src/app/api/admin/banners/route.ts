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
  parseDisplayOrder,
  parseIstDateTimeToUtcIso,
} from "@/lib/admin/contentValidation";

const BANNER_SELECT =
  "id, title, description, image_path, link_url, audience, status, display_order, starts_at, ends_at, created_at, updated_at";

const ALLOWED_AUDIENCE = new Set(["all", "students", "teachers"]);
const ALLOWED_STATUS = new Set(["shown", "hidden"]);
const IMAGE_PATH_REGEX = /^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/;

function isValidImagePath(value: string): boolean {
  return value.length <= 300 && IMAGE_PATH_REGEX.test(value) && !value.includes("..");
}

export async function GET() {
  const ctx = await requireAdminApi();
  if ("error" in ctx) {
    return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  }

  const { data, error } = await ctx.supabase
    .from("banners")
    .select(BANNER_SELECT)
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ banners: data ?? [] });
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
    imagePath?: string | null;
    linkUrl?: string | null;
    audience?: string;
    status?: string;
    displayOrder?: unknown;
    startsAt?: unknown;
    endsAt?: unknown;
  };

  const title = body.title?.trim() ?? "";
  if (!isValidTitle(title)) {
    return NextResponse.json(
      { error: "Banner title must be between 1 and 200 characters." },
      { status: 400 }
    );
  }

  const description = (body.description ?? "").trim();
  if (!isValidDescription(description)) {
    return NextResponse.json(
      { error: "Banner description must be 4000 characters or fewer." },
      { status: 400 }
    );
  }

  const audience = body.audience ?? "all";
  if (!ALLOWED_AUDIENCE.has(audience)) {
    return NextResponse.json(
      { error: "Audience must be all, students, or teachers." },
      { status: 400 }
    );
  }

  const status = body.status ?? "hidden";
  if (!ALLOWED_STATUS.has(status)) {
    return NextResponse.json({ error: "Status must be shown or hidden." }, { status: 400 });
  }

  const displayOrder = parseDisplayOrder(body.displayOrder, 0);
  if (displayOrder === null) {
    return NextResponse.json({ error: "Display order must be a valid integer." }, { status: 400 });
  }

  const linkUrl = body.linkUrl?.trim() || null;
  if (linkUrl !== null && !isValidHttpsUrl(linkUrl)) {
    return NextResponse.json(
      { error: "Link URL must be a valid https:// URL (2048 characters or fewer)." },
      { status: 400 }
    );
  }

  const imagePath = body.imagePath?.trim() || null;
  if (imagePath !== null && !isValidImagePath(imagePath)) {
    return NextResponse.json({ error: "Invalid image path." }, { status: 400 });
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

  const { data, error } = await adminClient
    .from("banners")
    .insert({
      title,
      description,
      image_path: imagePath,
      link_url: linkUrl,
      audience,
      status,
      display_order: displayOrder,
      starts_at: startsAt,
      ends_at: endsAt,
    })
    .select(BANNER_SELECT)
    .single();

  if (error) {
    const mapped = mapPostgresError(error, "Banner");
    return NextResponse.json({ error: mapped.error }, { status: mapped.status });
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "banner.create",
    targetType: "banner",
    targetId: data.id,
    details: {
      fields: [
        "title",
        "description",
        "image_path",
        "link_url",
        "audience",
        "status",
        "display_order",
        "starts_at",
        "ends_at",
      ],
    },
  });

  return NextResponse.json({ banner: data, warning: audit.warning }, { status: 201 });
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
    imagePath?: string | null;
    linkUrl?: string | null;
    audience?: string;
    status?: string;
    displayOrder?: unknown;
    startsAt?: unknown;
    endsAt?: unknown;
  };

  const id = body.id?.trim() ?? "";
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Valid banner ID is required." }, { status: 400 });
  }

  const { data: existing, error: fetchErr } = await ctx.supabase
    .from("banners")
    .select("id, image_path, starts_at, ends_at")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr || !existing) {
    return NextResponse.json({ error: "Banner not found." }, { status: 404 });
  }

  const updates: Record<string, unknown> = {};
  const changedFields: string[] = [];

  if (body.title !== undefined) {
    const title = body.title.trim();
    if (!isValidTitle(title)) {
      return NextResponse.json(
        { error: "Banner title must be between 1 and 200 characters." },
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
        { error: "Banner description must be 4000 characters or fewer." },
        { status: 400 }
      );
    }
    updates.description = description;
    changedFields.push("description");
  }

  if (body.audience !== undefined) {
    if (!ALLOWED_AUDIENCE.has(body.audience)) {
      return NextResponse.json(
        { error: "Audience must be all, students, or teachers." },
        { status: 400 }
      );
    }
    updates.audience = body.audience;
    changedFields.push("audience");
  }

  if (body.status !== undefined) {
    if (!ALLOWED_STATUS.has(body.status)) {
      return NextResponse.json({ error: "Status must be shown or hidden." }, { status: 400 });
    }
    updates.status = body.status;
    changedFields.push("status");
  }

  if (body.displayOrder !== undefined) {
    const displayOrder = parseDisplayOrder(body.displayOrder);
    if (displayOrder === null) {
      return NextResponse.json({ error: "Display order must be a valid integer." }, { status: 400 });
    }
    updates.display_order = displayOrder;
    changedFields.push("display_order");
  }

  if (body.linkUrl !== undefined) {
    const linkUrl = body.linkUrl?.trim() || null;
    if (linkUrl !== null && !isValidHttpsUrl(linkUrl)) {
      return NextResponse.json(
        { error: "Link URL must be a valid https:// URL (2048 characters or fewer)." },
        { status: 400 }
      );
    }
    updates.link_url = linkUrl;
    changedFields.push("link_url");
  }

  let oldImageToDelete: string | null = null;
  if (body.imagePath !== undefined) {
    const imagePath = body.imagePath?.trim() || null;
    if (imagePath !== null && !isValidImagePath(imagePath)) {
      return NextResponse.json({ error: "Invalid image path." }, { status: 400 });
    }
    if (existing.image_path && existing.image_path !== imagePath) {
      oldImageToDelete = existing.image_path;
    }
    updates.image_path = imagePath;
    changedFields.push("image_path");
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
    .from("banners")
    .update(updates)
    .eq("id", id)
    .select(BANNER_SELECT)
    .maybeSingle();

  if (error) {
    const mapped = mapPostgresError(error, "Banner");
    return NextResponse.json({ error: mapped.error }, { status: mapped.status });
  }

  if (oldImageToDelete) {
    await adminClient.storage.from("banners").remove([oldImageToDelete]).catch(() => undefined);
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "banner.edit",
    targetType: "banner",
    targetId: id,
    details: { fields: changedFields },
  });

  return NextResponse.json({ banner: data, warning: audit.warning });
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
    return NextResponse.json({ error: "Valid banner ID is required." }, { status: 400 });
  }

  const { data: existing } = await ctx.supabase
    .from("banners")
    .select("id, image_path")
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Banner not found." }, { status: 404 });
  }

  const { error } = await adminClient.from("banners").delete().eq("id", id);

  if (error) {
    const mapped = mapPostgresError(error, "Banner");
    return NextResponse.json({ error: mapped.error }, { status: mapped.status });
  }

  if (existing.image_path) {
    await adminClient.storage.from("banners").remove([existing.image_path]).catch(() => undefined);
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "banner.delete",
    targetType: "banner",
    targetId: id,
  });

  return NextResponse.json({ success: true, warning: audit.warning });
}
