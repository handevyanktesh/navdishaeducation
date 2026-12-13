"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2, Send, Trash2 } from "lucide-react";
import type { SchoolRow } from "./SchoolsManager";

export interface InvitationRow {
  id: string;
  email: string;
  role: "teacher" | "student";
  school_id: string;
  accepted_at: string | null;
  created_at: string;
  schools: { name: string } | { name: string }[] | null;
}

export interface ProfileListRow {
  id: string;
  email: string;
  full_name: string;
  role: string;
  status: string;
  school_id: string | null;
  created_at: string;
  schools: { name: string } | { name: string }[] | null;
}

function getSchoolName(rel: { name: string } | { name: string }[] | null): string {
  if (!rel) return "—";
  if (Array.isArray(rel)) return rel[0]?.name ?? "—";
  return rel.name;
}

export function UsersAndInvitesManager({
  schools,
  initialInvitations,
  initialUsers,
}: {
  schools: SchoolRow[];
  initialInvitations: InvitationRow[];
  initialUsers: ProfileListRow[];
}) {
  const [invitations, setInvitations] = useState<InvitationRow[]>(initialInvitations);
  const [users] = useState<ProfileListRow[]>(initialUsers);

  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"teacher" | "student">("teacher");
  const [schoolId, setSchoolId] = useState(schools[0]?.id ?? "");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleInvite(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch("/api/admin/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role, schoolId }),
      });

      const data = (await res.json()) as {
        invitation?: InvitationRow;
        emailSent?: boolean;
        emailWarning?: string;
        error?: string;
      };

      if (!res.ok || !data.invitation) {
        setError(data.error || "Could not create invitation.");
        setLoading(false);
        return;
      }

      setInvitations((prev) => [data.invitation!, ...prev]);
      setEmail("");
      setSuccess(
        data.emailSent
          ? `Invitation created and email sent to ${data.invitation.email}.`
          : `Invitation created for ${data.invitation.email}. (Invite email skipped: ${
              data.emailWarning ?? "SMTP/Resend restriction"
            })`
      );
    } catch {
      setError("Network error while sending invitation.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRevoke(id: string) {
    setError("");
    const res = await fetch(`/api/admin/invitations?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setInvitations((prev) => prev.filter((inv) => inv.id !== id));
    } else {
      const data = (await res.json()) as { error?: string };
      setError(data.error || "Could not revoke invitation.");
    }
  }

  return (
    <div className="space-y-8">
      {/* Invite Form */}
      <form
        onSubmit={handleInvite}
        className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xs"
      >
        <h2 className="text-base font-bold text-[#0f1f4b]">Invite Teacher or Student</h2>

        {schools.length === 0 ? (
          <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-4">
            Please{" "}
            <Link href="/admin/schools" className="font-bold underline">
              add a school
            </Link>{" "}
            first before inviting teachers or students.
          </p>
        ) : (
          <>
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="teacher@school.edu.in"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Role *</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as "teacher" | "student")}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                >
                  <option value="teacher">Teacher</option>
                  <option value="student">Student</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  School *
                </label>
                <select
                  value={schoolId}
                  onChange={(e) => setSchoolId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                >
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {success && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold px-6 py-2.5 transition cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>Send Invitation</span>
            </button>
          </>
        )}
      </form>

      {/* Invitations Table */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-[#0f1f4b]">
            Invitations ({invitations.length})
          </h2>
        </div>

        {invitations.length === 0 ? (
          <div className="p-6 text-sm text-slate-500 text-center">No invitations yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Email</th>
                  <th className="px-6 py-3">Role</th>
                  <th className="px-6 py-3">School</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invitations.map((inv) => (
                  <tr key={inv.id}>
                    <td className="px-6 py-3.5 font-medium text-[#0f1f4b]">{inv.email}</td>
                    <td className="px-6 py-3.5 capitalize">{inv.role}</td>
                    <td className="px-6 py-3.5 text-slate-600">{getSchoolName(inv.schools)}</td>
                    <td className="px-6 py-3.5">
                      {inv.accepted_at ? (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                          Accepted
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                          Pending
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {!inv.accepted_at && (
                        <button
                          type="button"
                          onClick={() => handleRevoke(inv.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Revoke
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Users Table */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-[#0f1f4b]">
            Registered Users ({users.length})
          </h2>
        </div>

        {users.length === 0 ? (
          <div className="p-6 text-sm text-slate-500 text-center">No registered users yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Name</th>
                  <th className="px-6 py-3">Email</th>
                  <th className="px-6 py-3">Role</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">School</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-6 py-3.5 font-medium text-[#0f1f4b]">
                      {u.full_name || "—"}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">{u.email}</td>
                    <td className="px-6 py-3.5 capitalize font-semibold">{u.role}</td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          u.status === "active"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">{getSchoolName(u.schools)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
