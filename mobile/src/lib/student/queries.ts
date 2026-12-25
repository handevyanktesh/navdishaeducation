import type { Banner, Chapter, Course, LiveClass, Subject } from "@navdisha/contracts";
import { getSupabaseClient } from "@/lib/supabase/client";

export type StudentBannerItem = Pick<
  Banner,
  "id" | "title" | "description" | "image_path" | "link_url" | "display_order"
>;

export type StudentCourseItem = Pick<
  Course,
  "id" | "board_id" | "grade" | "kind" | "title" | "description" | "display_order"
> & {
  boardName: string | null;
  subjectCount: number;
};

export type StudentSubjectWithChapters = Pick<
  Subject,
  "id" | "course_id" | "title" | "display_order"
> & {
  chapters: Pick<Chapter, "id" | "subject_id" | "title" | "description" | "display_order">[];
};

export type StudentCourseDetail = Pick<
  Course,
  "id" | "board_id" | "grade" | "kind" | "title" | "description"
> & {
  boardName: string | null;
  subjects: StudentSubjectWithChapters[];
};

export type StudentChapterDetail = Pick<
  Chapter,
  "id" | "subject_id" | "title" | "description" | "display_order"
> & {
  subjectTitle: string;
  courseId: string;
  courseTitle: string;
};

export type StudentLiveClassItem = Pick<
  LiveClass,
  | "id"
  | "course_id"
  | "subject_id"
  | "chapter_id"
  | "teacher_name"
  | "title"
  | "description"
  | "starts_at"
  | "duration_minutes"
  | "status"
> & {
  courseTitle: string;
  subjectTitle: string;
  chapterTitle: string | null;
};

function unwrap<T>(rel: T | T[] | null | undefined): T | null {
  if (!rel) return null;
  return Array.isArray(rel) ? (rel[0] ?? null) : rel;
}

function requireClient() {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }
  return supabase;
}

export function getBannerPublicUrl(imagePath: string | null): string | null {
  if (!imagePath) return null;
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data } = supabase.storage.from("banners").getPublicUrl(imagePath);
  return data.publicUrl || null;
}

export async function fetchStudentBanners(): Promise<StudentBannerItem[]> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("banners")
    .select("id, title, description, image_path, link_url, display_order")
    .order("display_order", { ascending: true });

  if (error) throw new Error(error.message);
  return (data as StudentBannerItem[] | null) ?? [];
}

export async function fetchStudentCourses(): Promise<StudentCourseItem[]> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("courses")
    .select(
      "id, board_id, grade, kind, title, description, display_order, boards(name), subjects(id)"
    )
    .order("display_order", { ascending: true })
    .order("title", { ascending: true });

  if (error) throw new Error(error.message);

  const rows = (data ?? []) as {
    id: string;
    board_id: string | null;
    grade: number | null;
    kind: "board" | "foundation";
    title: string;
    description: string;
    display_order: number;
    boards: { name: string } | { name: string }[] | null;
    subjects: { id: string }[] | null;
  }[];

  return rows.map((row) => ({
    id: row.id,
    board_id: row.board_id,
    grade: row.grade,
    kind: row.kind,
    title: row.title,
    description: row.description,
    display_order: row.display_order,
    boardName: unwrap(row.boards)?.name ?? null,
    subjectCount: Array.isArray(row.subjects) ? row.subjects.length : 0,
  }));
}

