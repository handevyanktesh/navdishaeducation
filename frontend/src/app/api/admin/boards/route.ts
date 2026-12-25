import { NextResponse, type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth/requireAdmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { recordAuditLog } from "@/lib/admin/auditLog";
import {
  isValidSlug,
  isValidTitle,
  isValidUuid,
  mapPostgresError,
  parseDisplayOrder,
  toSlug,
} from "@/lib/admin/contentValidation";

export async function GET() {
  const ctx = await requireAdminApi();
  if ("error" in ctx) {
    return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  }

  const { data, error } = await ctx.supabase
    .from("boards")
    .select("id, name, slug, display_order, is_active, created_at, updated_at")
    .order("display_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ boards: data ?? [] });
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
    slug?: string;
    displayOrder?: unknown;
    isActive?: boolean;
  };

  const name = body.name?.trim() ?? "";
  if (!isValidTitle(name)) {
    return NextResponse.json(
      { error: "Board name must be between 1 and 200 characters." },
      { status: 400 }
    );
  }

  const slug = body.slug?.trim() ? body.slug.trim().toLowerCase() : toSlug(name);
  if (!isValidSlug(slug)) {
    return NextResponse.json(
      { error: "Board slug must contain lowercase letters, numbers, and hyphens only." },
      { status: 400 }
    );
  }

  const displayOrder = parseDisplayOrder(body.displayOrder, 0);
  if (displayOrder === null) {
    return NextResponse.json({ error: "Display order must be a valid integer." }, { status: 400 });
  }

  const isActive = body.isActive ?? true;

  const { data, error } = await adminClient
    .from("boards")
    .insert({ name, slug, display_order: displayOrder, is_active: isActive })
    .select("id, name, slug, display_order, is_active, created_at, updated_at")
    .single();

  if (error) {
    const mapped = mapPostgresError(error, "Board");
    return NextResponse.json({ error: mapped.error }, { status: mapped.status });
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "board.create",
    targetType: "board",
    targetId: data.id,
    details: { fields: ["name", "slug", "display_order", "is_active"] },
  });

  return NextResponse.json({ board: data, warning: audit.warning }, { status: 201 });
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
    slug?: string;
    displayOrder?: unknown;
    isActive?: boolean;
  };

  const id = body.id?.trim() ?? "";
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Valid board ID is required." }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  const changedFields: string[] = [];

  if (body.name !== undefined) {
    const name = body.name.trim();
    if (!isValidTitle(name)) {
      return NextResponse.json(
        { error: "Board name must be between 1 and 200 characters." },
        { status: 400 }
      );
    }
    updates.name = name;
    changedFields.push("name");
  }

  if (body.slug !== undefined) {
    const slug = body.slug.trim().toLowerCase();
    if (!isValidSlug(slug)) {
      return NextResponse.json(
        { error: "Board slug must contain lowercase letters, numbers, and hyphens only." },
        { status: 400 }
      );
    }
    updates.slug = slug;
    changedFields.push("slug");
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
    .from("boards")
    .update(updates)
    .eq("id", id)
    .select("id, name, slug, display_order, is_active, created_at, updated_at")
    .maybeSingle();

  if (error) {
    const mapped = mapPostgresError(error, "Board");
    return NextResponse.json({ error: mapped.error }, { status: mapped.status });
  }

  if (!data) {
    return NextResponse.json({ error: "Board not found." }, { status: 404 });
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "board.edit",
    targetType: "board",
    targetId: id,
    details: { fields: changedFields },
  });

  return NextResponse.json({ board: data, warning: audit.warning });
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
    return NextResponse.json({ error: "Valid board ID is required." }, { status: 400 });
  }

  const { error } = await adminClient.from("boards").delete().eq("id", id);

  if (error) {
    const mapped = mapPostgresError(error, "Board");
    return NextResponse.json({ error: mapped.error }, { status: mapped.status });
  }

  const audit = await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "board.delete",
    targetType: "board",
    targetId: id,
  });

  return NextResponse.json({ success: true, warning: audit.warning });
}
