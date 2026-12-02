import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { apiGet, apiPost, apiPatch, apiDelete } from "../utils/api";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [authorizedStaff, setAuthorizedStaff] = useState([]);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login"); // 'login' | 'signup'

  const isAdmin = Boolean(currentUser && currentUser.role === "admin");
  const authorizedAdmins = authorizedStaff.map((s) => s.email);

  const refreshProfile = useCallback(async () => {
    const res = await apiGet("/api/auth/me");
    if (res?.success) {
      setCurrentUser(res.user || null);
      return res.user || null;
    }
    return null;
  }, []);

  const refreshStaffList = useCallback(async () => {
    const res = await apiGet("/api/admin/staff");
    if (res?.success && Array.isArray(res.admins)) {
      setAuthorizedStaff(res.admins);
    }
  }, []);

  // Hydrate authenticated session from server HttpOnly cookie on mount
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await apiGet("/api/auth/me");
        if (mounted && res?.success) {
          setCurrentUser(res.user || null);
        }
      } finally {
        if (mounted) setIsAuthLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Fetch admin staff roster whenever logged in as admin
  useEffect(() => {
    if (isAdmin) {
      refreshStaffList();
    } else {
      setAuthorizedStaff([]);
    }
  }, [isAdmin, refreshStaffList]);

  // Unified Login
  const login = async (email, password) => {
    const res = await apiPost("/api/auth/login", { email, password });
    if (res?.success && res.user) {
      setCurrentUser(res.user);
      setIsAuthModalOpen(false);
      return { success: true, user: res.user, isAdmin: res.user.role === "admin" };
    }
    return { success: false, error: res?.error || "Invalid email or password." };
  };

  // Demo Customer Login (strictly customer role on server)
  const loginAsDemo = async () => {
    const res = await apiPost("/api/auth/demo", {});
    if (res?.success && res.user) {
      setCurrentUser(res.user);
      setIsAuthModalOpen(false);
      return { success: true, user: res.user, isAdmin: false };
    }
    return { success: false, error: res?.error || "Demo login failed." };
  };

  // Signup (strictly creates customer account on server)
  const signup = async ({ name, email, phone, password }) => {
    const res = await apiPost("/api/auth/signup", { name, email, phone, password });
    if (res?.success && res.user) {
      setCurrentUser(res.user);
      setIsAuthModalOpen(false);
      return { success: true, user: res.user, isAdmin: false };
    }
    return { success: false, error: res?.error || "Failed to create account." };
  };

  // Logout (clears server HttpOnly cookie)
  const logout = async () => {
    await apiPost("/api/auth/logout", {});
    setCurrentUser(null);
    setAuthorizedStaff([]);
    setIsAccountModalOpen(false);
  };

  // Staff Delegation (Admin Only — enforced on server)
  const addAuthorizedAdmin = async (emailToAdd, passcode) => {
    const res = await apiPost("/api/admin/staff", {
      email: emailToAdd,
      passcode,
    });
    if (res?.success) {
      await refreshStaffList();
      return { success: true };
    }
    return { success: false, error: res?.error || "Failed to authorize admin." };
  };

  const removeAuthorizedAdmin = async (emailToRemove) => {
    const res = await apiDelete(`/api/admin/staff/${encodeURIComponent(emailToRemove)}`);
    if (res?.success) {
      await refreshStaffList();
      return { success: true };
    }
    return { success: false, error: res?.error || "Failed to revoke admin." };
  };

  // Address Management (persisted in SQLite)
  const addAddress = async (addr) => {
    const res = await apiPost("/api/auth/addresses", addr);
    if (res?.success && res.user) {
      setCurrentUser(res.user);
    }
    return res;
  };

  const deleteAddress = async (id) => {
    const res = await apiDelete(`/api/auth/addresses/${encodeURIComponent(id)}`);
    if (res?.success && res.user) {
      setCurrentUser(res.user);
    }
    return res;
  };

  const setDefaultAddress = async (id) => {
    const res = await apiPatch(`/api/auth/addresses/${encodeURIComponent(id)}/default`, {});
    if (res?.success && res.user) {
      setCurrentUser(res.user);
    }
    return res;
  };

  const value = {
    currentUser,
    isAuthLoading,
    isAdmin,
    authorizedStaff,
    authorizedAdmins,
    addAuthorizedAdmin,
    removeAuthorizedAdmin,
    refreshProfile,
    isAuthModalOpen,
    setIsAuthModalOpen,
    isAccountModalOpen,
    setIsAccountModalOpen,
    authMode,
    setAuthMode,
    login,
    loginAsDemo,
    signup,
    logout,
    addAddress,
    deleteAddress,
    setDefaultAddress,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
