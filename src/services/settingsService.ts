import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import type { ThemeMode, UserSettings } from '../types/settings';
import { isPermanentAccount } from './authService';

export const SETTINGS_STORAGE_KEY = 'punpou_user_settings_v1';

export const DEFAULT_USER_SETTINGS: UserSettings = {
  theme: 'system',
  preferences: {},
};

export function isValidThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system';
}

export function loadLocalSettings(): UserSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_USER_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return {
      theme: isValidThemeMode(parsed.theme) ? parsed.theme : 'system',
      preferences:
        parsed.preferences && typeof parsed.preferences === 'object' && !Array.isArray(parsed.preferences)
          ? parsed.preferences
          : {},
    };
  } catch {
    return DEFAULT_USER_SETTINGS;
  }
}

export function saveLocalSettings(settings: UserSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export async function fetchUserSettingsFromDb(): Promise<UserSettings | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  try {
    const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
    if (sessionErr || !sessionData.session) return null;
    const user = sessionData.session.user;
    if (!isPermanentAccount(user)) return null;

    const { data, error } = await supabase
      .from('user_settings')
      .select('theme, preferences')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error || !data) return null;
    return {
      theme: isValidThemeMode(data.theme) ? data.theme : 'system',
      preferences:
        data.preferences && typeof data.preferences === 'object' && !Array.isArray(data.preferences)
          ? (data.preferences as Record<string, unknown>)
          : {},
    };
  } catch {
    return null;
  }
}

export async function saveUserSettingsToDb(settings: UserSettings): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
    if (sessionErr || !sessionData.session) return false;
    const user = sessionData.session.user;
    if (!isPermanentAccount(user)) return false;

    const { error } = await supabase.from('user_settings').upsert(
      {
        user_id: user.id,
        theme: settings.theme,
        preferences: settings.preferences,
      },
      { onConflict: 'user_id' }
    );

    return !error;
  } catch {
    return false;
  }
}
