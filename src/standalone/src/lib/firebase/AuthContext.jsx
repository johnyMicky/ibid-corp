import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { claimsFor, loadProfile, logout as signOutUser, onIdTokenChanged, waitForAuth } from "./auth";
import { auth } from "./client";

/**
 * Session state for the independent app.
 *
 * `user` is the Firebase user, `profile` the Firestore mirror, `claims` the
 * authoritative role and account status. The server renders anonymously, so the
 * first client render matches the server markup and pages gate on `isLoadingAuth`.
 */
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState({
    user: null,
    profile: null,
    claims: null,
    isLoadingAuth: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;

    const apply = async (user) => {
      if (!user) {
        if (!cancelled) setState({ user: null, profile: null, claims: null, isLoadingAuth: false, error: null });
        return;
      }
      try {
        const [claims, profile] = await Promise.all([claimsFor(user, true), loadProfile(user.uid)]);
        if (cancelled) return;
        setState({ user, profile, claims, isLoadingAuth: false, error: null });
      } catch (error) {
        if (cancelled) return;
        setState({ user, profile: null, claims: null, isLoadingAuth: false, error });
      }
    };

    // Resolve the restored session first, then follow every token change.
    waitForAuth().then(apply);
    const stop = onIdTokenChanged(auth, apply);

    return () => {
      cancelled = true;
      stop();
    };
  }, []);

  const value = useMemo(() => {
    const { user, profile, claims, isLoadingAuth, error } = state;
    return {
      user,
      profile,
      claims,
      isLoadingAuth,
      authError: error,
      isAuthenticated: Boolean(user),
      isEmailVerified: Boolean(claims?.emailVerified ?? user?.emailVerified),
      role: claims?.role ?? "client",
      status: claims?.status ?? "active",
      isAdmin: claims?.role === "admin",
      isSuspended: claims?.status === "suspended",
      refresh: async () => {
        if (!auth.currentUser) return;
        const claims2 = await claimsFor(auth.currentUser, true);
        const profile2 = await loadProfile(auth.currentUser.uid);
        setState((prev) => ({ ...prev, claims: claims2, profile: profile2 }));
      },
      logout: () => signOutUser(),
    };
  }, [state]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}