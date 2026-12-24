"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Archive,
  BookOpen,
  CheckCircle2,
  Edit3,
  FolderTree,
  Layers,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";

export interface BoardRow {
  id: string;
  name: string;
  slug: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CourseRow {
  id: string;
  board_id: string | null;
  grade: number | null;
  kind: "board" | "foundation";
  title: string;
  description: string;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
  boards: { name: string } | { name: string }[] | null;
}

export interface SubjectRow {
  id: string;
  course_id: string;
  title: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ChapterRow {
  id: string;
  subject_id: string;
  title: string;
  description: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

type TabKey = "boards" | "courses" | "subjects";

function getBoardName(rel: { name: string } | { name: string }[] | null): string {
  if (!rel) return "—";
  if (Array.isArray(rel)) return rel[0]?.name ?? "—";
  return rel.name;
}

export function CatalogueManager({
  initialBoards,
  initialCourses,
  initialSubjects,
  initialChapters,
}: {
  initialBoards: BoardRow[];
  initialCourses: CourseRow[];
  initialSubjects: SubjectRow[];
  initialChapters: ChapterRow[];
}) {
  const [tab, setTab] = useState<TabKey>("boards");
  const [boards, setBoards] = useState<BoardRow[]>(initialBoards);
  const [courses, setCourses] = useState<CourseRow[]>(initialCourses);
  const [subjects, setSubjects] = useState<SubjectRow[]>(initialSubjects);
  const [chapters, setChapters] = useState<ChapterRow[]>(initialChapters);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [success, setSuccess] = useState("");

  // Boards state
  const [boardName, setBoardName] = useState("");
  const [boardOrder, setBoardOrder] = useState("0");
  const [editingBoard, setEditingBoard] = useState<BoardRow | null>(null);
  const [editBoardName, setEditBoardName] = useState("");
  const [editBoardOrder, setEditBoardOrder] = useState("0");

  // Courses filters & form state
  const [filterBoard, setFilterBoard] = useState("all");
  const [filterGrade, setFilterGrade] = useState("all");
  const [filterKind, setFilterKind] = useState("all");
  const [filterActive, setFilterActive] = useState("active");

  const [courseTitle, setCourseTitle] = useState("");
  const [courseDesc, setCourseDesc] = useState("");
  const [courseKind, setCourseKind] = useState<"board" | "foundation">("board");
  const [courseBoardId, setCourseBoardId] = useState(initialBoards[0]?.id ?? "");
  const [courseGrade, setCourseGrade] = useState("10");
  const [courseOrder, setCourseOrder] = useState("0");

  const [editingCourse, setEditingCourse] = useState<CourseRow | null>(null);
  const [editCourseTitle, setEditCourseTitle] = useState("");
  const [editCourseDesc, setEditCourseDesc] = useState("");
  const [editCourseKind, setEditCourseKind] = useState<"board" | "foundation">("board");
  const [editCourseBoardId, setEditCourseBoardId] = useState("");
  const [editCourseGrade, setEditCourseGrade] = useState("");
  const [editCourseOrder, setEditCourseOrder] = useState("0");

  // Subjects & Chapters state
  const [selectedCourseId, setSelectedCourseId] = useState(initialCourses[0]?.id ?? "");
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [subjectTitle, setSubjectTitle] = useState("");
  const [subjectOrder, setSubjectOrder] = useState("0");
  const [editingSubject, setEditingSubject] = useState<SubjectRow | null>(null);
  const [editSubjectTitle, setEditSubjectTitle] = useState("");
  const [editSubjectOrder, setEditSubjectOrder] = useState("0");

  const [chapterTitle, setChapterTitle] = useState("");
  const [chapterDesc, setChapterDesc] = useState("");
  const [chapterOrder, setChapterOrder] = useState("0");
  const [editingChapter, setEditingChapter] = useState<ChapterRow | null>(null);
  const [editChapterTitle, setEditChapterTitle] = useState("");
  const [editChapterDesc, setEditChapterDesc] = useState("");
  const [editChapterOrder, setEditChapterOrder] = useState("0");

  function clearFeedback() {
    setError("");
    setWarning("");
    setSuccess("");
  }

  async function apiRequest<T>(
    url: string,
    method: "POST" | "PATCH" | "DELETE",
    payload: unknown
  ): Promise<(T & { warning?: string; error?: string }) | null> {
    clearFeedback();
    setBusy(true);
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as T & { warning?: string; error?: string };
      if (!res.ok) {
        setError(data.error || "Request failed.");
        setBusy(false);
        return null;
      }
      if (data.warning) setWarning(data.warning);
      setBusy(false);
      return data;
    } catch {
      setError("Network error. Please try again.");
      setBusy(false);
      return null;
    }
  }

  const filteredCourses = useMemo(() => {
    return courses.filter((c) => {
      if (filterBoard !== "all" && (c.board_id ?? "none") !== filterBoard) return false;
      if (filterGrade !== "all" && String(c.grade ?? "none") !== filterGrade) return false;
      if (filterKind !== "all" && c.kind !== filterKind) return false;
      if (filterActive === "active" && !c.is_active) return false;
      if (filterActive === "archived" && c.is_active) return false;
      return true;
    });
  }, [courses, filterBoard, filterGrade, filterKind, filterActive]);

  const courseSubjects = useMemo(
    () => subjects.filter((s) => s.course_id === selectedCourseId),
    [subjects, selectedCourseId]
  );

  const activeSubjectId = useMemo(() => {
    if (courseSubjects.some((s) => s.id === selectedSubjectId)) return selectedSubjectId;
    return courseSubjects[0]?.id ?? "";
  }, [courseSubjects, selectedSubjectId]);

  const subjectChapters = useMemo(
    () => chapters.filter((ch) => ch.subject_id === activeSubjectId),
    [chapters, activeSubjectId]
  );

  // --- Boards handlers ---
  async function handleCreateBoard(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiRequest<{ board: BoardRow }>("/api/admin/boards", "POST", {
      name: boardName,
      displayOrder: Number(boardOrder || 0),
    });
    if (!res?.board) return;
    setBoards((prev) =>
      [...prev, res.board].sort((a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name))
    );
    setBoardName("");
    setBoardOrder("0");
    setSuccess(`Board "${res.board.name}" added.`);
  }

  async function handleSaveBoard(e: React.FormEvent) {
    e.preventDefault();
    if (!editingBoard) return;
    const res = await apiRequest<{ board: BoardRow }>("/api/admin/boards", "PATCH", {
      id: editingBoard.id,
      name: editBoardName,
      displayOrder: Number(editBoardOrder || 0),
    });
    if (!res?.board) return;
    setBoards((prev) => prev.map((b) => (b.id === res.board.id ? res.board : b)));
    setEditingBoard(null);
    setSuccess(`Board "${res.board.name}" updated.`);
  }

  async function handleToggleBoard(board: BoardRow) {
    const res = await apiRequest<{ board: BoardRow }>("/api/admin/boards", "PATCH", {
      id: board.id,
      isActive: !board.is_active,
    });
    if (!res?.board) return;
    setBoards((prev) => prev.map((b) => (b.id === res.board.id ? res.board : b)));
    setSuccess(`Board "${res.board.name}" ${res.board.is_active ? "restored" : "archived"}.`);
  }

  async function handleDeleteBoard(board: BoardRow) {
    if (!window.confirm(`Permanently delete board "${board.name}"? This only works if nothing references it.`)) {
      return;
    }
    const res = await apiRequest<{ success: boolean }>("/api/admin/boards", "DELETE", { id: board.id });
    if (!res) return;
    setBoards((prev) => prev.filter((b) => b.id !== board.id));
    setSuccess(`Board "${board.name}" deleted.`);
  }

  // --- Courses handlers ---
  async function handleCreateCourse(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiRequest<{ course: CourseRow }>("/api/admin/courses", "POST", {
      title: courseTitle,
      description: courseDesc,
      kind: courseKind,
      boardId: courseBoardId || null,
      grade: courseGrade ? Number(courseGrade) : null,
      displayOrder: Number(courseOrder || 0),
    });
    if (!res?.course) return;
    setCourses((prev) => [...prev, res.course]);
    setCourseTitle("");
    setCourseDesc("");
    setCourseOrder("0");
    setSuccess(`Course "${res.course.title}" created.`);
  }

  async function handleSaveCourse(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCourse) return;
    const res = await apiRequest<{ course: CourseRow }>("/api/admin/courses", "PATCH", {
      id: editingCourse.id,
      title: editCourseTitle,
      description: editCourseDesc,
      kind: editCourseKind,
      boardId: editCourseBoardId || null,
      grade: editCourseGrade ? Number(editCourseGrade) : null,
      displayOrder: Number(editCourseOrder || 0),
    });
    if (!res?.course) return;
    setCourses((prev) => prev.map((c) => (c.id === res.course.id ? res.course : c)));
    setEditingCourse(null);
    setSuccess(`Course "${res.course.title}" updated.`);
  }

