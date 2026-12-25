import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radii, spacing } from "@/theme";

export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <View style={styles.skeletonList}>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={styles.skeletonCard}>
          <View style={styles.skeletonLineShort} />
          <View style={styles.skeletonLineLong} />
          <View style={styles.skeletonLineMed} />
        </View>
      ))}
    </View>
  );
}

export function ErrorCard({
  message,
  onRetry,
}: {
  message?: string;
  onRetry: () => void;
}) {
  return (
    <View style={styles.errorCard}>
      <Text style={styles.errorTitle}>Unable to load</Text>
      <Text style={styles.errorBody}>
        {message ||
          "Please check your internet connection and try again."}
      </Text>
      <Pressable
        style={styles.retryButton}
        onPress={onRetry}
        accessibilityRole="button"
        accessibilityLabel="Retry loading"
      >
        <Text style={styles.retryText}>Retry</Text>
      </Pressable>
    </View>
  );
}

export function EmptyCard({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <View style={styles.emptyCard}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  skeletonList: {
    gap: spacing.md,
  },
  skeletonCard: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  skeletonLineShort: {
    height: 12,
    width: "35%",
    borderRadius: radii.sm,
    backgroundColor: colors.skeleton,
  },
  skeletonLineLong: {
    height: 16,
    width: "85%",
    borderRadius: radii.sm,
    backgroundColor: colors.skeleton,
  },
  skeletonLineMed: {
    height: 12,
    width: "60%",
    borderRadius: radii.sm,
    backgroundColor: colors.skeleton,
  },
  errorCard: {
    backgroundColor: colors.errorBg,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.errorBorder,
    padding: spacing.md,
    gap: spacing.sm,
  },
  errorTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.errorText,
  },
  errorBody: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.errorText,
  },
  retryButton: {
    alignSelf: "flex-start",
    backgroundColor: colors.navy,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    minHeight: 44,
    justifyContent: "center",
    marginTop: spacing.xs,
  },
  retryText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "700",
  },
  emptyCard: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  emptyBody: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
  },
});
