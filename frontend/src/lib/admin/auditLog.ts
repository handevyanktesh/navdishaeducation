import type { SupabaseClient } from "@supabase/supabase-js";

export interface AuditLogInput {
  actorId: string;
  action: string;
  targetType: "user" | "invitation" | "school" | "enquiry";
  targetId?: string | null;
  details?: Record<string, unknown>;
}

export async function recordAuditLog(
  adminClient: SupabaseClient,
  input: AuditLogInput
): Promise<{ ok: boolean; warning?: string }> {
  const { error } = await adminClient.from("audit_logs").insert({
    actor_id: input.actorId,
    action: input.action,
    target_type: input.targetType,
    target_id: input.targetId ?? null,
    details: input.details ?? {},
  });

  if (error) {
    console.error("[audit_logs] failed to insert audit row:", error.message);
    return {
      ok: false,
      warning: "Action succeeded, but the audit log could not be recorded.",
    };
  }

  return { ok: true };
}