  async function handleToggleCourse(course: CourseRow) {
    const res = await apiRequest<{ course: CourseRow }>("/api/admin/courses", "PATCH", {
      id: course.id,
      isActive: !course.is_active,
    });
    if (!res?.course) return;
    setCourses((prev) => prev.map((c) => (c.id === res.course.id ? res.course : c)));
    setSuccess(`Course "${res.course.title}" ${res.course.is_active ? "restored" : "archived"}.`);
  }

  async function handleDeleteCourse(course: CourseRow) {
    if (!window.confirm(`Permanently delete course "${course.title}"? Archive it instead if it has subjects or enrolments.`)) {
      return;
    }
    const res = await apiRequest<{ success: boolean }>("/api/admin/courses", "DELETE", { id: course.id });
    if (!res) return;
    setCourses((prev) => prev.filter((c) => c.id !== course.id));
    setSuccess(`Course "${course.title}" deleted.`);
  }

  // --- Subjects handlers ---
  async function handleCreateSubject(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourseId) return;
    const res = await apiRequest<{ subject: SubjectRow }>("/api/admin/subjects", "POST", {
      courseId: selectedCourseId,
      title: subjectTitle,
      displayOrder: Number(subjectOrder || 0),
    });
    if (!res?.subject) return;
    setSubjects((prev) => [...prev, res.subject]);
    setSelectedSubjectId(res.subject.id);
    setSubjectTitle("");
    setSubjectOrder("0");
    setSuccess(`Subject "${res.subject.title}" added.`);
  }

