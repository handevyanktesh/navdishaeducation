"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Loader2,
  MailPlus,
  PauseCircle,
  PlayCircle,
  RotateCw,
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
  schools?: { name: string } | { name: string }[] | null;
}

export interface ProfileListRow {
  id: string;
  email: string;
  full_name: string;
  auth_name?: string;
  gender?: string | null;
  role: "admin" | "teacher" | "student" | "pending";
  status: "active" | "pending" | "suspended" | "rejected";
  school_id: string | null;
  created_at: string;
  schools?: { name: string } | { name: string }[] | null;
}

const GENDER_LABELS: Record<string, string> = {
  male: "Male",
  female: "Female",
  other: "Other",
  prefer_not_to_say: "Prefer not to say",
};

function getSchoolName(rel: { name: string } | { name: string }[] | null | undefined): string {
  if (!rel) return "—";
  if (Array.isArray(rel)) return rel[0]?.name ?? "—";
  return rel.name ?? "—";
}

function getStatusBadgeClass(status: ProfileListRow["status"]): string {
  switch (status) {
    case "active":
      return "bg-emerald-100 text-emerald-800";
    case "rejected":
      return "bg-rose-100 text-rose-800";
    case "suspended":
      return "bg-slate-200 text-slate-700";
    default:
      return "bg-amber-100 text-amber-800";
  }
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
  const router = useRouter();
  const [invitations, setInvitations] = useState<InvitationRow[]>(initialInvitations);
  const [users, setUsers] = useState<ProfileListRow[]>(initialUsers);

  // Create invitation form
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"teacher" | "student">("teacher");
  const [schoolId, setSchoolId] = useState(schools[0]?.id ?? "");
  const [submitting, setSubmitting] = useState(false);

  // Feedback banners
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [success, setSuccess] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Pending approvals inline draft (role & school per pending user)
  const [pendingRoleDraft, setPendingRoleDraft] = useState<Record<string, "teacher" | "student">>({});
  const [pendingSchoolDraft, setPendingSchoolDraft] = useState<Record<string, string>>({});

  // Edit user modal
  const [editingUser, setEditingUser] = useState<ProfileListRow | null>(null);
  const [editFullName, setEditFullName] = useState("");
  const [editRole, setEditRole] = useState<"teacher" | "student">("teacher");
  const [editSchoolId, setEditSchoolId] = useState("");

  // Delete user modal (type email to confirm)
  const [deletingUser, setDeletingUser] = useState<ProfileListRow | null>(null);
  const [deleteConfirmEmail, setDeleteConfirmEmail] = useState("");

  // Edit pending invitation modal
  const [editingInvite, setEditingInvite] = useState<InvitationRow | null>(null);
  const [editInviteRole, setEditInviteRole] = useState<"teacher" | "student">("teacher");
  const [editInviteSchoolId, setEditInviteSchoolId] = useState("");

  const registeredEmailSet = useMemo(() => {
    const set = new Set<string>();
    for (const u of users) {
      if (u.email) set.add(u.email.trim().toLowerCase());
    }
    return set;
  }, [users]);

  const pendingUsers = useMemo(
    () => users.filter((u) => u.status === "pending" && u.role !== "admin"),
    [users]
  );

  function clearFeedback() {
    setError("");
    setWarning("");
    setSuccess("");
  }

  function isInviteActuallyAccepted(inv: InvitationRow): boolean {
    return Boolean(inv.accepted_at) && registeredEmailSet.has(inv.email.trim().toLowerCase());
  }

  async function handleInvite(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    clearFeedback();
    setSubmitting(true);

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
        return;
      }

      setInvitations((prev) => [data.invitation!, ...prev]);
      setEmail("");
      if (data.emailWarning) setWarning(data.emailWarning);
      setSuccess(
        data.emailSent
          ? `Invitation created and email sent to ${data.invitation.email}.`
          : `Invitation created for ${data.invitation.email}.`
      );
      router.refresh();
    } catch {
      setError("Network error while creating invitation.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResendInvite(inv: InvitationRow) {
    clearFeedback();
    setBusyId(inv.id);

    try {
      const res = await fetch("/api/admin/invitations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: inv.id, action: "resend" }),
      });
      const data = (await res.json()) as {
        success?: boolean;
        emailSent?: boolean;
        emailWarning?: string;
        error?: string;
      };

      if (!res.ok) {
        setError(data.error || "Could not resend invitation.");
        return;
      }

      if (data.emailWarning) setWarning(data.emailWarning);
      setSuccess(
        data.emailSent
          ? `Invitation email resent to ${inv.email}.`
          : `Resend attempted for ${inv.email}.`
      );
    } catch {
      setError("Network error while resending invitation.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveInviteEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editingInvite) return;
    clearFeedback();
    setBusyId(editingInvite.id);

    try {
      const res = await fetch("/api/admin/invitations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingInvite.id,
          action: "edit",
          role: editInviteRole,
          schoolId: editInviteSchoolId,
        }),
      });
      const data = (await res.json()) as {
        invitation?: InvitationRow;
        warning?: string;
        error?: string;
      };

      if (!res.ok || !data.invitation) {
        setError(data.error || "Could not update invitation.");
        return;
      }

      setInvitations((prev) =>
        prev.map((item) => (item.id === data.invitation!.id ? data.invitation! : item))
      );
      if (data.warning) setWarning(data.warning);
      setSuccess(`Updated invitation for ${data.invitation.email}.`);
      setEditingInvite(null);
      router.refresh();
    } catch {
      setError("Network error while updating invitation.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteInvite(inv: InvitationRow) {
    const accepted = isInviteActuallyAccepted(inv);
    const confirmText = accepted
      ? `Delete the accepted invitation record for ${inv.email}? Deleting an accepted invitation will not change the user's current role or access.`
      : `Delete the pending invitation for ${inv.email}?`;
    if (!window.confirm(confirmText)) return;

    clearFeedback();
    setBusyId(inv.id);

    try {
      const res = await fetch(`/api/admin/invitations?id=${encodeURIComponent(inv.id)}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string; warning?: string };
      if (!res.ok) {
        setError(data.error || "Could not delete invitation.");
        return;
      }
      setInvitations((prev) => prev.filter((item) => item.id !== inv.id));
      if (data.warning) setWarning(data.warning);
      setSuccess(`Invitation for ${inv.email} deleted.`);
      router.refresh();
    } catch {
      setError("Network error while deleting invitation.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleApprovePending(user: ProfileListRow) {
    const chosenRole = pendingRoleDraft[user.id] ?? "student";
    const chosenSchoolId = pendingSchoolDraft[user.id] ?? user.school_id ?? schools[0]?.id ?? "";

    if (!chosenSchoolId) {
      setError("Please select a school before approving this user.");
      return;
    }

    clearFeedback();
    setBusyId(user.id);

    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: user.id,
          action: "approve",
          role: chosenRole,
          schoolId: chosenSchoolId,
        }),
      });
      const data = (await res.json()) as {
        user?: ProfileListRow;
        warning?: string;
        error?: string;
      };

      if (!res.ok || !data.user) {
        setError(data.error || "Could not approve user.");
        return;
      }

      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...data.user!, auth_name: u.auth_name, gender: u.gender } : u))
      );
      if (data.warning) setWarning(data.warning);
      setSuccess(`Approved ${user.email} as ${chosenRole}.`);
      router.refresh();
    } catch {
      setError("Network error while approving user.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRejectPending(user: ProfileListRow) {
    if (!window.confirm(`Reject access for ${user.email}? They will be blocked from the portal.`)) {
      return;
    }

    clearFeedback();
    setBusyId(user.id);

    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: user.id, action: "reject" }),
      });
      const data = (await res.json()) as {
        user?: ProfileListRow;
        warning?: string;
        error?: string;
      };

      if (!res.ok || !data.user) {
        setError(data.error || "Could not reject user.");
        return;
      }

      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...data.user!, auth_name: u.auth_name, gender: u.gender } : u))
      );
      if (data.warning) setWarning(data.warning);
      setSuccess(`Rejected access for ${user.email}.`);
      router.refresh();
    } catch {
      setError("Network error while rejecting user.");
    } finally {
      setBusyId(null);
    }
  }

  function openEditUserModal(user: ProfileListRow) {
    setEditingUser(user);
    setEditFullName(user.full_name || user.auth_name || "");
    setEditRole(user.role === "teacher" ? "teacher" : "student");
    setEditSchoolId(user.school_id ?? schools[0]?.id ?? "");
  }

  async function handleSaveUserEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editingUser) return;

    clearFeedback();
    setBusyId(editingUser.id);

    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingUser.id,
          action: "edit",
          fullName: editFullName,
          role: editRole,
          schoolId: editSchoolId,
        }),
      });
      const data = (await res.json()) as {
        user?: ProfileListRow;
        warning?: string;
        error?: string;
      };

      if (!res.ok || !data.user) {
        setError(data.error || "Could not update user.");
        return;
      }

      setUsers((prev) =>
        prev.map((u) =>
          u.id === editingUser.id ? { ...data.user!, auth_name: u.auth_name, gender: u.gender } : u
        )
      );
      if (data.warning) setWarning(data.warning);
      setSuccess(`Updated details for ${editingUser.email}.`);
      setEditingUser(null);
      router.refresh();
    } catch {
      setError("Network error while updating user.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleSuspend(user: ProfileListRow, nextAction: "suspend" | "reactivate") {
    const label = nextAction === "suspend" ? "Suspend" : "Reactivate";
    if (!window.confirm(`${label} ${user.email}?`)) return;

    clearFeedback();
    setBusyId(user.id);

    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: user.id, action: nextAction }),
      });
      const data = (await res.json()) as {
        user?: ProfileListRow;
        warning?: string;
        error?: string;
      };

      if (!res.ok || !data.user) {
        setError(data.error || `Could not ${nextAction} user.`);
        return;
      }

      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...data.user!, auth_name: u.auth_name, gender: u.gender } : u))
      );
      if (data.warning) setWarning(data.warning);
      setSuccess(
        nextAction === "suspend"
          ? `Suspended ${user.email}.`
          : `Reactivated ${user.email}.`
      );
      router.refresh();
    } catch {
      setError(`Network error while trying to ${nextAction} user.`);
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDeleteUser(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!deletingUser) return;

    clearFeedback();
    setBusyId(deletingUser.id);

    try {
      const res = await fetch("/api/admin/users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: deletingUser.id,
          confirmEmail: deleteConfirmEmail,
        }),
      });
      const data = (await res.json()) as {
        success?: boolean;
        warning?: string;
        error?: string;
      };

      if (!res.ok) {
        setError(data.error || "Could not delete user.");
        return;
      }

      setUsers((prev) => prev.filter((u) => u.id !== deletingUser.id));
      if (data.warning) setWarning(data.warning);
      setSuccess(`Deleted user ${deletingUser.email}.`);
      setDeletingUser(null);
      setDeleteConfirmEmail("");
      router.refresh();
    } catch {
      setError("Network error while deleting user.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-8">
      {/* Feedback Banners */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      {warning && (
        <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-800">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>{warning}</span>
        </div>
      )}
      {success && (
        <div className="flex items-start gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-800">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      {/* Pending Approvals Section */}
      <div className="rounded-2xl bg-white border border-amber-200 overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-amber-100 bg-amber-50/50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-bold text-[#0f1f4b]">Pending Approvals</h2>
            <span className="inline-flex items-center justify-center min-w-[22px] h-5 px-2 rounded-full bg-amber-400 text-[#0f1f4b] text-xs font-extrabold">
              {pendingUsers.length}
            </span>
          </div>
          <p className="text-xs text-slate-600">
            Assign a role and school to activate waiting accounts.
          </p>
        </div>

        {pendingUsers.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">No accounts awaiting approval right now.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {pendingUsers.map((u) => {
              const displayName = u.full_name?.trim() || u.auth_name?.trim() || "—";
              const chosenRole = pendingRoleDraft[u.id] ?? "student";
              const chosenSchool = pendingSchoolDraft[u.id] ?? u.school_id ?? schools[0]?.id ?? "";
              const isBusy = busyId === u.id;

              return (
                <div
                  key={u.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0f1f4b] truncate">{displayName}</p>
                    <p className="text-xs text-slate-600 truncate">{u.email}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Signed up {new Date(u.created_at).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      aria-label={`Role for ${u.email}`}
                      value={chosenRole}
                      onChange={(e) =>
                        setPendingRoleDraft((prev) => ({
                          ...prev,
                          [u.id]: e.target.value as "teacher" | "student",
                        }))
                      }
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                    >
                      <option value="student">Student</option>
                      <option value="teacher">Teacher</option>
                    </select>

                    <select
                      aria-label={`School for ${u.email}`}
                      value={chosenSchool}
                      onChange={(e) =>
                        setPendingSchoolDraft((prev) => ({
                          ...prev,
                          [u.id]: e.target.value,
                        }))
                      }
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 max-w-[210px]"
                    >
                      <option value="">Select school...</option>
                      {schools.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={isBusy || !chosenSchool}
                      onClick={() => handleApprovePending(u)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      <span>Approve</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRejectPending(u)}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-50 border border-rose-200 hover:bg-rose-100 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-rose-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Invite Form */}
      <form
        onSubmit={handleInvite}
        className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xs"
      >
        <div className="flex items-center gap-2 text-[#0f1f4b]">
          <MailPlus className="w-5 h-5 text-emerald-600" />
          <h2 className="text-base font-bold">Invite Teacher or Student</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Email *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teacher@school.edu.in"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Role *</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as "teacher" | "student")}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            >
              <option value="teacher">Teacher</option>
              <option value="student">Student</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">School *</label>
            <select
              required
              value={schoolId}
              onChange={(e) => setSchoolId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            >
              {schools.length === 0 ? (
                <option value="">Create a school first</option>
              ) : (
                schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || schools.length === 0}
          className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold text-sm px-5 py-2.5 transition cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Sending Invite...</span>
            </>
          ) : (
            <>
              <MailPlus className="w-4 h-4" />
              <span>Send Invitation</span>
            </>
          )}
        </button>
      </form>

      {/* Invitations Table */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#0f1f4b]">
            Invitations ({invitations.length})
          </h2>
        </div>

        {invitations.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No invitations sent yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3">Email</th>
                  <th className="px-6 py-3">Role</th>
                  <th className="px-6 py-3">School</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invitations.map((inv) => {
                  const accepted = isInviteActuallyAccepted(inv);
                  const isBusy = busyId === inv.id;

                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/60">
                      <td className="px-6 py-3.5 font-medium text-[#0f1f4b]">{inv.email}</td>
                      <td className="px-6 py-3.5 capitalize text-slate-600">{inv.role}</td>
                      <td className="px-6 py-3.5 text-slate-600">{getSchoolName(inv.schools)}</td>
                      <td className="px-6 py-3.5">
                        {accepted ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                            <CheckCircle2 className="w-3 h-3" />
                            Accepted
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                            <Clock className="w-3 h-3" />
                            Pending
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          {!accepted && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setEditingInvite(inv);
                                  setEditInviteRole(inv.role);
                                  setEditInviteSchoolId(inv.school_id);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 hover:bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-50"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleResendInvite(inv)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 hover:bg-slate-100 px-2.5 py-1 text-xs font-semibold text-blue-700 cursor-pointer disabled:opacity-50"
                              >
                                <RotateCw className={`w-3.5 h-3.5 ${isBusy ? "animate-spin" : ""}`} />
                                <span>Resend</span>
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteInvite(inv)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 hover:bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Registered Users Table */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-[#0f1f4b]">Registered Users ({users.length})</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3">Name</th>
                <th className="px-6 py-3">Email</th>
                <th className="px-6 py-3">Role</th>
                <th className="px-6 py-3">School</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const isSelfOrAdmin = u.id === currentAdminId || u.role === "admin";
                const displayName = u.full_name?.trim() || u.auth_name?.trim() || "—";
                const displayRole = u.role === "pending" ? "—" : u.role;
                const isBusy = busyId === u.id;

                return (
                  <tr key={u.id} className="hover:bg-slate-50/60">
                    <td className="px-6 py-3.5 font-medium text-[#0f1f4b]">{displayName}</td>
                    <td className="px-6 py-3.5 text-slate-600">{u.email}</td>
                    <td className="px-6 py-3.5 capitalize text-slate-600">{displayRole}</td>
                    <td className="px-6 py-3.5 text-slate-600">{getSchoolName(u.schools)}</td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${getStatusBadgeClass(
                          u.status
                        )}`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {isSelfOrAdmin ? (
                        <span className="text-xs text-slate-400">Protected</span>
                      ) : (
                        <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openEditUserModal(u)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 hover:bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-50"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          {u.status === "active" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleToggleSuspend(u, "suspend")}
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-200 hover:bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 cursor-pointer disabled:opacity-50"
                            >
                              <PauseCircle className="w-3.5 h-3.5" />
                              <span>Suspend</span>
                            </button>
                          )}

                          {(u.status === "suspended" || u.status === "rejected") &&
                            (u.role === "teacher" || u.role === "student") &&
                            u.school_id && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleToggleSuspend(u, "reactivate")}
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 hover:bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 cursor-pointer disabled:opacity-50"
                              >
                                <PlayCircle className="w-3.5 h-3.5" />
                                <span>Reactivate</span>
                              </button>
                            )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setDeletingUser(u);
                              setDeleteConfirmEmail("");
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 hover:bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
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
      </div>

      {/* Edit User Modal (Admin-only gender view + name/role/school edit) */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveUserEdit}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0f1f4b]">Edit User</h3>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs space-y-1">
              <p className="text-slate-600">
                <span className="font-semibold text-slate-800">Email:</span> {editingUser.email}
              </p>
              <p className="text-slate-600">
                <span className="font-semibold text-slate-800">Gender (admin only):</span>{" "}
                {editingUser.gender ? GENDER_LABELS[editingUser.gender] ?? editingUser.gender : "Not provided"}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Full Name</label>
              <input
                type="text"
                required
                value={editFullName}
                onChange={(e) => setEditFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Role</label>
              <select
                value={editRole}
                onChange={(e) => setEditRole(e.target.value as "teacher" | "student")}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">School</label>
              <select
                required
                value={editSchoolId}
                onChange={(e) => setEditSchoolId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                <option value="">Select school...</option>
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === editingUser.id}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f1f4b] hover:bg-blue-900 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
              >
                {busyId === editingUser.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Save Changes</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete User Modal (type email to confirm) */}
      {deletingUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmDeleteUser}
            className="w-full max-w-md rounded-2xl bg-white border border-rose-200 p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-rose-700">Delete User Permanently</h3>
              <button
                type="button"
                onClick={() => {
                  setDeletingUser(null);
                  setDeleteConfirmEmail("");
                }}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              This will permanently delete the auth account, profile, and private details for{" "}
              <strong className="text-[#0f1f4b]">{deletingUser.email}</strong>. Type their email
              address below to confirm.
            </p>

            <input
              type="email"
              required
              value={deleteConfirmEmail}
              onChange={(e) => setDeleteConfirmEmail(e.target.value)}
              placeholder={deletingUser.email}
              className="w-full rounded-xl border border-rose-300 px-3.5 py-2 text-sm focus:border-rose-600 focus:outline-none"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setDeletingUser(null);
                  setDeleteConfirmEmail("");
                }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  busyId === deletingUser.id ||
                  deleteConfirmEmail.trim().toLowerCase() !==
                    deletingUser.email.trim().toLowerCase()
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {busyId === deletingUser.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete User</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Pending Invitation Modal */}
      {editingInvite && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveInviteEdit}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0f1f4b]">Edit Pending Invitation</h3>
              <button
                type="button"
                onClick={() => setEditingInvite(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Email: <strong className="text-[#0f1f4b]">{editingInvite.email}</strong>
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Role</label>
              <select
                value={editInviteRole}
                onChange={(e) => setEditInviteRole(e.target.value as "teacher" | "student")}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                <option value="teacher">Teacher</option>
                <option value="student">Student</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">School</label>
              <select
                required
                value={editInviteSchoolId}
                onChange={(e) => setEditInviteSchoolId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingInvite(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === editingInvite.id}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f1f4b] hover:bg-blue-900 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
              >
                {busyId === editingInvite.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Save Invitation</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
