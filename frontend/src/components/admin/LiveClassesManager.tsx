"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Ban,
  CalendarClock,
  CheckCircle2,
  Edit3,
  Info,
  Link2,
  Loader2,
  Plus,
  Video,
  X,
} from "lucide-react";
import { formatUtcToIst, utcIsoToIstInput } from "@/lib/admin/istTime";

export interface LiveClassRow {
  id: string;
  course_id: string;
  subject_id: string;
  chapter_id: string | null;
  teacher_id: string;
  teacher_name: string;
  title: string;
  description: string;
  starts_at: string;
  duration_minutes: number;
  status: "scheduled" | "completed" | "cancelled";
  created_at: string;
  updated_at: string;
  courses: { id: string; title: string } | { id: string; title: string }[] | null;
  subjects: { id: string; title: string } | { id: string; title: string }[] | null;
  chapters: { id: string; title: string } | { id: string; title: string }[] | null;
  live_class_links:
    | { live_class_id: string; meeting_url: string }
    | { live_class_id: string; meeting_url: string }[]
    | null;
}

export interface CourseOption {
  id: string;
  title: string;
  is_active: boolean;
}

export interface SubjectOption {
  id: string;
  course_id: string;
  title: string;
  is_active: boolean;
}

export interface ChapterOption {
  id: string;
  subject_id: string;
  title: string;
  is_active: boolean;
}

export interface SubjectTeacherOption {
  teacher_id: string;
  subject_id: string;
  profiles:
    | { id: string; full_name: string; role: string; status: string }
    | { id: string; full_name: string; role: string; status: string }[]
    | null;
}

function unwrap<T>(rel: T | T[] | null | undefined): T | null {
  if (!rel) return null;
  return Array.isArray(rel) ? (rel[0] ?? null) : rel;
}

