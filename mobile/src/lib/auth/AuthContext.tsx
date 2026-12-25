import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import type { MobileAccessOutcome } from "@navdisha/contracts";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { getSupabaseClient } from "@/lib/supabase/client";
import {
  verifyMobileAccess,
  type MobileProfileSummary,
  VERIFY_ERROR_MESSAGE,
} from "@/lib/auth/accessGate";

export type AuthGateState =
  | "loading"
  | "config_error"
  | "signed_out"
  | "verify_error"
  | "resolved";

interface AuthContextValue {
  gateState: AuthGateState;
  outcome: MobileAccessOutcome | null;
  missingEnv: string[];
  profile: MobileProfileSummary | null;
  email: string | null;
  errorMessage: string | null;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  recheckAccess: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const env = getSupabaseEnv();
  const [gateState, setGateState] = useState<AuthGateState>(env.ok ? "loading" : "config_error");
  const [outcome, setOutcome] = useState<MobileAccessOutcome | null>(null);
  const [profile, setProfile] = useState<MobileProfileSummary | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const appStateRef = useRef<string | null | undefined>(AppState.currentState);

  const evaluateUser = useCallback(async (userId: string, userEmail: string | null) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setGateState("config_error");
      return false;
    }

    const result = await verifyMobileAccess(supabase, userId);
    if (result.ok) {
      setProfile(result.profile);
      setOutcome(result.outcome);
      setEmail(userEmail);
      setErrorMessage(null);
      setGateState("resolved");
      return true;
    }

    setProfile(null);
    setOutcome("missing");
    setEmail(userEmail);
    setErrorMessage(result.message);
    setGateState("verify_error");
    return false;
  }, []);

  const checkCurrentSession = useCallback(
    async (showLoading = true) => {
      const supabase = getSupabaseClient();
      if (!supabase) {
        setGateState("config_error");
        return;
      }

      if (showLoading) {
        setGateState("loading");
      }

      try {
        const { data, error } = await supabase.auth.getSession();
        if (error || !data.session?.user) {
          setProfile(null);
          setOutcome(null);
          setEmail(null);
          setErrorMessage(null);
          setGateState("signed_out");
          return;
        }

        await evaluateUser(data.session.user.id, data.session.user.email ?? null);
      } catch {
        setProfile(null);
        setOutcome("missing");
        setErrorMessage(VERIFY_ERROR_MESSAGE);
        setGateState("verify_error");
      }
    },
    [evaluateUser]
  );

  useEffect(() => {
    if (!env.ok) {
      setGateState("config_error");
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      setGateState("config_error");
      return;
    }

    void checkCurrentSession(true);

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session?.user) {
        setProfile(null);
        setOutcome(null);
        setEmail(null);
        setErrorMessage(null);
        setGateState("signed_out");
        return;
      }

      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
        void evaluateUser(session.user.id, session.user.email ?? null);
      }
    });

    const appStateSub = AppState.addEventListener("change", (nextState) => {
      const wasBackground = Boolean(appStateRef.current?.match(/inactive|background/));
      appStateRef.current = nextState;
      if (wasBackground && nextState === "active") {
        void checkCurrentSession(false);
      }
    });

    return () => {
      subscription.subscription.unsubscribe();
      appStateSub.remove();
    };
  }, [env.ok, checkCurrentSession, evaluateUser]);

  const signIn = useCallback(
    async (rawEmail: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      const supabase = getSupabaseClient();
      if (!supabase) {
        return { ok: false, error: "App configuration is incomplete." };
      }

      setErrorMessage(null);
      const { data, error } = await supabase.auth.signInWithPassword({
        email: rawEmail.trim(),
        password,
      });

      if (error || !data.user) {
        const msg = (error?.message ?? "").toLowerCase();
        if (error?.name === "AuthRetryableFetchError" || msg.includes("network") || msg.includes("fetch")) {
          return {
            ok: false,
            error: "Unable to reach the server. Please check your internet connection and try again.",
          };
        }
        if (msg.includes("email not confirmed")) {
          return {
            ok: false,
            error: "Please verify your email address on navdishaeducation.com before signing in.",
          };
        }
        if (msg.includes("invalid api key") || error?.status === 401) {
          return {
            ok: false,
            error: "App configuration error (invalid API key). Please contact support.",
          };
        }
        if (error?.status === 429 || msg.includes("rate limit")) {
          return {
            ok: false,
            error: "Too many sign-in attempts. Please wait a minute and try again.",
          };
        }
        return {
          ok: false,
          error:
            "Invalid email or password. If you usually sign in with Google on the website, set a password first via Forgot password.",
        };
      }

      const ok = await evaluateUser(data.user.id, data.user.email ?? null);
      if (!ok) {
        return { ok: false, error: VERIFY_ERROR_MESSAGE };
      }

      return { ok: true };
    },
    [evaluateUser]
  );

  const signOut = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setProfile(null);
    setOutcome(null);
    setEmail(null);
    setErrorMessage(null);
    setGateState("signed_out");
  }, []);

  return (
    <AuthContext.Provider
      value={{
        gateState,
        outcome,
        missingEnv: env.ok ? [] : env.missing,
        profile,
        email,
        errorMessage,
        signIn,
        signOut,
        recheckAccess: () => checkCurrentSession(false),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
