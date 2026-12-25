import React, { useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { fetchCourseDetail } from "@/lib/student/queries";
import { EmptyCard, ErrorCard, LoadingSkeleton } from "@/components/student/QueryState";
import { colors, radii, spacing } from "@/theme";

export default function CourseDetailScreen() {
  const { courseId } = useLocalSearchParams<{ courseId: string }>();
  const router = useRouter();
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const query = useQuery({
    queryKey: ["student", "course", courseId],
    queryFn: () => fetchCourseDetail(courseId ?? ""),
    enabled: Boolean(courseId),
  });

  function toggleSubject(subjectId: string) {
    setExpandedIds((prev) => ({ ...prev, [subjectId]: !prev[subjectId] }));
  }

  if (query.isLoading) {
    return (
      <View style={styles.padded}>
        <LoadingSkeleton rows={3} />
      </View>
    );
  }

  if (query.isError) {
    return (
      <View style={styles.padded}>
        <ErrorCard onRetry={() => void query.refetch()} />
      </View>
    );
  }

  const course = query.data;
  if (!course) {
    return (
      <View style={styles.padded}>
        <EmptyCard
          title="Course not available"
          message="This course may be archived or your enrolment is no longer active."
        />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={query.isRefetching}
          onRefresh={() => void query.refetch()}
          tintColor={colors.navy}
          colors={[colors.navy, colors.orange]}
        />
      }
    >
      <View style={styles.headerCard}>
        <Text style={styles.badge}>
          {course.kind === "foundation"
            ? "Foundation"
            : `${course.boardName ?? "Board"} · Grade ${course.grade ?? "—"}`}
        </Text>
        <Text style={styles.title}>{course.title}</Text>
        {course.description ? <Text style={styles.desc}>{course.description}</Text> : null}
      </View>

      <Text style={styles.sectionTitle}>Subjects ({course.subjects.length})</Text>

      {course.subjects.length === 0 ? (
        <EmptyCard
          title="No subjects yet"
          message="Subjects for this course will appear here soon."
        />
      ) : (
        course.subjects.map((subject, idx) => {
          const isExpanded = expandedIds[subject.id] ?? idx === 0;
          return (
            <View key={subject.id} style={styles.subjectCard}>
              <Pressable
                style={styles.subjectHeader}
                onPress={() => toggleSubject(subject.id)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isExpanded }}
              >
                <View style={styles.subjectHeaderLeft}>
                  <Text style={styles.subjectTitle}>{subject.title}</Text>
                  <Text style={styles.chapterCount}>
                    {subject.chapters.length}{" "}
                    {subject.chapters.length === 1 ? "chapter" : "chapters"}
                  </Text>
                </View>
                <Text style={styles.chevron}>{isExpanded ? "▲" : "▼"}</Text>
              </Pressable>

              {isExpanded ? (
                <View style={styles.chaptersList}>
                  {subject.chapters.length === 0 ? (
                    <Text style={styles.noChapters}>No chapters added yet.</Text>
                  ) : (
                    subject.chapters.map((ch, cIdx) => (
                      <Pressable
                        key={ch.id}
                        style={styles.chapterRow}
                        onPress={() => router.push(`/student/courses/chapter/${ch.id}` as never)}
                        accessibilityRole="button"
                      >
                        <Text style={styles.chapterIndex}>{cIdx + 1}.</Text>
                        <Text style={styles.chapterTitle} numberOfLines={2}>
                          {ch.title}
                        </Text>
                        <Text style={styles.chevronSmall}>›</Text>
                      </Pressable>
                    ))
                  )}
                </View>
              ) : null}
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgSoft,
  },
  padded: {
    flex: 1,
    backgroundColor: colors.bgSoft,
    padding: spacing.md,
  },
  content: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  headerCard: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  badge: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.orangeText,
    textTransform: "uppercase",
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  desc: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
  subjectCard: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  subjectHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.md,
    minHeight: 56,
  },
  subjectHeaderLeft: {
    flex: 1,
    gap: 2,
  },
  subjectTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  chapterCount: {
    fontSize: 12,
    color: colors.textMuted,
  },
  chaptersList: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  noChapters: {
    padding: spacing.md,
    fontSize: 13,
    color: colors.textMuted,
  },
  chapterRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    minHeight: 48,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  chapterIndex: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.orangeText,
    width: 24,
  },
  chapterTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  chevron: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.navy,
  },
  chevronSmall: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.textMuted,
  },
});
