import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, Lock, PlayCircle } from 'lucide-react';
import { ALL_LESSONS, CEFR_LEVEL_META } from '../content';
import { isLessonUnlocked } from '../engine/unlock/progression';
import { useAppStore } from '../store/useAppStore';
import type { CEFRLevel } from '../types/domain';

const LEVELS: readonly CEFRLevel[] = ['A0', 'A1', 'A2', 'B1', 'B2'];

export const CurriculumPage: React.FC = () => {
  const navigate = useNavigate();
  const progress = useAppStore((s) => s.progress);
  const highestUnlocked =
    progress.unlockedLevels[progress.unlockedLevels.length - 1] ?? 'A0';
  const [selectedLevel, setSelectedLevel] = useState<CEFRLevel>(highestUnlocked);

  const levelLessons = useMemo(
    () => ALL_LESSONS.filter((l) => l.level === selectedLevel),
    [selectedLevel]
  );

  const modules = useMemo(() => {
    const map = new Map<string, { titleFr: string; lessons: typeof levelLessons }>();
    for (const lesson of levelLessons) {
      const existing = map.get(lesson.moduleId);
      if (existing) {
        existing.lessons.push(lesson);
      } else {
        map.set(lesson.moduleId, { titleFr: lesson.moduleTitleFr, lessons: [lesson] });
      }
    }
    return Array.from(map.entries());
  }, [levelLessons]);

  const levelUnlocked = progress.unlockedLevels.includes(selectedLevel);
  const completedInLevel = levelLessons.filter((l) =>
    progress.completedLessonIds.includes(l.id)
  ).length;
  const meta = CEFR_LEVEL_META[selectedLevel];

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Parcours CECRL (A0 → B2)
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            20 leçons complètes en 6 étapes progressives. Validez chaque quiz final à {progress.settings.passScore}% ou passez un examen blanc pour débloquer le niveau suivant.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/examens')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          <span>Test de niveau / Examens blancs</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* CEFR Level Tabs */}
      <div
        role="tablist"
        aria-label="Niveaux CECRL"
        className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
      >
        {LEVELS.map((lvl) => {
          const unlocked = progress.unlockedLevels.includes(lvl);
          const countAll = ALL_LESSONS.filter((l) => l.level === lvl).length;
          const countDone = ALL_LESSONS.filter(
            (l) => l.level === lvl && progress.completedLessonIds.includes(l.id)
          ).length;
          const active = selectedLevel === lvl;

          return (
            <button
              key={lvl}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedLevel(lvl)}
              className={`flex-1 min-w-[110px] px-3.5 py-2.5 rounded-lg text-left transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                active
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold">{lvl}</span>
                {!unlocked && <Lock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />}
              </div>
              <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                {countDone}/{countAll} leçons
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected Level Summary */}
      <section className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {meta.subtitleFr} ·{' '}
            <span className="font-mono tabular-nums">
              {completedInLevel}/{levelLessons.length} validée(s)
            </span>
          </p>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">{meta.titleFr}</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">{meta.descriptionFr}</p>
        </div>

        {!levelUnlocked && (
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => navigate('/examens')}
              className="px-4 py-2.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 whitespace-nowrap"
            >
              Débloquer via examen blanc
            </button>
          </div>
        )}
      </section>

      {/* Modules & Lessons */}
      <div className="space-y-6">
        {modules.map(([moduleId, mod]) => (
          <section key={moduleId} className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white px-1">
              {mod.titleFr}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {mod.lessons.map((lesson) => {
                const unlocked = isLessonUnlocked(lesson, progress);
                const completed = progress.completedLessonIds.includes(lesson.id);
                const bestScore = progress.lessonBestScores[lesson.id];

                return (
                  <article
                    key={lesson.id}
                    className={`p-5 rounded-xl border flex flex-col justify-between gap-4 ${
                      completed
                        ? 'border-emerald-300 dark:border-emerald-800/80 bg-white dark:bg-slate-900'
                        : unlocked
                          ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 opacity-80'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono">
                          Leçon {lesson.order} · {lesson.level}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          {lesson.durationMin} min
                        </span>
                      </div>

                      <h4 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                        {lesson.titleFr}
                      </h4>

                      <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                        {lesson.objectives.slice(0, 2).map((obj) => (
                          <li key={obj}>• {obj}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                        {completed ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                            <span>Validée ({bestScore ?? 100}%)</span>
                          </span>
                        ) : unlocked ? (
                          <span className="text-blue-700 dark:text-blue-400">Disponible</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Verrouillée</span>
                          </span>
                        )}
                      </span>

                      {unlocked ? (
                        <Link
                          to={`/lecon/${lesson.id}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap"
                        >
                          <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{completed ? 'Revoir' : 'Commencer'}</span>
                        </Link>
                      ) : (
                        <Link
                          to={`/lecon/${lesson.id}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                        >
                          <span>Aperçu</span>
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};
