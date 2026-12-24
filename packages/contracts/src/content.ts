export type CourseKind = "board" | "foundation";
export type LiveClassStatus = "scheduled" | "completed" | "cancelled";
export type BannerStatus = "shown" | "hidden";
export type BannerAudience = "all" | "students" | "teachers";

export interface Board {
  id: string;
  name: string;
  slug: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Course {
  id: string;
  board_id: string | null;
  grade: number | null;
  kind: CourseKind;
  title: string;
  description: string;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface Subject {
  id: string;
  course_id: string;
  title: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Chapter {
  id: string;
  subject_id: string;
  title: string;
  description: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CourseEnrolment {
  id: string;
  student_id: string;
  course_id: string;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  enrolled_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SubjectTeacher {
  id: string;
  teacher_id: string;
  subject_id: string;
  assigned_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface LiveClass {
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
  status: LiveClassStatus;
  created_at: string;
  updated_at: string;
}

export interface LiveClassLink {
  live_class_id: string;
  meeting_url: string;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Banner {
  id: string;
  title: string;
  description: string;
  image_path: string | null;
  link_url: string | null;
  audience: BannerAudience;
  status: BannerStatus;
  display_order: number;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  updated_at: string;
}
