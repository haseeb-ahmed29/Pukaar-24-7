import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch } from '../services/api.js';

const AppContext = createContext(null);

function resolvePortalFromPath() {
  const p = window.location.pathname.toLowerCase();
  if (p.startsWith('/admin')) return 'admin';
  if (p.startsWith('/citizen')) return 'citizen';
  const roleParam = new URLSearchParams(window.location.search).get('role');
  if (roleParam === 'responder' || roleParam === 'admin') return 'admin';
  return 'citizen';
}

function readStoredUser(portal) {
  try {
    const raw = sessionStorage.getItem(`pukaar247_user_${portal}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AppProvider({ children }) {
  const [portal, setPortalState] = useState(() => resolvePortalFromPath());
  const [authUser, setAuthUser] = useState(() => readStoredUser(resolvePortalFromPath()));
  const [token, setToken] = useState(
    () => sessionStorage.getItem(`pukaar247_token_${resolvePortalFromPath()}`) || ''
  );

  const [page, setPage] = useState(() => (resolvePortalFromPath() === 'admin' ? 'responder' : 'home'));
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [stealthActive, setStealthActive] = useState(false);
  const [fakeCallActive, setFakeCallActive] = useState(false);
  const [activeIncident, setActiveIncidentState] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [health, setHealth] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem('pukaar247_theme') || 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    localStorage.setItem('pukaar247_theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const role = portal === 'admin' ? 'responder' : 'citizen';

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, variant = 'primary') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const navigatePortal = useCallback((nextPortal) => {
    const targetPath = nextPortal === 'admin' ? '/admin' : '/citizen';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setPortalState(nextPortal);
    setAuthUser(readStoredUser(nextPortal));
    setToken(sessionStorage.getItem(`pukaar247_token_${nextPortal}`) || '');
    setPage(nextPortal === 'admin' ? 'responder' : 'home');
    setMobileSidebarOpen(false);
  }, []);

  useEffect(() => {
    // Normalize bare / to /citizen cleanly
    if (window.location.pathname === '/') {
      const target = portal === 'admin' ? '/admin' : '/citizen';
      window.history.replaceState({}, '', target);
    }
    const onPop = () => {
      const next = resolvePortalFromPath();
      setPortalState(next);
      setAuthUser(readStoredUser(next));
      setToken(sessionStorage.getItem(`pukaar247_token_${next}`) || '');
      setPage(next === 'admin' ? 'responder' : 'home');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [portal]);

  const setSession = useCallback(
    (nextToken, nextUser) => {
      sessionStorage.setItem(`pukaar247_token_${portal}`, nextToken);
      sessionStorage.setItem(`pukaar247_user_${portal}`, JSON.stringify(nextUser));
      setToken(nextToken);
      setAuthUser(nextUser);
      if (portal === 'citizen') {
        localStorage.setItem('pukaar247_ice_cache', JSON.stringify(nextUser));
      }
    },
    [portal]
  );

  const logout = useCallback(() => {
    sessionStorage.removeItem(`pukaar247_token_${portal}`);
    sessionStorage.removeItem(`pukaar247_user_${portal}`);
    setToken('');
    setAuthUser(null);
    setActiveIncidentState(null);
    showToast('Signed out cleanly.', 'secondary');
  }, [portal, showToast]);

  const refreshMe = useCallback(async () => {
    if (!token) return;
    try {
      const data = await apiFetch('/auth/me', { portal });
      if (data.user) {
        sessionStorage.setItem(`pukaar247_user_${portal}`, JSON.stringify(data.user));
        setAuthUser(data.user);
      }
    } catch {
      // keep cached user if offline, or ignore
    }
  }, [token, portal]);

  useEffect(() => {
    apiFetch('/health')
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  useEffect(() => {
    refreshMe();
    const savedIncId = sessionStorage.getItem(`pukaar247_active_incident_${portal}`);
    if (savedIncId && portal === 'citizen') {
      apiFetch(`/incidents/${savedIncId}`, { portal })
        .then((d) => {
          if (d.incident) setActiveIncidentState(d.incident);
        })
        .catch(() => {});
    }
  }, [portal, refreshMe]);

  const setActiveIncident = useCallback(
    (inc) => {
      setActiveIncidentState(inc);
      const key = `pukaar247_active_incident_${portal}`;
      if (inc?._id) {
        sessionStorage.setItem(key, inc._id);
      } else if (inc === null) {
        sessionStorage.removeItem(key);
      }
    },
    [portal]
  );

  return (
    <AppContext.Provider
      value={{
        portal,
        role,
        navigatePortal,
        token,
        authUser,
        profile: authUser,
        setProfile: (u) => {
          setAuthUser(u);
          if (u) sessionStorage.setItem(`pukaar247_user_${portal}`, JSON.stringify(u));
        },
        setSession,
        logout,
        page,
        setPage,
        sidebarCollapsed,
        setSidebarCollapsed,
        mobileSidebarOpen,
        setMobileSidebarOpen,
        stealthActive,
        setStealthActive,
        fakeCallActive,
        setFakeCallActive,
        activeIncident,
        setActiveIncident,
        toasts,
        showToast,
        dismissToast,
        health,
        theme,
        toggleTheme,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
