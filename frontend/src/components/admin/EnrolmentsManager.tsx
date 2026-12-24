"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Info,
  Loader2,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { formatUtcToIst, utcIsoToIstInput } from "@/lib/admin/istTime";

export interface EnrolmentRow {
  id: string;
  student_id: string;
  course_id: string;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  updated_at: string;
  profiles:
    | {
        id: string;
        full_name: string;
        email: string;
        school_id: string | null;
        schools: { name: string } | { name: string }[] | null;
      }
    | {
        id: string;
        full_name: string;
        email: string;
        school_id: string | null;
        schools: { name: string } | { name: string }[] | null;
      }[]
    | null;
  courses:
    | { id: string; title: string; kind: string; grade: number | null }
    | { id: string; title: string; kind: string; grade: number | null }[]
    | null;
}

export interface AssignmentRow {
  id: string;
  teacher_id: string;
  subject_id: string;
  created_at: string;
  profiles:
    | { id: string; full_name: string; email: string }
    | { id: string; full_name: string; email: string }[]
    | null;
  subjects:
    | {
        id: string;
        title: string;
        course_id: string;
        courses: { id: string; title: string } | { id: string; title: string }[] | null;
      }
    | {
        id: string;
        title: string;
        course_id: string;
        courses: { id: string; title: string } | { id: string; title: string }[] | null;
      }[]
    | null;
}

export interface CourseOption {
  id: string;
  title: string;
  kind: string;
  grade: number | null;
  is_active: boolean;
}

export interface SubjectOption {
  id: string;
  course_id: string;
  title: string;
  is_active: boolean;
  courses: { id: string; title: string } | { id: string; title: string }[] | null;
}

export interface SchoolOption {
  id: string;
  name: string;
}

export interface PersonOption {
  id: string;
  full_name: string;
  email: string;
  school_id: string | null;
  schools: { name: string } | { name: string }[] | null;
}

function unwrap<T>(rel: T | T[] | null | undefined): T | null {
  if (!rel) return null;
  return Array.isArray(rel) ? (rel[0] ?? null) : rel;
}