function isIstInputInPast(istInput: string): boolean {
  if (!istInput.trim()) return false;
  const parsed = new Date(`${istInput.trim()}+05:30`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.getTime() < Date.now();
}

export function LiveClassesManager({
  initialClasses,
  courses,
  subjects,
  chapters,
  subjectTeachers,
}: {
  initialClasses: LiveClassRow[];
  courses: CourseOption[];
  subjects: SubjectOption[];
  chapters: ChapterOption[];
  subjectTeachers: SubjectTeacherOption[];
}) {
  const [classes, setClasses] = useState<LiveClassRow[]>(initialClasses);
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [filterCourse, setFilterCourse] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [success, setSuccess] = useState("");

  // Create form state
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [subjectId, setSubjectId] = useState("");
  const [chapterId, setChapterId] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("60");
  const [meetingUrl, setMeetingUrl] = useState("");

  // Edit modal state
  const [editing, setEditing] = useState<LiveClassRow | null>(null);
  const [editCourseId, setEditCourseId] = useState("");
  const [editSubjectId, setEditSubjectId] = useState("");
  const [editChapterId, setEditChapterId] = useState("");
  const [editTeacherId, setEditTeacherId] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editStartsAt, setEditStartsAt] = useState("");
  const [editDuration, setEditDuration] = useState("60");
  const [editStatus, setEditStatus] = useState<"scheduled" | "completed" | "cancelled">("scheduled");
  const [editMeetingUrl, setEditMeetingUrl] = useState("");

  function clearFeedback() {
    setError("");
    setWarning("");
    setSuccess("");
  }

  function getActiveTeachersForSubject(targetSubjectId: string) {
    return subjectTeachers
      .filter((st) => st.subject_id === targetSubjectId)
      .map((st) => unwrap(st.profiles))
      .filter(
        (p): p is { id: string; full_name: string; role: string; status: string } =>
          Boolean(p && p.role === "teacher" && p.status === "active")
      );
  }

  const createSubjects = useMemo(
    () => subjects.filter((s) => s.course_id === courseId),
    [subjects, courseId]
  );
  const resolvedSubjectId = useMemo(
    () => (createSubjects.some((s) => s.id === subjectId) ? subjectId : (createSubjects[0]?.id ?? "")),
    [createSubjects, subjectId]
  );
  const createChapters = useMemo(
    () => chapters.filter((ch) => ch.subject_id === resolvedSubjectId),
    [chapters, resolvedSubjectId]
  );
  const createTeachers = useMemo(
    () => getActiveTeachersForSubject(resolvedSubjectId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [subjectTeachers, resolvedSubjectId]
  );
  const resolvedTeacherId = useMemo(
    () => (createTeachers.some((t) => t.id === teacherId) ? teacherId : (createTeachers[0]?.id ?? "")),
    [createTeachers, teacherId]
  );

  const editSubjects = useMemo(
    () => subjects.filter((s) => s.course_id === editCourseId),
    [subjects, editCourseId]
  );
  const resolvedEditSubjectId = useMemo(
    () => (editSubjects.some((s) => s.id === editSubjectId) ? editSubjectId : (editSubjects[0]?.id ?? "")),
    [editSubjects, editSubjectId]
  );
  const editChapters = useMemo(
    () => chapters.filter((ch) => ch.subject_id === resolvedEditSubjectId),
    [chapters, resolvedEditSubjectId]
  );
  const editTeachers = useMemo(
    () => getActiveTeachersForSubject(resolvedEditSubjectId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [subjectTeachers, resolvedEditSubjectId]
  );

  const filteredClasses = useMemo(() => {
    const nowMs = Date.now();
    return classes.filter((lc) => {
      const endMs = new Date(lc.starts_at).getTime() + lc.duration_minutes * 60_000;
      const isUpcoming = lc.status === "scheduled" && endMs >= nowMs;
      if (tab === "upcoming" && !isUpcoming) return false;
      if (tab === "past" && isUpcoming) return false;
      if (filterCourse !== "all" && lc.course_id !== filterCourse) return false;
      if (filterStatus !== "all" && lc.status !== filterStatus) return false;
      return true;
    });
  }, [classes, tab, filterCourse, filterStatus]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    clearFeedback();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/live-classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          subjectId: resolvedSubjectId,
          chapterId: chapterId || null,
          teacherId: resolvedTeacherId,
          title,
          description,
          startsAt,
          durationMinutes: Number(durationMinutes),
          meetingUrl,
        }),
      });
      const data = (await res.json()) as {
        liveClass?: LiveClassRow;
        warning?: string;
        error?: string;
      };
      if (!res.ok || !data.liveClass) {
        setError(data.error || "Could not schedule live class.");
        setBusy(false);
        return;
      }
      setClasses((prev) => [data.liveClass!, ...prev]);
      if (data.warning) setWarning(data.warning);
      setTitle("");
      setDescription("");
      setStartsAt("");
      setMeetingUrl("");
      setSuccess(`Live class "${data.liveClass.title}" scheduled.`);
    } catch {
      setError("Network error while scheduling class.");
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
      const res = await fetch("/api/admin/live-classes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editing.id,
          courseId: editCourseId,
          subjectId: resolvedEditSubjectId,
          chapterId: editChapterId || null,
          teacherId: editTeacherId,
          title: editTitle,
          description: editDescription,
          startsAt: editStartsAt,
          durationMinutes: Number(editDuration),
          status: editStatus,
          meetingUrl: editMeetingUrl || undefined,
        }),
      });
      const data = (await res.json()) as {
        liveClass?: LiveClassRow;
        warning?: string;
        error?: string;
      };
      if (!res.ok || !data.liveClass) {
        setError(data.error || "Could not update live class.");
        setBusy(false);
        return;
      }
      setClasses((prev) => prev.map((c) => (c.id === data.liveClass!.id ? data.liveClass! : c)));
      if (data.warning) setWarning(data.warning);
      setEditing(null);
      setSuccess(`Live class "${data.liveClass.title}" updated.`);
    } catch {
      setError("Network error while updating class.");
    } finally {
      setBusy(false);
    }
  }

  async function handleStatusChange(
    lc: LiveClassRow,
    nextStatus: "completed" | "cancelled"
  ) {
    const label = nextStatus === "cancelled" ? "cancel" : "mark as completed";
    if (!window.confirm(`Are you sure you want to ${label} "${lc.title}"?`)) return;

    clearFeedback();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/live-classes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: lc.id, status: nextStatus }),
      });
      const data = (await res.json()) as {
        liveClass?: LiveClassRow;
        warning?: string;
        error?: string;
      };
      if (!res.ok || !data.liveClass) {
        setError(data.error || "Could not update class status.");
        setBusy(false);
        return;
      }
      setClasses((prev) => prev.map((c) => (c.id === data.liveClass!.id ? data.liveClass! : c)));
      if (data.warning) setWarning(data.warning);
      setSuccess(`Class "${data.liveClass.title}" marked ${nextStatus}.`);
    } catch {
      setError("Network error while updating status.");
    } finally {
      setBusy(false);
    }
  }

  const createInPast = isIstInputInPast(startsAt);
  const editInPast = isIstInputInPast(editStartsAt);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-800 flex items-center gap-2">
        <Info className="w-4 h-4 shrink-0" />
        <span>
          Enrolled students can only see the meeting link from{" "}
          <strong>15 minutes before start until the end time</strong> (and only when status is{" "}
          <strong>scheduled</strong>).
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

      {/* Schedule Form */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4"
      >
        <h2 className="text-base font-bold text-[#0f1f4b] flex items-center gap-2">
          <Plus className="w-4 h-4 text-rose-600" />
          <span>Schedule Live Class</span>
        </h2>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Course *</label>
            <select
              required
              value={courseId}
              onChange={(e) => {
                setCourseId(e.target.value);
                setSubjectId("");
                setChapterId("");
                setTeacherId("");
              }}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-[#0f1f4b] bg-white"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Subject *</label>
            <select
              required
              value={resolvedSubjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                setChapterId("");
                setTeacherId("");
              }}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-[#0f1f4b] bg-white"
            >
              {createSubjects.length === 0 ? (
                <option value="">No subjects in course</option>
              ) : (
                createSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Chapter (Optional)
            </label>
            <select
              value={chapterId}
              onChange={(e) => setChapterId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-[#0f1f4b] bg-white"
            >
              <option value="">None</option>
              {createChapters.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Assigned Teacher *
            </label>
            <select
              required
              value={resolvedTeacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-[#0f1f4b] bg-white"
            >
              {createTeachers.length === 0 ? (
                <option value="">No assigned active teacher</option>
              ) : (
                createTeachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.full_name || "Unnamed Teacher"}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        {resolvedSubjectId && createTeachers.length === 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800 flex items-center justify-between gap-2">
            <span>No active teacher is assigned to this subject yet.</span>
            <Link href="/admin/enrolments" className="font-bold underline">
              Assign a teacher →
            </Link>
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Class Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Quadratic Equations Live Doubt Session"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0f1f4b]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Start Date &amp; Time (IST) *
            </label>
            <input
              type="datetime-local"
              required
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Duration (5–480 min) *
            </label>
            <input
              type="number"
              min={5}
              max={480}
              required
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0f1f4b]"
            />
          </div>
        </div>

        {createInPast && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800 flex items-center gap-2">
            <CalendarClock className="w-4 h-4 shrink-0" />
            <span>Warning: The selected start time is in the past (IST).</span>
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Meeting Link (HTTPS only) *
            </label>
            <input
              type="url"
              required
              value={meetingUrl}
              onChange={(e) => setMeetingUrl(e.target.value)}
              placeholder="https://meet.google.com/..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0f1f4b]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional session notes..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0f1f4b]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={busy || !resolvedSubjectId || !resolvedTeacherId}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0f1f4b] hover:bg-[#1e336b] text-white font-semibold px-4 py-2.5 text-sm transition cursor-pointer disabled:opacity-60"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Video className="w-4 h-4" />}
          <span>Schedule Class</span>
        </button>
      </form>

      {/* Tabs & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(["upcoming", "past"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold capitalize transition cursor-pointer ${
                tab === t
                  ? "bg-[#0f1f4b] text-white"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={filterCourse}
            onChange={(e) => setFilterCourse(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-[#0f1f4b] bg-white"
          >
            <option value="all">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-[#0f1f4b] bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="scheduled">Scheduled</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-[#0f1f4b]">
            {tab === "upcoming" ? "Upcoming Classes" : "Past / Closed Classes"} (
            {filteredClasses.length})
          </h2>
        </div>

        {filteredClasses.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No live classes in this view.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Class</th>
                  <th className="px-5 py-3">Course / Subject</th>
                  <th className="px-5 py-3">Teacher</th>
                  <th className="px-5 py-3">Start (IST)</th>
                  <th className="px-5 py-3">Duration</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Link</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredClasses.map((lc) => {
                  const crs = unwrap(lc.courses);
                  const sub = unwrap(lc.subjects);
                  const ch = unwrap(lc.chapters);
                  const linkRow = unwrap(lc.live_class_links);
                  const hasLink = Boolean(linkRow?.meeting_url);

                  return (
                    <tr key={lc.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3">
                        <p className="font-semibold text-[#0f1f4b]">{lc.title}</p>
                        {ch ? <p className="text-xs text-slate-500">Chapter: {ch.title}</p> : null}
                      </td>
                      <td className="px-5 py-3">
                        <p className="text-[#0f1f4b] font-medium">{crs?.title ?? "—"}</p>
                        <p className="text-xs text-slate-500">{sub?.title ?? "—"}</p>
                      </td>
                      <td className="px-5 py-3 text-slate-700">{lc.teacher_name || "—"}</td>
                      <td className="px-5 py-3 text-xs text-slate-600 whitespace-nowrap">
                        {formatUtcToIst(lc.starts_at)}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600">
                        {lc.duration_minutes} min
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            lc.status === "scheduled"
                              ? "bg-blue-50 text-blue-700"
                              : lc.status === "completed"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-red-50 text-red-700"
                          }`}
                        >
                          {lc.status}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            hasLink
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          <Link2 className="w-3 h-3" />
                          <span>{hasLink ? "Link set" : "Link missing"}</span>
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(lc);
                            setEditCourseId(lc.course_id);
                            setEditSubjectId(lc.subject_id);
                            setEditChapterId(lc.chapter_id ?? "");
                            setEditTeacherId(lc.teacher_id);
                            setEditTitle(lc.title);
                            setEditDescription(lc.description);
                            setEditStartsAt(utcIsoToIstInput(lc.starts_at));
                            setEditDuration(String(lc.duration_minutes));
                            setEditStatus(lc.status);
                            setEditMeetingUrl(linkRow?.meeting_url ?? "");
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        {lc.status === "scheduled" && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleStatusChange(lc, "completed")}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                            >
                              Complete
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleStatusChange(lc, "cancelled")}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>Cancel</span>
                            </button>
                          </>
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

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0f1f4b]">Edit Live Class</h3>
              <button type="button" onClick={() => setEditing(null)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Course *</label>
                <select
                  value={editCourseId}
                  onChange={(e) => {
                    setEditCourseId(e.target.value);
                    setEditSubjectId("");
                    setEditChapterId("");
                  }}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b] bg-white"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Subject *</label>
                <select
                  value={resolvedEditSubjectId}
                  onChange={(e) => {
                    setEditSubjectId(e.target.value);
                    setEditChapterId("");
                  }}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b] bg-white"
                >
                  {editSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Chapter</label>
                <select
                  value={editChapterId}
                  onChange={(e) => setEditChapterId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b] bg-white"
                >
                  <option value="">None</option>
                  {editChapters.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Teacher *</label>
                <select
                  value={editTeacherId}
                  onChange={(e) => setEditTeacherId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b] bg-white"
                >
                  {!editTeachers.some((t) => t.id === editing.teacher_id) && (
                    <option value={editing.teacher_id}>
                      {editing.teacher_name || "Current Teacher"} (current)
                    </option>
                  )}
                  {editTeachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.full_name || "Unnamed Teacher"}
                    </option>
                  ))}
                </select>
              </div>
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
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Start (IST) *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={editStartsAt}
                  onChange={(e) => setEditStartsAt(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Duration (min) *
                </label>
                <input
                  type="number"
                  min={5}
                  max={480}
                  required
                  value={editDuration}
                  onChange={(e) => setEditDuration(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Status *</label>
                <select
                  value={editStatus}
                  onChange={(e) =>
                    setEditStatus(e.target.value as "scheduled" | "completed" | "cancelled")
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b] bg-white"
                >
                  <option value="scheduled">Scheduled</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Meeting Link (HTTPS)
                </label>
                <input
                  type="url"
                  value={editMeetingUrl}
                  onChange={(e) => setEditMeetingUrl(e.target.value)}
                  placeholder="https://meet.google.com/..."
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
            </div>

            {editInPast && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                Warning: The selected start time is in the past (IST).
              </p>
            )}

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
