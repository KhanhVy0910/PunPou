import { useState } from 'react';
import {
  BookOpen,
  Compass,
  GraduationCap,
  LogIn,
  LogOut,
  Settings,
  Swords,
  UserCheck,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { isSupabaseConfigured } from '../../lib/supabaseClient';
import { signOutAccount, useAuthSession } from '../../services/authService';
import { AccountAuthCard } from '../auth/AccountAuthCard';

export function AppNavbar() {
  const { user, isSignedInAccount } = useAuthSession();
  const { openSettings } = useTheme();
  const [accountModalOpen, setAccountModalOpen] = useState(false);

  const shortName = user?.email ? user.email.split('@')[0] : '';

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
          <NavLink to="/" className="flex shrink-0 items-center gap-2 group">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm transition-transform group-hover:scale-105 sm:h-9 sm:w-9">
              <GraduationCap className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold tracking-tight text-stone-900 sm:text-base">
                  PunPou
                </span>
                <span className="whitespace-nowrap rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200/70 sm:text-[11px]">
                  <span className="hidden sm:inline">JLPT </span>N3
                </span>
              </div>
              <p className="hidden text-[11px] text-stone-500 sm:block">
                Nền tảng luyện tập ngữ pháp tiếng Nhật
              </p>
            </div>
          </NavLink>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <nav className="flex shrink-0 items-center gap-1 sm:gap-2">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-[11px] font-medium transition-colors sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                  }`
                }
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">Luyện tập theo bài</span>
                <span className="sm:hidden">Bài học</span>
              </NavLink>

              <NavLink
                to="/pk"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-[11px] font-medium transition-colors sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100'
                  }`
                }
              >
                <Swords className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                <span className="hidden md:inline">PK – Đấu trường ngữ pháp</span>
                <span className="md:hidden">PK</span>
              </NavLink>

              <NavLink
                to="/comprehensive"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-[11px] font-medium transition-colors sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                  }`
                }
              >
                <Compass className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">Luyện tập tổng hợp</span>
                <span className="sm:hidden">Tổng hợp</span>
              </NavLink>
            </nav>

            {isSupabaseConfigured && (
              <button
                type="button"
                onClick={() => setAccountModalOpen(true)}
                title={isSignedInAccount ? `Tài khoản: ${user?.email}` : 'Đăng nhập tài khoản để đồng bộ Ghi chú'}
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer sm:px-2.5 sm:py-2 sm:text-xs ${
                  isSignedInAccount
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                }`}
              >
                {isSignedInAccount ? (
                  <>
                    <UserCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span className="hidden max-w-[90px] truncate sm:inline">{shortName}</span>
                  </>
                ) : (
                  <>
                    <LogIn className="h-3.5 w-3.5 shrink-0" />
                    <span className="hidden sm:inline">Đăng nhập</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={openSettings}
              aria-label="Mở cài đặt (Settings)"
              title="Cài đặt giao diện & tùy chọn"
              className="inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white p-1.5 text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 cursor-pointer sm:p-2"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Account Auth Modal */}
      {accountModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/45 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-stone-900">
                {isSignedInAccount ? 'Tài khoản của bạn' : 'Đăng nhập / Tạo tài khoản'}
              </h2>
              <button
                type="button"
                onClick={() => setAccountModalOpen(false)}
                className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
                aria-label="Đóng"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isSignedInAccount ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                  <p className="text-xs font-semibold text-emerald-700">Đang đăng nhập với email</p>
                  <p className="mt-1 break-all text-sm font-bold text-stone-900">{user?.email}</p>
                  <p className="mt-2 text-xs text-stone-600">
                    Sổ ghi chú cá nhân của bạn được lưu trực tiếp lên database và tự động đồng bộ khi
                    đăng nhập trên thiết bị khác.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    await signOutAccount();
                    setAccountModalOpen(false);
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            ) : (
              <AccountAuthCard onSuccess={() => setAccountModalOpen(false)} />
            )}
          </div>
        </div>
      )}
    </>
  );
}
