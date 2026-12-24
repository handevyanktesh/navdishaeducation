import React, { useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { formatIstDayHeader, getIstDayKey } from "@/lib/date/ist";
import { fetchStudentLiveClasses, type StudentLiveClassItem } from "@/lib/student/queries";
import { EmptyCard, ErrorCard, LoadingSkeleton } from "@/components/student/QueryState";
import { LiveClassCard } from "@/components/student/LiveClassCard";
import { colors, radii, spacing } from "@/theme";

type ListRow =
  | { type: "header"; key: string; label: string }
  | { type: "item"; key: string; item: StudentLiveClassItem };

export default function StudentLiveTab() {
  const [tab, setTab] = useState<"upcoming" | "completed">("upcoming");

  const query = useQuery({
    queryKey: ["student", "live-classes"],
    queryFn: fetchStudentLiveClasses,
  });

  const rows = useMemo<ListRow[]>(() => {
    const all = query.data ?? [];
    const nowMs = Date.now();

    const filtered = all.filter((lc) => {
      const endMs = new Date(lc.starts_at).getTime() + lc.duration_minutes * 60_000;
      const isUpcoming = lc.status === "scheduled" && endMs >= nowMs;
      return tab === "upcoming" ? isUpcoming : !isUpcoming;
    });

    const sorted = [...filtered].sort((a, b) => {
      const diff = new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime();
      return tab === "upcoming" ? diff : -diff;
    });

    const result: ListRow[] = [];
    let lastDay = "";
    for (const item of sorted) {
      const dayKey = getIstDayKey(item.starts_at);
      if (dayKey !== lastDay) {
        lastDay = dayKey;
        result.push({
          type: "header",
          key: `h-${dayKey}`,
          label: formatIstDayHeader(item.starts_at),
        });
      }
      result.push({ type: "item", key: item.id, item });
    }
    return result;
  }, [query.data, tab]);

  return (
    <View style={styles.container}>
      <View style={styles.tabRow}>
        {(["upcoming", "completed"] as const).map((key) => (
          <Pressable
            key={key}
            style={[styles.tabButton, tab === key && styles.tabButtonActive]}
            onPress={() => setTab(key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === key }}
          >
            <Text style={[styles.tabText, tab === key && styles.tabTextActive]}>
              {key === "upcoming" ? "Upcoming" : "Completed"}
            </Text>
          </Pressable>
        ))}
      </View>

      {query.isLoading ? (
        <View style={styles.padded}>
          <LoadingSkeleton rows={3} />
        </View>
      ) : query.isError ? (
        <View style={styles.padded}>
          <ErrorCard onRetry={() => void query.refetch()} />
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(row) => row.key}
          contentContainerStyle={styles.listContent}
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
              title={tab === "upcoming" ? "No upcoming classes" : "No past classes yet"}
              message={
                tab === "upcoming"
                  ? "When your teachers schedule live sessions, they will appear here."
                  : "Completed and cancelled classes will appear here."
              }
            />
          }
          renderItem={({ item }) =>
            item.type === "header" ? (
              <Text style={styles.dayHeader}>{item.label}</Text>
            ) : (
              <LiveClassCard item={item.item} />
            )
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgSoft,
  },
  tabRow: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  tabButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  tabButtonActive: {
    backgroundColor: colors.navy,
    borderColor: colors.navy,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.white,
  },
  padded: {
    padding: spacing.md,
  },
  listContent: {
    padding: spacing.md,
    gap: spacing.sm,
    paddingBottom: spacing.xl,
  },
  dayHeader: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginTop: spacing.sm,
    marginBottom: 2,
  },
});
