import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { useAppStore } from './store/useAppStore';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoadingState } from './components/StatePrimitives';

const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const CurriculumPage = lazy(() =>
  import('./pages/CurriculumPage').then((m) => ({ default: m.CurriculumPage }))
);
const LessonPlayerPage = lazy(() =>
  import('./pages/LessonPlayerPage').then((m) => ({ default: m.LessonPlayerPage }))
);
const QuizCenterPage = lazy(() =>
  import('./pages/QuizCenterPage').then((m) => ({ default: m.QuizCenterPage }))
);
const VocabularyPage = lazy(() =>
  import('./pages/VocabularyPage').then((m) => ({ default: m.VocabularyPage }))
);
const StudioPage = lazy(() =>
  import('./pages/StudioPage').then((m) => ({ default: m.StudioPage }))
);
const RevisionPage = lazy(() =>
  import('./pages/RevisionPage').then((m) => ({ default: m.RevisionPage }))
);
const ExamsPage = lazy(() =>
  import('./pages/ExamsPage').then((m) => ({ default: m.ExamsPage }))
);
const AchievementsPage = lazy(() =>
  import('./pages/AchievementsPage').then((m) => ({ default: m.AchievementsPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

export default function App() {
  const isHydrated = useAppStore((s) => s.isHydrated);
  const theme = useAppStore((s) => s.progress.settings.theme);
  const hydrate = useAppStore((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <LoadingState />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Suspense
          fallback={
            <div className="min-h-[60vh] flex items-center justify-center">
              <LoadingState />
            </div>
          }
        >
          <Routes>
            <Route element={<AppShell />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/parcours" element={<CurriculumPage />} />
              <Route path="/lecon/:lessonId" element={<LessonPlayerPage />} />
              <Route path="/quiz" element={<QuizCenterPage />} />
              <Route path="/vocabulaire" element={<VocabularyPage />} />
              <Route path="/ecoute-lecture" element={<StudioPage />} />
              <Route path="/revision" element={<RevisionPage />} />
              <Route path="/examens" element={<ExamsPage />} />
              <Route path="/succes" element={<AchievementsPage />} />
              <Route path="/parametres" element={<SettingsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
