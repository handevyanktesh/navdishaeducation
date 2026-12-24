"use client";

import { useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Info,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { formatUtcToIst, utcIsoToIstInput } from "@/lib/admin/istTime";

export interface BannerRow {
  id: string;
  title: string;
  description: string;
  image_path: string | null;
  link_url: string | null;
  audience: "all" | "students" | "teachers";
  status: "shown" | "hidden";
  display_order: number;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  updated_at: string;
}

function getBannerImageUrl(path: string | null): string | null {
  if (!path) return null;
  const supabase = createSupabaseBrowserClient();
  if (!supabase) return null;
  const { data } = supabase.storage.from("banners").getPublicUrl(path);
  return data.publicUrl;
}

export function BannersManager({ initialBanners }: { initialBanners: BannerRow[] }) {
  const [banners, setBanners] = useState<BannerRow[]>(initialBanners);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [success, setSuccess] = useState("");

  // Create form
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [audience, setAudience] = useState<"all" | "students" | "teachers">("all");
  const [status, setStatus] = useState<"shown" | "hidden">("hidden");
  const [displayOrder, setDisplayOrder] = useState("0");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);

  // Edit modal
  const [editing, setEditing] = useState<BannerRow | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editAudience, setEditAudience] = useState<"all" | "students" | "teachers">("all");
  const [editStatus, setEditStatus] = useState<"shown" | "hidden">("hidden");
  const [editOrder, setEditOrder] = useState("0");
  const [editStartsAt, setEditStartsAt] = useState("");
  const [editEndsAt, setEditEndsAt] = useState("");
  const [editLinkUrl, setEditLinkUrl] = useState("");
  const [editImagePath, setEditImagePath] = useState<string | null>(null);
  const [editFile, setEditFile] = useState<File | null>(null);

  function clearFeedback() {
    setError("");
    setWarning("");
    setSuccess("");
  }

  async function uploadBannerImage(selectedFile: File): Promise<string | null> {
    const formData = new FormData();
    formData.append("file", selectedFile);

    const res = await fetch("/api/admin/banners/upload", {
      method: "POST",
      body: formData,
    });
    const data = (await res.json()) as { path?: string; error?: string };
    if (!res.ok || !data.path) {
      throw new Error(data.error || "Image upload failed.");
    }
    return data.path;
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    clearFeedback();
    setBusy(true);
    try {
      let imagePath: string | null = null;
      if (file) {
        imagePath = await uploadBannerImage(file);
      }

      const res = await fetch("/api/admin/banners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          audience,
          status,
          displayOrder: Number(displayOrder || 0),
          startsAt: startsAt || null,
          endsAt: endsAt || null,
          linkUrl: linkUrl || null,
          imagePath,
        }),
      });
      const data = (await res.json()) as {
        banner?: BannerRow;
        warning?: string;
        error?: string;
      };
      if (!res.ok || !data.banner) {
        setError(data.error || "Could not create banner.");
        setBusy(false);
        return;
      }
      setBanners((prev) =>
        [...prev, data.banner!].sort((a, b) => a.display_order - b.display_order)
      );
      if (data.warning) setWarning(data.warning);
      setTitle("");
      setDescription("");
      setLinkUrl("");
      setStartsAt("");
      setEndsAt("");
      setDisplayOrder("0");
      setFile(null);
      setSuccess(`Banner "${data.banner.title}" created.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save banner.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    clearFeedback();
    setBusy(true);
    try {
      let nextImagePath = editImagePath;
      if (editFile) {
        nextImagePath = await uploadBannerImage(editFile);
      }

      const res = await fetch("/api/admin/banners", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editing.id,
          title: editTitle,
          description: editDescription,
          audience: editAudience,
          status: editStatus,
          displayOrder: Number(editOrder || 0),
          startsAt: editStartsAt || null,
          endsAt: editEndsAt || null,
          linkUrl: editLinkUrl || null,
          imagePath: nextImagePath,
        }),
      });
      const data = (await res.json()) as {
        banner?: BannerRow;
        warning?: string;
        error?: string;
      };
      if (!res.ok || !data.banner) {
        setError(data.error || "Could not update banner.");
        setBusy(false);
        return;
      }
      setBanners((prev) =>
        prev
          .map((b) => (b.id === data.banner!.id ? data.banner! : b))
          .sort((a, b) => a.display_order - b.display_order)
      );
      if (data.warning) setWarning(data.warning);
      setEditing(null);
      setEditFile(null);
      setSuccess(`Banner "${data.banner.title}" updated.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update banner.");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleStatus(banner: BannerRow) {
    clearFeedback();
    setBusy(true);
    try {
      const nextStatus = banner.status === "shown" ? "hidden" : "shown";
      const res = await fetch("/api/admin/banners", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: banner.id, status: nextStatus }),
      });
      const data = (await res.json()) as {
        banner?: BannerRow;
        warning?: string;
        error?: string;
      };
      if (!res.ok || !data.banner) {
        setError(data.error || "Could not toggle banner.");
        setBusy(false);
        return;
      }
      setBanners((prev) => prev.map((b) => (b.id === data.banner!.id ? data.banner! : b)));
      if (data.warning) setWarning(data.warning);
      setSuccess(`Banner "${data.banner.title}" is now ${data.banner.status}.`);
    } catch {
      setError("Network error while updating banner.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(banner: BannerRow) {
    if (!window.confirm(`Permanently delete banner "${banner.title}"?`)) return;
    clearFeedback();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/banners", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: banner.id }),
      });
      const data = (await res.json()) as { warning?: string; error?: string };
      if (!res.ok) {
        setError(data.error || "Could not delete banner.");
        setBusy(false);
        return;
      }
      setBanners((prev) => prev.filter((b) => b.id !== banner.id));
      if (data.warning) setWarning(data.warning);
      setSuccess(`Banner "${banner.title}" deleted.`);
    } catch {
      setError("Network error while deleting banner.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 flex items-center gap-2">
        <Info className="w-4 h-4 shrink-0" />
        <span>
          Uploaded banner images are stored in the public <code>banners</code> bucket. Even when a
          banner is set to <strong>hidden</strong>, its image URL remains reachable to anyone who
          has the direct URL.
        </span>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {warning && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{warning}</span>
        </div>
      )}
      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Create Banner Form */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4"
      >
        <h2 className="text-base font-bold text-[#0f1f4b] flex items-center gap-2">
          <Plus className="w-4 h-4 text-purple-600" />
          <span>Create Banner</span>
        </h2>

        <div className="grid sm:grid-cols-4 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Scholarship Mock Test This Sunday"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0f1f4b]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Audience *</label>
            <select
              value={audience}
              onChange={(e) => setAudience(e.target.value as "all" | "students" | "teachers")}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-[#0f1f4b] bg-white"
            >
              <option value="all">All</option>
              <option value="students">Students</option>
              <option value="teachers">Teachers</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Status *</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as "shown" | "hidden")}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-[#0f1f4b] bg-white"
            >
              <option value="hidden">Hidden</option>
              <option value="shown">Shown</option>
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Display Order
            </label>
            <input
              type="number"
              value={displayOrder}
              onChange={(e) => setDisplayOrder(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0f1f4b]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Start Date (IST)
            </label>
            <input
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              End Date (IST)
            </label>
            <input
              type="datetime-local"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Optional HTTPS Link
            </label>
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://www.navdishaeducation.com/..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0f1f4b]"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional announcement details..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-[#0f1f4b]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Banner Image (PNG/JPEG/WebP, max 2 MB)
            </label>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-600 bg-white"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0f1f4b] hover:bg-[#1e336b] text-white font-semibold px-4 py-2.5 text-sm transition cursor-pointer disabled:opacity-60"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
          <span>Create Banner</span>
        </button>
      </form>

      {/* Banners Table */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-[#0f1f4b]">Banners ({banners.length})</h2>
        </div>

        {banners.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No banners created yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Image</th>
                  <th className="px-5 py-3">Title</th>
                  <th className="px-5 py-3">Audience</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Schedule (IST)</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {banners.map((b) => {
                  const thumbUrl = getBannerImageUrl(b.image_path);
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3 text-slate-600">{b.display_order}</td>
                      <td className="px-5 py-3">
                        {thumbUrl ? (
                          <img
                            src={thumbUrl}
                            alt={b.title}
                            className="h-12 w-20 rounded-lg object-cover border border-slate-200"
                          />
                        ) : (
                          <span className="text-xs text-slate-400">No image</span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <p className="font-semibold text-[#0f1f4b]">{b.title}</p>
                        {b.description ? (
                          <p className="text-xs text-slate-500 line-clamp-1">{b.description}</p>
                        ) : null}
                      </td>
                      <td className="px-5 py-3 capitalize text-slate-700">{b.audience}</td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            b.status === "shown"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600">
                        <div>From: {formatUtcToIst(b.starts_at)}</div>
                        <div>To: {formatUtcToIst(b.ends_at)}</div>
                      </td>
                      <td className="px-5 py-3 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(b);
                            setEditTitle(b.title);
                            setEditDescription(b.description);
                            setEditAudience(b.audience);
                            setEditStatus(b.status);
                            setEditOrder(String(b.display_order));
                            setEditStartsAt(utcIsoToIstInput(b.starts_at));
                            setEditEndsAt(utcIsoToIstInput(b.ends_at));
                            setEditLinkUrl(b.link_url ?? "");
                            setEditImagePath(b.image_path);
                            setEditFile(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleToggleStatus(b)}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
                        >
                          {b.status === "shown" ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>Hide</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5" />
                              <span>Show</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDelete(b)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0f1f4b]">Edit Banner</h3>
              <button type="button" onClick={() => setEditing(null)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Audience</label>
                <select
                  value={editAudience}
                  onChange={(e) =>
                    setEditAudience(e.target.value as "all" | "students" | "teachers")
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b] bg-white"
                >
                  <option value="all">All</option>
                  <option value="students">Students</option>
                  <option value="teachers">Teachers</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as "shown" | "hidden")}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b] bg-white"
                >
                  <option value="hidden">Hidden</option>
                  <option value="shown">Shown</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Display Order
                </label>
                <input
                  type="number"
                  value={editOrder}
                  onChange={(e) => setEditOrder(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  HTTPS Link
                </label>
                <input
                  type="url"
                  value={editLinkUrl}
                  onChange={(e) => setEditLinkUrl(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Start (IST)
                </label>
                <input
                  type="datetime-local"
                  value={editStartsAt}
                  onChange={(e) => setEditStartsAt(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">End (IST)</label>
                <input
                  type="datetime-local"
                  value={editEndsAt}
                  onChange={(e) => setEditEndsAt(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
                />
              </div>
              <div className="sm:col-span-2 space-y-2">
                <label className="block text-xs font-semibold text-slate-600">
                  Replace Image (PNG/JPEG/WebP, max 2 MB)
                </label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => setEditFile(e.target.files?.[0] ?? null)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-600 bg-white"
                />
                {editImagePath && !editFile && (
                  <button
                    type="button"
                    onClick={() => setEditImagePath(null)}
                    className="text-xs font-semibold text-red-700 hover:underline"
                  >
                    Remove existing image
                  </button>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-[#0f1f4b] text-white px-4 py-2 text-sm font-semibold"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
