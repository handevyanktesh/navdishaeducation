"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Send,
  Trash2,
  X,
} from "lucide-react";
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
  auth_name?: string;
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
  currentAdminId,
  schools,
  initialInvitations,
  initialUsers,
}: {
  currentAdminId: string;
  schools: SchoolRow[];
  initialInvitations: InvitationRow[];
  initialUsers: ProfileListRow[];
}) {
  const [invitations, setInvitations] = useState<InvitationRow[]>(initialInvitations);
  const [users, setUsers] = useState<ProfileListRow[]>(initialUsers);

  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"teacher" | "student">("teacher");
  const [schoolId, setSchoolId] = useState(schools[0]?.id ?? "");

  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Per-user draft role & school selection for Approve / Change Role actions
  const [draftRole, setDraftRole] = useState<Record<string, "teacher" | "student">>({});
  const [draftSchool, setDraftSchool] = useState<Record<string, string>>({});

  const registeredEmails = new Set(users.map((u) => u.email.trim().toLowerCase()));

  function isInvitationAccepted(inv: InvitationRow): boolean {
    return Boolean(inv.accepted_at) && registeredEmails.has(inv.email.trim().toLowerCase());
  }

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

  async function handleResend(inv: InvitationRow) {
    setBusyId(inv.id);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/admin/invitations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: inv.id }),
      });
      const data = (await res.json()) as {
        success?: boolean;
        emailSent?: boolean;
        emailWarning?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Could not resend invitation.");
      } else if (data.emailSent) {
        setSuccess(`Invitation email resent to ${inv.email}.`);
      } else {
        setSuccess(
          `Resend attempted for ${inv.email}, but email was skipped (${data.emailWarning ?? "SMTP/Resend restriction"}).`
        );
      }
    } catch {
      setError("Network error while resending invitation.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRevoke(inv: InvitationRow) {
    if (!window.confirm(`Revoke invitation for ${inv.email}?`)) return;
    setBusyId(inv.id);
    setError("");
    setSuccess("");
    try {
      const res = await fetch(`/api/admin/invitations?id=${encodeURIComponent(inv.id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setInvitations((prev) => prev.filter((item) => item.id !== inv.id));
        setSuccess(`Revoked invitation for ${inv.email}.`);
      } else {
        const data = (await res.json()) as { error?: string };
        setError(data.error || "Could not revoke invitation.");
      }
    } catch {
      setError("Network error while revoking invitation.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleApproveUser(u: ProfileListRow) {
    const selectedRole = draftRole[u.id] ?? (u.role === "teacher" ? "teacher" : "student");
    const selectedSchoolId = draftSchool[u.id] ?? u.school_id ?? schools[0]?.id ?? "";
    if (!selectedSchoolId) {
      setError("Please add or select a school before approving a user.");
      return;
    }

    setBusyId(u.id);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: u.id,
          action: "approve",
          role: selectedRole,
          schoolId: selectedSchoolId,
        }),
      });
      const data = (await res.json()) as { user?: ProfileListRow; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error || "Could not approve user.");
        return;
      }
      setUsers((prev) =>
        prev.map((row) => (row.id === u.id ? { ...data.user!, auth_name: row.auth_name } : row))
      );
      setInvitations((prev) =>
        prev.map((inv) =>
          inv.email.toLowerCase() === u.email.toLowerCase() && !inv.accepted_at
            ? { ...inv, accepted_at: new Date().toISOString() }
            : inv
        )
      );
      setSuccess(`Approved ${u.email} as ${selectedRole}.`);
    } catch {
      setError("Network error while approving user.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRejectUser(u: ProfileListRow) {
    if (!window.confirm(`Reject and suspend access for ${u.email}?`)) return;
    setBusyId(u.id);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: u.id, action: "reject" }),
      });
      const data = (await res.json()) as { user?: ProfileListRow; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error || "Could not reject user.");
        return;
      }
      setUsers((prev) =>
        prev.map((row) => (row.id === u.id ? { ...data.user!, auth_name: row.auth_name } : row))
      );
      setSuccess(`Rejected ${u.email} (status set to suspended).`);
    } catch {
      setError("Network error while rejecting user.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleChangeRole(u: ProfileListRow) {
    const nextRole =
      draftRole[u.id] ?? (u.role === "teacher" ? "student" : "teacher");
    const nextSchoolId = draftSchool[u.id] ?? u.school_id ?? schools[0]?.id ?? "";

    if (!window.confirm(`Change ${u.email}'s role to "${nextRole}"?`)) return;

    setBusyId(u.id);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: u.id,
          action: "change_role",
          role: nextRole,
          schoolId: nextSchoolId || undefined,
        }),
      });
      const data = (await res.json()) as { user?: ProfileListRow; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error || "Could not change user role.");
        return;
      }
      setUsers((prev) =>
        prev.map((row) => (row.id === u.id ? { ...data.user!, auth_name: row.auth_name } : row))
      );
      setSuccess(`Updated ${u.email} to ${nextRole}.`);
    } catch {
      setError("Network error while updating role.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteUser(u: ProfileListRow) {
    if (
      !window.confirm(
        `Permanently delete user ${u.email}? This removes their account and profile.`
      )
    ) {
      return;
    }

    setBusyId(u.id);
    setError("");
    setSuccess("");
    try {
      const res = await fetch(`/api/admin/users?id=${encodeURIComponent(u.id)}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { success?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || "Could not delete user.");
        return;
      }
      setUsers((prev) => prev.filter((row) => row.id !== u.id));
      setSuccess(`Deleted user ${u.email}.`);
    } catch {
      setError("Network error while deleting user.");
    } finally {
      setBusyId(null);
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
                {invitations.map((inv) => {
                  const accepted = isInvitationAccepted(inv);
                  const isBusy = busyId === inv.id;
                  return (
                    <tr key={inv.id}>
                      <td className="px-6 py-3.5 font-medium text-[#0f1f4b]">{inv.email}</td>
                      <td className="px-6 py-3.5 capitalize">{inv.role}</td>
                      <td className="px-6 py-3.5 text-slate-600">{getSchoolName(inv.schools)}</td>
                      <td className="px-6 py-3.5">
                        {accepted ? (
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
                        {!accepted ? (
                          <div className="inline-flex items-center justify-end gap-3">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleResend(inv)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline cursor-pointer disabled:opacity-50"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              Resend
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleRevoke(inv)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Revoke
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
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
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const displayName = u.full_name?.trim() || u.auth_name?.trim() || "—";
                  const displayRole = u.role === "pending" ? "—" : u.role;
                  const isSelfOrAdmin = u.id === currentAdminId || u.role === "admin";
                  const isBusy = busyId === u.id;
                  const selectedRole =
                    draftRole[u.id] ??
                    (u.role === "teacher" ? "teacher" : "student");
                  const selectedSchool =
                    draftSchool[u.id] ?? u.school_id ?? schools[0]?.id ?? "";

                  return (
                    <tr key={u.id}>
                      <td className="px-6 py-3.5 font-medium text-[#0f1f4b]">{displayName}</td>
                      <td className="px-6 py-3.5 text-slate-600">{u.email}</td>
                      <td className="px-6 py-3.5 capitalize font-semibold">{displayRole}</td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            u.status === "active"
                              ? "bg-emerald-100 text-emerald-800"
                              : u.status === "suspended"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-slate-600">{getSchoolName(u.schools)}</td>
                      <td className="px-6 py-3.5 text-right">
                        {isSelfOrAdmin ? (
                          <span className="text-xs font-medium text-slate-400">
                            Protected (Admin)
                          </span>
                        ) : (
                          <div className="inline-flex flex-wrap items-center justify-end gap-2">
                            <select
                              aria-label={`Select role for ${u.email}`}
                              value={selectedRole}
                              disabled={isBusy}
                              onChange={(e) =>
                                setDraftRole((prev) => ({
                                  ...prev,
                                  [u.id]: e.target.value as "teacher" | "student",
                                }))
                              }
                              className="rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white"
                            >
                              <option value="teacher">Teacher</option>
                              <option value="student">Student</option>
                            </select>

                            {schools.length > 0 && (
                              <select
                                aria-label={`Select school for ${u.email}`}
                                value={selectedSchool}
                                disabled={isBusy}
                                onChange={(e) =>
                                  setDraftSchool((prev) => ({
                                    ...prev,
                                    [u.id]: e.target.value,
                                  }))
                                }
                                className="rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white max-w-[140px]"
                              >
                                {schools.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.name}
                                  </option>
                                ))}
                              </select>
                            )}

                            {u.status === "pending" ? (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleApproveUser(u)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleRejectUser(u)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 cursor-pointer disabled:opacity-50"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  Reject
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleChangeRole(u)}
                                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-800 cursor-pointer disabled:opacity-50"
                              >
                                Apply Role
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDeleteUser(u)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-700 cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
