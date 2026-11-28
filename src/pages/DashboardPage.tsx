import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Flame,
  GraduationCap,
  Lock,
  Target,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { getLocalDateKey, getUserLevelInfo } from '../engine/xp/config';
import type { CEFRLevel } from '../types/domain';
import { ALL_LESSONS, CEFR_LEVEL_META, getLessonsByLevel } from '../content';
import { EmptyState } from '../components/StatePrimitives';

const CEFR_LEVELS: CEFRLevel[] = ['A0', 'A1', 'A2', 'B1', 'B2'];

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const progress = useAppStore((s) => s.progress);

  const highestUnlocked =
    progress.unlockedLevels[progress.unlockedLevels.length - 1] ?? 'A0';
  const levelInfo = getUserLevelInfo(progress.xp);

  const todayKey = getLocalDateKey();
  const todayLog = progress.dailyActivity[todayKey];
  const todayMinutes = todayLog?.minutesStudied ?? 0;
  const todayWords = todayLog?.wordsReviewed ?? 0;
  const todayLessons = todayLog?.lessonsCompleted ?? 0;

  const totalMinutes = Object.values(progress.dailyActivity).reduce(
    (sum, d) => sum + d.minutesStudied,
    0
  );
  const quizAvg =
    progress.quizAttempts.length > 0
      ? Math.round(
          progress.quizAttempts.reduce((acc, q) => acc + q.scorePercent, 0) /
            progress.quizAttempts.length
        )
      : null;

  const knownWordsCount = Object.values(progress.srsCards).filter(
    (c) => c.status === 'known'
  ).length;

  const weakTopics = Object.values(progress.topicMastery)
    .filter((t) => t.totalAttempts >= 2 && t.masteryPercent < 60)
    .sort((a, b) => a.masteryPercent - b.masteryPercent);

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = getLocalDateKey(d);
    const label = d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '');
    return {
      key,
      label,
      minutes: progress.dailyActivity[key]?.minutesStudied ?? 0,
    };
  });
  const maxMinutes = Math.max(
    1,
    progress.settings.dailyMinutesTarget,
    ...last7Days.map((d) => d.minutes)
  );

  const hasAnyRecordedActivity =
    Object.keys(progress.dailyActivity).length > 0 ||
    Object.keys(progress.srsCards).length > 0 ||
    progress.quizAttempts.length > 0 ||
    progress.completedLessonIds.length > 0;

  return (
    <div className="space-y-8">
      {/* Primary Hero & CECRL Roadmap */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 md:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Niveau CECRL {highestUnlocked} · {levelInfo.current.titleFr} ·{' '}
              <span className="font-mono tabular-nums">{progress.xp} XP</span>
            </p>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Bienvenue, {progress.settings.userName}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Objectif : {progress.settings.learningGoal}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/parcours')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <span>Ouvrir le parcours</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/quiz')}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <Compass className="w-4 h-4" aria-hidden="true" />
              <span>Quiz & Tests</span>
            </button>
          </div>
        </div>

        {/* CECRL Roadmap A0 -> B2 */}
        <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Feuille de route CECRL (A0 → B2)
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {progress.completedLessonIds.length} / {ALL_LESSONS.length} leçon(s) validée(s)
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {CEFR_LEVELS.map((level) => {
              const unlocked = progress.unlockedLevels.includes(level);
              const isCurrent = level === highestUnlocked;
              const levelLessons = getLessonsByLevel(level);
              const doneInLevel = levelLessons.filter((l) =>
                progress.completedLessonIds.includes(l.id)
              ).length;
              const meta = CEFR_LEVEL_META[level];
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => navigate('/parcours')}
                  className={`p-4 rounded-lg border text-left transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                    level === 'B2' ? 'col-span-2 sm:col-span-1' : ''
                  } ${
                    isCurrent
                      ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/30'
                      : unlocked
                        ? 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-slate-300'
                        : 'border-slate-200 dark:border-slate-800 opacity-75 bg-white dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-base font-bold text-slate-900 dark:text-white">
                      {level}
                    </span>
                    {unlocked ? (
                      <span className="text-[11px] font-medium text-blue-700 dark:text-blue-300">
                        Débloqué
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Verrouillé</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-1">
                    {meta.subtitleFr}
                  </p>
                  <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-2">
                    {doneInLevel} / {levelLessons.length} leçons
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Real Computed KPI Strip */}
      <section aria-label="Statistiques d'apprentissage" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Leçons validées</span>
            <BookOpen className="w-4 h-4 text-blue-600" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-2">
            {progress.completedLessonIds.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Aujourd’hui : {todayLessons}
          </p>
        </div>

        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Moyenne aux quiz</span>
            <GraduationCap className="w-4 h-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-2">
            {quizAvg !== null ? `${quizAvg}%` : '—'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {progress.quizAttempts.length} tentative(s)
          </p>
        </div>

        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Vocabulaire maîtrisé</span>
            <Target className="w-4 h-4 text-amber-600" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-2">
            {knownWordsCount} <span className="text-sm font-sans font-normal text-slate-500">mots</span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            Temps total : {totalMinutes} min
          </p>
        </div>

        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Série active</span>
            <Flame className="w-4 h-4 text-red-600" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-2">
            {progress.streakDays}{' '}
            <span className="text-sm font-sans font-normal text-slate-500">jour(s)</span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {levelInfo.next ? `Prochain rang : ${levelInfo.next.minXp} XP` : 'Rang maximal'}
          </p>
        </div>
      </section>

      {/* Activity & Missions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-6">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Activité des 7 derniers jours
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Minutes enregistrées · Objectif : {progress.settings.dailyMinutesTarget} min/jour
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              Aujourd’hui : {todayMinutes} min
            </span>
          </div>

          <div className="grid grid-cols-7 gap-3 items-end h-40 pt-4">
            {last7Days.map((day) => {
              const heightPct = Math.max(8, Math.round((day.minutes / maxMinutes) * 100));
              const metGoal = day.minutes >= progress.settings.dailyMinutesTarget;
              return (
                <div key={day.key} className="flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {day.minutes > 0 ? `${day.minutes}m` : '0'}
                  </span>
                  <div className="w-full max-w-[36px] flex-1 flex items-end border-b border-slate-200 dark:border-slate-700">
                    <div
                      className={`w-full rounded-t-md transition-all ${
                        metGoal
                          ? 'bg-emerald-600'
                          : day.minutes > 0
                            ? 'bg-blue-600'
                            : 'bg-slate-200 dark:bg-slate-700'
                      }`}
                      style={{ height: `${day.minutes > 0 ? heightPct : 3}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400 capitalize">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Objectifs quotidiens
          </h2>
          <div className="space-y-3 text-xs">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Temps d’étude ({progress.settings.dailyMinutesTarget} min)
                </span>
                <span className="font-mono tabular-nums text-slate-500">
                  {todayMinutes}/{progress.settings.dailyMinutesTarget}
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-600"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round((todayMinutes / Math.max(1, progress.settings.dailyMinutesTarget)) * 100)
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Cartes révisées ({progress.settings.dailyReviewTarget})
                </span>
                <span className="font-mono tabular-nums text-slate-500">
                  {todayWords}/{progress.settings.dailyReviewTarget}
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round((todayWords / Math.max(1, progress.settings.dailyReviewTarget)) * 100)
                    )}%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
              Points faibles détectés
            </h3>
            {weakTopics.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Aucune faiblesse enregistrée pour l’instant. Vos thèmes en dessous de 60% de maîtrise apparaîtront ici automatiquement après vos premiers quiz.
              </p>
            ) : (
              <ul className="space-y-1.5 text-xs text-amber-700 dark:text-amber-300">
                {weakTopics.slice(0, 3).map((t) => (
                  <li key={t.topicTag} className="flex items-center justify-between">
                    <span>{t.topicTag}</span>
                    <span className="font-mono tabular-nums">{t.masteryPercent}%</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {!hasAnyRecordedActivity && (
        <EmptyState
          title="Votre journal d’apprentissage est prêt"
          description="Toutes vos statistiques ci-dessus sont calculées en temps réel à partir de votre stockage local IndexedDB (Dexie). Commencez votre première leçon ou personnalisez vos objectifs dans les paramètres."
          actionLabel="Configurer mon profil"
          onAction={() => navigate('/parametres')}
        />
      )}
    </div>
  );
};