export function EnrolmentsManager({
  initialEnrolments,
  initialAssignments,
  courses,
  subjects,
  schools,
  activeStudents,
  activeTeachers,
}: {
  initialEnrolments: EnrolmentRow[];
  initialAssignments: AssignmentRow[];
  courses: CourseOption[];
  subjects: SubjectOption[];
  schools: SchoolOption[];
  activeStudents: PersonOption[];
  activeTeachers: PersonOption[];
}) {
  const [tab, setTab] = useState<"enrolments" | "teachers">("enrolments");
  const [enrolments, setEnrolments] = useState<EnrolmentRow[]>(initialEnrolments);
  const [assignments, setAssignments] = useState<AssignmentRow[]>(initialAssignments);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [success, setSuccess] = useState("");

  // Enrolments filters
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCourse, setFilterCourse] = useState("all");
  const [filterActive, setFilterActive] = useState("all");

  // Enrol students form
  const [enrolCourseId, setEnrolCourseId] = useState(courses[0]?.id ?? "");
  const [enrolStartsAt, setEnrolStartsAt] = useState("");
  const [enrolEndsAt, setEnrolEndsAt] = useState("");
  const [studentSearch, setStudentSearch] = useState("");
  const [studentSchoolFilter, setStudentSchoolFilter] = useState("all");
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);

  // Edit enrolment modal
  const [editingEnrolment, setEditingEnrolment] = useState<EnrolmentRow | null>(null);
  const [editStartsAt, setEditStartsAt] = useState("");
  const [editEndsAt, setEditEndsAt] = useState("");

  // Teacher assignment form
  const [assignTeacherId, setAssignTeacherId] = useState(activeTeachers[0]?.id ?? "");
  const [assignSubjectId, setAssignSubjectId] = useState(subjects[0]?.id ?? "");

  function clearFeedback() {
    setError("");
    setWarning("");
    setSuccess("");
  }

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return activeStudents.filter((s) => {
      if (studentSchoolFilter !== "all" && (s.school_id ?? "none") !== studentSchoolFilter) {
        return false;
      }
      if (q) {
        const name = (s.full_name || "").toLowerCase();
        const email = s.email.toLowerCase();
        if (!name.includes(q) && !email.includes(q)) return false;
      }
      return true;
    });
  }, [activeStudents, studentSearch, studentSchoolFilter]);

  const filteredEnrolments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrolments.filter((e) => {
      if (filterCourse !== "all" && e.course_id !== filterCourse) return false;
      if (filterActive === "active" && !e.is_active) return false;
      if (filterActive === "inactive" && e.is_active) return false;
      if (q) {
        const prof = unwrap(e.profiles);
        const name = (prof?.full_name || "").toLowerCase();
        const email = (prof?.email || "").toLowerCase();
        if (!name.includes(q) && !email.includes(q)) return false;
      }
      return true;
    });
  }, [enrolments, searchQuery, filterCourse, filterActive]);

  const subjectsByCourse = useMemo(() => {
    const groups = new Map<string, { courseTitle: string; items: SubjectOption[] }>();
    for (const s of subjects) {
      const courseTitle = unwrap(s.courses)?.title ?? "Other";
      const existing = groups.get(s.course_id);
      if (existing) {
        existing.items.push(s);
      } else {
        groups.set(s.course_id, { courseTitle, items: [s] });
      }
    }
    return Array.from(groups.values());
  }, [subjects]);

  function toggleStudent(id: string) {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleEnrolStudents(e: React.FormEvent) {
    e.preventDefault();
    clearFeedback();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/enrolments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: enrolCourseId,
          studentIds: selectedStudentIds,
          startsAt: enrolStartsAt || null,
          endsAt: enrolEndsAt || null,
        }),
      });
      const data = (await res.json()) as {
        enrolments?: EnrolmentRow[];
        message?: string;
        warning?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Could not enrol students.");
        setBusy(false);
        return;
      }
      if (data.enrolments?.length) {
        setEnrolments((prev) => [...data.enrolments!, ...prev]);
      }
      if (data.warning) setWarning(data.warning);
      setSuccess(data.message || "Enrolments saved.");
      setSelectedStudentIds([]);
    } catch {
      setError("Network error while enrolling students.");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleEnrolment(enrolment: EnrolmentRow) {
    clearFeedback();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/enrolments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: enrolment.id, isActive: !enrolment.is_active }),
      });
      const data = (await res.json()) as {
        enrolment?: EnrolmentRow;
        warning?: string;
        error?: string;
      };
      if (!res.ok || !data.enrolment) {
        setError(data.error || "Could not update enrolment.");
        setBusy(false);
        return;
      }
      setEnrolments((prev) => prev.map((e) => (e.id === data.enrolment!.id ? data.enrolment! : e)));
      if (data.warning) setWarning(data.warning);
      setSuccess(`Enrolment ${data.enrolment.is_active ? "reactivated" : "deactivated"}.`);
    } catch {
      setError("Network error while updating enrolment.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEnrolmentDates(e: React.FormEvent) {
    e.preventDefault();
    if (!editingEnrolment) return;
    clearFeedback();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/enrolments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingEnrolment.id,
          startsAt: editStartsAt || null,
          endsAt: editEndsAt || null,
        }),
      });
      const data = (await res.json()) as {
        enrolment?: EnrolmentRow;
        warning?: string;
        error?: string;
      };
      if (!res.ok || !data.enrolment) {
        setError(data.error || "Could not update dates.");
        setBusy(false);
        return;
      }
      setEnrolments((prev) => prev.map((item) => (item.id === data.enrolment!.id ? data.enrolment! : item)));
      if (data.warning) setWarning(data.warning);
      setEditingEnrolment(null);
      setSuccess("Enrolment dates updated.");
    } catch {
      setError("Network error while updating dates.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAssignTeacher(e: React.FormEvent) {
    e.preventDefault();
    clearFeedback();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/subject-teachers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teacherId: assignTeacherId,
          subjectId: assignSubjectId,
        }),
      });
      const data = (await res.json()) as {
        assignment?: AssignmentRow;
        warning?: string;
        error?: string;
      };
      if (!res.ok || !data.assignment) {
        setError(data.error || "Could not assign teacher.");
        setBusy(false);
        return;
      }
      setAssignments((prev) => [data.assignment!, ...prev]);
      if (data.warning) setWarning(data.warning);
      setSuccess("Teacher assigned to subject.");
    } catch {
      setError("Network error while assigning teacher.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveAssignment(assignment: AssignmentRow) {
    if (!window.confirm("Remove this teacher from the subject?")) return;
    clearFeedback();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/subject-teachers", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: assignment.id }),
      });
      const data = (await res.json()) as { warning?: string; error?: string };
      if (!res.ok) {
        setError(data.error || "Could not remove assignment.");
        setBusy(false);
        return;
      }
      setAssignments((prev) => prev.filter((a) => a.id !== assignment.id));
      if (data.warning) setWarning(data.warning);
      setSuccess("Teacher assignment removed.");
    } catch {
      setError("Network error while removing assignment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => {
            clearFeedback();
            setTab("enrolments");
          }}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition cursor-pointer ${
            tab === "enrolments"
              ? "bg-[#0f1f4b] text-white"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Enrolments ({enrolments.length})</span>
        </button>
        <button
          type="button"
          onClick={() => {
            clearFeedback();
            setTab("teachers");
          }}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition cursor-pointer ${
            tab === "teachers"
              ? "bg-[#0f1f4b] text-white"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>Teacher Assignments ({assignments.length})</span>
        </button>
      </div>

      {/* Feedback */}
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

      {/* TAB 1: ENROLMENTS */}
      {tab === "enrolments" && (
        <div className="space-y-6">
          <form
            onSubmit={handleEnrolStudents}
            className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4"
          >
            <h2 className="text-base font-bold text-[#0f1f4b] flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-600" />
              <span>Enrol Active Students</span>
            </h2>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Course *</label>
                <select
                  required
                  value={enrolCourseId}
                  onChange={(e) => setEnrolCourseId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0f1f4b] bg-white"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} {!c.is_active ? "(Archived)" : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Start Date (IST, optional)
                </label>
                <input
                  type="datetime-local"
                  value={enrolStartsAt}
                  onChange={(e) => setEnrolStartsAt(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  End Date (IST, optional)
                </label>
                <input
                  type="datetime-local"
                  value={enrolEndsAt}
                  onChange={(e) => setEnrolEndsAt(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
                />
              </div>
            </div>

            {/* Student Picker */}
            <div className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/50">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Select Active Students ({selectedStudentIds.length} selected)
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedStudentIds(filteredStudents.map((s) => s.id))}
                    className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                  >
                    Select visible ({filteredStudents.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedStudentIds([])}
                    className="text-xs font-semibold text-slate-600 hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Search active student by name or email..."
                    className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-[#0f1f4b]"
                  />
                </div>
                <select
                  value={studentSchoolFilter}
                  onChange={(e) => setStudentSchoolFilter(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-[#0f1f4b]"
                >
                  <option value="all">All Schools</option>
                  {schools.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {sc.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="max-h-52 overflow-y-auto rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                {filteredStudents.length === 0 ? (
                  <p className="p-4 text-xs text-slate-500 text-center">
                    No active students match your filter.
                  </p>
                ) : (
                  filteredStudents.map((s) => {
                    const checked = selectedStudentIds.includes(s.id);
                    const schoolName = unwrap(s.schools)?.name ?? "No school";
                    return (
                      <label
                        key={s.id}
                        className="flex items-center justify-between px-3.5 py-2 text-xs hover:bg-slate-50 cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleStudent(s.id)}
                            className="rounded border-slate-300"
                          />
                          <span className="font-semibold text-[#0f1f4b]">
                            {s.full_name || "—"}
                          </span>
                          <span className="text-slate-500">{s.email}</span>
                        </span>
                        <span className="text-slate-400">{schoolName}</span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={busy || selectedStudentIds.length === 0 || !enrolCourseId}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0f1f4b] hover:bg-[#1e336b] text-white font-semibold px-4 py-2.5 text-sm transition cursor-pointer disabled:opacity-60"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              <span>Enrol Selected Students</span>
            </button>
          </form>

          {/* Enrolments List */}
          <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-[#0f1f4b]">
                Enrolments ({filteredEnrolments.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search student name/email..."
                  className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-[#0f1f4b]"
                />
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
                  value={filterActive}
                  onChange={(e) => setFilterActive(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-[#0f1f4b] bg-white"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>

            {filteredEnrolments.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">No enrolments found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Student</th>
                      <th className="px-5 py-3">Course</th>
                      <th className="px-5 py-3">Starts (IST)</th>
                      <th className="px-5 py-3">Ends (IST)</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredEnrolments.map((enr) => {
                      const stu = unwrap(enr.profiles);
                      const crs = unwrap(enr.courses);
                      return (
                        <tr key={enr.id} className="hover:bg-slate-50/60">
                          <td className="px-5 py-3">
                            <p className="font-semibold text-[#0f1f4b]">
                              {stu?.full_name || "—"}
                            </p>
                            <p className="text-xs text-slate-500">{stu?.email ?? ""}</p>
                          </td>
                          <td className="px-5 py-3 text-slate-700">{crs?.title ?? "—"}</td>
                          <td className="px-5 py-3 text-xs text-slate-600">
                            {formatUtcToIst(enr.starts_at)}
                          </td>
                          <td className="px-5 py-3 text-xs text-slate-600">
                            {formatUtcToIst(enr.ends_at)}
                          </td>
                          <td className="px-5 py-3">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                enr.is_active
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {enr.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingEnrolment(enr);
                                setEditStartsAt(utcIsoToIstInput(enr.starts_at));
                                setEditEndsAt(utcIsoToIstInput(enr.ends_at));
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit Dates</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleToggleEnrolment(enr)}
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
                            >
                              {enr.is_active ? "Deactivate" : "Reactivate"}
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
        </div>
      )}

      {/* TAB 2: TEACHER ASSIGNMENTS */}
      {tab === "teachers" && (
        <div className="space-y-6">
          <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-800 flex items-center gap-2">
            <Info className="w-4 h-4 shrink-0" />
            <span>
              A teacher only sees classes and content for subjects they are assigned to.
            </span>
          </div>

          <form
            onSubmit={handleAssignTeacher}
            className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4"
          >
            <h2 className="text-base font-bold text-[#0f1f4b]">Assign Teacher to Subject</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Active Teacher *
                </label>
                <select
                  required
                  value={assignTeacherId}
                  onChange={(e) => setAssignTeacherId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0f1f4b] bg-white"
                >
                  {activeTeachers.length === 0 ? (
                    <option value="">No active teachers</option>
                  ) : (
                    activeTeachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.full_name || t.email} ({t.email})
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Subject (grouped by course) *
                </label>
                <select
                  required
                  value={assignSubjectId}
                  onChange={(e) => setAssignSubjectId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0f1f4b] bg-white"
                >
                  {subjectsByCourse.length === 0 ? (
                    <option value="">No subjects available</option>
                  ) : (
                    subjectsByCourse.map((grp) => (
                      <optgroup key={grp.courseTitle} label={grp.courseTitle}>
                        {grp.items.map((sub) => (
                          <option key={sub.id} value={sub.id}>
                            {sub.title} {!sub.is_active ? "(Archived)" : ""}
                          </option>
                        ))}
                      </optgroup>
                    ))
                  )}
                </select>
              </div>
            </div>
            <button
              type="submit"
              disabled={busy || !assignTeacherId || !assignSubjectId}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0f1f4b] hover:bg-[#1e336b] text-white font-semibold px-4 py-2.5 text-sm transition cursor-pointer disabled:opacity-60"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              <span>Assign Teacher</span>
            </button>
          </form>

          <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-[#0f1f4b]">
                Subject Assignments ({assignments.length})
              </h2>
            </div>
            {assignments.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No teacher assignments yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Teacher</th>
                      <th className="px-5 py-3">Course</th>
                      <th className="px-5 py-3">Subject</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {assignments.map((a) => {
                      const teacher = unwrap(a.profiles);
                      const sub = unwrap(a.subjects);
                      const crs = unwrap(sub?.courses);
                      return (
                        <tr key={a.id} className="hover:bg-slate-50/60">
                          <td className="px-5 py-3">
                            <p className="font-semibold text-[#0f1f4b]">
                              {teacher?.full_name || "—"}
                            </p>
                            <p className="text-xs text-slate-500">{teacher?.email ?? ""}</p>
                          </td>
                          <td className="px-5 py-3 text-slate-600">{crs?.title ?? "—"}</td>
                          <td className="px-5 py-3 font-medium text-[#0f1f4b]">
                            {sub?.title ?? "—"}
                          </td>
                          <td className="px-5 py-3 text-right">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleRemoveAssignment(a)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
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
        </div>
      )}

      {/* EDIT ENROLMENT DATES MODAL */}
      {editingEnrolment && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEnrolmentDates}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0f1f4b]">Edit Enrolment Dates (IST)</h3>
              <button
                type="button"
                onClick={() => setEditingEnrolment(null)}
                className="text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Start Date (IST)
              </label>
              <input
                type="datetime-local"
                value={editStartsAt}
                onChange={(e) => setEditStartsAt(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                End Date (IST)
              </label>
              <input
                type="datetime-local"
                value={editEndsAt}
                onChange={(e) => setEditEndsAt(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingEnrolment(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-[#0f1f4b] text-white px-4 py-2 text-sm font-semibold"
              >
                Save Dates
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
