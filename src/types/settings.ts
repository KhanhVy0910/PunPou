export type ThemeMode = 'light' | 'dark' | 'system';

export type ResolvedTheme = 'light' | 'dark';

export interface UserSettings {
  theme: ThemeMode;
  preferences: Record<string, unknown>;
}
