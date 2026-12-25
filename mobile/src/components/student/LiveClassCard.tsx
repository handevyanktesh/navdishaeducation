import React, { useState } from "react";
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { formatIstDateTime, isWithinJoinWindowHint } from "@/lib/date/ist";
import { fetchLiveClassJoinUrl, type StudentLiveClassItem } from "@/lib/student/queries";
import { colors, radii, spacing } from "@/theme";

export function LiveClassCard({
  item,
  showCourse = true,
}: {
  item: StudentLiveClassItem;
  showCourse?: boolean;
}) {
  const [joining, setJoining] = useState(false);

  const isScheduled = item.status === "scheduled";
  const inWindowHint = isScheduled && isWithinJoinWindowHint(item.starts_at, item.duration_minutes);

  async function handleJoin() {
    if (joining) return;
    setJoining(true);
    try {
      const url = await fetchLiveClassJoinUrl(item.id);
      if (!url) {
        Alert.alert(
          "Join Link Not Open Yet",
          "The join link opens 15 minutes before the class starts."
        );
        return;
      }
      await Linking.openURL(url);
    } catch (err) {
      Alert.alert(
        "Unable to Join",
        err instanceof Error ? err.message : "Could not open the class link. Please try again."
      );
    } finally {
      setJoining(false);
    }
  }

  const badgeStyle =
    item.status === "scheduled"
      ? styles.badgeScheduled
      : item.status === "completed"
        ? styles.badgeCompleted
        : styles.badgeCancelled;

  const badgeTextStyle =
    item.status === "scheduled"
      ? styles.badgeScheduledText
      : item.status === "completed"
        ? styles.badgeCompletedText
        : styles.badgeCancelledText;

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.metaText} numberOfLines={1}>
          {showCourse ? `${item.courseTitle} · ` : ""}
          {item.subjectTitle}
        </Text>
        <View style={[styles.badge, badgeStyle]}>
          <Text style={[styles.badgeText, badgeTextStyle]}>{item.status}</Text>
        </View>
      </View>

      <Text style={styles.title}>{item.title}</Text>
      {item.chapterTitle ? (
        <Text style={styles.chapterText}>Chapter: {item.chapterTitle}</Text>
      ) : null}

      <View style={styles.detailsRow}>
        <Text style={styles.detailText}>By {item.teacher_name || "Teacher"}</Text>
        <Text style={styles.detailText}>{item.duration_minutes} min</Text>
      </View>

      <Text style={styles.timeText}>{formatIstDateTime(item.starts_at)}</Text>

      {isScheduled ? (
        <Pressable
          style={[
            styles.joinButton,
            !inWindowHint && styles.joinButtonPending,
            joining && styles.joinButtonBusy,
          ]}
          onPress={() => void handleJoin()}
          disabled={joining}
          accessibilityRole="button"
          accessibilityLabel={`Join ${item.title}`}
        >
          {joining ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.joinButtonText}>
              {inWindowHint ? "Join Class" : "Join (Opens 15 min before)"}
            </Text>
          )}
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xs,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  metaText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    color: colors.orangeText,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  badgeScheduled: {
    backgroundColor: colors.blueSoft,
  },
  badgeCompleted: {
    backgroundColor: colors.greenSoft,
  },
  badgeCancelled: {
    backgroundColor: colors.errorBg,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "capitalize",
  },
  badgeScheduledText: {
    color: colors.blue,
  },
  badgeCompletedText: {
    color: colors.greenText,
  },
  badgeCancelledText: {
    color: colors.errorText,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.textPrimary,
    marginTop: 2,
  },
  chapterText: {
    fontSize: 12,
    color: colors.textMuted,
  },
  detailsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: spacing.xs,
  },
  detailText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: "500",
  },
  timeText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.navy,
  },
  joinButton: {
    marginTop: spacing.sm,
    backgroundColor: colors.orange,
    borderRadius: radii.md,
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.md,
  },
  joinButtonPending: {
    backgroundColor: colors.navy,
  },
  joinButtonBusy: {
    opacity: 0.7,
  },
  joinButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "700",
  },
});
