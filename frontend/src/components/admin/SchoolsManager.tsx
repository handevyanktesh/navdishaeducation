"use client";

import { useState } from "react";
import { AlertCircle, Building2, CheckCircle2, Loader2, Plus } from "lucide-react";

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
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleCreateSchool(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch("/api/admin/schools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, city, board }),
      });

      const data = (await res.json()) as { school?: SchoolRow; error?: string };
      if (!res.ok || !data.school) {
        setError(data.error || "Could not create school.");
        setLoading(false);
        return;
      }

      setSchools((prev) => [data.school!, ...prev]);
      setName("");
      setCity("");
      setSuccess(`Added school "${data.school.name}".`);
    } catch {
      setError("Network error while creating school.");
    } finally {
      setLoading(false);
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
            {schools.map((school) => (
              <div
                key={school.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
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
                <span className="text-xs text-slate-400">
                  Added {new Date(school.created_at).toLocaleDateString("en-IN")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
