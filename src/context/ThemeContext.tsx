import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { useAuthSession } from '../services/authService';
import {
  fetchUserSettingsFromDb,
  loadLocalSettings,
  saveLocalSettings,
  saveUserSettingsToDb,
} from '../services/settingsService';
import type { ResolvedTheme, ThemeMode, UserSettings } from '../types/settings';

interface ThemeContextValue {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  systemTheme: ResolvedTheme;
  setTheme: (nextTheme: ThemeMode) => void;
  syncStatus: 'local' | 'saving' | 'synced';
  settingsModalOpen: boolean;
  openSettings: () => void;
  closeSettings: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyThemeToDocument(resolved: ResolvedTheme, mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', resolved === 'dark');
  root.dataset.themeMode = mode;
  root.style.colorScheme = resolved;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { user, isSignedInAccount, loading: authLoading } = useAuthSession();

  const [settings, setSettings] = useState<UserSettings>(() => loadLocalSettings());
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() => getSystemTheme());
  const [syncStatus, setSyncStatus] = useState<'local' | 'saving' | 'synced'>('local');
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const resolvedTheme: ResolvedTheme =
    settings.theme === 'system' ? systemTheme : settings.theme;

  // Apply resolved theme immediately whenever theme preference or OS color-scheme changes
  useEffect(() => {
    applyThemeToDocument(resolvedTheme, settings.theme);
  }, [resolvedTheme, settings.theme]);

  // Listen for live OS theme changes (critical when mode === 'system')
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const handleMediaChange = (event?: MediaQueryListEvent) => {
      const nextIsDark = event ? event.matches : media.matches;
      setSystemTheme(nextIsDark ? 'dark' : 'light');
    };

    handleMediaChange();
    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', handleMediaChange);
      return () => media.removeEventListener('change', handleMediaChange);
    }
    media.addListener(handleMediaChange);
    return () => media.removeListener(handleMediaChange);
  }, []);

  // Load or bootstrap user settings from DB whenever permanent user signs in
  useEffect(() => {
    if (authLoading) return;

    if (!isSupabaseConfigured || !isSignedInAccount || !user?.id) {
      setSyncStatus('local');
      return;
    }

    let active = true;
    void fetchUserSettingsFromDb().then((remote) => {
      if (!active) return;
      if (remote) {
        setSettings(remote);
        saveLocalSettings(remote);
        setSyncStatus('synced');
      } else {
        // First time this account signs in: persist current local preference to DB
        setSyncStatus('saving');
        void saveUserSettingsToDb(settingsRef.current).then((ok) => {
          if (active) setSyncStatus(ok ? 'synced' : 'local');
        });
      }
    });

    return () => {
      active = false;
    };
  }, [authLoading, isSignedInAccount, user?.id]);

  const setTheme = useCallback(
    (nextTheme: ThemeMode) => {
      const updated: UserSettings = {
        ...settingsRef.current,
        theme: nextTheme,
      };
      setSettings(updated);
      saveLocalSettings(updated);
      applyThemeToDocument(nextTheme === 'system' ? systemTheme : nextTheme, nextTheme);

      if (isSupabaseConfigured && isSignedInAccount) {
        setSyncStatus('saving');
        void saveUserSettingsToDb(updated).then((ok) => {
          setSyncStatus(ok ? 'synced' : 'local');
        });
      } else {
        setSyncStatus('local');
      }
    },
    [systemTheme, isSignedInAccount]
  );

  const openSettings = useCallback(() => setSettingsModalOpen(true), []);
  const closeSettings = useCallback(() => setSettingsModalOpen(false), []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: settings.theme,
      resolvedTheme,
      systemTheme,
      setTheme,
      syncStatus,
      settingsModalOpen,
      openSettings,
      closeSettings,
    }),
    [
      settings.theme,
      resolvedTheme,
      systemTheme,
      setTheme,
      syncStatus,
      settingsModalOpen,
      openSettings,
      closeSettings,
    ]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
