import { NextResponse, type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth/requireAdmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { recordAuditLog } from "@/lib/admin/auditLog";

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

function detectImageType(
  bytes: Uint8Array
): { ext: "png" | "jpg" | "webp"; contentType: string } | null {
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { ext: "png", contentType: "image/png" };
  }

  // JPEG: FF D8 FF
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: "jpg", contentType: "image/jpeg" };
  }

  // WebP: RIFF....WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ext: "webp", contentType: "image/webp" };
  }

  return null;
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

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Image file is required." }, { status: 400 });
  }

  if (file.size <= 0 || file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "Image must be non-empty and 2 MB or smaller." },
      { status: 400 }
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const detected = detectImageType(bytes);
  if (!detected) {
    return NextResponse.json(
      { error: "Only valid PNG, JPEG, or WebP images are allowed." },
      { status: 400 }
    );
  }

  const path = `${crypto.randomUUID()}.${detected.ext}`;

  const { error: uploadErr } = await adminClient.storage
    .from("banners")
    .upload(path, bytes, { contentType: detected.contentType, upsert: false });

  if (uploadErr) {
    return NextResponse.json({ error: uploadErr.message }, { status: 500 });
  }

  const { data: pub } = adminClient.storage.from("banners").getPublicUrl(path);

  await recordAuditLog(adminClient, {
    actorId: ctx.profile.id,
    action: "banner.upload_image",
    targetType: "banner",
    targetId: null,
    details: { image_path: path, content_type: detected.contentType, size: file.size },
  });

  return NextResponse.json({ path, publicUrl: pub.publicUrl }, { status: 201 });
}
