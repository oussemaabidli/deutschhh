import React, { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  Award,
  BookOpen,
  ClipboardCheck,
  FileCheck2,
  Flame,
  Headphones,
  LayoutDashboard,
  Layers,
  Menu,
  Moon,
  RefreshCw,
  Settings,
  Sun,
  Trophy,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { getUserLevelInfo } from '../engine/xp/config';
import { ErrorState } from './StatePrimitives';

interface NavEntry {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SIDEBAR_NAV: NavEntry[] = [
  { to: '/', label: 'Tableau de bord', icon: LayoutDashboard },
  { to: '/parcours', label: 'Parcours A0–B2', icon: BookOpen },
  { to: '/quiz', label: 'Quiz & Tests', icon: ClipboardCheck },
  { to: '/vocabulaire', label: 'Vocabulaire', icon: Layers },
  { to: '/ecoute-lecture', label: 'Écoute & Lecture', icon: Headphones },
  { to: '/revision', label: 'Révision', icon: RefreshCw },
  { to: '/examens', label: 'Examens blancs', icon: FileCheck2 },
  { to: '/succes', label: 'Succès & XP', icon: Trophy },
  { to: '/parametres', label: 'Paramètres', icon: Settings },
];

const MOBILE_BOTTOM_NAV: NavEntry[] = [
  { to: '/', label: 'Accueil', icon: LayoutDashboard },
  { to: '/parcours', label: 'Leçons', icon: BookOpen },
  { to: '/vocabulaire', label: 'Mots', icon: Layers },
  { to: '/revision', label: 'Réviser', icon: RefreshCw },
  { to: '/examens', label: 'Examens', icon: FileCheck2 },
];

function getRouteHeading(pathname: string): string {
  if (pathname === '/') return 'Tableau de bord';
  if (pathname.startsWith('/lecon')) return 'Espace Leçon';
  if (pathname.startsWith('/parcours')) return 'Parcours CECRL (A0 à B2)';
  if (pathname.startsWith('/quiz')) return 'Quiz & Évaluations';
  if (pathname.startsWith('/vocabulaire')) return 'Vocabulaire & SRS';
  if (pathname.startsWith('/ecoute-lecture')) return 'Écoute, Lecture & Rédaction';
  if (pathname.startsWith('/revision')) return 'Révision intelligente';
  if (pathname.startsWith('/examens')) return 'Simulateur d’examens blancs';
  if (pathname.startsWith('/succes')) return 'Succès, Défis & XP';
  if (pathname.startsWith('/parametres')) return 'Profil & Paramètres';
  return 'Deutsch Master';
}

function isNavItemActive(pathname: string, itemTo: string): boolean {
  if (itemTo === '/') return pathname === '/';
  if (itemTo === '/parcours') {
    return (
      pathname === '/parcours' ||
      pathname.startsWith('/parcours/') ||
      pathname.startsWith('/lecon')
    );
  }
  return pathname === itemTo || pathname.startsWith(`${itemTo}/`);
}

export const AppShell: React.FC = () => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const closeDrawerButtonRef = useRef<HTMLButtonElement | null>(null);
  const location = useLocation();
  const progress = useAppStore((s) => s.progress);
  const storageError = useAppStore((s) => s.storageError);
  const hydrate = useAppStore((s) => s.hydrate);
  const toggleTheme = useAppStore((s) => s.toggleTheme);

  const highestUnlocked =
    progress.unlockedLevels[progress.unlockedLevels.length - 1] ?? 'A0';
  const levelInfo = getUserLevelInfo(progress.xp);
  const pageTitle = getRouteHeading(location.pathname);

  useEffect(() => {
    if (!drawerOpen) return;
    closeDrawerButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen]);

  const closeDrawer = () => {
    setDrawerOpen(false);
    menuButtonRef.current?.focus();
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        {/* Subtle black-red-gold German accent stripe */}
        <div className="h-1 w-full flex" aria-hidden="true">
          <div className="flex-1 bg-slate-900 dark:bg-slate-700" />
          <div className="flex-1 bg-red-600" />
          <div className="flex-1 bg-amber-500" />
        </div>

        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800">
          <Link
            to="/"
            className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white font-display whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            Deutsch Master
          </Link>
        </div>

        <nav aria-label="Navigation principale" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {SIDEBAR_NAV.map((item) => {
            const Icon = item.icon;
            const active = isNavItemActive(location.pathname, item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  active
                    ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1.5">
          <div className="flex items-center justify-between">
            <span>Niveau débloqué</span>
            <span className="font-mono font-bold text-slate-900 dark:text-white">
              {highestUnlocked}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Rang {levelInfo.current.level}</span>
            <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
              {progress.xp} XP
            </span>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Clean single-row header */}
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-8 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Ouvrir le menu de navigation"
              aria-expanded={drawerOpen}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <span className="lg:hidden text-base font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              Deutsch Master
            </span>
            <span className="hidden lg:inline text-sm font-semibold text-slate-900 dark:text-white truncate">
              {pageTitle}
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <div className="hidden sm:flex items-center gap-3 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-red-600" aria-hidden="true" />
                {progress.streakDays}j
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Award className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                {progress.xp} XP
              </span>
              <span aria-hidden="true">·</span>
              <span>{highestUnlocked}</span>
            </div>

            <button
              type="button"
              onClick={() => void toggleTheme()}
              aria-label={
                progress.settings.theme === 'dark'
                  ? 'Activer le mode clair'
                  : 'Activer le mode sombre'
              }
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              {progress.settings.theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 md:py-8 pb-24 lg:pb-10 max-w-6xl w-full mx-auto">
          {storageError && (
            <div className="mb-6">
              <ErrorState message={storageError} onRetry={() => void hydrate()} />
            </div>
          )}
          <Outlet />
        </main>
      </div>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Menu de navigation"
        >
          <button
            type="button"
            aria-label="Fermer le menu"
            onClick={closeDrawer}
            className="fixed inset-0 bg-slate-950/50"
          />
          <div className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col z-10">
            <div className="h-1 w-full flex" aria-hidden="true">
              <div className="flex-1 bg-slate-900 dark:bg-slate-700" />
              <div className="flex-1 bg-red-600" />
              <div className="flex-1 bg-amber-500" />
            </div>
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-base font-extrabold text-slate-900 dark:text-white">
                Deutsch Master
              </span>
              <button
                ref={closeDrawerButtonRef}
                type="button"
                onClick={closeDrawer}
                aria-label="Fermer le menu"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav aria-label="Navigation mobile complète" className="flex-1 p-3 space-y-1 overflow-y-auto">
              {SIDEBAR_NAV.map((item) => {
                const Icon = item.icon;
                const active = isNavItemActive(location.pathname, item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setDrawerOpen(false)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-600 ${
                      active
                        ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1.5">
              <div className="flex items-center justify-between">
                <span>Niveau · Série</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {highestUnlocked} · {progress.streakDays}j
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Rang {levelInfo.current.level}</span>
                <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                  {progress.xp} XP
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navigation rapide mobile"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-5"
      >
        {MOBILE_BOTTOM_NAV.map((item) => {
          const Icon = item.icon;
          const active = isNavItemActive(location.pathname, item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                active
                  ? 'text-blue-600 dark:text-blue-400 font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};
