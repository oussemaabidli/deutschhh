import React, { useMemo, useRef, useState } from 'react';
import { Award, CheckCircle2, Clock, FileCheck2, Play, XCircle } from 'lucide-react';
import { MOCK_EXAMS } from '../content';
import type { MockExamDefinition, Question } from '../types/content';
import type { ExamSectionScore } from '../types/domain';
import { gradeQuestion } from '../engine/quiz/grader';
import { useAppStore } from '../store/useAppStore';
import { AudioButton, GermanCharBar } from '../components/StatePrimitives';

export const ExamsPage: React.FC = () => {
  const progress = useAppStore((s) => s.progress);
  const recordExamResult = useAppStore((s) => s.recordExamResult);

  const [activeExamId, setActiveExamId] = useState<string | null>(null);
  const [readingChoices, setReadingChoices] = useState<Record<string, number>>({});
  const [listeningChoices, setListeningChoices] = useState<Record<string, number>>({});
  const [showListeningHelp, setShowListeningHelp] = useState(false);
  const [writingText, setWritingText] = useState('');
  const [writingChecks, setWritingChecks] = useState<Record<number, boolean>>({});
  const [speakingChecks, setSpeakingChecks] = useState<Record<number, boolean>>({});
  const [submittedSections, setSubmittedSections] = useState<{
    overallPercent: number;
    passed: boolean;
    sectionScores: ExamSectionScore[];
  } | null>(null);

  const startedAtRef = useRef<number>(Date.now());
  const writingRef = useRef<HTMLTextAreaElement | null>(null);

  const activeExam: MockExamDefinition | null = useMemo(
    () => MOCK_EXAMS.find((e) => e.id === activeExamId) ?? null,
    [activeExamId]
  );

  const startExam = (examId: string) => {
    startedAtRef.current = Date.now();
    setActiveExamId(examId);
    setReadingChoices({});
    setListeningChoices({});
    setShowListeningHelp(false);
    setWritingText('');
    setWritingChecks({});
    setSpeakingChecks({});
    setSubmittedSections(null);
  };

  const handleInsertChar = (ch: string) => {
    const el = writingRef.current;
    if (!el) {
      setWritingText((t) => t + ch);
      return;
    }
    const start = el.selectionStart ?? writingText.length;
    const end = el.selectionEnd ?? writingText.length;
    const next = writingText.slice(0, start) + ch + writingText.slice(end);
    setWritingText(next);
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + ch.length, start + ch.length);
    });
  };

  const scoreChoiceSection = (questions: Question[], choices: Record<string, number>): number => {
    if (questions.length === 0) return 100;
    let correct = 0;
    for (const q of questions) {
      const idx = choices[q.id];
      if (idx !== undefined) {
        const res = gradeQuestion(q, { type: 'choice', index: idx });
        if (res.isCorrect) correct++;
      }
    }
    return Math.round((correct / questions.length) * 100);
  };

  const wordCount = useMemo(() => {
    const trimmed = writingText.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [writingText]);

  const handleSubmitExam = async () => {
    if (!activeExam) return;

    const lesenPct = scoreChoiceSection(activeExam.readingQuestions, readingChoices);
    const hoerenPct = scoreChoiceSection(activeExam.listeningQuestions, listeningChoices);

    const writeWordRatio = Math.min(1, wordCount / Math.max(1, activeExam.writingTask.minWords));
    const writeRubricChecked = activeExam.writingTask.rubricFr.filter(
      (_, idx) => Boolean(writingChecks[idx])
    ).length;
    const writeRubricRatio =
      writeRubricChecked / Math.max(1, activeExam.writingTask.rubricFr.length);
    const schreibenPct = Math.round((writeWordRatio * 0.5 + writeRubricRatio * 0.5) * 100);

    const speakChecked = activeExam.speakingTask.rubricFr.filter(
      (_, idx) => Boolean(speakingChecks[idx])
    ).length;
    const sprechenPct = Math.round(
      (speakChecked / Math.max(1, activeExam.speakingTask.rubricFr.length)) * 100
    );

    const sectionScores: ExamSectionScore[] = [
      { section: 'lesen', scorePercent: lesenPct, passed: lesenPct >= 60 },
      { section: 'hoeren', scorePercent: hoerenPct, passed: hoerenPct >= 60 },
      { section: 'schreiben', scorePercent: schreibenPct, passed: schreibenPct >= 60 },
      { section: 'sprechen', scorePercent: sprechenPct, passed: sprechenPct >= 60 },
    ];

    const overallPercent = Math.round(
      (lesenPct + hoerenPct + schreibenPct + sprechenPct) / 4
    );
    const passed = overallPercent >= activeExam.passScore;
    const durationSeconds = Math.max(
      30,
      Math.round((Date.now() - startedAtRef.current) / 1000)
    );

    await recordExamResult({
      examId: activeExam.id,
      level: activeExam.level,
      overallPercent,
      passed,
      sectionScores,
      durationSeconds,
    });

    setSubmittedSections({ overallPercent, passed, sectionScores });
  };

  if (activeExam) {
    const allReadingAnswered = activeExam.readingQuestions.every(
      (q) => readingChoices[q.id] !== undefined
    );
    const allListeningAnswered = activeExam.listeningQuestions.every(
      (q) => listeningChoices[q.id] !== undefined
    );

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveExamId(null)}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            ← Retour aux examens blancs
          </button>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            Durée conseillée : {activeExam.durationMinutes} min · Seuil : {activeExam.passScore}%
          </span>
        </div>

        <header className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Simulation officielle CECRL · Niveau {activeExam.level}
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {activeExam.titleFr}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            {activeExam.descriptionFr}
          </p>
        </header>

        {/* 1. Lesen */}
        <section className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            1. Lesen (Compréhension écrite)
          </h2>
          <p className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-sm leading-relaxed text-slate-900 dark:text-slate-100">
            {activeExam.readingPassageDe}
          </p>
          {submittedSections && (
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Traduction FR : {activeExam.readingPassageFr}
            </p>
          )}
          <div className="space-y-4">
            {activeExam.readingQuestions.map((q, idx) => (
              <div key={q.id} className="space-y-2">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {idx + 1}. {q.promptFr}
                </p>
                {'options' in q && q.options && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {q.options.map((opt, oIdx) => {
                      const selected = readingChoices[q.id] === oIdx;
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={Boolean(submittedSections)}
                          onClick={() =>
                            setReadingChoices((prev) => ({ ...prev, [q.id]: oIdx }))
                          }
                          className={`px-3.5 py-2.5 rounded-lg border text-left text-sm transition-colors ${
                            selected
                              ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-100 font-semibold'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* 2. Hören */}
        <section className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              2. Hören (Compréhension orale)
            </h2>
            <div className="flex items-center gap-3">
              <AudioButton text={activeExam.listeningTranscriptDe} />
              <button
                type="button"
                onClick={() => setShowListeningHelp((v) => !v)}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                {showListeningHelp ? 'Masquer transcription' : 'Voir transcription'}
              </button>
            </div>
          </div>

          {showListeningHelp && (
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-sm space-y-1">
              <p className="font-medium text-slate-900 dark:text-white">
                {activeExam.listeningTranscriptDe}
              </p>
              {submittedSections && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeExam.listeningTranscriptFr}
                </p>
              )}
            </div>
          )}

          <div className="space-y-4">
            {activeExam.listeningQuestions.map((q, idx) => (
              <div key={q.id} className="space-y-2">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {idx + 1}. {q.promptFr}
                </p>
                {'options' in q && q.options && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {q.options.map((opt, oIdx) => {
                      const selected = listeningChoices[q.id] === oIdx;
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={Boolean(submittedSections)}
                          onClick={() =>
                            setListeningChoices((prev) => ({ ...prev, [q.id]: oIdx }))
                          }
                          className={`px-3.5 py-2.5 rounded-lg border text-left text-sm transition-colors ${
                            selected
                              ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-100 font-semibold'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* 3. Schreiben */}
        <section className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              3. Schreiben (Expression écrite)
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {wordCount} / {activeExam.writingTask.minWords} mots min.
            </span>
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-300">
            {activeExam.writingTask.promptFr}
          </p>
          <textarea
            ref={writingRef}
            disabled={Boolean(submittedSections)}
            rows={4}
            value={writingText}
            onChange={(e) => setWritingText(e.target.value)}
            placeholder="Schreiben Sie hier auf Deutsch…"
            className="w-full p-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus-visible:outline-2 focus-visible:outline-blue-600"
          />
          {!submittedSections && <GermanCharBar onInsert={handleInsertChar} />}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Auto-évaluation de votre texte :
            </p>
            {activeExam.writingTask.rubricFr.map((r, idx) => (
              <label key={r} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={Boolean(submittedSections)}
                  checked={Boolean(writingChecks[idx])}
                  onChange={(e) =>
                    setWritingChecks((prev) => ({ ...prev, [idx]: e.target.checked }))
                  }
                  className="mt-1 rounded border-slate-300 text-blue-600"
                />
                <span>{r}</span>
              </label>
            ))}
          </div>
          {submittedSections && (
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-xs space-y-1">
              <p className="font-bold text-slate-800 dark:text-slate-200">Proposition modèle :</p>
              <p className="text-slate-700 dark:text-slate-300">{activeExam.writingTask.modelDe}</p>
            </div>
          )}
        </section>

        {/* 4. Sprechen */}
        <section className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            4. Sprechen (Expression orale guidée)
          </h2>
          <p className="text-sm text-slate-700 dark:text-slate-300">
            {activeExam.speakingTask.promptFr}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeExam.speakingTask.usefulPhrasesDe.map((p) => (
              <div
                key={p.de}
                className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{p.de}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{p.fr}</p>
                </div>
                <AudioButton text={p.de} compact />
              </div>
            ))}
          </div>
          <div className="space-y-2">
            {activeExam.speakingTask.rubricFr.map((r, idx) => (
              <label key={r} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={Boolean(submittedSections)}
                  checked={Boolean(speakingChecks[idx])}
                  onChange={(e) =>
                    setSpeakingChecks((prev) => ({ ...prev, [idx]: e.target.checked }))
                  }
                  className="mt-1 rounded border-slate-300 text-blue-600"
                />
                <span>{r}</span>
              </label>
            ))}
          </div>
        </section>

        {/* Result or Submit */}
        {submittedSections ? (
          <section
            role="status"
            className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                {submittedSections.passed ? (
                  <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0" aria-hidden="true" />
                ) : (
                  <XCircle className="w-7 h-7 text-amber-600 shrink-0" aria-hidden="true" />
                )}
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    {submittedSections.passed
                      ? `Examen ${activeExam.level} réussi`
                      : `Examen ${activeExam.level} à consolider`}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {submittedSections.passed
                      ? 'Résultat enregistré dans votre profil CECRL.'
                      : `Un score de ${activeExam.passScore}% est requis pour valider ce niveau.`}
                  </p>
                </div>
              </div>

              <span
                className={`text-3xl font-extrabold font-mono tabular-nums ${
                  submittedSections.passed
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {submittedSections.overallPercent}%
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {submittedSections.sectionScores.map((sec) => (
                <div
                  key={sec.section}
                  className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 text-center"
                >
                  <p className="text-xs uppercase font-semibold text-slate-500 dark:text-slate-400">
                    {sec.section}
                  </p>
                  <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                    {sec.scorePercent}%
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => startExam(activeExam.id)}
                className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                Repasser cet examen
              </button>
              <button
                type="button"
                onClick={() => setActiveExamId(null)}
                className="px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 whitespace-nowrap"
              >
                Retour à la liste
              </button>
            </div>
          </section>
        ) : (
          <div className="flex justify-end">
            <button
              type="button"
              disabled={!allReadingAnswered || !allListeningAnswered}
              onClick={() => void handleSubmitExam()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              <FileCheck2 className="w-4 h-4" aria-hidden="true" />
              <span>Terminer et noter l’examen</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Simulateur d’examens blancs CECRL
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Évaluez vos quatre compétences (Lesen, Hören, Schreiben, Sprechen) de A0 à B2. Réussir un examen débloque le palier suivant.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {MOCK_EXAMS.map((exam) => {
          const passed = progress.passedLevelExamIds.includes(exam.level);
          const bestAttempt = progress.examResults
            .filter((r) => r.examId === exam.id)
            .sort((a, b) => b.overallPercent - a.overallPercent)[0];

          return (
            <article
              key={exam.id}
              className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-slate-500 dark:text-slate-400">
                    Niveau {exam.level} · {exam.durationMinutes} min · Seuil {exam.passScore}%
                  </span>
                  {passed && (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                      <Award className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Réussi</span>
                    </span>
                  )}
                </div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {exam.titleFr}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {exam.descriptionFr}
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {bestAttempt ? `Meilleur score : ${bestAttempt.overallPercent}%` : 'Jamais tenté'}
                </span>
                <button
                  type="button"
                  onClick={() => startExam(exam.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{bestAttempt ? 'Repasser' : 'Démarrer'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {progress.examResults.length > 0 && (
        <section className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Historique de vos examens blancs
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {progress.examResults.map((res) => (
              <div key={res.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    Examen {res.level}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {new Date(res.timestamp).toLocaleDateString('fr-FR')} ·{' '}
                    {res.sectionScores.map((s) => `${s.section}: ${s.scorePercent}%`).join(' · ')}
                  </p>
                </div>
                <span
                  className={`font-mono tabular-nums font-bold ${
                    res.passed
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {res.overallPercent}%
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
