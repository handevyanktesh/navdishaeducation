import React, { useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WEBSITE_URLS } from "@/config/links";
import { useAuth } from "@/lib/auth/AuthContext";
import { colors, radii, spacing } from "@/theme";

export default function AdminWebScreen() {
  const { email, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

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
            <Text style={styles.badgeText}>Admin Account</Text>
          </View>

          <Text style={styles.title}>Admin tools are on the website</Text>
          {email ? <Text style={styles.emailText}>{email}</Text> : null}
          <Text style={styles.bodyText}>
            The Navdisha Education mobile app is built for students and teachers. Please use the
            web portal at navdishaeducation.com to manage schools, invitations, enquiries, and
            users.
          </Text>

          <Pressable
            style={styles.primaryButton}
            onPress={() => void Linking.openURL(WEBSITE_URLS.login)}
            disabled={signingOut}
          >
            <Text style={styles.primaryButtonText}>Open Website</Text>
          </Pressable>

          <Pressable
            style={styles.secondaryButton}
            onPress={() => void handleSignOut()}
            disabled={signingOut}
          >
            <Text style={styles.secondaryButtonText}>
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
    backgroundColor: colors.blueSoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.full,
  },
  badgeText: {
    color: colors.blue,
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
    borderColor: colors.border,
    paddingVertical: 13,
    alignItems: "center",
  },
  secondaryButtonText: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: "600",
  },
});
