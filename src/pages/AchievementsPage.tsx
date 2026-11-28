import React, { useMemo } from 'react';
import { Award, CheckCircle2, Flame, Lock, Trophy } from 'lucide-react';
import { BADGE_DEFINITIONS } from '../engine/achievements/badges';
import { getLocalDateKey, getUserLevelInfo } from '../engine/xp/config';
import { useAppStore } from '../store/useAppStore';

export const AchievementsPage: React.FC = () => {
  const progress = useAppStore((s) => s.progress);
  const levelInfo = getUserLevelInfo(progress.xp);

  const earnedSet = useMemo(
    () => new Set(progress.unlockedAchievementIds),
    [progress.unlockedAchievementIds]
  );

  const last28Days = useMemo(() => {
    return Array.from({ length: 28 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (27 - i));
      const key = getLocalDateKey(d);
      const log = progress.dailyActivity[key];
      return {
        key,
        label: d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }),
        minutes: log?.minutesStudied ?? 0,
        xp: log?.xpEarned ?? 0,
      };
    });
  }, [progress.dailyActivity]);

  const progressToNextPct = useMemo(() => {
    if (!levelInfo.next) return 100;
    const span = Math.max(1, levelInfo.next.minXp - levelInfo.current.minXp);
    const done = Math.max(0, progress.xp - levelInfo.current.minXp);
    return Math.min(100, Math.round((done / span) * 100));
  }, [levelInfo, progress.xp]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Succès, Série & XP
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Suivez votre progression d’expérience, votre régularité sur 28 jours et vos badges débloqués.
        </p>
      </div>

      {/* Rank & Streak Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-lg bg-blue-50 dark:bg-blue-950/50 flex items-center justify-center text-blue-600 dark:text-blue-400">
                <Trophy className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Rang actuel · Niveau {levelInfo.current.level}
                </p>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {levelInfo.current.titleFr}
                </h2>
              </div>
            </div>
            <span className="text-2xl font-extrabold font-mono tabular-nums text-blue-600 dark:text-blue-400">
              {progress.xp} XP
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>
                {levelInfo.next
                  ? `Prochain rang : ${levelInfo.next.titleFr}`
                  : 'Rang maximal atteint'}
              </span>
              <span className="font-mono tabular-nums">
                {levelInfo.next ? `${progress.xp} / ${levelInfo.next.minXp} XP` : '100%'}
              </span>
            </div>
            <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all"
                style={{ width: `${progressToNextPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-900 dark:text-white">
              Série & Régularité
            </span>
            <Flame className="w-5 h-5 text-red-600" aria-hidden="true" />
          </div>
          <div>
            <p className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
              {progress.streakDays} jour(s)
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {earnedSet.size} / {BADGE_DEFINITIONS.length} badges débloqués
            </p>
          </div>
        </div>
      </section>

      {/* 28-Day Calendar */}
      <section className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Calendrier d’étude (28 derniers jours)
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Objectif quotidien : {progress.settings.dailyMinutesTarget} min
          </span>
        </div>

        <div className="grid grid-cols-7 sm:grid-cols-14 gap-2">
          {last28Days.map((day) => {
            const metGoal = day.minutes >= progress.settings.dailyMinutesTarget;
            const hasStudy = day.minutes > 0;
            return (
              <div
                key={day.key}
                title={`${day.label} : ${day.minutes} min · ${day.xp} XP`}
                className={`p-2 rounded-lg border text-center ${
                  metGoal
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                    : hasStudy
                      ? 'border-blue-300 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 text-blue-900 dark:text-blue-200'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 text-slate-400'
                }`}
              >
                <p className="text-[10px] font-mono tabular-nums">{day.label}</p>
                <p className="text-xs font-bold font-mono tabular-nums mt-0.5">
                  {day.minutes > 0 ? `${day.minutes}m` : '—'}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Badges */}
      <section className="space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Badges de progression ({earnedSet.size} / {BADGE_DEFINITIONS.length})
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {BADGE_DEFINITIONS.map((badge) => {
            const isEarned = earnedSet.has(badge.id);
            return (
              <article
                key={badge.id}
                className={`p-5 rounded-xl border transition-colors ${
                  isEarned
                    ? 'border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/50 opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {isEarned ? (
                      <Award className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
                    ) : (
                      <Lock className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                    )}
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {badge.titleFr}
                    </h3>
                  </div>
                  <span className="text-xs font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                    +{badge.xpBonus} XP
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">
                  {badge.descriptionFr}
                </p>
                <p className="text-[11px] font-semibold mt-3 flex items-center gap-1">
                  {isEarned ? (
                    <span className="text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Débloqué
                    </span>
                  ) : (
                    <span className="text-slate-500 dark:text-slate-400">À débloquer</span>
                  )}
                </p>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
