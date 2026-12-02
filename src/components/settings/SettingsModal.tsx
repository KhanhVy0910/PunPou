import { useEffect } from 'react';
import {
  CheckCircle2,
  Cloud,
  HardDrive,
  Loader2,
  Monitor,
  Moon,
  Palette,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuthSession } from '../../services/authService';
import type { ThemeMode } from '../../types/settings';

const THEME_OPTIONS: {
  id: ThemeMode;
  label: string;
  description: string;
  Icon: typeof Sun;
  previewBg: string;
  previewCard: string;
  previewText: string;
}[] = [
  {
    id: 'light',
    label: 'Sáng (Light)',
    description: 'Nền trắng sáng dịu, phù hợp học tập ban ngày.',
    Icon: Sun,
    previewBg: 'bg-[#fafaf9] border-[#e7e5e4]',
    previewCard: 'bg-[#ffffff] border-[#e7e5e4]',
    previewText: 'bg-[#1c1917]',
  },
  {
    id: 'dark',
    label: 'Tối (Dark)',
    description: 'Nền tối dịu mắt, giảm chói khi ôn tập buổi tối.',
    Icon: Moon,
    previewBg: 'bg-[#0d1117] border-[#283244]',
    previewCard: 'bg-[#151b24] border-[#3a475e]',
    previewText: 'bg-[#f1f5f9]',
  },
  {
    id: 'system',
    label: 'Theo hệ thống (System)',
    description: 'Tự động đổi giao diện theo cài đặt thiết bị.',
    Icon: Monitor,
    previewBg: 'bg-gradient-to-r from-[#fafaf9] via-[#fafaf9] to-[#0d1117] border-stone-300',
    previewCard: 'bg-gradient-to-r from-[#ffffff] to-[#151b24] border-stone-400',
    previewText: 'bg-indigo-500',
  },
];

export function SettingsModal() {
  const {
    theme,
    resolvedTheme,
    systemTheme,
    setTheme,
    syncStatus,
    settingsModalOpen,
    closeSettings,
  } = useTheme();
  const { isSignedInAccount, user } = useAuthSession();

  useEffect(() => {
    if (!settingsModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSettings();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [settingsModalOpen, closeSettings]);

  if (!settingsModalOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4 backdrop-blur-[2px]"
      onClick={closeSettings}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-stone-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-200/70">
              <Settings className="h-4 w-4" />
            </div>
            <div>
              <h2 id="settings-modal-title" className="text-base font-bold text-stone-900">
                Cài đặt (Settings)
              </h2>
              <p className="text-xs text-stone-500">Tùy chỉnh trải nghiệm học tập PunPou N3</p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeSettings}
            aria-label="Đóng cài đặt"
            className="rounded-xl p-1.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Settings Sections */}
        <div className="max-h-[75vh] space-y-6 overflow-y-auto p-6">
          {/* Group 1: Appearance */}
          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-stone-900">Giao diện (Appearance)</h3>
              </div>

              <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-semibold text-stone-600">
                Đang hiển thị: {resolvedTheme === 'dark' ? 'Tối' : 'Sáng'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {THEME_OPTIONS.map((option) => {
                const isSelected = theme === option.id;
                const Icon = option.Icon;

                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setTheme(option.id)}
                    className={`group relative flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-colors duration-150 cursor-pointer ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/20'
                        : 'border-stone-200 bg-white hover:border-indigo-300 hover:bg-stone-50/70'
                    }`}
                  >
                    <div>
                      {/* Mini Theme Preview Swatch */}
                      <div
                        className={`mb-3 flex h-12 w-full items-center justify-center rounded-xl border p-2 ${option.previewBg}`}
                      >
                        <div
                          className={`flex h-full w-full items-center gap-1.5 rounded-lg border px-2 ${option.previewCard}`}
                        >
                          <span className={`h-2 w-2 rounded-full ${option.previewText}`} />
                          <span className="h-1.5 flex-1 rounded-full bg-indigo-500/50" />
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-1.5">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-900">
                          <Icon
                            className={`h-3.5 w-3.5 ${
                              isSelected ? 'text-indigo-600' : 'text-stone-500'
                            }`}
                          />
                          <span>{option.label.split(' (')[0]}</span>
                        </span>

                        {isSelected && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-600" />
                        )}
                      </div>

                      <p className="mt-1 text-[11px] leading-relaxed text-stone-500">
                        {option.description}
                      </p>
                    </div>

                    {option.id === 'system' && (
                      <p className="mt-2 text-[10px] font-semibold text-indigo-600">
                        Hệ thống: {systemTheme === 'dark' ? 'Tối' : 'Sáng'}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Persistence & Account Sync Status */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-stone-50/70 px-4 py-3 text-xs text-stone-600">
            <div className="flex items-center gap-2">
              {syncStatus === 'saving' ? (
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
              ) : isSignedInAccount ? (
                <Cloud className="h-4 w-4 text-emerald-600" />
              ) : (
                <HardDrive className="h-4 w-4 text-stone-500" />
              )}
              <span>
                {syncStatus === 'saving'
                  ? 'Đang đồng bộ tùy chọn lên tài khoản...'
                  : isSignedInAccount
                    ? `Đã lưu & đồng bộ theo tài khoản (${user?.email})`
                    : 'Đang lưu trên thiết bị này (đăng nhập để đồng bộ đa thiết bị)'}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-stone-100 bg-stone-50/50 px-6 py-3.5">
          <button
            type="button"
            onClick={closeSettings}
            className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-stone-800 cursor-pointer"
          >
            Xong
          </button>
        </div>
      </div>
    </div>
  );
}
