import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  getCurrentUser,
  loginUser,
  registerUser,
  logoutUser,
  changePasswordUser,
} from "../services/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  const restoreSession = useCallback(async () => {
    setLoading(true);
    setAuthError("");

    try {
      const response = await getCurrentUser();
      setUser(response?.data?.user ?? null);
    } catch (error) {
      if (error.status === 401) {
        setUser(null);
      } else {
        setAuthError(error.message || "Unable to verify your session");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  const login = useCallback(async (credentials) => {
    const response = await loginUser(credentials);
    const authenticatedUser = response?.data?.user;

    if (!authenticatedUser) {
      throw new Error("The server did not return a user account");
    }

    setUser(authenticatedUser);
    setAuthError("");

    return authenticatedUser;
  }, []);

  const register = useCallback(async (details) => {
    const response = await registerUser(details);
    const authenticatedUser = response?.data?.user;

    if (!authenticatedUser) {
      throw new Error("The server did not return a user account");
    }

    setUser(authenticatedUser);
    setAuthError("");

    return authenticatedUser;
  }, []);

  const changePassword = useCallback(async (details) => {
    const response = await changePasswordUser(details);

    // The server invalidates all sessions and clears this session cookie.
    setUser(null);
    setAuthError("");

    return response;
  }, []);

  const logout = useCallback(async () => {
    await logoutUser();
    setUser(null);
    setAuthError("");
  }, []);

  const value = {
    user,
    loading,
    authError,
    login,
    register,
    changePassword,
    logout,
    restoreSession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
