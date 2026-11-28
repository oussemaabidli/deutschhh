import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { Question } from '../types/content';
import {
  gradeQuestion,
  type GradeResult,
  type UserQuestionAnswer,
} from '../engine/quiz/grader';
import type { QuestionOutcomeInput } from '../store/useAppStore';
import { AudioButton, GermanCharBar } from './StatePrimitives';

interface QuizRunnerProps {
  titleFr: string;
  subtitleFr?: string;
  questions: Question[];
  passScore?: number;
  submitLabelFr?: string;
  onComplete: (outcomes: QuestionOutcomeInput[], durationSeconds: number) => Promise<void> | void;
  onExit?: () => void;
}

export const QuizRunner: React.FC<QuizRunnerProps> = ({
  titleFr,
  subtitleFr,
  questions,
  passScore = 80,
  onComplete,
  onExit,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [selectedBool, setSelectedBool] = useState<boolean | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<'der' | 'die' | 'das' | null>(null);
  const [textValue, setTextValue] = useState('');
  const [orderedTokens, setOrderedTokens] = useState<string[]>([]);
  const [matchLeftActive, setMatchLeftActive] = useState<string | null>(null);
  const [matchPairs, setMatchPairs] = useState<Record<string, string>>({});
  const [showPassageFr, setShowPassageFr] = useState(false);

  const [currentGrade, setCurrentGrade] = useState<GradeResult | null>(null);
  const [outcomes, setOutcomes] = useState<QuestionOutcomeInput[]>([]);
  const [isFinished, setIsFinished] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const startedAtRef = useRef<number>(Date.now());
  const textInputRef = useRef<HTMLInputElement | null>(null);

  const question = questions[currentIndex];

  const shuffledRightMatchOptions = useMemo(() => {
    if (!question || question.type !== 'match') return [];
    const items = question.pairs.map((p) => p.right);
    // Deterministic stable shuffle per question id so choices aren't always aligned 1:1
    return [...items].sort((a, b) => a.localeCompare(b));
  }, [question]);

  useEffect(() => {
    setSelectedChoice(null);
    setSelectedBool(null);
    setSelectedArticle(null);
    setTextValue('');
    setOrderedTokens([]);
    setMatchLeftActive(null);
    setMatchPairs({});
    setShowPassageFr(false);
    setCurrentGrade(null);
  }, [currentIndex, questions]);

  if (questions.length === 0) {
    return (
      <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-600 dark:text-slate-300">
        Aucune question disponible pour cette sélection.
      </div>
    );
  }

  const buildCurrentAnswer = (): UserQuestionAnswer | null => {
    if (!question) return null;
    switch (question.type) {
      case 'mcq':
      case 'reading':
        return selectedChoice !== null ? { type: 'choice', index: selectedChoice } : null;
      case 'truefalse':
        return selectedBool !== null ? { type: 'boolean', value: selectedBool } : null;
      case 'article':
        return selectedArticle !== null ? { type: 'article', article: selectedArticle } : null;
      case 'gap':
      case 'translateDeFr':
      case 'translateFrDe':
      case 'conjugation':
      case 'correction':
        return textValue.trim().length > 0 ? { type: 'text', value: textValue } : null;
      case 'wordOrder':
        return orderedTokens.length > 0 ? { type: 'tokens', tokens: orderedTokens } : null;
      case 'match':
        return Object.keys(matchPairs).length === question.pairs.length
          ? { type: 'pairs', pairs: matchPairs }
          : null;
      case 'listening':
        if (question.mode === 'comprehension') {
          return selectedChoice !== null ? { type: 'choice', index: selectedChoice } : null;
        }
        return textValue.trim().length > 0 ? { type: 'text', value: textValue } : null;
    }
  };

  const canValidate = buildCurrentAnswer() !== null;

  const handleValidate = () => {
    if (!question || currentGrade) return;
    const answer = buildCurrentAnswer();
    if (!answer) return;
    const res = gradeQuestion(question, answer);
    setCurrentGrade(res);
  };

  const handleNext = async () => {
    if (!question || !currentGrade) return;
    const updatedOutcomes: QuestionOutcomeInput[] = [
      ...outcomes,
      {
        question,
        isCorrect: currentGrade.isCorrect,
        userAnswer: currentGrade.normalizedUser,
        expectedAnswer: currentGrade.expectedDisplay,
      },
    ];
    setOutcomes(updatedOutcomes);

    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      return;
    }

    setIsSubmitting(true);
    try {
      const durationSeconds = Math.max(10, Math.round((Date.now() - startedAtRef.current) / 1000));
      await onComplete(updatedOutcomes, durationSeconds);
      setIsFinished(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInsertGermanChar = (ch: string) => {
    const input = textInputRef.current;
    if (!input) {
      setTextValue((v) => v + ch);
      return;
    }
    const start = input.selectionStart ?? textValue.length;
    const end = input.selectionEnd ?? textValue.length;
    const next = textValue.slice(0, start) + ch + textValue.slice(end);
    setTextValue(next);
    window.requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + ch.length, start + ch.length);
    });
  };

  const handleRestart = () => {
    startedAtRef.current = Date.now();
    setOutcomes([]);
    setCurrentIndex(0);
    setIsFinished(false);
  };

  if (isFinished) {
    const correctCount = outcomes.filter((o) => o.isCorrect).length;
    const scorePercent = Math.round((correctCount / Math.max(1, outcomes.length)) * 100);
    const passed = scorePercent >= passScore;

    return (
      <div className="p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{titleFr}</p>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
              {passed ? 'Évaluation réussie' : 'Évaluation terminée — À consolider'}
            </h2>
          </div>
          <div className="text-left sm:text-right">
            <span
              className={`text-3xl font-extrabold font-mono tabular-nums ${
                passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {scorePercent}%
            </span>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {correctCount} / {outcomes.length} bonnes réponses (seuil : {passScore}%)
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Correction détaillée
          </h3>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {outcomes.map((o, idx) => (
              <li key={o.question.id} className="py-3 space-y-1">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    {idx + 1}. {o.question.promptFr}
                  </p>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                      o.isCorrect
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {o.isCorrect ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Juste</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>À revoir</span>
                      </>
                    )}
                  </span>
                </div>
                {!o.isCorrect && (
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Votre réponse : <span className="font-mono text-red-600 dark:text-red-400">{o.userAnswer}</span> · Attendu :{' '}
                    <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                      {o.expectedAnswer}
                    </span>
                  </p>
                )}
                <p className="text-xs text-slate-500 dark:text-slate-400">{o.question.explanationFr}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Recommencer</span>
          </button>
          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 whitespace-nowrap"
            >
              <span>Continuer</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    );
  }

  const availableTokens =
    question.type === 'wordOrder'
      ? question.tokens.filter((tok, idx) => {
          const usedCount = orderedTokens.filter((t) => t === tok).length;
          const totalUpToIdx = question.tokens.slice(0, idx + 1).filter((t) => t === tok).length;
          return totalUpToIdx > usedCount;
        })
      : [];

  return (
    <div className="p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span>{titleFr}{subtitleFr ? ` · ${subtitleFr}` : ''}</span>
          <span className="font-mono tabular-nums font-semibold">
            Question {currentIndex + 1} / {questions.length}
          </span>
        </div>
        <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-600 transition-all duration-200"
            style={{ width: `${Math.round(((currentIndex + (currentGrade ? 1 : 0)) / questions.length) * 100)}%` }}
          />
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
          {question.promptFr}
        </h3>

        {/* Context panels by question type */}
        {question.type === 'mcq' && question.promptDe && (
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-3">
            <span className="font-semibold text-slate-900 dark:text-white">{question.promptDe}</span>
            <AudioButton text={question.promptDe} compact />
          </div>
        )}

        {question.type === 'truefalse' && question.statementDe && (
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-3">
            <span className="font-semibold text-slate-900 dark:text-white">{question.statementDe}</span>
            <AudioButton text={question.statementDe} compact />
          </div>
        )}

        {question.type === 'translateDeFr' && (
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-3">
            <span className="text-base font-bold text-slate-900 dark:text-white">{question.sourceDe}</span>
            <AudioButton text={question.sourceDe} compact />
          </div>
        )}

        {question.type === 'translateFrDe' && (
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60">
            <span className="text-base font-semibold text-slate-900 dark:text-white">{question.sourceFr}</span>
          </div>
        )}

        {question.type === 'conjugation' && (
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 flex flex-wrap items-center gap-4 text-sm">
            <span>
              Verbe : <strong className="text-slate-900 dark:text-white">{question.infinitive}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Pronom : <strong className="text-blue-700 dark:text-blue-300">{question.pronoun}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>Temps : {question.tenseFr}</span>
          </div>
        )}

        {question.type === 'correction' && (
          <div className="p-4 rounded-lg bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 text-sm">
            <p className="text-xs text-amber-800 dark:text-amber-300 mb-1">Phrase à corriger :</p>
            <p className="font-mono font-semibold text-slate-900 dark:text-white">{question.faultyDe}</p>
          </div>
        )}

        {question.type === 'reading' && (
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Extrait en allemand</span>
              <div className="flex items-center gap-2">
                <AudioButton text={question.passageDe} compact />
                <button
                  type="button"
                  onClick={() => setShowPassageFr((v) => !v)}
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                >
                  {showPassageFr ? 'Masquer la traduction' : 'Voir traduction FR'}
                </button>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-slate-900 dark:text-slate-100">{question.passageDe}</p>
            {showPassageFr && (
              <p className="text-xs text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-700">
                {question.passageFr}
              </p>
            )}
          </div>
        )}

        {question.type === 'listening' && (
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 flex flex-wrap items-center justify-between gap-3">
            <AudioButton text={question.audioTextDe} />
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Si l’audio navigateur est indisponible, utilisez la transcription : « {question.audioTextDe} »
            </span>
          </div>
        )}

        {/* Interactive answer inputs */}
        {(question.type === 'mcq' ||
          question.type === 'reading' ||
          (question.type === 'listening' && question.mode === 'comprehension' && question.options)) && (
          <div className="space-y-2.5" role="radiogroup" aria-label={question.promptFr}>
            {(question.options ?? []).map((opt, idx) => {
              const isSelected = selectedChoice === idx;
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={Boolean(currentGrade)}
                  onClick={() => setSelectedChoice(idx)}
                  className={`w-full text-left px-4 py-3 rounded-lg border text-sm font-medium transition-colors flex items-center justify-between gap-3 focus-visible:outline-2 focus-visible:outline-blue-600 ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-100'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>
        )}

        {question.type === 'truefalse' && (
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Vrai', value: true },
              { label: 'Faux', value: false },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                disabled={Boolean(currentGrade)}
                onClick={() => setSelectedBool(item.value)}
                className={`px-4 py-3 rounded-lg border text-sm font-semibold transition-colors ${
                  selectedBool === item.value
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200'
                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        {question.type === 'article' && (
          <div className="space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Nom : <strong className="text-lg text-slate-900 dark:text-white">{question.noun}</strong> ({question.meaningFr})
            </p>
            <div className="grid grid-cols-3 gap-3">
              {(['der', 'die', 'das'] as const).map((art) => (
                <button
                  key={art}
                  type="button"
                  disabled={Boolean(currentGrade)}
                  onClick={() => setSelectedArticle(art)}
                  className={`py-3 px-4 rounded-lg border text-sm font-bold transition-colors ${
                    selectedArticle === art
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {art}
                </button>
              ))}
            </div>
          </div>
        )}

        {question.type === 'gap' && (
          <div className="space-y-3">
            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center gap-2 text-base">
              <span>{question.sentenceBefore}</span>
              <input
                ref={textInputRef}
                type="text"
                disabled={Boolean(currentGrade)}
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && canValidate && !currentGrade) handleValidate();
                }}
                aria-label="Compléter la phrase"
                placeholder="…"
                className="min-w-[140px] px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold focus-visible:outline-2 focus-visible:outline-blue-600"
              />
              <span>{question.sentenceAfter}</span>
            </div>
            {!currentGrade && <GermanCharBar onInsert={handleInsertGermanChar} />}
          </div>
        )}

        {(question.type === 'translateDeFr' ||
          question.type === 'translateFrDe' ||
          question.type === 'conjugation' ||
          question.type === 'correction' ||
          (question.type === 'listening' && question.mode === 'dictation')) && (
          <div className="space-y-3">
            <input
              ref={textInputRef}
              type="text"
              disabled={Boolean(currentGrade)}
              value={textValue}
              onChange={(e) => setTextValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && canValidate && !currentGrade) handleValidate();
              }}
              aria-label="Saisir votre réponse"
              placeholder="Écrivez votre réponse ici…"
              className="w-full min-h-[44px] px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus-visible:outline-2 focus-visible:outline-blue-600"
            />
            {!currentGrade && question.type !== 'translateDeFr' && (
              <GermanCharBar onInsert={handleInsertGermanChar} />
            )}
          </div>
        )}

        {question.type === 'wordOrder' && (
          <div className="space-y-4">
            <div className="min-h-[54px] p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center gap-2">
              {orderedTokens.length === 0 ? (
                <span className="text-xs text-slate-400">Cliquez sur les mots ci-dessous pour former la phrase…</span>
              ) : (
                orderedTokens.map((tok, i) => (
                  <button
                    key={`${tok}-${i}`}
                    type="button"
                    disabled={Boolean(currentGrade)}
                    onClick={() => setOrderedTokens((prev) => prev.filter((_, idx) => idx !== i))}
                    className="px-3 py-1.5 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
                  >
                    {tok}
                  </button>
                ))
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {availableTokens.map((tok, i) => (
                <button
                  key={`${tok}-avail-${i}`}
                  type="button"
                  disabled={Boolean(currentGrade)}
                  onClick={() => setOrderedTokens((prev) => [...prev, tok])}
                  className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  {tok}
                </button>
              ))}
              {orderedTokens.length > 0 && !currentGrade && (
                <button
                  type="button"
                  onClick={() => setOrderedTokens([])}
                  className="text-xs text-slate-500 hover:underline ml-2"
                >
                  Effacer
                </button>
              )}
            </div>
          </div>
        )}

        {question.type === 'match' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cliquez un élément à gauche, puis sa correspondance à droite.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                {question.pairs.map((p) => {
                  const assigned = matchPairs[p.left];
                  const isActive = matchLeftActive === p.left;
                  return (
                    <button
                      key={p.left}
                      type="button"
                      disabled={Boolean(currentGrade)}
                      onClick={() => setMatchLeftActive(p.left)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-sm flex items-center justify-between gap-2 ${
                        isActive
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40'
                          : assigned
                            ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20'
                            : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <span className="font-semibold text-slate-900 dark:text-white">{p.left}</span>
                      {assigned && (
                        <span className="text-xs text-emerald-700 dark:text-emerald-300 truncate max-w-[140px]">
                          → {assigned}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="space-y-2">
                {shuffledRightMatchOptions.map((rightText) => (
                  <button
                    key={rightText}
                    type="button"
                    disabled={Boolean(currentGrade) || !matchLeftActive}
                    onClick={() => {
                      if (!matchLeftActive) return;
                      setMatchPairs((prev) => ({ ...prev, [matchLeftActive]: rightText }));
                      setMatchLeftActive(null);
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors ${
                      matchLeftActive
                        ? 'border-slate-300 dark:border-slate-600 hover:border-blue-600 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 text-slate-900 dark:text-white'
                        : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {rightText}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Feedback Banner */}
      {currentGrade && (
        <div
          role="status"
          className={`p-4 rounded-lg border space-y-1.5 ${
            currentGrade.isCorrect
              ? currentGrade.acceptedWithHint
                ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30'
                : 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30'
              : 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30'
          }`}
        >
          <div className="flex items-center gap-2 text-sm font-bold">
            {currentGrade.isCorrect ? (
              currentGrade.acceptedWithHint ? (
                <>
                  <AlertTriangle className="w-4 h-4 text-amber-600" aria-hidden="true" />
                  <span className="text-amber-900 dark:text-amber-200">Accepté avec remarque</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  <span className="text-emerald-900 dark:text-emerald-200">Bonne réponse</span>
                </>
              )
            ) : (
              <>
                <XCircle className="w-4 h-4 text-red-600" aria-hidden="true" />
                <span className="text-red-900 dark:text-red-200">
                  Réponse attendue : <span className="font-mono">{currentGrade.expectedDisplay}</span>
                </span>
              </>
            )}
          </div>
          {currentGrade.hintFr && (
            <p className="text-xs font-medium text-amber-800 dark:text-amber-300">{currentGrade.hintFr}</p>
          )}
          <p className="text-xs text-slate-700 dark:text-slate-300">{currentGrade.explanationFr}</p>
        </div>
      )}

      {/* Action Footer */}
      <div className="flex items-center justify-between gap-3 pt-2">
        {onExit ? (
          <button
            type="button"
            onClick={onExit}
            className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          >
            Quitter le quiz
          </button>
        ) : (
          <span />
        )}

        {!currentGrade ? (
          <button
            type="button"
            disabled={!canValidate}
            onClick={handleValidate}
            className="px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            Vérifier
          </button>
        ) : (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void handleNext()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-sm font-semibold hover:bg-slate-800 dark:hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <span>{currentIndex + 1 < questions.length ? 'Question suivante' : 'Terminer et enregistrer'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
};
