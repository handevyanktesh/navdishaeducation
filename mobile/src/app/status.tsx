import React, { useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { MobileAccessOutcome } from "@navdisha/contracts";
import { WEBSITE_URLS } from "@/config/links";
import { useAuth } from "@/lib/auth/AuthContext";
import { colors, radii, spacing } from "@/theme";

const STATUS_COPY: Record<
  Extract<MobileAccessOutcome, "pending" | "rejected" | "suspended">,
  { badge: string; title: string; message: string }
> = {
  pending: {
    badge: "Pending Activation",
    title: "Your account is pending approval",
    message:
      "Your account has been created, but it is not activated yet. Teacher and student accounts are activated by school invitation and verification on navdishaeducation.com.",
  },
  rejected: {
    badge: "Not Approved",
    title: "Account application was not approved",
    message:
      "Your account request was not approved for app access. Please contact your school coordinator or visit navdishaeducation.com for assistance.",
  },
  suspended: {
    badge: "Account Suspended",
    title: "Your account is currently suspended",
    message:
      "Access to your Navdisha Education account has been paused. Please contact your school administrator or visit navdishaeducation.com.",
  },
};

export default function StatusScreen() {
  const { outcome, email, recheckAccess, signOut } = useAuth();
  const [checking, setChecking] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const key =
    outcome === "rejected" || outcome === "suspended" ? outcome : ("pending" as const);
  const copy = STATUS_COPY[key];

  async function handleRecheck() {
    setChecking(true);
    await recheckAccess();
    setChecking(false);
  }

  async function handleSignOut() {
    setSigningOut(true);
    await signOut();
    setSigningOut(false);
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{copy.badge}</Text>
          </View>

          <Text style={styles.title}>{copy.title}</Text>
          {email ? <Text style={styles.emailText}>{email}</Text> : null}
          <Text style={styles.bodyText}>{copy.message}</Text>

          <Pressable
            style={[styles.primaryButton, checking && styles.disabled]}
            onPress={() => void handleRecheck()}
            disabled={checking || signingOut}
          >
            {checking ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.primaryButtonText}>Check Again</Text>
            )}
          </Pressable>

          <Pressable
            style={styles.secondaryButton}
            onPress={() => void Linking.openURL(WEBSITE_URLS.login)}
            disabled={checking || signingOut}
          >
            <Text style={styles.secondaryButtonText}>Open Website</Text>
          </Pressable>

          <Pressable
            style={styles.ghostButton}
            onPress={() => void handleSignOut()}
            disabled={checking || signingOut}
          >
            <Text style={styles.ghostButtonText}>
              {signingOut ? "Signing Out..." : "Sign Out"}
            </Text>
          </Pressable>
        </View>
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
    flexGrow: 1,
    justifyContent: "center",
    padding: spacing.lg,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: colors.warningBg,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.full,
  },
  badgeText: {
    color: colors.warningText,
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  emailText: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: -spacing.xs,
  },
  bodyText: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSecondary,
  },
  primaryButton: {
    backgroundColor: colors.navy,
    borderRadius: radii.md,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: spacing.xs,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "700",
  },
  secondaryButton: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.blue,
    paddingVertical: 13,
    alignItems: "center",
  },
  secondaryButtonText: {
    color: colors.blue,
    fontSize: 14,
    fontWeight: "700",
  },
  ghostButton: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 13,
    alignItems: "center",
  },
  ghostButtonText: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: "600",
  },
  disabled: {
    opacity: 0.7,
  },
});
