import React, { useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Constants from "expo-constants";
import { WEBSITE_URLS } from "@/config/links";
import { useAuth } from "@/lib/auth/AuthContext";
import { colors, radii, spacing } from "@/theme";

export default function StudentProfileTab() {
  const { profile, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const appVersion = Constants.expoConfig?.version ?? "1.0.0";

  async function handleSignOut() {
    setSigningOut(true);
    await signOut();
    setSigningOut(false);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerCard}>
        <View style={styles.roleBadge}>
          <Text style={styles.roleBadgeText}>Student</Text>
        </View>
        <Text style={styles.name}>{profile?.full_name || "Student"}</Text>
      </View>

      <View style={styles.infoCard}>
        <View style={styles.row}>
          <Text style={styles.label}>Role</Text>
          <Text style={styles.value}>Student</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.row}>
          <Text style={styles.label}>School</Text>
          <Text style={styles.value}>{profile?.schoolName ?? "Assigned Partner School"}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.row}>
          <Text style={styles.label}>App Version</Text>
          <Text style={styles.value}>{appVersion}</Text>
        </View>
      </View>

      <View style={styles.infoCard}>
        <Pressable
          style={styles.linkRow}
          onPress={() => void Linking.openURL(WEBSITE_URLS.privacyPolicy)}
          accessibilityRole="link"
        >
          <Text style={styles.linkText}>Privacy Policy</Text>
          <Text style={styles.arrow}>→</Text>
        </Pressable>
        <View style={styles.divider} />
        <Pressable
          style={styles.linkRow}
          onPress={() => void Linking.openURL(WEBSITE_URLS.support)}
          accessibilityRole="link"
        >
          <Text style={styles.linkText}>Help &amp; Support</Text>
          <Text style={styles.arrow}>→</Text>
        </Pressable>
      </View>

      <Pressable
        style={[styles.signOutButton, signingOut && styles.disabled]}
        onPress={() => void handleSignOut()}
        disabled={signingOut}
        accessibilityRole="button"
      >
        {signingOut ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <Text style={styles.signOutText}>Sign Out</Text>
        )}
      </Pressable>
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
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  headerCard: {
    backgroundColor: colors.navy,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  roleBadge: {
    alignSelf: "flex-start",
    backgroundColor: colors.orange,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  roleBadgeText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  name: {
    color: colors.white,
    fontSize: 22,
    fontWeight: "800",
    marginTop: spacing.xs,
  },
  infoCard: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
  },
  label: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: "600",
  },
  value: {
    fontSize: 14,
    color: colors.textPrimary,
    fontWeight: "700",
    flexShrink: 1,
    textAlign: "right",
    marginLeft: spacing.md,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  linkRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 48,
  },
  linkText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.blue,
  },
  arrow: {
    fontSize: 16,
    color: colors.textMuted,
  },
  signOutButton: {
    backgroundColor: colors.navy,
    borderRadius: radii.md,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.sm,
  },
  disabled: {
    opacity: 0.7,
  },
  signOutText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "700",
  },
});
