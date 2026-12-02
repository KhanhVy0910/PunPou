import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom';
import { AppNavbar } from './components/layout/AppNavbar';
import { SettingsModal } from './components/settings/SettingsModal';
import { ThemeProvider } from './context/ThemeContext';
import { ComprehensivePracticePage } from './pages/ComprehensivePracticePage';
import { LessonListPage } from './pages/LessonListPage';
import { LessonPracticePage } from './pages/LessonPracticePage';
import { PkHomePage } from './pages/PkHomePage';
import { PkJoinRoomPage } from './pages/PkJoinRoomPage';
import { PkMatchPage } from './pages/PkMatchPage';

function CatalogLayout() {
  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <AppNavbar />
      <Outlet />
    </div>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<CatalogLayout />}>
            <Route path="/" element={<LessonListPage />} />
            <Route path="/pk" element={<PkHomePage />} />
            <Route path="/comprehensive" element={<ComprehensivePracticePage />} />
          </Route>

          {/* Focused independent practice & PK arena workspaces */}
          <Route path="/lessons/:lessonId" element={<LessonPracticePage />} />
          <Route path="/pk/join/:roomCode" element={<PkJoinRoomPage />} />
          <Route path="/pk/match/:matchId" element={<PkMatchPage />} />
        </Routes>
      </BrowserRouter>
      <SettingsModal />
    </ThemeProvider>
  );
}

export default App;
