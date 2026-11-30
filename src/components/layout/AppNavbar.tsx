import { BookOpen, Compass, GraduationCap } from 'lucide-react';
import { NavLink } from 'react-router-dom';

export function AppNavbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <NavLink to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm transition-transform group-hover:scale-105">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-stone-900">PunPou</span>
              <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200/70">
                JLPT N3
              </span>
            </div>
            <p className="hidden text-[11px] text-stone-500 sm:block">
              Nền tảng luyện tập ngữ pháp tiếng Nhật
            </p>
          </div>
        </NavLink>

        <nav className="flex shrink-0 items-center gap-1 sm:gap-2">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-medium transition-colors sm:px-3 sm:text-sm ${
                isActive
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
              }`
            }
          >
            <BookOpen className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Luyện tập theo bài</span>
            <span className="sm:hidden">Theo bài</span>
          </NavLink>

          <NavLink
            to="/comprehensive"
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-medium transition-colors sm:px-3 sm:text-sm ${
                isActive
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
              }`
            }
          >
            <Compass className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Luyện tập tổng hợp</span>
            <span className="sm:hidden">Tổng hợp</span>
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
