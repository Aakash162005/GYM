import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { authApi } from "../api/services.js";
import { setAccessToken, setSessionExpiredHandler } from "../api/http.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [sessionError, setSessionError] = useState("");

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setSessionExpiredHandler(clearSession);
    return () => setSessionExpiredHandler(() => {});
  }, [clearSession]);

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        const refreshed = await authApi.refresh();
        setAccessToken(refreshed?.data?.accessToken);
        const current = await authApi.me();
        if (active) setUser(current?.data);
      } catch (error) {
        if (active && error?.response?.status !== 401) {
          setSessionError("Your saved session could not be checked. Sign in again if needed.");
        }
        clearSession();
      } finally {
        if (active) setReady(true);
      }
    }
    initialize();
    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(async (identifier, password) => {
    const result = await authApi.login({ identifier, password });
    setAccessToken(result?.data?.accessToken);
    const current = await authApi.me();
    setUser(current?.data);
    setSessionError("");
    return current?.data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo(
    () => ({ user, ready, sessionError, login, logout, clearSession }),
    [user, ready, sessionError, login, logout, clearSession],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider.");
  return context;
}

export function RequireAuth({ roles, children }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (ready && !user) navigate("/login", { replace: true, state: { from: location } });
  }, [ready, user, navigate, location]);

  if (!ready || !user) return <div className="page-loading" aria-live="polite">Checking your session…</div>;
  if (roles?.length && !roles.includes(user.user?.role)) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-20">
        <h1 className="text-3xl font-semibold">Access unavailable</h1>
        <p className="mt-3 text-muted">Your account does not have permission to view this page.</p>
      </main>
    );
  }
  return children;
}
