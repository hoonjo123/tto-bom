"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { isAuthApiError } from "@supabase/supabase-js";
import { getSupabase, isSupabaseReady } from "@/lib/supabase";

type Account = {
  id: string;
  email: string;
};

type AuthContextValue = {
  account: Account | null;
  isLoading: boolean;
  error: string;
  login: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const LOGIN_ERROR = "로그인하지 못했어요. 잠시 후 다시 시도해 주세요.";

const REJECTED_STATUSES = [401, 403];

function openInExternalBrowser() {
  const url = encodeURIComponent(window.location.href);
  window.location.href = `kakaotalk://web/openExternal?url=${url}`;
}

async function removeInvalidSession() {
  const { auth } = getSupabase();
  const { data } = await auth.getSession();
  if (!data.session) {
    return;
  }
  const { error } = await auth.getUser();
  if (isAuthApiError(error) && REJECTED_STATUSES.includes(error.status)) {
    await auth.signOut({ scope: "local" });
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [isLoading, setIsLoading] = useState(isSupabaseReady);
  const [error, setError] = useState(
    isSupabaseReady ? "" : "Supabase 주소와 키가 설정되지 않았습니다.",
  );

  useEffect(() => {
    if (!isSupabaseReady) {
      return;
    }
    const hasLoginError = new URLSearchParams(window.location.search).has(
      "error",
    );
    const { data } = getSupabase().auth.onAuthStateChange((_event, session) => {
      const user = session?.user;
      setAccount(user ? { id: user.id, email: user.email ?? "" } : null);
      setError(!user && hasLoginError ? LOGIN_ERROR : "");
    });
    const verifyWhenVisible = () => {
      if (document.visibilityState === "visible") {
        void removeInvalidSession();
      }
    };
    void removeInvalidSession().finally(() => setIsLoading(false));
    document.addEventListener("visibilitychange", verifyWhenVisible);
    return () => {
      data.subscription.unsubscribe();
      document.removeEventListener("visibilitychange", verifyWhenVisible);
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      account,
      isLoading,
      error,
      login: async () => {
        if (/KAKAOTALK/i.test(navigator.userAgent)) {
          openInExternalBrowser();
          return;
        }
        const result = await getSupabase().auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: `${window.location.origin}/` },
        });
        if (result.error) {
          setError(LOGIN_ERROR);
        }
      },
      logout: async () => {
        await getSupabase().auth.signOut({ scope: "local" });
      },
    }),
    [account, isLoading, error],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error("AuthProvider 안에서만 사용할 수 있습니다.");
  }
  return value;
}