  async function handleSaveSubject(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSubject) return;
    const res = await apiRequest<{ subject: SubjectRow }>("/api/admin/subjects", "PATCH", {
      id: editingSubject.id,
      title: editSubjectTitle,
      displayOrder: Number(editSubjectOrder || 0),
    });
    if (!res?.subject) return;
    setSubjects((prev) => prev.map((s) => (s.id === res.subject.id ? res.subject : s)));
    setEditingSubject(null);
    setSuccess(`Subject "${res.subject.title}" updated.`);
  }

  async function handleToggleSubject(subject: SubjectRow) {
    const res = await apiRequest<{ subject: SubjectRow }>("/api/admin/subjects", "PATCH", {
      id: subject.id,
      isActive: !subject.is_active,
    });
    if (!res?.subject) return;
    setSubjects((prev) => prev.map((s) => (s.id === res.subject.id ? res.subject : s)));
    setSuccess(`Subject "${res.subject.title}" ${res.subject.is_active ? "restored" : "archived"}.`);
  }

  async function handleDeleteSubject(subject: SubjectRow) {
    if (!window.confirm(`Permanently delete subject "${subject.title}"?`)) return;
    const res = await apiRequest<{ success: boolean }>("/api/admin/subjects", "DELETE", {
      id: subject.id,
    });
    if (!res) return;
    setSubjects((prev) => prev.filter((s) => s.id !== subject.id));
    setSuccess(`Subject "${subject.title}" deleted.`);
  }

  // --- Chapters handlers ---
  async function handleCreateChapter(e: React.FormEvent) {
    e.preventDefault();
    if (!activeSubjectId) return;
    const res = await apiRequest<{ chapter: ChapterRow }>("/api/admin/chapters", "POST", {
      subjectId: activeSubjectId,
      title: chapterTitle,
      description: chapterDesc,
      displayOrder: Number(chapterOrder || 0),
    });
    if (!res?.chapter) return;
    setChapters((prev) => [...prev, res.chapter]);
    setChapterTitle("");
    setChapterDesc("");
    setChapterOrder("0");
    setSuccess(`Chapter "${res.chapter.title}" added.`);
  }

  async function handleSaveChapter(e: React.FormEvent) {
    e.preventDefault();
    if (!editingChapter) return;
    const res = await apiRequest<{ chapter: ChapterRow }>("/api/admin/chapters", "PATCH", {
      id: editingChapter.id,
      title: editChapterTitle,
      description: editChapterDesc,
      displayOrder: Number(editChapterOrder || 0),
    });
    if (!res?.chapter) return;
    setChapters((prev) => prev.map((ch) => (ch.id === res.chapter.id ? res.chapter : ch)));
    setEditingChapter(null);
    setSuccess(`Chapter "${res.chapter.title}" updated.`);
  }

  async function handleToggleChapter(chapter: ChapterRow) {
    const res = await apiRequest<{ chapter: ChapterRow }>("/api/admin/chapters", "PATCH", {
      id: chapter.id,
      isActive: !chapter.is_active,
    });
    if (!res?.chapter) return;
    setChapters((prev) => prev.map((ch) => (ch.id === res.chapter.id ? res.chapter : ch)));
    setSuccess(`Chapter "${res.chapter.title}" ${res.chapter.is_active ? "restored" : "archived"}.`);
  }

  async function handleDeleteChapter(chapter: ChapterRow) {
    if (!window.confirm(`Permanently delete chapter "${chapter.title}"?`)) return;
    const res = await apiRequest<{ success: boolean }>("/api/admin/chapters", "DELETE", {
      id: chapter.id,
    });
    if (!res) return;
    setChapters((prev) => prev.filter((ch) => ch.id !== chapter.id));
    setSuccess(`Chapter "${chapter.title}" deleted.`);
  }

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: "boards" as const, label: `Boards (${boards.length})`, icon: Layers },
          { key: "courses" as const, label: `Courses (${courses.length})`, icon: BookOpen },
          { key: "subjects" as const, label: `Subjects & Chapters`, icon: FolderTree },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              clearFeedback();
              setTab(key);
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition cursor-pointer ${
              tab === key
                ? "bg-[#0f1f4b] text-white"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Feedback Banners */}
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

      {/* TAB 1: BOARDS */}
      {tab === "boards" && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateBoard}
            className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4"
          >
            <h2 className="text-base font-bold text-[#0f1f4b] flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-600" />
              <span>Add Curriculum Board</span>
            </h2>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Board Name *
                </label>
                <input
                  type="text"
                  required
                  value={boardName}
                  onChange={(e) => setBoardName(e.target.value)}
                  placeholder="e.g. Cambridge IGCSE"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0f1f4b] focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Display Order
                </label>
                <input
                  type="number"
                  value={boardOrder}
                  onChange={(e) => setBoardOrder(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0f1f4b] focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0f1f4b] hover:bg-[#1e336b] text-white font-semibold px-4 py-2.5 text-sm transition cursor-pointer disabled:opacity-60"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              <span>Add Board</span>
            </button>
          </form>

          <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-[#0f1f4b]">Boards ({boards.length})</h2>
            </div>
            {boards.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">No boards yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-6 py-3">Order</th>
                      <th className="px-6 py-3">Name</th>
                      <th className="px-6 py-3">Slug</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {boards.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/60">
                        <td className="px-6 py-3 text-slate-600">{b.display_order}</td>
                        <td className="px-6 py-3 font-semibold text-[#0f1f4b]">{b.name}</td>
                        <td className="px-6 py-3 text-xs font-mono text-slate-500">{b.slug}</td>
                        <td className="px-6 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              b.is_active
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {b.is_active ? "Active" : "Archived"}
                          </span>
                        </td>
                        <td className="px-6 py-3 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBoard(b);
                              setEditBoardName(b.name);
                              setEditBoardOrder(String(b.display_order));
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleToggleBoard(b)}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
                          >
                            {b.is_active ? (
                              <>
                                <Archive className="w-3.5 h-3.5" />
                                <span>Archive</span>
                              </>
                            ) : (
                              <>
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Restore</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDeleteBoard(b)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: COURSES */}
      {tab === "courses" && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateCourse}
            className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4"
          >
            <h2 className="text-base font-bold text-[#0f1f4b] flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-600" />
              <span>Create Course</span>
            </h2>
            <div className="grid sm:grid-cols-4 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Course Title *
                </label>
                <input
                  type="text"
                  required
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                  placeholder="e.g. Class 10 CBSE Complete"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0f1f4b] focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Kind *</label>
                <select
                  value={courseKind}
                  onChange={(e) => setCourseKind(e.target.value as "board" | "foundation")}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0f1f4b] bg-white"
                >
                  <option value="board">Board</option>
                  <option value="foundation">Foundation</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Display Order
                </label>
                <input
                  type="number"
                  value={courseOrder}
                  onChange={(e) => setCourseOrder(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0f1f4b]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Board {courseKind === "board" ? "*" : "(Optional for Foundation)"}
                </label>
                <select
                  value={courseBoardId}
                  onChange={(e) => setCourseBoardId(e.target.value)}
                  required={courseKind === "board"}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0f1f4b] bg-white"
                >
                  <option value="">None (Foundation)</option>
                  {boards.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} {!b.is_active ? "(Archived)" : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Grade (5–12) {courseKind === "board" ? "*" : "(Optional for Foundation)"}
                </label>
                <select
                  value={courseGrade}
                  onChange={(e) => setCourseGrade(e.target.value)}
                  required={courseKind === "board"}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0f1f4b] bg-white"
                >
                  <option value="">None</option>
                  {[5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
                    <option key={g} value={String(g)}>
                      Grade {g}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={courseDesc}
                  onChange={(e) => setCourseDesc(e.target.value)}
                  placeholder="Optional summary of this course..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-[#0f1f4b]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0f1f4b] hover:bg-[#1e336b] text-white font-semibold px-4 py-2.5 text-sm transition cursor-pointer disabled:opacity-60"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              <span>Create Course</span>
            </button>
          </form>

          {/* Filters */}
          <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs grid sm:grid-cols-4 gap-3">
            <select
              value={filterBoard}
              onChange={(e) => setFilterBoard(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-[#0f1f4b] bg-white"
            >
              <option value="all">All Boards</option>
              <option value="none">No Board</option>
              {boards.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <select
              value={filterGrade}
              onChange={(e) => setFilterGrade(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-[#0f1f4b] bg-white"
            >
              <option value="all">All Grades</option>
              <option value="none">No Grade</option>
              {[5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
                <option key={g} value={String(g)}>
                  Grade {g}
                </option>
              ))}
            </select>
            <select
              value={filterKind}
              onChange={(e) => setFilterKind(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-[#0f1f4b] bg-white"
            >
              <option value="all">All Kinds</option>
              <option value="board">Board</option>
              <option value="foundation">Foundation</option>
            </select>
            <select
              value={filterActive}
              onChange={(e) => setFilterActive(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-[#0f1f4b] bg-white"
            >
              <option value="active">Active Only</option>
              <option value="archived">Archived Only</option>
              <option value="all">All Statuses</option>
            </select>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-[#0f1f4b]">
                Courses ({filteredCourses.length})
              </h2>
            </div>
            {filteredCourses.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No courses match the selected filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Order</th>
                      <th className="px-5 py-3">Title</th>
                      <th className="px-5 py-3">Kind</th>
                      <th className="px-5 py-3">Board</th>
                      <th className="px-5 py-3">Grade</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCourses.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-3 text-slate-600">{c.display_order}</td>
                        <td className="px-5 py-3">
                          <p className="font-semibold text-[#0f1f4b]">{c.title}</p>
                          {c.description ? (
                            <p className="text-xs text-slate-500 line-clamp-1">{c.description}</p>
                          ) : null}
                        </td>
                        <td className="px-5 py-3 capitalize text-slate-600">{c.kind}</td>
                        <td className="px-5 py-3 text-slate-600">{getBoardName(c.boards)}</td>
                        <td className="px-5 py-3 text-slate-600">
                          {c.grade ? `Grade ${c.grade}` : "—"}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              c.is_active
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {c.is_active ? "Active" : "Archived"}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCourse(c);
                              setEditCourseTitle(c.title);
                              setEditCourseDesc(c.description);
                              setEditCourseKind(c.kind);
                              setEditCourseBoardId(c.board_id ?? "");
                              setEditCourseGrade(c.grade ? String(c.grade) : "");
                              setEditCourseOrder(String(c.display_order));
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleToggleCourse(c)}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
                          >
                            {c.is_active ? (
                              <>
                                <Archive className="w-3.5 h-3.5" />
                                <span>Archive</span>
                              </>
                            ) : (
                              <>
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Restore</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDeleteCourse(c)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SUBJECTS & CHAPTERS */}
      {tab === "subjects" && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Select Course
            </label>
            <select
              value={selectedCourseId}
              onChange={(e) => {
                setSelectedCourseId(e.target.value);
                setSelectedSubjectId("");
              }}
              className="w-full sm:max-w-md rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0f1f4b] bg-white"
            >
              {courses.length === 0 ? (
                <option value="">No courses available</option>
              ) : (
                courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} {!c.is_active ? "(Archived)" : ""}
                  </option>
                ))
              )}
            </select>
          </div>

          {selectedCourseId && (
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Subjects Column */}
              <div className="space-y-4">
                <form
                  onSubmit={handleCreateSubject}
                  className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-3"
                >
                  <h2 className="text-sm font-bold text-[#0f1f4b]">Add Subject</h2>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={subjectTitle}
                      onChange={(e) => setSubjectTitle(e.target.value)}
                      placeholder="e.g. Mathematics"
                      className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
                    />
                    <input
                      type="number"
                      value={subjectOrder}
                      onChange={(e) => setSubjectOrder(e.target.value)}
                      className="w-20 rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
                      title="Display order"
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="rounded-xl bg-[#0f1f4b] text-white px-4 py-2 text-sm font-semibold cursor-pointer disabled:opacity-60"
                    >
                      Add
                    </button>
                  </div>
                </form>

                <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
                  <div className="px-5 py-3 border-b border-slate-200 font-bold text-sm text-[#0f1f4b]">
                    Subjects ({courseSubjects.length})
                  </div>
                  {courseSubjects.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      No subjects in this course yet.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {courseSubjects.map((s) => (
                        <div
                          key={s.id}
                          onClick={() => setSelectedSubjectId(s.id)}
                          className={`px-5 py-3 flex items-center justify-between gap-2 cursor-pointer transition ${
                            activeSubjectId === s.id ? "bg-blue-50/70" : "hover:bg-slate-50"
                          }`}
                        >
                          <div>
                            <p className="text-sm font-semibold text-[#0f1f4b]">
                              {s.display_order}. {s.title}
                            </p>
                            <span
                              className={`text-[11px] font-semibold ${
                                s.is_active ? "text-emerald-700" : "text-slate-500"
                              }`}
                            >
                              {s.is_active ? "Active" : "Archived"}
                            </span>
                          </div>
                          <div
                            className="flex items-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSubject(s);
                                setEditSubjectTitle(s.title);
                                setEditSubjectOrder(String(s.display_order));
                              }}
                              className="rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-700 hover:bg-white cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleToggleSubject(s)}
                              className="rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-xs text-amber-800 cursor-pointer"
                            >
                              {s.is_active ? "Archive" : "Restore"}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteSubject(s)}
                              className="rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-xs text-red-700 cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Chapters Column */}
              <div className="space-y-4">
                <form
                  onSubmit={handleCreateChapter}
                  className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-3"
                >
                  <h2 className="text-sm font-bold text-[#0f1f4b]">
                    Add Chapter{" "}
                    {activeSubjectId
                      ? `(${courseSubjects.find((s) => s.id === activeSubjectId)?.title ?? ""})`
                      : ""}
                  </h2>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      disabled={!activeSubjectId}
                      value={chapterTitle}
                      onChange={(e) => setChapterTitle(e.target.value)}
                      placeholder="e.g. Quadratic Equations"
                      className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b] disabled:bg-slate-100"
                    />
                    <input
                      type="number"
                      disabled={!activeSubjectId}
                      value={chapterOrder}
                      onChange={(e) => setChapterOrder(e.target.value)}
                      className="w-20 rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
                    />
                  </div>
                  <textarea
                    rows={2}
                    disabled={!activeSubjectId}
                    value={chapterDesc}
                    onChange={(e) => setChapterDesc(e.target.value)}
                    placeholder="Optional chapter description..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b] disabled:bg-slate-100"
                  />
                  <button
                    type="submit"
                    disabled={busy || !activeSubjectId}
                    className="rounded-xl bg-[#0f1f4b] text-white px-4 py-2 text-sm font-semibold cursor-pointer disabled:opacity-60"
                  >
                    Add Chapter
                  </button>
                </form>

                <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
                  <div className="px-5 py-3 border-b border-slate-200 font-bold text-sm text-[#0f1f4b]">
                    Chapters ({subjectChapters.length})
                  </div>
                  {!activeSubjectId ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      Create or select a subject first.
                    </div>
                  ) : subjectChapters.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      No chapters in this subject yet.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {subjectChapters.map((ch) => (
                        <div key={ch.id} className="px-5 py-3 flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-[#0f1f4b]">
                              {ch.display_order}. {ch.title}
                            </p>
                            {ch.description ? (
                              <p className="text-xs text-slate-500 mt-0.5">{ch.description}</p>
                            ) : null}
                            <span
                              className={`text-[11px] font-semibold ${
                                ch.is_active ? "text-emerald-700" : "text-slate-500"
                              }`}
                            >
                              {ch.is_active ? "Active" : "Archived"}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingChapter(ch);
                                setEditChapterTitle(ch.title);
                                setEditChapterDesc(ch.description);
                                setEditChapterOrder(String(ch.display_order));
                              }}
                              className="rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleToggleChapter(ch)}
                              className="rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-xs text-amber-800 cursor-pointer"
                            >
                              {ch.is_active ? "Archive" : "Restore"}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteChapter(ch)}
                              className="rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-xs text-red-700 cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODALS */}
      {editingBoard && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveBoard}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0f1f4b]">Edit Board</h3>
              <button type="button" onClick={() => setEditingBoard(null)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Name *</label>
              <input
                type="text"
                required
                value={editBoardName}
                onChange={(e) => setEditBoardName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Display Order
              </label>
              <input
                type="number"
                value={editBoardOrder}
                onChange={(e) => setEditBoardOrder(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingBoard(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-[#0f1f4b] text-white px-4 py-2 text-sm font-semibold"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {editingCourse && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCourse}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0f1f4b]">Edit Course</h3>
              <button type="button" onClick={() => setEditingCourse(null)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={editCourseTitle}
                  onChange={(e) => setEditCourseTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Kind *</label>
                <select
                  value={editCourseKind}
                  onChange={(e) => setEditCourseKind(e.target.value as "board" | "foundation")}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b] bg-white"
                >
                  <option value="board">Board</option>
                  <option value="foundation">Foundation</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Display Order
                </label>
                <input
                  type="number"
                  value={editCourseOrder}
                  onChange={(e) => setEditCourseOrder(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Board</label>
                <select
                  value={editCourseBoardId}
                  onChange={(e) => setEditCourseBoardId(e.target.value)}
                  required={editCourseKind === "board"}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b] bg-white"
                >
                  <option value="">None</option>
                  {boards.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Grade</label>
                <select
                  value={editCourseGrade}
                  onChange={(e) => setEditCourseGrade(e.target.value)}
                  required={editCourseKind === "board"}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b] bg-white"
                >
                  <option value="">None</option>
                  {[5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
                    <option key={g} value={String(g)}>
                      Grade {g}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={editCourseDesc}
                  onChange={(e) => setEditCourseDesc(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingCourse(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-[#0f1f4b] text-white px-4 py-2 text-sm font-semibold"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {editingSubject && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveSubject}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0f1f4b]">Edit Subject</h3>
              <button type="button" onClick={() => setEditingSubject(null)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Title *</label>
              <input
                type="text"
                required
                value={editSubjectTitle}
                onChange={(e) => setEditSubjectTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Display Order
              </label>
              <input
                type="number"
                value={editSubjectOrder}
                onChange={(e) => setEditSubjectOrder(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingSubject(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-[#0f1f4b] text-white px-4 py-2 text-sm font-semibold"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {editingChapter && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveChapter}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0f1f4b]">Edit Chapter</h3>
              <button type="button" onClick={() => setEditingChapter(null)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Title *</label>
              <input
                type="text"
                required
                value={editChapterTitle}
                onChange={(e) => setEditChapterTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={editChapterDesc}
                onChange={(e) => setEditChapterDesc(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Display Order
              </label>
              <input
                type="number"
                value={editChapterOrder}
                onChange={(e) => setEditChapterOrder(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#0f1f4b]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingChapter(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-[#0f1f4b] text-white px-4 py-2 text-sm font-semibold"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
