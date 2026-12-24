import React from "react";
import { Stack } from "expo-router";
import { colors } from "@/theme";

export default function CoursesStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.navy },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: "700", fontSize: 17 },
      }}
    >
      <Stack.Screen name="index" options={{ title: "My Courses" }} />
      <Stack.Screen name="[courseId]" options={{ title: "Course Details" }} />
      <Stack.Screen name="chapter/[chapterId]" options={{ title: "Chapter" }} />
    </Stack>
  );
}