export async function fetchCourseDetail(courseId: string): Promise<StudentCourseDetail | null> {
  const supabase = requireClient();
  const [{ data: course, error: courseErr }, { data: subjects, error: subErr }] = await Promise.all([
    supabase
      .from("courses")
      .select("id, board_id, grade, kind, title, description, boards(name)")
      .eq("id", courseId)
      .maybeSingle(),
    supabase
      .from("subjects")
      .select("id, course_id, title, display_order, chapters(id, subject_id, title, description, display_order)")
      .eq("course_id", courseId)
      .order("display_order", { ascending: true })
      .order("title", { ascending: true }),
  ]);

  if (courseErr) throw new Error(courseErr.message);
  if (subErr) throw new Error(subErr.message);
  if (!course) return null;

  const typedCourse = course as {
    id: string;
    board_id: string | null;
    grade: number | null;
    kind: "board" | "foundation";
    title: string;
    description: string;
    boards: { name: string } | { name: string }[] | null;
  };

  const typedSubjects = ((subjects ?? []) as {
    id: string;
    course_id: string;
    title: string;
    display_order: number;
    chapters: Pick<Chapter, "id" | "subject_id" | "title" | "description" | "display_order">[] | null;
  }[]).map((sub) => ({
    id: sub.id,
    course_id: sub.course_id,
    title: sub.title,
    display_order: sub.display_order,
    chapters: [...(sub.chapters ?? [])].sort((a, b) => a.display_order - b.display_order),
  }));

  return {
    id: typedCourse.id,
    board_id: typedCourse.board_id,
    grade: typedCourse.grade,
    kind: typedCourse.kind,
    title: typedCourse.title,
    description: typedCourse.description,
    boardName: unwrap(typedCourse.boards)?.name ?? null,
    subjects: typedSubjects,
  };
}

export async function fetchChapterDetail(chapterId: string): Promise<StudentChapterDetail | null> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("chapters")
    .select("id, subject_id, title, description, display_order, subjects(id, title, course_id, courses(id, title))")
    .eq("id", chapterId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  const row = data as {
    id: string;
    subject_id: string;
    title: string;
    description: string;
    display_order: number;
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
  };

  const subject = unwrap(row.subjects);
  const course = unwrap(subject?.courses);

  return {
    id: row.id,
    subject_id: row.subject_id,
    title: row.title,
    description: row.description,
    display_order: row.display_order,
    subjectTitle: subject?.title ?? "Subject",
    courseId: subject?.course_id ?? "",
    courseTitle: course?.title ?? "Course",
  };
}

export async function fetchStudentLiveClasses(): Promise<StudentLiveClassItem[]> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("live_classes")
    .select(
      "id, course_id, subject_id, chapter_id, teacher_name, title, description, starts_at, duration_minutes, status, courses(title), subjects(title), chapters(title)"
    )
    .order("starts_at", { ascending: true });

  if (error) throw new Error(error.message);

  const rows = (data ?? []) as {
    id: string;
    course_id: string;
    subject_id: string;
    chapter_id: string | null;
    teacher_name: string;
    title: string;
    description: string;
    starts_at: string;
    duration_minutes: number;
    status: "scheduled" | "completed" | "cancelled";
    courses: { title: string } | { title: string }[] | null;
    subjects: { title: string } | { title: string }[] | null;
    chapters: { title: string } | { title: string }[] | null;
  }[];

  return rows.map((row) => ({
    id: row.id,
    course_id: row.course_id,
    subject_id: row.subject_id,
    chapter_id: row.chapter_id,
    teacher_name: row.teacher_name,
    title: row.title,
    description: row.description,
    starts_at: row.starts_at,
    duration_minutes: row.duration_minutes,
    status: row.status,
    courseTitle: unwrap(row.courses)?.title ?? "Course",
    subjectTitle: unwrap(row.subjects)?.title ?? "Subject",
    chapterTitle: unwrap(row.chapters)?.title ?? null,
  }));
}

/**
 * Imperative, uncached join-link lookup on tap.
 * Never store or log the returned URL.
 */
export async function fetchLiveClassJoinUrl(liveClassId: string): Promise<string | null> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("live_class_links")
    .select("meeting_url")
    .eq("live_class_id", liveClassId)
    .maybeSingle<{ meeting_url: string }>();

  if (error) {
    throw new Error("Could not verify join link right now. Please try again.");
  }

  const url = data?.meeting_url?.trim() ?? "";
  if (!url.startsWith("https://")) {
    return null;
  }
  return url;
}
