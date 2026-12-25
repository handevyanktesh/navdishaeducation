import React from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { fetchChapterDetail } from "@/lib/student/queries";
import { EmptyCard, ErrorCard, LoadingSkeleton } from "@/components/student/QueryState";
import { colors, radii, spacing } from "@/theme";

export default function ChapterDetailScreen() {
  const { chapterId } = useLocalSearchParams<{ chapterId: string }>();

  const query = useQuery({
    queryKey: ["student", "chapter", chapterId],
    queryFn: () => fetchChapterDetail(chapterId ?? ""),
    enabled: Boolean(chapterId),
  });

  if (query.isLoading) {
    return (
      <View style={styles.padded}>
        <LoadingSkeleton rows={2} />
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

  const chapter = query.data;
  if (!chapter) {
    return (
      <View style={styles.padded}>
        <EmptyCard
          title="Chapter not available"
          message="This chapter may be archived or unavailable."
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
      <View style={styles.card}>
        <Text style={styles.breadcrumb}>
          {chapter.courseTitle} · {chapter.subjectTitle}
        </Text>
        <Text style={styles.title}>{chapter.title}</Text>
        {chapter.description ? (
          <Text style={styles.desc}>{chapter.description}</Text>
        ) : (
          <Text style={styles.descMuted}>No description provided for this chapter.</Text>
        )}
      </View>

      <View style={styles.comingSoonCard}>
        <Text style={styles.comingSoonTitle}>Coming Soon</Text>
        <Text style={styles.comingSoonBody}>
          Lectures and practice questions are coming soon.
        </Text>
      </View>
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
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  breadcrumb: {
    fontSize: 12,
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
    lineHeight: 21,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  descMuted: {
    fontSize: 13,
    fontStyle: "italic",
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  comingSoonCard: {
    backgroundColor: colors.orangeSoft,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: "#fed7aa",
    padding: spacing.lg,
    gap: spacing.xs,
  },
  comingSoonTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.orangeText,
  },
  comingSoonBody: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textPrimary,
  },
});
