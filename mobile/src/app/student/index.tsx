import React, { useMemo } from "react";
import {
  FlatList,
  Image,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth/AuthContext";
import {
  fetchStudentBanners,
  fetchStudentCourses,
  fetchStudentLiveClasses,
  getBannerPublicUrl,
  type StudentBannerItem,
} from "@/lib/student/queries";
import { EmptyCard, ErrorCard, LoadingSkeleton } from "@/components/student/QueryState";
import { LiveClassCard } from "@/components/student/LiveClassCard";
import { colors, radii, spacing } from "@/theme";

export default function StudentHomeTab() {
  const { profile } = useAuth();
  const router = useRouter();

  const firstName = (profile?.full_name || "Student").trim().split(/\s+/)[0] || "Student";

  const bannersQuery = useQuery({
    queryKey: ["student", "banners"],
    queryFn: fetchStudentBanners,
  });

  const liveQuery = useQuery({
    queryKey: ["student", "live-classes"],
    queryFn: fetchStudentLiveClasses,
  });

  const coursesQuery = useQuery({
    queryKey: ["student", "courses"],
    queryFn: fetchStudentCourses,
  });

  const nextLiveClass = useMemo(() => {
    const nowMs = Date.now();
    const list = liveQuery.data ?? [];
    return (
      list.find((lc) => {
        if (lc.status !== "scheduled") return false;
        const endMs = new Date(lc.starts_at).getTime() + lc.duration_minutes * 60_000;
        return endMs >= nowMs;
      }) ?? null
    );
  }, [liveQuery.data]);

  const refreshing =
    bannersQuery.isRefetching || liveQuery.isRefetching || coursesQuery.isRefetching;

  function handleRefresh() {
    void Promise.all([bannersQuery.refetch(), liveQuery.refetch(), coursesQuery.refetch()]);
  }

  async function handleBannerPress(banner: StudentBannerItem) {
    const url = banner.link_url?.trim() ?? "";
    if (!url.startsWith("https://")) return;
    try {
      await Linking.openURL(url);
    } catch {
      // Ignore unopenable links
    }
  }

  const banners = bannersQuery.data ?? [];
  const courses = coursesQuery.data ?? [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={colors.navy}
          colors={[colors.navy, colors.orange]}
        />
      }
    >
      {/* Greeting */}
      <View style={styles.greetingCard}>
        <Text style={styles.greetingLabel}>Welcome back</Text>
        <Text style={styles.greetingName}>Hello, {firstName}</Text>
        {profile?.schoolName ? (
          <Text style={styles.schoolText}>{profile.schoolName}</Text>
        ) : null}
      </View>

      {/* Banners (hidden if none) */}
      {banners.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Announcements</Text>
          <FlatList
            data={banners}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.bannerList}
            renderItem={({ item }) => {
              const imageUrl = getBannerPublicUrl(item.image_path);
              const clickable = Boolean(item.link_url?.trim().startsWith("https://"));
              return (
                <Pressable
                  style={styles.bannerCard}
                  onPress={() => void handleBannerPress(item)}
                  disabled={!clickable}
                  accessibilityRole={clickable ? "link" : "none"}
                >
                  {imageUrl ? (
                    <Image
                      source={{ uri: imageUrl }}
                      style={styles.bannerImage}
                      resizeMode="cover"
                    />
                  ) : null}
                  <View style={styles.bannerBody}>
                    <Text style={styles.bannerTitle} numberOfLines={2}>
                      {item.title}
                    </Text>
                    {item.description ? (
                      <Text style={styles.bannerDesc} numberOfLines={2}>
                        {item.description}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              );
            }}
          />
        </View>
      ) : null}

      {/* Next Live Class */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Next Live Class</Text>
          <Pressable onPress={() => router.push("/student/live" as never)} hitSlop={8}>
            <Text style={styles.seeAll}>See all</Text>
          </Pressable>
        </View>

        {liveQuery.isLoading ? (
          <LoadingSkeleton rows={1} />
        ) : liveQuery.isError ? (
          <ErrorCard onRetry={() => void liveQuery.refetch()} />
        ) : nextLiveClass ? (
          <LiveClassCard item={nextLiveClass} />
        ) : (
          <EmptyCard
            title="No upcoming live classes"
            message="Scheduled live sessions for your enrolled courses will appear here."
          />
        )}
      </View>

      {/* My Courses */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>My Courses</Text>
          <Pressable onPress={() => router.push("/student/courses" as never)} hitSlop={8}>
            <Text style={styles.seeAll}>All courses</Text>
          </Pressable>
        </View>

        {coursesQuery.isLoading ? (
          <LoadingSkeleton rows={2} />
        ) : coursesQuery.isError ? (
          <ErrorCard onRetry={() => void coursesQuery.refetch()} />
        ) : courses.length === 0 ? (
          <EmptyCard
            title="No courses enrolled yet"
            message="Once your school or admin enrols you in a course, it will appear here."
          />
        ) : (
          <View style={styles.courseGrid}>
            {courses.slice(0, 4).map((course) => (
              <Pressable
                key={course.id}
                style={styles.courseCard}
                onPress={() => router.push(`/student/courses/${course.id}` as never)}
                accessibilityRole="button"
              >
                <Text style={styles.courseBadge}>
                  {course.kind === "foundation"
                    ? "Foundation"
                    : `${course.boardName ?? "Board"} · Grade ${course.grade ?? "—"}`}
                </Text>
                <Text style={styles.courseTitle} numberOfLines={2}>
                  {course.title}
                </Text>
                <Text style={styles.courseMeta}>
                  {course.subjectCount} {course.subjectCount === 1 ? "subject" : "subjects"}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgSoft,
  },
  content: {
    padding: spacing.md,
    gap: spacing.lg,
    paddingBottom: spacing.xl,
  },
  greetingCard: {
    backgroundColor: colors.navy,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: 2,
  },
  greetingLabel: {
    color: colors.orangeSoft,
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  greetingName: {
    color: colors.white,
    fontSize: 24,
    fontWeight: "800",
  },
  schoolText: {
    color: "#cbd5e1",
    fontSize: 13,
    marginTop: 2,
  },
  section: {
    gap: spacing.sm,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.orange,
  },
  bannerList: {
    gap: spacing.md,
  },
  bannerCard: {
    width: 280,
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  bannerImage: {
    width: "100%",
    height: 132,
    backgroundColor: colors.skeleton,
  },
  bannerBody: {
    padding: spacing.md,
    gap: 4,
  },
  bannerTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  bannerDesc: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.textSecondary,
  },
  courseGrid: {
    gap: spacing.sm,
  },
  courseCard: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 4,
    minHeight: 76,
    justifyContent: "center",
  },
  courseBadge: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.orangeText,
    textTransform: "uppercase",
  },
  courseTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  courseMeta: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: "500",
  },
});
