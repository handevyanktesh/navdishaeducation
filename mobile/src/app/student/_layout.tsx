import React from "react";
import { Text, type ColorValue } from "react-native";
import { Tabs } from "expo-router";
import { colors } from "@/theme";

function TabGlyph({ symbol, color }: { symbol: string; color: ColorValue }) {
  return <Text style={{ fontSize: 18, color, fontWeight: "700" }}>{symbol}</Text>;
}

export default function StudentTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.navy },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: "700", fontSize: 17 },
        tabBarActiveTintColor: colors.orange,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.border,
          height: 60,
          paddingBottom: 6,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          headerTitle: "Navdisha Education",
          tabBarIcon: ({ color }) => <TabGlyph symbol="⌂" color={color} />,
        }}
      />
      <Tabs.Screen
        name="courses"
        options={{
          title: "Courses",
          headerShown: false,
          tabBarIcon: ({ color }) => <TabGlyph symbol="▤" color={color} />,
        }}
      />
      <Tabs.Screen
        name="live"
        options={{
          title: "Live",
          headerTitle: "Live Classes",
          tabBarIcon: ({ color }) => <TabGlyph symbol="▶" color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          headerTitle: "My Profile",
          tabBarIcon: ({ color }) => <TabGlyph symbol="☺" color={color} />,
        }}
      />
    </Tabs>
  );
}
