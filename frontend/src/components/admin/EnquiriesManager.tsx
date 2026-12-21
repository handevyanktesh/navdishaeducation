"use client";

import { useState } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Mail, Phone, Trash2 } from "lucide-react";

export interface EnquiryRow {
  id: string;
  name: string;
  role: string;
  school_name: string;
  city: string | null;
  email: string;
  phone: string;
  enquiry_type: string;
  grades: string | null;
  student_count: string | null;
  message: string | null;
  status: "new" | "contacted" | "closed";
  email_sent: boolean;
  created_at: string;
}

const STATUS_STYLES: Record<EnquiryRow["status"], string> = {
  new: "bg-blue-100 text-blue-800",
  contacted: "bg-amber-100 text-amber-800",
  closed: "bg-emerald-100 text-emerald-800",
};

export function EnquiriesManager({ initialEnquiries }: { initialEnquiries: EnquiryRow[] }) {
  const [enquiries, setEnquiries] = useState<EnquiryRow[]>(initialEnquiries);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [success, setSuccess] = useState("");

  function clearFeedback() {
    setError("");
    setWarning("");
    setSuccess("");
  }

  async function handleStatusChange(id: string, status: EnquiryRow["status"]) {
    setUpdatingId(id);
    clearFeedback();

    try {
      const res = await fetch("/api/admin/enquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });

      const data = (await res.json()) as {
        enquiry?: { id: string; status: EnquiryRow["status"] };
        warning?: string;
        error?: string;
      };

      if (!res.ok || !data.enquiry) {
        setError(data.error || "Could not update status.");
        return;
      }

      setEnquiries((prev) =>
        prev.map((row) => (row.id === id ? { ...row, status: data.enquiry!.status } : row))
      );
      if (data.warning) setWarning(data.warning);
      setSuccess(`Updated enquiry status to "${status}".`);
    } catch {
      setError("Network error while updating enquiry status.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDelete(item: EnquiryRow) {
    if (!window.confirm(`Delete enquiry from ${item.school_name} (${item.email})?`)) return;

    setUpdatingId(item.id);
    clearFeedback();

    try {
      const res = await fetch(`/api/admin/enquiries?id=${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as {
        success?: boolean;
        warning?: string;
        error?: string;
      };

      if (!res.ok) {
        setError(data.error || "Could not delete enquiry.");
        return;
      }

      setEnquiries((prev) => prev.filter((row) => row.id !== item.id));
      if (data.warning) setWarning(data.warning);
      setSuccess(`Deleted enquiry from ${item.school_name}.`);
    } catch {
      setError("Network error while deleting enquiry.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {warning && (
        <div className="flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{warning}</span>
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {enquiries.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
          No school enquiries received yet.
        </div>
      ) : (
        <div className="space-y-4">
          {enquiries.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-[#0f1f4b]">
                      {item.school_name}
                      {item.city ? `, ${item.city}` : ""}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLES[item.status]}`}
                    >
                      {item.status}
                    </span>
                    {item.email_sent ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                        <CheckCircle2 className="w-3 h-3" /> Email sent
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                        DB saved (email not sent)
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {item.name} ({item.role}) · {item.enquiry_type} ·{" "}
                    {new Date(item.created_at).toLocaleString("en-IN")}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <label className="text-xs font-semibold text-slate-500">Status:</label>
                  <select
                    value={item.status}
                    disabled={updatingId === item.id}
                    onChange={(e) =>
                      handleStatusChange(item.id, e.target.value as EnquiryRow["status"])
                    }
                    className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold bg-white focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="new">new</option>
                    <option value="contacted">contacted</option>
                    <option value="closed">closed</option>
                  </select>
                  <button
                    type="button"
                    disabled={updatingId === item.id}
                    onClick={() => handleDelete(item)}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 hover:bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                <a
                  href={`mailto:${item.email}`}
                  className="inline-flex items-center gap-1.5 text-blue-700 hover:underline"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>{item.email}</span>
                </a>
                <a
                  href={`tel:${item.phone}`}
                  className="inline-flex items-center gap-1.5 text-emerald-700 hover:underline"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{item.phone}</span>
                </a>
                {item.grades && <span>Grades: {item.grades}</span>}
                {item.student_count && <span>Est. Students: {item.student_count}</span>}
              </div>

              {item.message && (
                <p className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-sm text-slate-700 whitespace-pre-wrap">
                  {item.message}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
