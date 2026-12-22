"use client";

import { useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle2,
  Edit3,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";

export interface SchoolRow {
  id: string;
  name: string;
  city: string | null;
  board: string | null;
  created_at: string;
}

export function SchoolsManager({ initialSchools }: { initialSchools: SchoolRow[] }) {
  const [schools, setSchools] = useState<SchoolRow[]>(initialSchools);
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [board, setBoard] = useState("Maharashtra State Board");
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [success, setSuccess] = useState("");

  const [editingSchool, setEditingSchool] = useState<SchoolRow | null>(null);
  const [editName, setEditName] = useState("");
  const [editCity, setEditCity] = useState("");
  const [editBoard, setEditBoard] = useState("Maharashtra State Board");

  function clearFeedback() {
    setError("");
    setWarning("");
    setSuccess("");
  }

  async function handleCreateSchool(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    clearFeedback();

    try {
      const res = await fetch("/api/admin/schools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, city, board }),
      });

      const data = (await res.json()) as {
        school?: SchoolRow;
        warning?: string;
        error?: string;
      };
      if (!res.ok || !data.school) {
        setError(data.error || "Could not create school.");
        return;
      }

      setSchools((prev) => [data.school!, ...prev]);
      setName("");
      setCity("");
      if (data.warning) setWarning(data.warning);
      setSuccess(`Added school "${data.school.name}".`);
    } catch {
      setError("Network error while creating school.");
    } finally {
      setLoading(false);
    }
  }

  function openEditModal(school: SchoolRow) {
    setEditingSchool(school);
    setEditName(school.name);
    setEditCity(school.city ?? "");
    setEditBoard(school.board ?? "Maharashtra State Board");
  }

  async function handleSaveEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editingSchool) return;

    clearFeedback();
    setBusyId(editingSchool.id);

    try {
      const res = await fetch("/api/admin/schools", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingSchool.id,
          name: editName,
          city: editCity,
          board: editBoard,
        }),
      });

      const data = (await res.json()) as {
        school?: SchoolRow;
        warning?: string;
        error?: string;
      };
      if (!res.ok || !data.school) {
        setError(data.error || "Could not update school.");
        return;
      }

      setSchools((prev) => prev.map((s) => (s.id === data.school!.id ? data.school! : s)));
      if (data.warning) setWarning(data.warning);
      setSuccess(`Updated school "${data.school.name}".`);
      setEditingSchool(null);
    } catch {
      setError("Network error while updating school.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteSchool(school: SchoolRow) {
    if (!window.confirm(`Delete school "${school.name}"?`)) return;

    clearFeedback();
    setBusyId(school.id);

    try {
      const res = await fetch(`/api/admin/schools?id=${encodeURIComponent(school.id)}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as {
        success?: boolean;
        warning?: string;
        error?: string;
      };

      if (!res.ok) {
        setError(data.error || "Could not delete school.");
        return;
      }

      setSchools((prev) => prev.filter((s) => s.id !== school.id));
      if (data.warning) setWarning(data.warning);
      setSuccess(`Deleted school "${school.name}".`);
    } catch {
      setError("Network error while deleting school.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleCreateSchool}
        className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xs"
      >
        <h2 className="text-base font-bold text-[#0f1f4b]">Add Partner School</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              School Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Vidya Mandir High School"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              City / District
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Pune"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Board</label>
            <select
              value={board}
              onChange={(e) => setBoard(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            >
              <option>Maharashtra State Board</option>
              <option>CBSE</option>
              <option>ICSE</option>
              <option>Other</option>
            </select>
          </div>
        </div>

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

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold px-6 py-2.5 transition cursor-pointer"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          <span>Add School</span>
        </button>
      </form>

      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#0f1f4b]">
            Partner Schools ({schools.length})
          </h2>
        </div>

        {schools.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No schools added yet. Add your first partner school above.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {schools.map((school) => {
              const isBusy = busyId === school.id;
              return (
                <div
                  key={school.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#0f1f4b]">{school.name}</p>
                      <p className="text-xs text-slate-500">
                        {[school.city, school.board].filter(Boolean).join(" · ") || "—"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 mr-2">
                      Added {new Date(school.created_at).toLocaleDateString("en-IN")}
                    </span>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openEditModal(school)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 hover:bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-50"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDeleteSchool(school)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 hover:bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {editingSchool && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0f1f4b]">Edit School</h3>
              <button
                type="button"
                onClick={() => setEditingSchool(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                School Name *
              </label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                City / District
              </label>
              <input
                type="text"
                value={editCity}
                onChange={(e) => setEditCity(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Board</label>
              <select
                value={editBoard}
                onChange={(e) => setEditBoard(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white focus:border-blue-600 focus:outline-none"
              >
                <option>Maharashtra State Board</option>
                <option>CBSE</option>
                <option>ICSE</option>
                <option>Other</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingSchool(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === editingSchool.id}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f1f4b] hover:bg-blue-900 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
              >
                {busyId === editingSchool.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Save Changes</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
