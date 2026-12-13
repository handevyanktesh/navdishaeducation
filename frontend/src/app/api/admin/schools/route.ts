import { NextResponse, type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth/requireAdmin";

export async function GET() {
  const ctx = await requireAdminApi();
  if ("error" in ctx) {
    return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  }

  const { data, error } = await ctx.supabase
    .from("schools")
    .select("id, name, city, board, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ schools: data ?? [] });
}

export async function POST(request: NextRequest) {
  const ctx = await requireAdminApi();
  if ("error" in ctx) {
    return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  }

  const body = (await request.json()) as {
    name?: string;
    city?: string;
    board?: string;
  };

  const name = body.name?.trim() ?? "";
  const city = body.city?.trim() || null;
  const board = body.board?.trim() || null;

  if (!name) {
    return NextResponse.json({ error: "School name is required." }, { status: 400 });
  }

  const { data, error } = await ctx.supabase
    .from("schools")
    .insert({ name, city, board })
    .select("id, name, city, board, created_at")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ school: data }, { status: 201 });
}
