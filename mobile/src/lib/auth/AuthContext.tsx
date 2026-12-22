import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { getSupabaseClient } from "@/lib/supabase/client";
import {
  verifyMobileAccess,
  type MobileApprovedProfile,
  VERIFY_ERROR_MESSAGE,
} from "@/lib/auth/accessGate";

export type AuthStateStatus =
  | "loading"
  | "config_error"
  | "signed_out"
  | "verify_error"
  | "authenticated";

interface AuthContextValue {
  status: AuthStateStatus;
  missingEnv: string[];
  profile: MobileApprovedProfile | null;
  email: string | null;
  gateMessage: string | null;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  retryVerification: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const env = getSupabaseEnv();
  const [status, setStatus] = useState<AuthStateStatus>(env.ok ? "loading" : "config_error");
  const [profile, setProfile] = useState<MobileApprovedProfile | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [gateMessage, setGateMessage] = useState<string | null>(null);

  const evaluateUser = useCallback(async (userId: string, userEmail: string | null) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setStatus("config_error");
      return false;
    }

    const result = await verifyMobileAccess(supabase, userId);
    if (result.allowed) {
      setProfile(result.profile);
      setEmail(userEmail);
      setGateMessage(null);
      setStatus("authenticated");
      return true;
    }

    setProfile(null);
    setEmail(null);
    setGateMessage(result.message);
    setStatus(result.reason === "error" ? "verify_error" : "signed_out");
    return false;
  }, []);

  const checkCurrentSession = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setStatus("config_error");
      return;
    }

    setStatus("loading");
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error || !data.session?.user) {
        setProfile(null);
        setEmail(null);
        setStatus("signed_out");
        return;
      }

      await evaluateUser(data.session.user.id, data.session.user.email ?? null);
    } catch {
      setProfile(null);
      setEmail(null);
      setGateMessage(VERIFY_ERROR_MESSAGE);
      setStatus("verify_error");
    }
  }, [evaluateUser]);

  useEffect(() => {
    if (!env.ok) {
      setStatus("config_error");
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      setStatus("config_error");
      return;
    }

    void checkCurrentSession();

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session?.user) {
        setProfile(null);
        setEmail(null);
        setStatus("signed_out");
        return;
      }

      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
        void evaluateUser(session.user.id, session.user.email ?? null);
      }
    });

    return () => {
      subscription.subscription.unsubscribe();
    };
  }, [env.ok, checkCurrentSession, evaluateUser]);

  const signIn = useCallback(
    async (rawEmail: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      const supabase = getSupabaseClient();
      if (!supabase) {
        return { ok: false, error: "App configuration is incomplete." };
      }

      setGateMessage(null);
      const { data, error } = await supabase.auth.signInWithPassword({
        email: rawEmail.trim(),
        password,
      });

      if (error || !data.user) {
        return {
          ok: false,
          error: "Invalid email or password. Please check your credentials and try again.",
        };
      }

      const result = await verifyMobileAccess(supabase, data.user.id);
      if (!result.allowed) {
        setProfile(null);
        setEmail(null);
        setGateMessage(result.message);
        setStatus(result.reason === "error" ? "verify_error" : "signed_out");
        return { ok: false, error: result.message };
      }

      setProfile(result.profile);
      setEmail(data.user.email ?? null);
      setGateMessage(null);
      setStatus("authenticated");
      return { ok: true };
    },
    []
  );

  const signOut = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setProfile(null);
    setEmail(null);
    setGateMessage(null);
    setStatus("signed_out");
  }, []);

  return (
    <AuthContext.Provider
      value={{
        status,
        missingEnv: env.ok ? [] : env.missing,
        profile,
        email,
        gateMessage,
        signIn,
        signOut,
        retryVerification: checkCurrentSession,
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
