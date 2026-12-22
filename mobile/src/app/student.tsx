import React, { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth/AuthContext";
import { colors, radii, spacing } from "@/theme";

export default function StudentHomeScreen() {
  const { profile, email, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    await signOut();
    setSigningOut(false);
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.roleBadge}>
          <Text style={styles.roleBadgeText}>Student Portal</Text>
        </View>

        <Text style={styles.greeting}>Welcome, {profile?.full_name || "Student"}</Text>
        {email ? <Text style={styles.emailText}>{email}</Text> : null}

        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Role</Text>
            <Text style={styles.infoValue}>Student</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>School</Text>
            <Text style={styles.infoValue}>{profile?.schoolName ?? "Assigned Partner School"}</Text>
          </View>
        </View>

        <View style={styles.placeholderCard}>
          <Text style={styles.cardTitle}>Your Learning Hub</Text>
          <Text style={styles.cardBody}>
            Your student account is active. Study materials, lessons, and practice tests will appear
            here in the next phase.
          </Text>
        </View>

        <Pressable
          style={[styles.signOutButton, signingOut && styles.signOutDisabled]}
          onPress={() => void handleSignOut()}
          disabled={signingOut}
        >
          {signingOut ? (
            <ActivityIndicator color={colors.navy} />
          ) : (
            <Text style={styles.signOutText}>Sign Out</Text>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgSoft,
  },
  container: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  roleBadge: {
    alignSelf: "flex-start",
    backgroundColor: colors.greenSoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.full,
  },
  roleBadgeText: {
    color: colors.greenText,
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  greeting: {
    fontSize: 26,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  emailText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: -spacing.xs,
  },
  infoCard: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.xs,
  },
  infoLabel: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: "600",
  },
  infoValue: {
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
  placeholderCard: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  cardBody: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  signOutButton: {
    marginTop: spacing.sm,
    backgroundColor: colors.white,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    alignItems: "center",
  },
  signOutDisabled: {
    opacity: 0.6,
  },
  signOutText: {
    color: colors.navy,
    fontSize: 15,
    fontWeight: "700",
  },
});
