import React, { useMemo, useState } from 'react';
import { CheckCircle2, Play, RotateCcw, Sparkles } from 'lucide-react';
import { ALL_QUESTIONS } from '../content';
import { buildSmartRevisionQuestions } from '../engine/mastery/mastery';
import { useAppStore } from '../store/useAppStore';
import { QuizRunner } from '../components/QuizRunner';
import { EmptyState } from '../components/StatePrimitives';

export const RevisionPage: React.FC = () => {
  const progress = useAppStore((s) => s.progress);
  const recordQuizCompletion = useAppStore((s) => s.recordQuizCompletion);
  const resolveMistake = useAppStore((s) => s.resolveMistake);

  const [sessionMode, setSessionMode] = useState<'smart' | 'mistakes' | null>(null);

  const topicList = useMemo(
    () =>
      Object.values(progress.topicMastery).sort(
        (a, b) => a.masteryPercent - b.masteryPercent
      ),
    [progress.topicMastery]
  );

  const unresolvedMistakes = useMemo(
    () => progress.mistakes.filter((m) => !m.resolved),
    [progress.mistakes]
  );

  const smartQuestions = useMemo(
    () =>
      buildSmartRevisionQuestions(
        ALL_QUESTIONS,
        progress.topicMastery,
        progress.recentQuestionIdsBySession,
        10
      ),
    [progress.topicMastery, progress.recentQuestionIdsBySession]
  );

  const mistakeQuestions = useMemo(() => {
    const ids = new Set(unresolvedMistakes.map((m) => m.questionId));
    return ALL_QUESTIONS.filter((q) => ids.has(q.id)).slice(0, 12);
  }, [unresolvedMistakes]);

  if (sessionMode === 'smart') {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setSessionMode(null)}
          className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
        >
          ← Retour au centre de révision
        </button>
        <QuizRunner
          titleFr="Révision intelligente (60% points faibles · 30% inédits · 10% acquis)"
          questions={smartQuestions}
          passScore={progress.settings.passScore}
          onComplete={async (outcomes, durationSeconds) => {
            await recordQuizCompletion({
              mode: 'review',
              targetId: 'smart-revision',
              titleFr: 'Révision intelligente 60/30/10',
              level: progress.unlockedLevels[progress.unlockedLevels.length - 1] ?? 'A0',
              outcomes,
              durationSeconds,
            });
          }}
          onExit={() => setSessionMode(null)}
        />
      </div>
    );
  }

  if (sessionMode === 'mistakes') {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setSessionMode(null)}
          className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
        >
          ← Retour au centre de révision
        </button>
        <QuizRunner
          titleFr="Reprise ciblée de vos erreurs enregistrées"
          questions={mistakeQuestions}
          passScore={progress.settings.passScore}
          onComplete={async (outcomes, durationSeconds) => {
            await recordQuizCompletion({
              mode: 'errors',
              targetId: 'revision-mistakes',
              titleFr: 'Reprise du carnet d’erreurs',
              level: progress.unlockedLevels[progress.unlockedLevels.length - 1] ?? 'A0',
              outcomes,
              durationSeconds,
            });
          }}
          onExit={() => setSessionMode(null)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Centre de révision adaptative
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Algorithme 60 / 30 / 10 : priorité aux notions fragiles, découverte et maintien des acquis.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSessionMode('smart')}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Sparkles className="w-4 h-4" aria-hidden="true" />
          <span>Lancer une session intelligente (10 Q)</span>
        </button>
      </div>

      {/* Mastery Breakdown */}
      <section className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Maîtrise par thème grammatical
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {topicList.length} thème(s) évalué(s)
          </span>
        </div>

        {topicList.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Répondez à votre premier quiz ou leçon pour calculer automatiquement votre taux de maîtrise par notion.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {topicList.map((topic) => {
              const isWeak = topic.masteryPercent < 70;
              return (
                <div
                  key={topic.topicTag}
                  className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {topic.topicTag}
                    </span>
                    <span
                      className={`font-mono tabular-nums font-bold ${
                        isWeak
                          ? 'text-amber-700 dark:text-amber-300'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {topic.masteryPercent}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${isWeak ? 'bg-amber-500' : 'bg-emerald-600'}`}
                      style={{ width: `${topic.masteryPercent}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {topic.totalAttempts} tentative(s) enregistrée(s)
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Mistake Notebook */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Carnet d’erreurs ({unresolvedMistakes.length} à revoir)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Les erreurs sont automatiquement résolues dès que vous réussissez la question en révision.
            </p>
          </div>

          {mistakeQuestions.length > 0 && (
            <button
              type="button"
              onClick={() => setSessionMode('mistakes')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Corriger en quiz ({mistakeQuestions.length})</span>
            </button>
          )}
        </div>

        {unresolvedMistakes.length === 0 ? (
          <EmptyState
            title="Aucune erreur active dans votre carnet"
            description="Bravo ! Toutes vos réponses récentes sont maîtrisées ou déjà résolues. Vous pouvez tout de même lancer une session intelligente pour consolider."
          />
        ) : (
          <div className="space-y-3">
            {unresolvedMistakes.map((m) => (
              <div
                key={m.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    Thème : {m.topicTag}
                  </p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {m.promptFr}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Votre saisie : <span className="font-mono text-red-600 dark:text-red-400">{m.userAnswer}</span> · Attendu :{' '}
                    <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                      {m.expectedAnswer}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {m.explanationFr}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void resolveMistake(m.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Marquer compris</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {progress.mistakes.some((m) => m.resolved) && (
        <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            {progress.mistakes.filter((m) => m.resolved).length} erreur(s) déjà corrigée(s) et archivée(s).
          </span>
        </div>
      )}
    </div>
  );
};
