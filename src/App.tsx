import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom';
import { AppNavbar } from './components/layout/AppNavbar';
import { ComprehensivePracticePage } from './pages/ComprehensivePracticePage';
import { LessonListPage } from './pages/LessonListPage';
import { LessonPracticePage } from './pages/LessonPracticePage';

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
    <BrowserRouter>
      <Routes>
        <Route element={<CatalogLayout />}>
          <Route path="/" element={<LessonListPage />} />
          <Route path="/comprehensive" element={<ComprehensivePracticePage />} />
        </Route>

        {/* Focused independent practice workspace */}
        <Route path="/lessons/:lessonId" element={<LessonPracticePage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
