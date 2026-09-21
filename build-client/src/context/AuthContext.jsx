import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  getCurrentUser,
  getToken,
  login as loginUser,
  logout as logoutUser,
} from "@/services/authService";

import {
  createCompany as createCompanyRequest,
  getMyCompanies,
  switchCompany as switchCompanyRequest,
} from "@/services/companyService";

import { setAuthToken } from "@/services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [company, setCompany] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);

  const clearAuthState = useCallback(() => {
    setUser(null);
    setCompany(null);
    setCompanies([]);
    setRole(null);
  }, []);

  const refreshCompanies = useCallback(async () => {
    try {
      const items = await getMyCompanies();
      setCompanies(Array.isArray(items) ? items : []);
      return items;
    } catch (error) {
      console.error("Failed to load SiteVoxa workspaces:", error);
      return [];
    }
  }, []);

  const loadCurrentUser = useCallback(async () => {
    const token = getToken();

    if (!token) {
      clearAuthState();
      setLoading(false);
      return null;
    }

    setLoading(true);

    try {
      const data = await getCurrentUser();

      if (!data?.user) {
        throw new Error("Authenticated user information was not returned.");
      }

      setUser(data.user);
      setCompany(data.company || null);
      setRole(data.role || null);

      await refreshCompanies();

      return data;
    } catch (error) {
      console.error("Failed to restore SiteVoxa session:", error);
      logoutUser();
      clearAuthState();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearAuthState, refreshCompanies]);

  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  const updateAccountState = useCallback((data) => {
    if (!data) return;
    if (data.user) setUser(data.user);
    if (data.company) setCompany(data.company);
    if (data.role) setRole(data.role);
    return data;
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await loginUser(credentials);

    if (!data?.token) {
      throw new Error("Login succeeded but no authentication token was returned.");
    }

    if (!data?.user) {
      throw new Error("Login succeeded but user information was not returned.");
    }

    setUser(data.user);
    setCompany(data.company || null);
    setRole(data.role || null);
    await refreshCompanies();

    return data;
  }, [refreshCompanies]);

  const switchCompany = useCallback(async (companyId) => {
    if (!companyId || companyId === company?.id) return company;

    setWorkspaceLoading(true);

    try {
      const data = await switchCompanyRequest(companyId);

      setAuthToken(data.token);
      setUser(data.user || null);
      setCompany(data.company || null);
      setRole(data.role || null);
      await refreshCompanies();

      // Reload once so every page/store starts from the newly selected tenant.
      window.location.reload();

      return data.company;
    } finally {
      setWorkspaceLoading(false);
    }
  }, [company?.id, refreshCompanies]);

  const createCompany = useCallback(async (payload) => {
    setWorkspaceLoading(true);

    try {
      const data = await createCompanyRequest(payload);

      setAuthToken(data.token);
      setUser(data.user || null);
      setCompany(data.company || null);
      setRole(data.role || null);
      setCompanies((current) => [data.company, ...current.filter((item) => item.id !== data.company?.id)]);

      window.location.reload();

      return data.company;
    } finally {
      setWorkspaceLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    logoutUser();
    clearAuthState();
  }, [clearAuthState]);

  const isAuthenticated = Boolean(user) && Boolean(getToken());
  const roleName = String(role?.name || "").trim().toLowerCase();
  const isOwner = roleName === "owner";
  const isAdmin = roleName === "admin" || roleName === "owner";
  const isProjectManager = roleName === "project_manager";
  const isClient = roleName === "client";
  const isWorker = roleName === "worker";
  const isSiteEngineer = roleName === "site_engineer";

  const hasRole = useCallback((...allowedRoles) => {
    const normalizedRoles = allowedRoles.flat().filter(Boolean).map((item) => String(item).trim().toLowerCase());
    return normalizedRoles.includes(roleName);
  }, [roleName]);

  const value = useMemo(() => ({
    user,
    company,
    companies,
    role,
    loading,
    workspaceLoading,
    isAuthenticated,
    roleName,
    isOwner,
    isAdmin,
    isProjectManager,
    isClient,
    isWorker,
    isSiteEngineer,
    hasRole,
    login,
    logout,
    loadCurrentUser,
    refreshCompanies,
    switchCompany,
    createCompany,
    updateAccountState,
  }), [
    user,
    company,
    companies,
    role,
    loading,
    workspaceLoading,
    isAuthenticated,
    roleName,
    isOwner,
    isAdmin,
    isProjectManager,
    isClient,
    isWorker,
    isSiteEngineer,
    hasRole,
    login,
    logout,
    loadCurrentUser,
    refreshCompanies,
    switchCompany,
    createCompany,
    updateAccountState,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside an AuthProvider.");
  return context;
}

export default AuthContext;
