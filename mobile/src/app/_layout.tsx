import React, { useEffect } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { MobileAccessOutcome } from "@navdisha/contracts";
import { AuthProvider, useAuth } from "@/lib/auth/AuthContext";
import { colors, radii, spacing } from "@/theme";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

const OUTCOME_ROUTES: Record<Exclude<MobileAccessOutcome, "missing">, string> = {
  student: "student",
  teacher: "teacher",
  pending: "status",
  rejected: "status",
  suspended: "status",
  admin: "admin-web",
};

function RootNavigator() {
  const { gateState, outcome, missingEnv, errorMessage, recheckAccess, signOut } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    const currentRoute = segments[0] ?? "";

    if (gateState === "signed_out") {
      if (currentRoute !== "sign-in") {
        router.replace("/sign-in");
      }
      return;
    }

    if (gateState === "resolved" && outcome && outcome !== "missing") {
      const target = OUTCOME_ROUTES[outcome];
      if (currentRoute !== target) {
        router.replace(`/${target}` as "/student" | "/teacher" | "/status" | "/admin-web");
      }
    }
  }, [gateState, outcome, segments, router]);

  if (gateState === "config_error") {
    return (
      <View style={styles.centerContainer}>
        <View style={styles.card}>
          <Text style={styles.errorTitle}>Configuration Required</Text>
          <Text style={styles.bodyText}>
            The app cannot start because required Supabase environment variables are missing:
          </Text>
          <View style={styles.codeBox}>
            {missingEnv.map((name) => (
              <Text key={name} style={styles.codeText}>
                • {name}
              </Text>
            ))}
          </View>
          <Text style={styles.hintText}>
            Copy mobile/.env.example to mobile/.env, set your DEV project URL and publishable key,
            and restart Expo.
          </Text>
        </View>
      </View>
    );
  }

  if (gateState === "verify_error") {
    return (
      <View style={styles.centerContainer}>
        <View style={styles.card}>
          <Text style={styles.errorTitle}>Could Not Verify Your Account</Text>
          <Text style={styles.bodyText}>
            {errorMessage ?? "Could not verify your account right now. Please try again."}
          </Text>
          <Pressable style={styles.primaryButton} onPress={() => void recheckAccess()}>
            <Text style={styles.primaryButtonText}>Retry</Text>
          </Pressable>
          <Pressable style={styles.secondaryButton} onPress={() => void signOut()}>
            <Text style={styles.secondaryButtonText}>Sign Out</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (gateState === "loading") {
    return (
      <View style={styles.splashContainer}>
        <Text style={styles.splashTitle}>Navdisha Education</Text>
        <Text style={styles.splashSubtitle}>Empowering Schools. Enriching Students.</Text>
        <ActivityIndicator size="large" color={colors.white} style={styles.spinner} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="sign-in" />
      <Stack.Screen name="student" />
      <Stack.Screen name="teacher" />
      <Stack.Screen name="status" />
      <Stack.Screen name="admin-web" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </AuthProvider>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    backgroundColor: colors.navy,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
  },
  splashTitle: {
    color: colors.white,
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  splashSubtitle: {
    color: "#cbd5e1",
    fontSize: 13,
    marginTop: spacing.xs,
  },
  spinner: {
    marginTop: spacing.lg,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: colors.bgSoft,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.errorText,
  },
  bodyText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  codeBox: {
    backgroundColor: colors.errorBg,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.errorBorder,
    padding: spacing.md,
    gap: spacing.xs,
  },
  codeText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.errorText,
  },
  hintText: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.textMuted,
  },
  primaryButton: {
    backgroundColor: colors.navy,
    borderRadius: radii.md,
    paddingVertical: 14,
    alignItems: "center",
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "600",
  },
  secondaryButton: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    alignItems: "center",
  },
  secondaryButtonText: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: "600",
  },
});
