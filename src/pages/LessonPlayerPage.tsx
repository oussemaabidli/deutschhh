import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { ALL_LESSONS, getLessonById } from '../content';
import { isLessonUnlocked } from '../engine/unlock/progression';
import { useAppStore } from '../store/useAppStore';
import { AudioButton, EmptyState } from '../components/StatePrimitives';
import { QuizRunner } from '../components/QuizRunner';

const STEPS = [
  { id: 0, label: '1. Introduction' },
  { id: 1, label: '2. Explication' },
  { id: 2, label: '3. Vocabulaire' },
  { id: 3, label: '4. Résumé' },
  { id: 4, label: '5. Pratique' },
  { id: 5, label: '6. Quiz final' },
] as const;

function getArticleColorClass(article?: string): string {
  if (article === 'der') return 'text-blue-700 dark:text-blue-400';
  if (article === 'die' || article === 'die (pl.)') return 'text-rose-700 dark:text-rose-400';
  if (article === 'das') return 'text-emerald-700 dark:text-emerald-400';
  return 'text-slate-700 dark:text-slate-300';
}

export const LessonPlayerPage: React.FC = () => {
  const { lessonId } = useParams<{ lessonId: string }>();
  const navigate = useNavigate();
  const progress = useAppStore((s) => s.progress);
  const completeLessonPractice = useAppStore((s) => s.completeLessonPractice);
  const recordQuizCompletion = useAppStore((s) => s.recordQuizCompletion);

  const lesson = lessonId ? getLessonById(lessonId) : undefined;
  const [stepIndex, setStepIndex] = useState(0);
  const [practiceCompletedNow, setPracticeCompletedNow] = useState(false);

  const nextLesson = useMemo(() => {
    if (!lesson) return undefined;
    return ALL_LESSONS.find((l) => l.order === lesson.order + 1);
  }, [lesson]);

  if (!lesson) {
    return (
      <EmptyState
        title="Leçon introuvable"
        description="Cette leçon ne figure pas dans le programme Deutsch Master."
        actionLabel="Retour au parcours"
        onAction={() => navigate('/parcours')}
      />
    );
  }

  const unlocked = isLessonUnlocked(lesson, progress);
  const isCompleted = progress.completedLessonIds.includes(lesson.id);
  const bestScore = progress.lessonBestScores[lesson.id];

  return (
    <div className="space-y-6">
      {/* Header & Back link */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1">
          <Link
            to="/parcours"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Retour au parcours {lesson.level}</span>
          </Link>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lesson.moduleTitleFr} · Leçon {lesson.order} · {lesson.durationMin} min
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{lesson.titleFr}</h1>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {isCompleted && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>Validée ({bestScore ?? 100}%)</span>
            </span>
          )}
        </div>
      </div>

      {!unlocked && (
        <div
          role="status"
          className="p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 flex items-start gap-3"
        >
          <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs text-amber-900 dark:text-amber-200 space-y-1">
            <p className="font-semibold">Mode aperçu — Leçon encore verrouillée</p>
            <p>
              Vous pouvez lire la théorie librement. Pour valider cette leçon et enregistrer sa progression, terminez les prérequis ({lesson.prerequisites.join(', ')}) ou réussissez l’examen blanc correspondant.
            </p>
          </div>
        </div>
      )}

      {/* 6-Step Stepper */}
      <nav aria-label="Étapes de la leçon" className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        {STEPS.map((s) => {
          const disabledQuiz = s.id === 5 && !unlocked;
          const active = stepIndex === s.id;
          return (
            <button
              key={s.id}
              type="button"
              disabled={disabledQuiz}
              onClick={() => setStepIndex(s.id)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-600 ${
                active
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-40 disabled:cursor-not-allowed'
              }`}
            >
              {s.label}
            </button>
          );
        })}
      </nav>

      {/* Step 1: Introduction & Objectives */}
      {stepIndex === 0 && (
        <section className="p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-6">
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-blue-600" aria-hidden="true" />
              <span>Introduction & Objectifs</span>
            </h2>
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {lesson.sections.introductionFr}
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              À la fin de cette leçon, vous saurez :
            </h3>
            <ul className="space-y-2">
              {lesson.objectives.map((obj) => (
                <li
                  key={obj}
                  className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Step 2: Grammar Explanation + Tables + Examples + Derja */}
      {stepIndex === 1 && (
        <section className="space-y-6">
          <div className="p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Explication claire en français
            </h2>
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {lesson.sections.explanationFr}
            </p>

            {lesson.sections.tables.map((tbl) => (
              <div key={tbl.titleFr} className="space-y-2 pt-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{tbl.titleFr}</h3>
                <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200">
                      <tr>
                        {tbl.headers.map((h) => (
                          <th key={h} className="px-4 py-2.5 font-semibold">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {tbl.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="text-slate-700 dark:text-slate-300">
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className={`px-4 py-2.5 ${cIdx === 0 ? 'font-semibold text-slate-900 dark:text-white' : ''}`}>
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>

          {/* Derja Box (optional on hard grammar, toggled by settings.showDerja) */}
          {progress.settings.showDerja && lesson.sections.derja && (
            <div
              dir="rtl"
              lang="ar-TN"
              className="p-6 rounded-xl border border-amber-300 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/20 space-y-3"
            >
              <h3 className="text-base font-bold text-amber-950 dark:text-amber-200">
                {lesson.sections.derja.titleAr}
              </h3>
              <p className="text-sm leading-relaxed text-amber-900 dark:text-amber-100">
                {lesson.sections.derja.explanationAr}
              </p>
              {lesson.sections.derja.examples && (
                <div className="space-y-2 pt-2 border-t border-amber-200 dark:border-amber-800/50">
                  {lesson.sections.derja.examples.map((ex) => (
                    <div key={ex.de} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs">
                      <span dir="ltr" className="font-semibold text-slate-900 dark:text-white">
                        {ex.de}
                      </span>
                      <span className="text-amber-900 dark:text-amber-200">
                        {ex.derjaAr} · <span dir="ltr">{ex.fr}</span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Examples */}
          <div className="p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Exemples commentés</h3>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {lesson.sections.examples.map((ex) => (
                <li key={ex.de} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{ex.de}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{ex.fr}</p>
                    {ex.noteFr && (
                      <p className="text-[11px] text-blue-700 dark:text-blue-400 mt-0.5">{ex.noteFr}</p>
                    )}
                  </div>
                  <AudioButton text={ex.de} compact />
                </li>
              ))}
            </ul>
          </div>

          {/* Common mistakes */}
          {lesson.sections.commonMistakes.length > 0 && (
            <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600" aria-hidden="true" />
                <span>Erreurs fréquentes à éviter</span>
              </h3>
              <ul className="space-y-3">
                {lesson.sections.commonMistakes.map((m) => (
                  <li key={m.wrong} className="text-xs space-y-1 pb-2 border-b border-slate-100 dark:border-slate-800 last:border-none last:pb-0">
                    <p className="text-red-600 dark:text-red-400 font-medium">À éviter : {m.wrong}</p>
                    <p className="text-emerald-700 dark:text-emerald-400 font-semibold">Correct : {m.right}</p>
                    <p className="text-slate-600 dark:text-slate-400">{m.whyFr}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Step 3: Lesson Vocabulary */}
      {stepIndex === 2 && (
        <section className="p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Vocabulaire de la leçon ({lesson.vocab.length} mots)
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Code couleur : <strong className="text-blue-700 dark:text-blue-400">der</strong> (masc.) ·{' '}
              <strong className="text-rose-700 dark:text-rose-400">die</strong> (fém.) ·{' '}
              <strong className="text-emerald-700 dark:text-emerald-400">das</strong> (neutre)
            </span>
          </div>

          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {lesson.vocab.map((item) => (
              <li key={item.id} className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className={`text-base font-bold ${getArticleColorClass(item.article)}`}>
                      {item.de}
                    </span>
                    {item.plural && item.plural !== '-' && (
                      <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                        (pl. {item.plural})
                      </span>
                    )}
                    <span className="text-xs text-slate-400 font-mono">{item.ipaOrGuide}</span>
                  </div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{item.fr}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.example.de} — {item.example.fr}
                  </p>
                </div>
                <AudioButton text={item.de} compact />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Step 4: Summary */}
      {stepIndex === 3 && (
        <section className="p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            À retenir avant de pratiquer
          </h2>
          <ul className="space-y-2.5">
            {lesson.summaryFr.map((point) => (
              <li key={point} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Step 5: Guided Practice */}
      {stepIndex === 4 && (
        <section className="space-y-4">
          {practiceCompletedNow && (
            <div role="status" className="p-4 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-sm text-emerald-900 dark:text-emerald-200">
              Pratique guidée enregistrée (+15 XP). Passez au quiz final pour valider la leçon !
            </div>
          )}
          <QuizRunner
            titleFr={`Pratique guidée · ${lesson.titleFr}`}
            subtitleFr="Sans pression : entraînez-vous avant le quiz final"
            questions={lesson.exercises}
            passScore={50}
            onComplete={async () => {
              if (unlocked) {
                await completeLessonPractice(lesson.id);
                setPracticeCompletedNow(true);
              }
            }}
            onExit={() => setStepIndex(5)}
          />
        </section>
      )}

      {/* Step 6: Final Quiz >= 10 questions */}
      {stepIndex === 5 && (
        <QuizRunner
          titleFr={`Quiz final · ${lesson.titleFr}`}
          subtitleFr={`Seuil de validation : ${progress.settings.passScore}%`}
          questions={lesson.finalQuiz}
          passScore={progress.settings.passScore}
          onComplete={async (outcomes, durationSeconds) => {
            await recordQuizCompletion({
              mode: 'lesson',
              targetId: lesson.id,
              titleFr: lesson.titleFr,
              level: lesson.level,
              outcomes,
              durationSeconds,
            });
          }}
          onExit={() => {
            if (nextLesson) {
              navigate(`/lecon/${nextLesson.id}`);
              setStepIndex(0);
            } else {
              navigate('/parcours');
            }
          }}
        />
      )}

      {/* Step Navigation Buttons */}
      {stepIndex < 4 && (
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Étape précédente</span>
          </button>

          <button
            type="button"
            onClick={() => setStepIndex((i) => Math.min(5, i + 1))}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
          >
            <span>Étape suivante</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};
