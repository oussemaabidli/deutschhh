import React, { useMemo, useState } from 'react';
import { ClipboardCheck, Play, Sparkles } from 'lucide-react';
import { ALL_LESSONS, ALL_QUESTIONS } from '../content';
import { isLessonUnlocked } from '../engine/unlock/progression';
import { useAppStore } from '../store/useAppStore';
import type { Question } from '../types/content';
import type { CEFRLevel, QuizAttemptRecord } from '../types/domain';
import { QuizRunner } from '../components/QuizRunner';

interface ActiveQuizSession {
  mode: QuizAttemptRecord['mode'];
  targetId: string;
  titleFr: string;
  level: CEFRLevel;
  questions: Question[];
}

const LEVELS: readonly CEFRLevel[] = ['A0', 'A1', 'A2', 'B1', 'B2'];

export const QuizCenterPage: React.FC = () => {
  const progress = useAppStore((s) => s.progress);
  const recordQuizCompletion = useAppStore((s) => s.recordQuizCompletion);
  const [activeSession, setActiveSession] = useState<ActiveQuizSession | null>(null);

  const unresolvedMistakes = useMemo(
    () => progress.mistakes.filter((m) => !m.resolved),
    [progress.mistakes]
  );

  const uniqueTopics = useMemo(() => {
    const counts = new Map<string, number>();
    for (const q of ALL_QUESTIONS) {
      counts.set(q.topicTag, (counts.get(q.topicTag) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .filter(([, count]) => count >= 3)
      .sort((a, b) => b[1] - a[1]);
  }, []);

  if (activeSession) {
    return (
      <div className="space-y-4">
        <QuizRunner
          titleFr={activeSession.titleFr}
          subtitleFr={`Niveau ${activeSession.level}`}
          questions={activeSession.questions}
          passScore={progress.settings.passScore}
          onComplete={async (outcomes, durationSeconds) => {
            await recordQuizCompletion({
              mode: activeSession.mode,
              targetId: activeSession.targetId,
              titleFr: activeSession.titleFr,
              level: activeSession.level,
              outcomes,
              durationSeconds,
            });
          }}
          onExit={() => setActiveSession(null)}
        />
      </div>
    );
  }

  const startLevelQuiz = (lvl: CEFRLevel) => {
    const pool = ALL_QUESTIONS.filter((q) => q.level === lvl).slice(0, 10);
    setActiveSession({
      mode: 'level',
      targetId: `level-${lvl}`,
      titleFr: `Quiz synthétique niveau ${lvl}`,
      level: lvl,
      questions: pool,
    });
  };

  const startTopicQuiz = (topicTag: string) => {
    const pool = ALL_QUESTIONS.filter((q) => q.topicTag === topicTag).slice(0, 8);
    setActiveSession({
      mode: 'review',
      targetId: `topic-${topicTag}`,
      titleFr: `Entraînement ciblé : ${topicTag}`,
      level: pool[0]?.level ?? 'A1',
      questions: pool,
    });
  };

  const startErrorQuiz = () => {
    const errQIds = new Set(unresolvedMistakes.map((m) => m.questionId));
    const pool = ALL_QUESTIONS.filter((q) => errQIds.has(q.id)).slice(0, 10);
    if (pool.length === 0) return;
    setActiveSession({
      mode: 'errors',
      targetId: 'mistakes-drill',
      titleFr: 'Rattrapage de vos erreurs récentes',
      level: pool[0]?.level ?? 'A1',
      questions: pool,
    });
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Quiz & Évaluations
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Entraînez-vous par niveau CECRL, par leçon, par notion grammaticale ou reprenez vos erreurs passées avec correction immédiate.
        </p>
      </div>

      {/* Mode 1: Error Drill Banner if mistakes exist */}
      {unresolvedMistakes.length > 0 && (
        <section className="p-5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-amber-950 dark:text-amber-200">
              {unresolvedMistakes.length} erreur(s) en attente de rattrapage
            </h2>
            <p className="text-xs text-amber-900 dark:text-amber-300">
              Refaites les questions manquées pour les marquer comme maîtrisées et améliorer votre score par thème.
            </p>
          </div>
          <button
            type="button"
            onClick={startErrorQuiz}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Corriger mes erreurs</span>
          </button>
        </section>
      )}

      {/* Mode 2: Quiz by CEFR Level */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Quiz rapides par niveau CECRL
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {LEVELS.map((lvl) => {
            const count = ALL_QUESTIONS.filter((q) => q.level === lvl).length;
            return (
              <div
                key={lvl}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-3"
              >
                <div>
                  <p className="text-base font-bold text-slate-900 dark:text-white">{lvl}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                    {count} questions disponibles
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startLevelQuiz(lvl)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Lancer (10 Q)</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mode 3: Topic Drills */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Quiz ciblés par thème grammatical
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {uniqueTopics.map(([tag, count]) => {
            const mastery = progress.topicMastery[tag]?.masteryPercent;
            return (
              <div
                key={tag}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{tag}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {count} questions {mastery !== undefined ? `· Maîtrise ${mastery}%` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startTopicQuiz(tag)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  Pratiquer
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mode 4: Lesson Final Quizzes */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Quiz finaux par leçon (≥ 10 questions)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {ALL_LESSONS.map((lesson) => {
            const unlocked = isLessonUnlocked(lesson, progress);
            const best = progress.lessonBestScores[lesson.id];
            return (
              <div
                key={lesson.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {lesson.level} · Leçon {lesson.order} {best !== undefined ? `· Record ${best}%` : ''}
                  </p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {lesson.titleFr}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() =>
                    setActiveSession({
                      mode: 'lesson',
                      targetId: lesson.id,
                      titleFr: lesson.titleFr,
                      level: lesson.level,
                      questions: lesson.finalQuiz,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{unlocked ? 'Démarrer' : 'Verrouillée'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Attempts History */}
      {progress.quizAttempts.length > 0 && (
        <section className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Dernières tentatives enregistrées
          </h2>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {progress.quizAttempts.slice(0, 6).map((a) => (
              <li key={a.id} className="py-2.5 flex items-center justify-between gap-3">
                <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                  {a.level} · {a.titleFr}
                </span>
                <span
                  className={`font-mono tabular-nums font-bold shrink-0 ${
                    a.passed
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {a.scorePercent}% ({a.correctCount}/{a.totalCount})
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
