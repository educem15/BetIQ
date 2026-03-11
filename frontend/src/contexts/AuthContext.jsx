import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const me = await api.authMe();
      setUser(me);
    } catch (error) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (window.location.hash?.includes("session_id=")) {
      setLoading(false);
      return;
    }
    refreshUser();
  }, [refreshUser]);

  const signUp = async (payload) => {
    const registeredUser = await api.register(payload);
    localStorage.setItem("roofpro_last_role", registeredUser.role);
    setUser(registeredUser);
    return registeredUser;
  };

  const signIn = async (payload) => {
    const loggedInUser = await api.login(payload);
    localStorage.setItem("roofpro_last_role", loggedInUser.role);
    setUser(loggedInUser);
    return loggedInUser;
  };

  const signOut = async () => {
    await api.logout();
    localStorage.removeItem("roofpro_last_role");
    setUser(null);
  };

  const startGoogleAuth = (role) => {
    localStorage.setItem("roofpro_pending_role", role);
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + "/dashboard";
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  const exchangeGoogleSession = async (sessionId) => {
    const role = localStorage.getItem("roofpro_pending_role") || "homeowner";
    const authedUser = await api.exchangeOAuthSession({ session_id: sessionId, role });
    localStorage.removeItem("roofpro_pending_role");
    localStorage.setItem("roofpro_last_role", authedUser.role);
    setUser(authedUser);
    return authedUser;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        refreshUser,
        signUp,
        signIn,
        signOut,
        startGoogleAuth,
        exchangeGoogleSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
};