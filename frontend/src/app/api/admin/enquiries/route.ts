import { NextResponse, type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth/requireAdmin";

const ALLOWED_STATUSES = new Set(["new", "contacted", "closed"]);

export async function GET() {
  const ctx = await requireAdminApi();
  if ("error" in ctx) {
    return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  }

  const { data, error } = await ctx.supabase
    .from("enquiries")
    .select(
      "id, name, role, school_name, city, email, phone, enquiry_type, grades, student_count, message, status, email_sent, created_at"
    )
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ enquiries: data ?? [] });
}

export async function PATCH(request: NextRequest) {
  const ctx = await requireAdminApi();
  if ("error" in ctx) {
    return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  }

  const body = (await request.json()) as { id?: string; status?: string };
  const id = body.id?.trim() ?? "";
  const status = body.status?.trim() ?? "";

  if (!id) {
    return NextResponse.json({ error: "Enquiry ID is required." }, { status: 400 });
  }

  if (!ALLOWED_STATUSES.has(status)) {
    return NextResponse.json(
      { error: "Status must be one of: new, contacted, closed." },
      { status: 400 }
    );
  }

  // Only update status — never allow editing any other field.
  const { data, error } = await ctx.supabase
    .from("enquiries")
    .update({ status })
    .eq("id", id)
    .select("id, status")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ enquiry: data });
}
