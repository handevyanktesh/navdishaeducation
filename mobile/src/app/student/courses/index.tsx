import React from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { fetchStudentCourses } from "@/lib/student/queries";
import { EmptyCard, ErrorCard, LoadingSkeleton } from "@/components/student/QueryState";
import { colors, radii, spacing } from "@/theme";

export default function StudentCoursesListScreen() {
  const router = useRouter();

  const query = useQuery({
    queryKey: ["student", "courses"],
    queryFn: fetchStudentCourses,
  });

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

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.listContent}
      data={query.data ?? []}
      keyExtractor={(item) => item.id}
      refreshControl={
        <RefreshControl
          refreshing={query.isRefetching}
          onRefresh={() => void query.refetch()}
          tintColor={colors.navy}
          colors={[colors.navy, colors.orange]}
        />
      }
      ListEmptyComponent={
        <EmptyCard
          title="No courses enrolled"
          message="Your enrolled courses will appear here once assigned by your school."
        />
      }
      renderItem={({ item }) => (
        <Pressable
          style={styles.card}
          onPress={() => router.push(`/student/courses/${item.id}` as never)}
          accessibilityRole="button"
        >
          <View style={styles.badgeRow}>
            <Text style={styles.badge}>
              {item.kind === "foundation"
                ? "Foundation"
                : `${item.boardName ?? "Board"} · Grade ${item.grade ?? "—"}`}
            </Text>
            <Text style={styles.subjectCount}>
              {item.subjectCount} {item.subjectCount === 1 ? "subject" : "subjects"}
            </Text>
          </View>
          <Text style={styles.title}>{item.title}</Text>
          {item.description ? (
            <Text style={styles.desc} numberOfLines={2}>
              {item.description}
            </Text>
          ) : null}
        </Pressable>
      )}
    />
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
  listContent: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xs,
    minHeight: 84,
  },
  badgeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  badge: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.orangeText,
    textTransform: "uppercase",
  },
  subjectCount: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textMuted,
  },
  title: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  desc: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
  },
});
