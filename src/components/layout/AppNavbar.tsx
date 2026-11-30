import { BookOpen, Compass, GraduationCap, Swords } from 'lucide-react';
import { NavLink } from 'react-router-dom';

export function AppNavbar() {
  return (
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
      </div>
    </header>
  );
}
